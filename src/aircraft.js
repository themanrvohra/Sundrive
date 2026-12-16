// Imported airframes, crew bridges and regional terminals. Source licenses,
// tuning and the offline conversion recipe live in docs/Aircraft.md.
// The small silhouettes are resident. Only the occupied aircraft requests
// a detailed payload. A broken/stale download leaves the same airframe in view.
const AirModels=(()=>{
 const files=/*aircraft-data*/{}
 const nearAtlas='@src/air-lod.pack'
 let atlas,models=[],pending=new Set(),failed=new Map(),fine=new Map()
 function unpack(text){
  const bin=atob(text),data=new Uint8Array(bin.length)
  for(let i=0;i<bin.length;i++)data[i]=bin.charCodeAt(i)
  return data.buffer
 }
 function mesh(buffer,id){
  const h=new Uint16Array(buffer,0,6)
  if(h[0]!==0x4941||h[1]!==0x3152||!h[2]||!h[3]||!h[4]||!h[5])throw Error('Invalid flight mesh')
  const [nv,nf,nc,scale]=h.subarray(2)
  if(12+nc*4+nv*11+nf*7!==buffer.byteLength)throw Error('Incomplete flight mesh')
  let off=12
  const palette=new Uint32Array(buffer,off,nc);off+=nc*4
  const p=new Int16Array(buffer,off,nv*3);off+=nv*6
  const faces=new Uint16Array(buffer,off,nf*3);off+=nf*6
  const n=new Int8Array(buffer,off,nv*3);off+=nv*3
  const joint=new Uint8Array(buffer,off,nv);off+=nv
  const wt=new Uint8Array(buffer,off,nv);off+=nv
  const finish=new Uint8Array(buffer,off,nf)
  const L=Aviation.types[id]?.length||1
  const xyz=new Float32Array(nv*7),scratch=new Float32Array(nv*6),tint=new Float32Array(nf*3)
  let tip=0,roof=0,hub=0,skid=0
  for(let i=0;i<nv;i++){
   for(let j=0;j<3;j++){
    xyz[i*7+j]=p[i*3+j]/scale
    xyz[i*7+j+3]=n[i*3+j]/127
   }
   xyz[i*7+6]=wt[i]*L/(255*9)
   const x=abs(xyz[i*7]),y=xyz[i*7+1],z=xyz[i*7+2]
   if(x>abs(xyz[tip]))tip=i*7
   if(x<L*.014&&abs(z)<.16*L&&y>xyz[roof+1])roof=i*7
   if(joint[i]===1)hub=max(hub,y)
   if(joint[i]===1&&z>L*.145&&y<xyz[skid+1])skid=i*7
  }
  for(let i=0;i<nf;i++){
   const c=palette[finish[i]]
   tint[i*3]=c>>>16;tint[i*3+1]=c>>8&255;tint[i*3+2]=c&255
   if(faces[3*i]>=nv||faces[3*i+1]>=nv||faces[3*i+2]>=nv)throw Error('Invalid vertex')
  }
  return {nv,nf,xyz,scratch,faces,tint,joint,tip,roof,hub,nose:xyz[skid+2]}
 }
 function basic(id,terminal=false){
  if(!atlas){
   atlas=unpack(nearAtlas)
   const view=new DataView(atlas)
   for(let pos=0;pos<view.byteLength;){
    const n=view.getUint32(pos,true);pos+=4
    models.push([pos,pos+n]);pos+=n
   }
  }
  // Slots 14–16 contain legacy pier and terminal assets.
  const slot=terminal||id<14?id:id+3
  let m=models[slot]
  if(Array.isArray(m))models[slot]=m=mesh(atlas.slice(...m),id)
  return m
 }
 async function load(id){
  if(fine.has(id)||pending.has(id)||(failed.get(id)||0)>clock)return
  pending.add(id)
  const key='flight-'+id
  try{
   let data
   if(files[key])data=unpack(files[key])
   else{
    const r=await fetch('aircraft/'+key+'.bin')
    if(!r.ok)throw Error('Airframe '+r.status)
    data=await r.arrayBuffer()
   }
   fine.set(id,mesh(data,id))
   if(fine.size>4)fine.delete(fine.keys().next().value)
   failed.delete(id)
  }catch{failed.set(id,clock+25)}
  finally{pending.delete(id)}
 }
 function emit(m,material){
  const ptr=E.appendDistrict(m.nf)
  if(!ptr)return false
  const buffer=E.memory.buffer,f=new Float32Array(buffer,ptr,m.nf*22),bits=new Int32Array(f.buffer,ptr,f.length)
  const {nf,scratch:v,faces,tint}=m
  // The same contiguous layout is used by the city stream and the GPU packer.
  let j=0
  for(let t=0;t<3*nf;t+=3){
   for(let b=t;b<t+3;b++){
    const k=faces[b]*6
    f[j++]=v[k];f[j++]=v[k+1];f[j++]=v[k+2]
    f[j++]=v[k+3];f[j++]=v[k+4];f[j++]=v[k+5]
   }
   f[j++]=tint[t];f[j++]=tint[t+1];f[j++]=tint[t+2]
   bits[j++]=material
  }
  return true
 }
 function structure(id,u,h,v,sx=1,sy=1,sz=1){
  const m=basic(id,true)
  if(E.size()+m.nf>1690000)return false
  for(let i=0,k=0;i<m.nv;i++,k+=6){
   m.scratch[k]=u+sx*m.xyz[i*7]
   m.scratch[k+1]=h+sy*m.xyz[i*7+1]
   m.scratch[k+2]=v+sz*m.xyz[i*7+2]
  }
  return emit(m,0)
 }
 // Blades revolve about the measured local hub, not the aircraft centre.
 const hubs=[[0,1.23*8.5/9.14],[0,1.06*8/8.73],[0,1.49*14.5/8.3182],[4.002*17.7/24.162,3.762*15.2/22.33],
  null,null,[5.46*35.8/34.1624,2.20*37.6/37.55488],null,[9.70*65/60.3238,2.553*73.8/63.6]]
 hubs[12]=[9.237,3.067]
 hubs[14]=[8.376,2.681]
 // Normalized intake coordinates for aircraft supplied without turbomachinery.
 const intakes={
  4:[[.095,.138,-.111,.023]],5:[[.076,.091,-.179,.019]],
  7:[[.13966,.03655,.127,.02435]],9:[[.157,.045,.166,.024]],
  10:[[.1857,.0478,.156,.0165],[.3262,.057,.043,.0165]],
  11:[[.2034,.047,.176,.019],[.328,.0565,.065,.019]],
  13:[[.153,.059,.191,.026]]}
 // X of each main strut and heights of the trunnions above pavement,
 // measured in the imported source meshes. Nose and main legs pivot
 // separately, keeping wheel and bogie dimensions constant through travel.
 const legs={7:[2.82,2.51,17.13,2.14,1],12:[4.10,3.83,27.03,2.93,1],14:[5.26,4.35,19.21,3.37,-1]}
 const retro=[9,10,11,13]
 function draw(s,ai){
  const id=s.id,t=Aviation.types[id],L=t.length,S=t.span
  const dist=ai?hypot(x-s.x,z-s.z):0,close=dist<L*4.4+35
  if(!ai||close&&E.size()<1652000&&(!legs[id]||dist<96))load(id)
  const full=close&&!s.coarse&&(!ai||(id!==7&&id!==12&&id!==14)||dist<96&&E.size()<1660000)&&fine.get(id),m=full||basic(id)
  if(ai&&E.size()+m.nf>1720000){if(m===basic(id)||E.size()+basic(id).nf>1720000)return;return draw({...s,coarse:true},true)}
  const {nv,xyz,scratch:v,joint,tip,roof,hub,nose}=m
  const sp=sin(s.pitch),cp=cos(s.pitch),sr=sin(s.roll),cr=cos(s.roll),a=sin(s.yaw),b=cos(s.yaw)
  const gear=s.gearDown??+s.gear,spin=s.fan??clock*57,ss=sin(spin),cc=cos(spin)
  const R=L*(id<2?.086:id<4?.074:.057),cy=R*2.1
  const sink=min(hub*.21||R*.28,R*.23)*(s.gearLoad||0)
  const base=s.y+cy-sink+.065
  const flex=L*(t.prop?.0086:.021)*clamp((s.ias??(s.ground?0:100))/106,0,1)
  const aileron=.37*clamp((s.p||0)+.64*(s.aileron||0),-1,1),flap=min(.65,(s.flapTravel||0)*.258)
  const elevator=clamp((s.q||0)*2.9+(s.pitch||0)*.8,-.5,.5)
  const rudder=(s.tiller||0)*.44
  const c1=sin(rudder),c2=cos(rudder)
  const retract=1-gear,leg=legs[id]
  const fold=1.57*retract*retract*(3-2*retract),sf=sin(fold),cf=cos(fold)
  for(let i=0,k=0,j=0;i<nv;i++,k+=6,j+=7){
   let u=xyz[j],y=xyz[j+1],d=xyz[j+2],nx=xyz[j+3],ny=xyz[j+4],nz=xyz[j+5]
   const role=joint[i],w=xyz[j+6],side=u<0?-1:1
   if(role===1){
    if(d>.22*L&&s.ground){
     const x=leg?leg[2]:nose,h=d-x,tx=nx
     d=x+c2*h-c1*u;u=c2*u+c1*h
     nx=c2*nx+c1*nz;nz=c2*nz-c1*tx
    }
    y+=sink*max(0,1-y/hub)
    if(retract>0&&leg){
     if(gear<.02){u=0;y=cy;d=0}
     else if(d>.15*L){
      const z0=d-leg[2],h=y-leg[3],r=sf*leg[4],nz0=nz
      d=leg[2]+z0*cf-h*r;y=leg[3]+z0*r+h*cf
      nz=nz0*cf-ny*r;ny=nz0*r+ny*cf
     }else{
      const x0=u-side*leg[0],h=y-leg[1],r=sf*side,nx0=nx
      u=leg[0]*side+x0*cf+h*r;y=leg[1]-x0*r+h*cf
      nx=nx0*cf+ny*r;ny=ny*cf-nx0*r
     }
    }else if(retract>0){
     const r=max(0,1-y/hub)
     if(d>.15*L)d-=r*hub*retract
     else u*=1-retract*.85
     y+=(hub-y)*retract
     if(gear<.03){u=0;y=cy;d=0}
    }
   }else if(role===2&&hubs[id]){
    const trijet=id===14&&abs(u)<2,r=trijet?0:side*hubs[id][0],h=trijet?10.053:hubs[id][1],qx=u-r,qy=y-h,tx=nx
    u=r+qx*cc-qy*ss;y=h+qy*cc+qx*ss;nx=tx*cc-ny*ss;ny=ny*cc+tx*ss
   }else if(role>=3&&role<=5){
    const t=abs(u)*2/S
    y+=t*t*t*flex
    if(role===3){y-=w*flap;d-=w*flap*.22;nz-=flap*ny}
    if(role===4){y+=side*w*aileron;nz+=side*aileron*ny}
    if(s.spoilers&&t>.21&&t<.65&&ny>.4)y+=.008*L*min(1,w/(L*.012))
   }else if(role===6){y+=elevator*w;nz+=elevator*ny}
   else if(role===7)u-=rudder*w
   const h=(y-cy)*cr-u*sr,r=u*cr+(y-cy)*sr,f=d*cp-h*sp
   v[k]=s.x+b*r+a*f;v[k+1]=base+h*cp+d*sp;v[k+2]=s.z-a*r+b*f
   if(!ai||close){
    const hn=ny*cr-nx*sr,rn=nx*cr+ny*sr,fn=nz*cp-hn*sp
    v[k+3]=b*rn+a*fn;v[k+4]=hn*cp+nz*sp;v[k+5]=b*fn-a*rn
   }
  }
  if(!emit(m,ai&&!close?0:4096|65536|512|64))return
  function pt(u,y,d){
   const h=(y-cy)*cr-u*sr,r=u*cr+(y-cy)*sr,f=d*cp-h*sp
   return [s.x+b*r+a*f,base+h*cp+d*sp,s.z-a*r+b*f]
  }
  if(gear>.03&&retro.includes(id)&&(close||dist<650)){
   const heavy=[10,11].includes(id)
   for(let side of heavy?[0,-1,1,-.45,.45]:[0,-1,1]){
    const rear=side!==0,axles=rear&&L>50?(id===11&&abs(side)<.6?3:2):1
    const wr=clamp((rear?.011:.008)*L,.28,.65)
    const h=(rear?.058:.052)*L
    const u=side*.084*S*(.4+.6*gear)
    const d=rear?L*(abs(side)<.6?-.077:-.043):L*.349
    const y=(wr+sink)*gear+h*(1-gear)
    rod(pt(u,h,d),pt(u,y,d),wr*.25,wr*.16,0xa2a9aa,6)
    if(close)rod(pt(u*.79,h,d+.035*L),pt(u,y+wr*.52,d),wr*.11,wr*.09,0x606873)
    for(let q=0;q<axles;q++){
     const z=d+(q-(axles-1)*.5)*wr*2.38
     if(axles>1)rod(pt(u,y,d),pt(u,y,z),wr*.18,wr*.21,0x53565e)
     for(const j of [-1,1]){
      const off=u+j*.57*wr,f=offset=>pt(off+j*wr*offset,y,z)
      rod(f(-.38),f(.31),wr,wr,0x15191c,close?12:5)
      if(close){
       rod(f(.31),f(.44),wr,wr*.7,0x292b31,12)
       rod(f(.44),f(.456),wr*.6,wr*.55,0x737d87,12)
      }
     }
    }
   }
  }
  for(const k of [-1,1]){
   if(s.lights&&dist<1450){
    const r=max(.055,L*.00235),u=k*abs(xyz[tip]),h=xyz[tip+1]+flex,z=xyz[tip+2]
    oval(...pt(u,h,z),r,r,r,k<0?0xfe4538:0x21ef88,6,3,solid)
    if(clock%1.23<.076)oval(...pt(u,h,z-.12),r*1.58,r*1.58,r*1.58,W,6,3,solid)
    if(gear>.84&&dist<500&&k>0)oval(...pt(0,max(.28,hub*.53),leg?leg[2]:.35*L),r,r,r,W,5,3,solid)
   }
   if(close&&intakes[id])for(const [ox,oy,oz,size] of intakes[id]){
    const u=S*k*ox,h=L*oy,z=L*(oz+.002),r=size*L
    const face=(a,b)=>pt(u+r*b*sin(a),h+r*b*cos(a),z)
    for(let j=0;j<18;j++){
     const a=tau*j/18+spin
     tri(face(a,0),face(a,1),face(a+tau/18,1),0x1a2026)
     const blade=(a,b)=>pt(u+r*b*sin(a),h+r*b*cos(a),z+r*.016)
     quad(blade(a,.14),blade(a+.15,.14),blade(a+.39,.949),blade(a+.24,.95),0x59636a)
    }
    rod(pt(u,h,z),pt(u,h,z+r*.33),r*.18,r*.07,0x89919a,9)
   }
  }
  if(s.lights&&clock%1.47<.1&&dist<1500)oval(...pt(0,xyz[roof+1]+.03,xyz[roof+2]),R*.056,R*.06,R*.056,0xff3627,7,3,solid)
 }
 return {load,basic,structure,draw,ready:id=>fine.has(id)}
})()

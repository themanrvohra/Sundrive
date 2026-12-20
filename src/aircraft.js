// Imported airframes, crew bridges and regional terminals. Source licenses,
// tuning and the offline conversion recipe live in docs/Aircraft.md.
// UV2 contains the original geometry, motion channels and livery maps.
// The embedded meshes provide an immediate view while the files download.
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
  const slot=terminal?id-7:id
  let m=models[slot]
  if(Array.isArray(m))models[slot]=m=mesh(atlas.slice(...m),id)
  return m
 }
 const submissions=[],coats=new Map(),inFlight=new Map(),retry=new Map()
 const compact=globalThis.matchMedia?.('(pointer:coarse)')?.matches||globalThis.navigator?.deviceMemory<=4||Math.min(globalThis.innerWidth||Infinity,globalThis.innerHeight||Infinity)<=540
 // UV2 paint sheets are square. Request a smaller decode of the largest
 // packs on phones. Preserve every sheet, mesh index and control surface.
 const phoneMaps=[[512,512,512,512,1024,1024,512,1024,1024,1024],[1024,1024,1024],[],[2048],[],[2048,1024],[]]
 // Upper estimates in MiB for compact mip chains plus geometry. Reserve
 // room for the player before loading additional aircraft at the gates.
 const residentMiB=[42,17,26,24,6,28,11]
 let decoding=Promise.resolve()
 let frameNumber=0,decodedBytes=0,selected=null
 function evict(id,coat){
  coat.dispose?.()
  for(const image of coat.images)image.close?.()
  decodedBytes-=coat.bytes
  coats.delete(id)
 }
 function prioritize(id){
  if(!compact||selected===id)return
  selected=id
  for(const old of fine.keys())if(old!==id)fine.delete(old)
  for(const [other,task] of inFlight)if(other!==id){
   task.controller?.abort()
   inFlight.delete(other)
  }
  for(const [other,coat] of coats)if(other!==id)evict(other,coat)
 }
 function begin(){
  submissions.length=0
  shade.begin()
  frameNumber++
  // Cockpit and nose cameras hide the exterior. Keep the selected model
  // warm for the next camera change even during an extended cockpit leg.
  if(typeof Dispatch!=='undefined'){
   const player=Dispatch.plane?.id??null
   prioritize(player)
   if(hardware&&player!==null)loadCoat(player)
  }
  // The Cessna cabin alone carries ten paint sheets. Keep only nearby
  // airframes resident, while letting consecutive flybys reuse their maps.
  for(const [id,coat] of coats){
   const grace=compact?60:decodedBytes>200*1024*1024?30:900
   if(frameNumber-coat.last>grace)evict(id,coat)
  }
 }
 async function stream(key,ext,reload=false,signal){
  if(files[key])return unpack(files[key])
  const r=await fetch('aircraft/'+key+ext,{cache:reload?'reload':'default',signal})
  if(!r.ok)throw Error('Aircraft '+r.status)
  return r.arrayBuffer()
 }
 function coatHeader(data,id){
  const end=new DataView(data).getUint32(0,true)
  if(end>65536||end+4>data.byteLength)throw Error('Invalid aircraft header length')
  const [nv,nf,batches,sizes,info]=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,end)))
  if(info?.format!=='UV2'||info.id!==id||!nv||!nf)throw Error('Invalid aircraft header')
  // Interleaved position, UV, normal and hinge selector. Aligned 16-bit
  // hinge weights are followed by 32-bit indices, then original PNG/JPEGs.
  const length=nv*24+Math.ceil(nv/2)*4
  const total=4+end+length+nf*12+sizes.reduce((a,b)=>a+b,0)
  if(!Number.isSafeInteger(total)||batches.reduce((s,b)=>s+b[0],0)!==nf*3)throw Error('Invalid aircraft payload')
  return {end,nv,nf,batches,sizes,length,total}
 }
 async function coatData(id,signal){
  const key='flight-'+id+'.uv',read=name=>stream(name,'',retry.has(id),signal)
  if(id!==0||files[key])return read(key)
  // The Cessna is one UV2 payload transported in three lossless parts.
  // Allocate once from its own header and release each part before the next.
  const size=8*1024*1024
  let joined
  for(let i=0;i<3;i++){
   if(signal?.aborted)throw Error('Aircraft changed')
   let chunk
   try{
    chunk=await read('flight-0-'+i+'.uv')
    if(i===0){
     const {total}=coatHeader(chunk,id)
     if(total<=2*size||total>3*size)throw Error('Invalid aircraft size')
     joined=new Uint8Array(total)
    }
   }catch(error){
    // Older hosted and disk editions use a single Cessna file.
    if(i===0&&!signal?.aborted)return read(key)
    throw error
   }
   if(chunk.byteLength!==Math.min(size,joined.length-i*size))throw Error('Incomplete aircraft part')
   joined.set(new Uint8Array(chunk),i*size)
  }
  return joined.buffer
 }
 async function getCoat(id,signal){
  if(signal?.aborted)throw Error('Aircraft changed')
  const data=await coatData(id,signal)
  const {end,nv,nf,batches,sizes,length,total}=coatHeader(data,id)
  if(total!==data.byteLength)throw Error('Incomplete aircraft payload')
  const vertices=new Uint8Array(data,4+end,length)
  const order=new Uint32Array(data,4+end+length,nf*3)
  let cursor=4+end+length+nf*12
  async function decode(n,index){
   if(signal?.aborted)throw Error('Aircraft changed')
   const bytes=new Uint8Array(data,cursor,n);cursor+=n
   const blob=new Blob([bytes],{type:bytes[0]===137?'image/png':bytes[0]===255?'image/jpeg':'image/webp'})
   const side=compact&&phoneMaps[id][index]
   let image
   if(typeof createImageBitmap==='function'){
    const options={premultiplyAlpha:'none',colorSpaceConversion:'none'}
    if(side)Object.assign(options,{resizeWidth:side,resizeHeight:side,resizeQuality:'high'})
    try{image=await createImageBitmap(blob,options)}catch{}
   }
   if(!image){
    image=new Image()
    const url=URL.createObjectURL(blob)
    try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
   }
   if(signal?.aborted){image.close?.();throw Error('Aircraft changed')}
   if(!side||image.width<=side)return image
   // Some browsers accept resize options but return the original image.
   const tile=document.createElement('canvas')
   tile.width=tile.height=side
   try{tile.getContext('2d').drawImage(image,0,0,side,side)}finally{image.close?.()}
   tile.close=()=>{tile.width=tile.height=1}
   return tile
  }
  // Avoid simultaneous large decoder scratch buffers on phones. An aborted
  // fetch can still finish decoding an image already handed to the browser.
  let images=[]
  if(compact){
   try{
    for(const n of sizes)images.push(await decode(n,images.length))
   }catch(error){
    for(const image of images)image.close?.()
    throw error
   }
  }else images=await Promise.all(sizes.map(decode))
  const bytes=length+order.byteLength+images.reduce((sum,i)=>sum+i.width*i.height*16/3,0)
  return {nv,nf,vertices,order,batches,images,last:frameNumber,bytes,glass:batches.some(b=>b[5]<1)}
 }
 function loadCoat(id){
  if(coats.has(id)){coats.get(id).last=frameNumber;return}
  if(inFlight.has(id))return inFlight.get(id).promise
  if(clock<(retry.get(id)||0))return
  if(compact&&id!==selected){
   if(inFlight.size||selected!==null&&!coats.has(selected))return
   if(decodedBytes+residentMiB[id]*1048576>56*1048576)return
  }
  const controller=compact&&typeof AbortController!=='undefined'?new AbortController():null
  const task={controller}
  const run=()=>getCoat(id,controller?.signal)
  const result=compact?decoding.then(run):run()
  task.promise=result.then(item=>{
   if(inFlight.get(id)!==task){
    for(const image of item.images)image.close?.()
    return
   }
   coats.set(id,item);decodedBytes+=item.bytes;retry.delete(id);dirty=true
  }).catch(()=>{
   if(inFlight.get(id)===task)retry.set(id,clock+10)
  }).finally(()=>{
   if(inFlight.get(id)===task)inFlight.delete(id)
  })
  if(compact)decoding=task.promise
  inFlight.set(id,task)
  return task.promise
 }
 async function loadFallback(id){
  if(fine.has(id)||pending.has(id)||(failed.get(id)||0)>clock)return
  pending.add(id)
  try{
   const data=await stream('flight-'+id,'.bin',failed.has(id))
   if(compact&&selected!==id&&typeof hardware!=='undefined'&&hardware)return
   fine.set(id,mesh(data,id))
   dirty=true;failed.delete(id)
  }catch{failed.set(id,clock+25)}
  finally{pending.delete(id)}
 }
 async function load(id){
  prioritize(id)
  const textured=typeof hardware!=='undefined'&&hardware&&loadCoat(id)
  await loadFallback(id)
  if(textured)await textured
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
 const hubs=[[0,1.351],[3.89,3.186],[2.03,3.42],null,[5.66,2.263],null,[14.69,4.47]]
 const legs={5:[4.78,3.7,25.5,3.36,1],3:[1.02,1.49,3.6,1.25,1]}
 const retro=[2,4,6]
 // Project the embedded mesh in its current pose instead of placing
 // dark geometry above the runway. Camera movement and taxi translation
 // only change the world-space origin of an existing projection.
 const shade=(()=>{
  const saved=[]
  let total=0,others=0,bounds,points,indices
  // Measured tire centres in the supplied airframes, in local metres.
  // Procedural bogies on the remaining models share their rig below.
  const wheels=[
   [[0,3.01,.23],[1.26,1.32,.26]],
   [[.155,11.86,.235],[1.94,.83,.3],[2.27,.83,.3]],null,
   [[0,3.22,.24],[1.4,-2.22,.315]],null,
   [[.31,26.65,.45],[3.90,-.09,.59],[5.07,-.09,.59],[3.90,1.62,.59],[4.99,1.62,.59]]
  ]
  function begin(){
   if(typeof E==='undefined'||!E.airBounds)return
   total=others=0
   const ptr=E.airBounds(0)
   if(!bounds||!bounds.byteLength){
    bounds=new Float32Array(E.memory.buffer,ptr,52)
    points=new Float32Array(E.memory.buffer,E.airPoints(),3072)
    indices=new Uint16Array(E.memory.buffer,E.airIndices(),6144)
   }
   bounds.fill(0)
  }
  function cast(s,ai,gear,sink,cy,hub,flex,flap,aileron,elevator,rudder){
   if(!bounds)return
   const id=s.id,t=Aviation.types[id],L=t.length,S=t.span,size=max(S,L)
   const h=max(0,s.y-Transit.H),limit=max(75,size*3.75)
   if(h>=limit||ai&&others>=12)return
   const X=ai?s.x:x,Z=ai?s.z:z,dist=ai?hypot(X-x,Z-z):0
   const range=low?580:1050
   if(dist>=range)return
   const [sx,sz]=projectedSun()
   const altitude=typeof dayMode!=='undefined'&&dayMode?sin((islandHour-6)*PI/12):1
   const light=clamp(altitude*6,0,1)*(climate>=5?0:rain?.055:climate>=2?.135:.46)
   const ao=1/(1+(h/(L*.085))**2)
   if(light+ao<.013)return
   const slot=ai?++others:0,n=ai?128:512
   const old=saved[slot]
   const key=[id,round(s.yaw*950),round(s.pitch*900),round(s.roll*900),round(h*16),
    round(sx*500),round(sz*500),round(gear*80),round(sink*70),round(light*150),
    round(flex*14),round(flap*50),round(aileron*10),round(elevator*18),round(rudder*10)]
   // Changes smaller than a fraction of one texel can reuse the mask.
   if(!old||key.some((k,i)=>old.key[i]!==k)){
    const m=basic(id),{nv,nf,xyz,joint}=m
    if(nv>1536||nf>2048)return
    const a=sin(s.yaw),b=cos(s.yaw),sp=sin(s.pitch),cp=cos(s.pitch),sr=sin(s.roll),cr=cos(s.roll)
    const base=cy+h-sink+.01
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(let i=0,j=0;i<nv;i++,j+=7){
     let u=xyz[j],y=xyz[j+1],d=xyz[j+2]
     const role=joint[i],w=xyz[j+6]
     if(role===1){
      if(id===5&&d>.22*L)y-=.237*gear*clamp(2-y,0,1)
      y+=sink*max(0,1-y/max(.01,hub))
      u*=gear;y+=(cy-y)*(1-gear)
      if(gear<.03)d=0
     }else if(role>=3&&role<=5){
      y+=(abs(u)*2/S)**3*flex
      if(role===3){y-=w*flap;d-=w*flap*.22}
      if(role===4)y+=(u<0?-1:1)*w*aileron
     }else if(role===6)y+=elevator*w
     else if(role===7)u-=rudder*w
     const top=(y-cy)*cr-u*sr,right=u*cr+(y-cy)*sr,fore=d*cp-top*sp
     const rise=max(0,base+top*cp+d*sp)
     const U=b*right+a*fore+rise*sx,V=b*fore-a*right+rise*sz
     points[i*2]=U;points[i*2+1]=V
     x0=min(x0,U);x1=max(x1,U);z0=min(z0,V);z1=max(z1,V)
    }
    if(ao>.012){
     const side=size*.61
     x0=min(x0,-side);x1=max(x1,side);z0=min(z0,-side);z1=max(z1,side)
    }
    const du=(x1+x0)*.5,dv=(z1+z0)*.5
    const penumbra=size*(light<.2?.019:.0031)+h*.026
    const span=max(x1-x0,z1-z0)*1.045+penumbra*5
    const px=n/span,radius=min(n/8,max(1,round(penumbra*px)))
    for(let i=0;i<2*nv;i+=2){
     points[i]=(points[i]-du)*px+(n-1)*.5
     points[i+1]=(points[i+1]-dv)*px+(n-1)*.5
    }
    indices.set(m.faces)
    E.airProject(slot,nf,radius,light)
    function contact(u,d,w,l,gain){
     const i=(b*u+a*d-du)*px+(n-1)*.5,j=(b*d-a*u-dv)*px+(n-1)*.5
     E.airContact(slot,i,j,a,b,max(1.3,w*px),max(1.3,l*px),gain)
    }
    if(ao>.012){
     contact(0,.035*L,.122*L,.55*L,.31*ao)
     contact(0,-.038*L,.412*S,.175*L,.13*ao)
     if(id>=4)for(const side of [-1,1]){
      contact(side*S*.159,L*.073,.068*L,.136*L,.19*ao)
      if(id===6)contact(side*S*.327,0,.064*L,.124*L,.19*ao)
     }
     function wheel(u,d,r){
      const lift=max(0,h+d*sp-u*sr),k=clamp((gear-.68)*3.125,0,1)/(1+(lift/(r*.62))**2)
      if(k<.01)return
      contact(u,d,r*3.42,r*3.65,.43*k)
      contact(u,d,r*1.13,r*1.44,.83*k)
     }
     if(wheels[id])for(const [u,d,r] of wheels[id]){
      wheel(u,d,r);if(u)wheel(-u,d,r)
     }else bogies(id,L,S,gear,(u,d,wr,axles)=>{
      for(let q=0;q<axles;q++)for(const j of [-1,1])wheel(u+j*.57*wr,d+(q-(axles-1)*.5)*wr*2.38,wr)
     })
    }
    saved[slot]={key,du,dv,span,dirty:true}
   }
   const p=saved[slot],fade=clamp((limit-h)/(.56*limit),0,1)*clamp((range-dist)*.0045,0,1)
   bounds.set([X+p.du,Z+p.dv,1/p.span,fade*fade*(3-2*fade)],slot*4)
   total=max(total,slot+1)
   E.airBounds(total)
  }
  function upload(gl,u,tex){
   gl.uniform1i(u.castCount,total)
   if(!total)return
   gl.uniform4fv(u.castBox,bounds)
   for(let i=0;i<total;i++){
    const item=saved[i]
    if(!item||!bounds[i*4+3]||!item.dirty&&item.texture===tex)continue
    const n=i?128:512
    gl.activeTexture(gl.TEXTURE15)
    gl.texSubImage2D(gl.TEXTURE_2D,0,i?(i-1)%4*n:0,i?512+floor((i-1)/4)*n:0,n,n,
      gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(E.memory.buffer,E.airMask(i),n*n))
    item.dirty=false;item.texture=tex
   }
  }
  return {begin,cast,upload}
 })()
 function bogies(id,L,S,gear,visit){
  for(const side of id===6?[0,-1,1,-.45,.45]:[0,-1,1]){
   const rear=side!==0,axles=rear&&L>50?(id===6&&abs(side)<.6?3:2):1
   const wr=clamp((rear?.011:.008)*L,.28,.65)
   const u=side*(id===4?.115:.084)*S*(.4+.6*gear)
   const d=rear?L*(abs(side)<.6?-.077:-.043):L*.349
   visit(u,d,wr,axles,rear)
  }
 }
 function draw(s,ai,hidden=false){
  const id=s.id,t=Aviation.types[id],L=t.length,S=t.span
  const dist=ai?hypot(x-s.x,z-s.z):0,close=dist<L*4.4+35
  // Distant traffic must not download all seven original aircraft just
  // because the airport entered view. Preload before reaching the gate.
  const nearby=!ai||dist<(compact&&hardware?max(80,L*2+50):max(150,L*6+95))
  const waiting=compact&&hardware&&ai&&selected!==null&&selected!==id&&!coats.has(selected)
  if(nearby&&!waiting){
   if(hardware)loadCoat(id)
   if((!ai||!compact||!hardware)&&!fine.has(id)&&!pending.has(id))loadFallback(id)
  }
  const coat=hardware&&nearby&&coats.get(id)
  const detail=nearby&&fine.get(id)
  const m=detail&&(!ai||coat||E.size()+detail.nf<1710000)?detail:basic(id)
  if(!coat&&ai&&E.size()+m.nf>1750000)return
  const {nv,xyz,joint,tip,roof,hub,nose,scratch:v}=m
  const sp=sin(s.pitch),cp=cos(s.pitch),sr=sin(s.roll),cr=cos(s.roll),a=sin(s.yaw),b=cos(s.yaw)
  const gear=s.gearDown??+s.gear,spin=s.fan??clock*57,ss=sin(spin),cc=cos(spin)
  const R=L*(id===0?.086:id===1?.074:.057),cy=R*2.1
  const sink=min(hub*.21||R*.28,R*.23)*(s.gearLoad||0)
  const base=s.y+cy-sink+.065
  const flex=L*(t.prop?.0086:.021)*clamp((s.ias??(s.ground?0:100))/106,0,1)
  const aileron=.37*clamp((s.p||0)+.64*(s.aileron||0),-1,1),flap=min(.65,(s.flapTravel||0)*.258)
  const elevator=clamp((s.q||0)*2.9+(s.pitch||0)*.8,-.5,.5)
  const rudder=(s.tiller||0)*.44
  shade.cast(s,ai,gear,sink,cy,hub,flex,flap,aileron,elevator,rudder)
  if(hidden)return
  const c1=sin(rudder),c2=cos(rudder)
  const retract=1-gear,leg=legs[id]
  const fold=1.57*retract*retract*(3-2*retract),sf=sin(fold),cf=cos(fold)
  if(coat){
   // Geometry is uploaded once. A small per-instance transform animates
   // the original mesh directly in the vertex shader, including 311,433
   // triangles on the Cessna. The player retains a local-space origin.
   const spinAxis=hubs[id]||[0,0],spool=s.spool??(spin===0?0:.15)
   const rig=new Float32Array([
    s.x,base,s.z,cy, b,a,cp,sp, cr,sr,L,2/S,
    gear,sink,max(hub,.01),leg?leg[2]:nose,
    cf,sf,s.ground?c2:1,s.ground?c1:0,
    spinAxis[0],spinAxis[1],cc,ss,
    leg?.[0]||0,leg?.[1]||0,leg?.[3]||0,id,
    flex,flap,aileron,elevator, rudder,+!!s.spoilers,0,0
   ])
   submissions.push({coat,rig,local:!ai,gear:gear>.02?1:2,rotor:spool<.015?3:spool>.48&&id!==2?5:4})
  }else{
   for(let i=0,k=0,j=0;i<nv;i++,k+=6,j+=7){
    let u=xyz[j],y=xyz[j+1],d=xyz[j+2],nx=xyz[j+3],ny=xyz[j+4],nz=xyz[j+5]
    const role=joint[i],w=xyz[j+6],side=u<0?-1:1
    if(role===1){
     // The A350's imported nose tires end 237 mm above the main
     // gear plane. Extend the lower oleo while retaining its hinge.
     if(id===5&&d>.22*L)y-=.237*gear*clamp(2-y,0,1)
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
     const outer=id===6&&abs(u)>20,r=side*(outer?25.32:hubs[id][0]),h=outer?5.51:hubs[id][1],qx=u-r,qy=y-h,tx=nx
     u=r+qx*cc-qy*ss;y=h+qy*cc+qx*ss;nx=tx*cc-ny*ss;ny=ny*cc+tx*ss
    }else if(role>=3&&role<=5){
     const t=abs(u)*2/S
     y+=t*t*t*flex
     if(role===3){y-=w*flap;d-=w*flap*.22;nz-=flap*ny*min(1,w/(L*.015))}
     if(role===4){y+=side*w*aileron;nz+=side*aileron*ny*min(1,w/(L*.015))}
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
  }
  function pt(u,y,d){
   const h=(y-cy)*cr-u*sr,r=u*cr+(y-cy)*sr,f=d*cp-h*sp
   return [s.x+b*r+a*f,base+h*cp+d*sp,s.z-a*r+b*f]
  }
  if(gear>.03&&retro.includes(id)&&(close||dist<650)){
   bogies(id,L,S,gear,(u,d,wr,axles,rear)=>{
    const h=(id===4?.076:rear?.058:.068)*L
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
   })
  }
  for(const k of [-1,1]){
   if(s.lights&&dist<1450){
    const r=max(.055,L*.00235),u=k*abs(xyz[tip]),h=xyz[tip+1]+flex,z=xyz[tip+2]
    oval(...pt(u,h,z),r,r,r,k<0?0xfe4538:0x21ef88,6,3,solid)
    if(clock%1.23<.076)oval(...pt(u,h,z-.12),r*1.58,r*1.58,r*1.58,W,6,3,solid)
    if(gear>.84&&dist<500&&k>0)oval(...pt(0,max(.28,hub*.53),leg?leg[2]:.35*L),r,r,r,W,5,3,solid)
   }
  }
  if(s.lights&&clock%1.47<.1&&dist<1500)oval(...pt(0,xyz[roof+1]+.03,xyz[roof+2]),R*.056,R*.06,R*.056,0xff3627,7,3,solid)
 }
 function detail(id){
  if(typeof hardware==='undefined'||!hardware)return 'software'
  if(coats.has(id))return 'ready'
  if(!inFlight.has(id)&&retry.has(id))return 'failed'
  return 'loading'
 }
 function release(){
  if(!compact)return
  selected=null
  for(const task of inFlight.values())task.controller?.abort()
  inFlight.clear();submissions.length=0
  for(const [id,coat] of coats)evict(id,coat)
  fine.clear()
 }
 return {load,begin,release,submissions,shade,textured:id=>coats.has(id),detail,basic,structure,draw,ready:id=>fine.has(id)}
})()

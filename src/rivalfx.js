// Racing incidents. Every emitter belongs to a particular competitor.
// Fire has no physical impulse. Only the contact solver can move a car.
const RivalFX=(()=>{
 const SMOKE=0,FLAME=1,BURST=2,HALO=3,SPARK=4,CHIP=5
 const capacity=84,clipped=2009000,maxPuffs=360
 const saturate=v=>clamp(v,0,1)
 // Four cells in one texture layer. Clouds, fire and incandescent gas use
 // the same turbulent density field, with a soft gutter under the mip chain.
 function paintAtlas(_,n){
  const pixels=new Uint8ClampedArray(n*n*4)
  const [shape,curl,fray,grain]=grainFields(n,0xa5b16,[7,15,36,93])
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
   const cell=+(i>=n/2)+2*(j>=n/2),u=(i+.5)/n,v=(j+.5)/n
   const a=(4*u)%2-1,b=(4*v)%2-1
   const warp=shape(i,j)-.5,swirl=curl(i+n+.076*n*warp,j)-.5
   const fine=fray(i+n+.04*n*swirl,j)-.5,detail=grain(i,j)-.5
   const noise=warp+.65*swirl+.41*fine+.21*detail
   const edge=saturate(7*(1-max(abs(a),abs(b)))-.32)
   const radial=1-sqrt(a*a+b*b)
   let L
   if(cell===SMOKE){
    const density=saturate(1.49*radial+.78*noise)
    L=174+76*noise+42*swirl-28*b+32*fine
    pixels[k]=L;pixels[k+1]=L;pixels[k+2]=L
    pixels[k+3]=density*density*(3-2*density)*edge*255
   }else if(cell===HALO){
    pixels[k]=pixels[k+1]=pixels[k+2]=255
    pixels[k+3]=edge*255*Math.exp(-4.85*(a*a+b*b))
   }else{
    const jet=cell===FLAME
    const dx=jet?(a+.35*warp+.21*swirl)*(1.64-b*.68):a
    const core=jet?1-sqrt(dx*dx+b*b):radial
    L=saturate(core+.88*noise+.14*swirl+(jet?b*.22:0))
    pixels[k]=255
    pixels[k+1]=57+187*L
    pixels[k+2]=15+135*L*L
    pixels[k+3]=edge*saturate(3.3*L)*saturate(5*radial)*255
   }
  }
  return pixels
 }
 const tile=texture(8,paintAtlas)
 function create(b){
  const seed=Math.imul((b.rival||1)+73,104729)
  return b.fx={R:randomStream(seed),age:0,until:0,smoke:0,heat:0,soot:0,
   particles:[],flameWait:0,smokeWait:0,ignition:Infinity,flash:Infinity,
   ignited:false,burst:false,end:0,level:0,peak:0}
 }
 function origin(b,u,v){
  const s=sin(b.a),c=cos(b.a)
  const X=b.x+c*u+s*v,Z=b.z-s*u+c*v
  return {x:X,z:Z,y:chipGround(X,Z)+.73,
   vx:s*(b.v||0)+c*(b.lat||0),vz:c*(b.v||0)-s*(b.lat||0)}
 }
 function fragment(f,p,kind,scale){
  if(f.particles.length>=capacity)return
  const R=f.R,angle=tau*R(),spark=kind===SPARK
  const radial=(spark?3+R()*11:1.2+5*R())*scale
  const spread=spark?.51:.78
  f.particles.push({kind,x:p.x,y:p.y-.11+.23*R(),z:p.z,
   vx:spread*p.vx+cos(angle)*radial,vz:spread*p.vz+sin(angle)*radial,
   vy:(1.2+R()*(spark?4:3.5))*scale,turn:angle,spin:19*R()-8,
   size:spark?.006+R()*.008:.028+R()*.077,age:0,life:spark?.15+.29*R():2.8+2*R(),
   tint:spark?0xffc354:R()>.6?0x696e74:0x222327})
 }
 function puff(f,p,kind,scale){
  if(f.particles.length>=capacity)return
  const R=f.R,t=tau*R(),fire=kind===FLAME,blast=kind===BURST
  const d=fire?.32:blast?.46:.29,side=blast?3.7+R()*4:fire?.85:.56
  const life=blast?.39+R()*.34:fire?.23+R()*.26:2.45+1.08*R()
  f.particles.push({kind,x:p.x+d*sin(t),y:p.y-.09+.18*R(),z:p.z+d*cos(t),
   vx:p.vx*.51+side*sin(t),vz:p.vz*.51+side*cos(t),vy:blast?2+R()*5:fire?1.8+2*R():2.5+R(),
   turn:fire?(R()-.5)*.69:t,spin:(R()-.5)*(fire?2.2:1.28),size:scale*(.72+.53*R()),life,age:0})
 }
 function impact(b,severity,localX=0,localZ=0,work){
  if(!b||b.done||!Number.isFinite(severity)||severity<=3)return
  const f=b.fx||create(b)
  // The compression phase can take several solver ticks. Count the
  // strongest impulse once, even if the two bumpers remain in contact.
  const amount=saturate((severity-3)/27)**1.65
  if(f.age>=f.until){f.until=f.age+.19;f.peak=0}
  if(amount<=f.peak&&severity<=f.level)return
  const prior=b.damage||0,delta=max(0,amount-f.peak)
  b.damage=saturate(prior+delta)
  const newHit=!f.peak
  f.peak=max(f.peak,amount)
  if(b.damage>=.96)b.retired=true
  if(severity<7)return
  const length=b.spec?.len||2.2,width=b.spec?.width||.98
  const u=clamp(localX,-width,width),v=clamp(localZ,-length,length)
  const p=origin(b,u,v)
  if(newHit){
   const n=round(3+amount*16)
   for(let i=0;i<n;i++)fragment(f,p,i%4?SPARK:CHIP,.32+.72*amount)
  }
  f.level=max(f.level,severity)
  if(b.damage<.39)return
  if(!f.ignited){
   // Rear and mid-engined cars vent from behind the cabin.
   const rear=b.modelId==='nine11'||b.modelId==='huracan'||b.modelId==='f430'
   f.u=u*.37
   f.v=clamp(v*.26+(rear?-.56:.56)*length,-length*.76,length*.76)
  }
  f.smoke=max(f.smoke,f.age+1.5+b.damage*5)
  // Secondary fire is reserved for a catastrophic single impact, or
  // another serious hit to a car with extensive existing damage.
  const mass=b.spec?.mass||1500
  const energy=Number.isFinite(work)?max(0,work)/mass:severity*severity*.5
  const critical=severity>=33&&energy>325||prior>.74&&severity>=21&&energy>160&&newHit
  if(!b.retired||!critical||f.ignited)return
  f.ignition=min(f.ignition,f.age+.26+.21*f.R())
  if(severity>=43&&energy>600)f.flash=min(f.flash,f.ignition+.62+f.R()*.37)
 }
 function update(b,f,dt){
  f.age+=dt
  const R=f.R,wet=rain
  if(f.age>=f.ignition&&!f.ignited){
   f.ignited=true
   f.end=f.age+(wet?6:9)+R()*3
   f.smoke=f.end+3
   RivalFX.audio?.(b,'ignite',saturate(f.level/52))
  }
  if(f.age>=f.flash&&!f.burst){
   f.burst=true
   const src=f.blastOrigin=origin(b,f.u,f.v)
   for(let j=0;j<14;j++)puff(f,src,BURST,1)
   for(let j=0;j<16;j++)fragment(f,src,j%4?SPARK:CHIP,1.15)
   RivalFX.audio?.(b,'burst',saturate(f.level/60))
  }
  if(f.age<f.smoke){
   const p=origin(b,f.u,f.v)
   if(f.ignited){
    f.heat=saturate((f.age-f.ignition)*3.7)*saturate((f.end-f.age)*.65)
    f.soot=min(1,f.soot+dt*(.24+.59*f.heat))
    if(f.heat>0&&(f.flameWait-=dt)<=0){
     puff(f,p,FLAME,.6+.55*f.heat)
     f.flameWait=.029+.019*R()
    }
   }
   if((f.smokeWait-=dt)<=0){
    puff(f,p,SMOKE,.31+.46*b.damage+.25*f.heat)
    f.smokeWait=.17-.067*f.heat
   }
  }else f.heat=0
  const wind=wet?2.1:1.34
  const list=f.particles
  for(let i=list.length-1;i>=0;i--){
   const q=list[i]
   q.age+=dt
   if(q.age>=q.life){list[i]=list[list.length-1];list.pop();continue}
   if(q.asleep)continue
   q.turn+=q.spin*dt
   const debris=q.kind>=SPARK,flare=q.kind===FLAME
   const drag=Math.exp(-dt*(debris?q.kind===SPARK?2.8:.84:flare?5.7:q.kind===BURST?3.3:2.2))
   q.vx=q.vx*drag+(debris?0:wind*(1-drag))
   q.vz=q.vz*drag+(debris?0:-.45*(1-drag))
   q.x+=q.vx*dt;q.z+=q.vz*dt
   if(!debris){
    q.y+=q.vy*dt
    continue
   }
   q.y+=(q.vy-4.905*dt)*dt;q.vy-=9.81*dt
   const floor=chipGround(q.x,q.z)+.054
   if(q.y<floor){
    q.y=floor;q.vy=max(0,-q.vy*.28)
    const speed=hypot(q.vx,q.vz),grip=wet?.33:.61
    const factor=max(0,1-4.57*q.vy*grip/max(.001,speed))
    q.vx*=factor;q.vz*=factor
    q.asleep=q.vy<.12&&speed*factor<.10
   }
  }
 }
 function step(r,dt){
  if(!(dt>0))return
  for(const b of r.bots)if(b.fx)update(b,b.fx,dt)
 }
 // Inject localized orange spill into the existing near-road light map.
 // Preserve shadows and every other vehicle's lamps already accumulated.
 function spill(p,radius,brightness){
  const X=191.5+3*(p.x-x),Z=191.5+3*(p.z-z)
  if(X<0||Z<0||X>=384||Z>=384)return
  const light=new Uint32Array(E.memory.buffer,E.beams(),384*384)
  const r=radius*3,k=1/(r*r)
  for(let i=max(0,ceil(Z-r));i<=min(383,Z+r);i++){
   for(let j=max(0,ceil(X-r));j<=min(383,X+r);j++){
    const d=((j-X)**2+(i-Z)**2)*k
    if(d>=1)continue
    const offset=i*384+j,c=light[offset],y=brightness*(1-d)*(1-d)/(1+d*4)
    light[offset]=(c&0xff000000)|min(255,(c&255)+y)|(min(255,(c>>8&255)+y*.39)<<8)|(min(255,(c>>16&255)+y*.066)<<16)
   }
  }
 }
 function shard(q){
  const {x:X,y:Y,z:Z,size:r}=q
  if(q.kind===SPARK){
   line([X,Y,Z],[X-q.vx*.019,Y-q.vy*.019,Z-q.vz*.019],r,q.tint,solid|65536)
  }else{
   const dx=r*cos(q.turn),dz=r*sin(q.turn)
   tri([X-dx,Y,Z+dz],[X+dx,Y,Z-dz],[X-dz,Y+.42*r,Z-dx],q.tint)
  }
 }
 const order=[]
 let buffer=null,used=0
 function draw(r,A=sin(yaw),B=cos(yaw),C=0,D=1){
  order.length=used=0
  const gpu=!!hardware,range=low?192:305
  const add=(q,s,t,col,alpha,rot=q.turn||0,cell=q.kind)=>{
   if(s<=0||alpha<.015||order.length>=maxPuffs)return
   const depth=((q.x-x)*A+(q.z-z)*B)*D-q.y*C
   order.push({q,s,t,col,alpha,rot,cell,depth})
  }
  for(const b of r.bots){
   const f=b.fx
   if(!f||(!f.particles.length&&!f.heat)||abs(b.x-x)+abs(b.z-z)>range*1.45)continue
   const distance=hypot(b.x-x,b.z-z)
   if(distance>range)continue
   const fade=saturate((range-distance)/42),flash=f.age-f.flash
   const pulse=flash<0?0:max(0,1-flash*2.65)**2
   if(f.heat||pulse){
    const p=origin(b,f.u,f.v),k=f.heat*(.89+.085*sin(19*f.age)+.047*sin(f.age*8))
    if(distance<68){
     if(k>0)spill(p,4.4,k*(climate>=5?156:94))
     if(pulse>0)spill(f.blastOrigin,9,pulse*255)
    }
    if(gpu){
     if(k>0)add({...p,y:p.y+.63},2.2,1.87,0xff8c36,.38*k*fade,0,HALO)
     if(pulse>0)add({...f.blastOrigin,y:f.blastOrigin.y+.64},4.2,3.6,0xffd979,.86*pulse*fade,0,HALO)
    }
   }
   for(const q of f.particles){
    const progress=q.age/q.life
    if(q.kind>=SPARK){
     if(distance<89&&E.size()<clipped-4)shard(q)
    }else if(q.kind===SMOKE){
     // Turbulent smoke rises in the wake, rolls and dilutes as it cools.
     const size=q.size*(.39+1.38*progress)
     const hot=f.heat*saturate(1-q.age*1.45)
     const gray=(climate>=5?.58:rain?.85:1)*(f.ignited?58+progress*76:134)
     const colour=(floor(gray+hot*122)<<16)|(floor(gray+hot*37)<<8)|floor(gray+6)
     add(q,size,.93*size,colour,.73*fade*saturate(q.age*3)*(1-progress**2))
    }else if(q.kind===FLAME){
     const size=q.size*(.43+.22*sin(PI*progress))
     add(q,size,size*(1.13+.29*progress),0xfff0cf,.9*fade*saturate((1-progress)*2.3))
    }else{
     const extent=q.size*(.46+1.17*sqrt(progress))
     const col=progress<.27?0xffffeb:progress<.58?0xffdb8c:0xf89457
     add(q,extent,extent,col,fade*saturate((1-progress)*1.76))
    }
   }
  }
  if(!order.length)return
  order.sort((a,b)=>b.depth-a.depth)
  if(gpu&&!buffer)buffer=new Float32Array(maxPuffs*60)
  for(const p of order){
   const {q,rot,cell,alpha,col}=p
   if(!gpu&&E.size()>clipped-2)break
   // Camera-facing slices are positioned in 3D, including camera pitch.
   // The software path shrinks masked slices as their density drops.
   const scale=gpu?1:sqrt(alpha)
   const c=cos(rot),s=sin(rot),w=p.s*scale,h=p.t*scale
   const u=.25+.5*(cell&1),v=.25+.5*(cell>>1)
   function point(i,j){
    const a=w*i*c-h*j*s,b=w*i*s+h*j*c
    return [q.x+a*B+b*A*C,q.y+b*D,q.z-a*A+b*B*C,u+.242*i,v-.242*j]
   }
   const a=point(-1,1),b=point(1,1),c0=point(1,-1),d=point(-1,-1)
   if(gpu){
    for(const vertex of [a,b,c0,a,c0,d]){
     for(let i=0;i<5;i++)buffer[used++]=vertex[i]
     buffer[used++]=alpha
     buffer[used++]=col>>16;buffer[used++]=col>>8&255;buffer[used++]=col&255
     buffer[used++]=tile
    }
   }else{
    const mat=tile|solid|65536|cut
    E.tri(...a,...b,...c0,col,mat,0,0,0)
    E.tri(...a,...c0,...d,col,mat,0,0,0)
   }
  }
 }
 function composite(gl,u){
  // The main color pass has depth testing and standard alpha blending on.
  // Dry geometry, windshields and other vehicles occlude each plume.
  gl.uniform1i(u.mode,8)
  gl.bufferData(gl.ARRAY_BUFFER,buffer.subarray(0,used),gl.DYNAMIC_DRAW)
  gl.depthMask(false)
  gl.drawArrays(gl.TRIANGLES,0,used/10)
  gl.depthMask(true)
  gl.uniform1i(u.mode,0)
 }
 return {impact,step,draw,composite,get vertices(){return used/10},audio:null}
})()

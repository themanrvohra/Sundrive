// Original garage geometry for racing. Each model is assembled once, independent
// of the player's camera, customization, damage, garage selection and mesh cache.
const RivalModels=(()=>{
 // Each of these donors passes the original geometry, glazing, four-wheel,
 // physics and 16-bit index checks in tests/rival-models.js --all.
 const poolIDs=`240z 300zx 570s-2016 a45 a8 ae86 beetle bravo bus c8 charger chevelle chiron cinque cobra
 continental countach ct5 cts cx5 db10 db11 defender demon duster e36 eg6 ek9 enzo estoque-2008 etron
 expedition f1lm f430 f812 fastback ftype fusion gallardo gemera gls grsupra gt-2020 gt3 gtr gullwing
 huracan i30 i8 integra jetta kenmeri kona laferrari lc500 lp500 m8 mazda6 miura model-s model3 modelx
 murano mustang mx5 nine11 nsx one1 p1 procar q3 q7 quattro quattro-s1 r32 r34 r8lms ranger roadster
 rogue rs5 rx7 s13 sc300 sclass senna shelby slr sls stagea stella stepside stockcar tanga taycan
 tucson venue volvo xc90 zproto`.split(/\s+/)
 const frames=models.map(({style,lock})=>({style,lock}))
 const meshes=[],stock=new Map(),pool=[]
 let active=null
 const sixty=60*.44704
 const tuneFactor=level=>level===2?1.216:level===1?1.105:1
 // The fitted launch time stays authoritative for stock vehicles. Integrate
 // the same torque ceiling, traction and drag before/after tuning to adjust
 // that reference. Below 60 mph, compare mean launch acceleration.
 function sprint(v,tune){
  const speed=min(sixty,.96*v.limit),dv=speed/16
  const traction=(v.mu||1)*9.81*(v.launchGrip||1)*(v.awd>0&&v.awd<1?1:v.awd===1?.54:.69)
  let time=0
  for(let i=0;i<16;i++){
   const a=(i+.5)*dv,force=tune*min(v.drive,v.power/a)
   const net=min(traction,force/v.mass)-(.21+.008*a+(v.drag??.37)*a*a/v.mass)
   time+=dv/max(.26,net)
  }
  return time*sixty/speed
 }
 function catalog(){
  if(pool.length)return
  for(const c of collection)if(c.performance)stock.set(c.name,c)
  for(const id of poolIDs){
   const car=collection.find(c=>c.id===id),v=car.spec
   const seconds=car.performance.seconds??sprint(v,1)
   pool.push({id,car,seconds,top:v.limit,specific:v.power/v.mass})
  }
 }
 function match(v=models[vehicle],level=engineTune){
  catalog()
  const tune=tuneFactor(level),top=v.limit,specific=v.power*tune/v.mass
  const fleetVehicle=v===models[vehicle]&&typeof Dispatch!=='undefined'&&Dispatch.state?.car>=16
  const ref=!fleetVehicle&&stock.get(v.name)
  const t=sprint(v,tune)
  const seconds=ref?.performance.seconds?ref.performance.seconds*t/sprint(ref.spec,1):t
  const mph=top/.44704,pace=seconds*Math.pow(160/mph,.73)
  const label=pace>16?'Classic':pace>8?'Road':pace>5.4?'Sport':pace>3.65?'Performance':pace>2.15?'Supercar':'Hypercar'
  const ranked=pool.map(c=>{
   const launch=Math.log(seconds/c.seconds),speed=Math.log(top/c.top),power=Math.log(specific/c.specific)
   return {c,score:launch*launch+1.22*speed*speed+.13*power*power}
  }).sort((a,b)=>a.score-b.score)
  // Narrow the mix at the ends of the catalogue. Do not fill unused slots
  // with opponents from another class just to get four different shapes.
  const closest=ranked[0].score
  const picks=ranked.filter(({score,c})=>score<=closest+.098&&
   (score===closest||Math.abs(Math.log(c.seconds/seconds))<.265&&Math.abs(Math.log(c.top/top))<.22))
  const chosen=picks.filter(({c})=>c.id!==ref?.id).slice(0,4)
  if(chosen.length<4&&picks[0].c.id===ref?.id)chosen.push(picks[0])
  chosen.sort((a,b)=>a.c.seconds-b.c.seconds)
  const result={label,seconds:top>=sixty?seconds:null,mph,ids:chosen.map(d=>d.c.id)}
  // E.g. the utility cart is slower than any complete garage model.
  // The driver can lift off early without changing the car's physics.
  if(chosen.every(({c})=>c.top>top*1.12))result.ceiling=top*1.04
  if(chosen.every(({c})=>c.seconds*1.12<seconds))result.acceleration=sixty/seconds*1.04
  return result
 }
 function driver(car){
  const [roof,z]=npcCabins[car.id]||[Math.min(car.bounds.roof,1.387+cabinOffset(car)),.04],x=-car.spec.width*.405,y=roof-.245
  // Low-back suit, harness, helmet and smoked visor behind the actual glazing.
  oval(x,y-.28,z-.036,.185,.223,.136,0x19202f,12,7,plastic)
  for(const s of [-1,1]){
   rod([x+s*.11,y-.155,z],[x+s*.077,y-.39,z+.097],.025,.022,0x92231b,8,plastic)
   const elbow=[x+s*.181,y-.313,z+.118],grip=[x+s*.142,y-.228,z+.354]
   rod([x+s*.132,y-.201,z],elbow,.061,.049,0x232937,10,plastic)
   rod(elbow,grip,.049,.033,0x303846,10,plastic)
   oval(...grip,.039,.045,.036,0x151922,7,4,plastic)
  }
  oval(x,y,z,.123,.137,.138,0xe5e6e7,18,11,plastic)
  oval(x,y+.004,z+.057,.126,.058,.105,0x142032,18,7,plastic)
  oval(x,y-.067,z+.063,.104,.054,.094,0xbb352e,14,6,plastic)
 }
 function bake(car,slot){
  // Building a garage car uses the engine's local triangle writer. Append
  // temporarily and put the frame back before yielding to another task.
  // A dense streamed neighborhood can occupy part of the last 64k
  // slots. Save only the overlapping triangles, exactly as in impacts.js.
  const previous=E.size(),begin=min(previous,2010000-64000)
  const live=begin<previous?new Uint8Array(E.memory.buffer,E.carStorage(begin,previous),(previous-begin)*88):null
  const saved=live?.slice()
  if(saved)E.rewind(begin)
  try{
   buildEdition(car,true)
   driver(car)
   const end=E.size(),vertices=E.bakeRival(slot,begin,end)
   if(vertices<=0)throw Error('Could not index '+car.name+' ('+vertices+')')
   return {slot,id:car.id,vertices,faces:end-begin,bodyFaces:car.shellEnd-begin,
    glassFaces:E.rivalGlass(slot),vbo:E.rivalVertices(slot),ibo:E.rivalIndices(slot)}
  }finally{
   if(saved)live.set(saved)
   E.rewind(previous)
  }
 }
 async function load(entry,car,slot){
  if(meshes[slot]?.id===car.id)return meshes[slot]
  await decodeEdition(car,entry.request.signal)
  if(active!==entry)return
  meshes[slot]=null
  return meshes[slot]=bake(car,slot)
 }
 async function assign(r){
  if(active)release(active.r)
  r.modelLoading=true;r.modelError=''
  const entry=active={r,request:new AbortController(),queue:[],count:0}
  try{
   if(r.bots.length>24)throw Error('Too many entrants')
   const ids=(r.match=match()).ids,cars=[]
   for(let i=0;i<r.bots.length;i++){
    const slot=i%ids.length,b=r.bots[i]
    const donor=cars[slot]??={...pool.find(c=>c.id===ids[slot]).car}
    b.modelId=donor.id;b.spec={...frames[donor.base],...donor.spec};b.mesh=null
   }
   // Keep all geometry, but avoid holding four simultaneous decompression
   // and mesh conversion jobs while the player's car is resident.
   const rigs=[]
   if(typeof mobileDisplay!=='undefined'&&mobileDisplay){
    for(const [i,car] of cars.entries()){
     if(active!==entry)return false
     rigs.push(await load(entry,car,i))
    }
   }else rigs.push(...await Promise.all(cars.map((c,i)=>load(entry,c,i))))
   if(active!==entry)return false
   const ptr=E.rivalPoses(0)
   for(let i=0;i<r.bots.length;i++){
    r.bots[i].mesh=rigs[i%ids.length]
    entry.queue.push({pose:new Float32Array(E.memory.buffer,ptr+i*256,64)})
   }
   r.modelLoading=false
   return true
  }catch(error){
   if(active===entry){
    r.modelError=error.message||'Could not load the grid'
    release(r)
   }
   return false
  }
 }
 function release(r){
  if(!active||active.r!==r)return
  active.request.abort();active=null;r.modelLoading=false
  E.rivalPoses(0)
  for(const b of r.bots)b.mesh=null
  for(const mesh of meshes)if(mesh?.gpu){
   const {gl,vao,vbo,ibo}=mesh.gpu
   gl.deleteVertexArray(vao);gl.deleteBuffer(vbo);gl.deleteBuffer(ibo)
   mesh.gpu=null
  }
 }
 function groundAt(x,z){
  return x>1250&&!endless?Lands.height(x,z):E.ground(z)
 }
 function draw(r){
  if(active?.r!==r||r.modelLoading)return
  let count=0
  for(const b of r.bots){
   if(!b.mesh||b.done)continue
   const {x,z,spec}=b,s=sin(b.a),c=cos(b.a),turn=b.turn||0
   const gx=(groundAt(x+1,z)-groundAt(x-1,z))*.5,gz=(groundAt(x,z+1)-groundAt(x,z-1))*.5
   const dark=!b.retired&&(climate>=2||surfaceFilm>.18||interiorZone(x,z))
   E.beam(x,z,s,c,1,+!!(b.braking&&!b.retired),+dark,spec.len)
   const item=active.queue[count++],u=item.pose
   item.mesh=b.mesh
   // Packed pose rows are shared by the WebGL vertex shader and WASM rasterizer.
   u[0]=x;u[1]=groundAt(x,z);u[2]=z;u[3]=s
   u[4]=c;u[5]=gx*c-gz*s;u[6]=gx*s+gz*c;u[7]=sin(turn)
   u[8]=cos(turn);u[9]=spec.wb*.5;u[10]=spec.hub;u[11]=spec.radius
   u[12]=(b.roll||0)+(b.chassis?.curbRoll||0)
   u[13]=(b.dive||0)+(b.chassis?.curbPitch||0)
   u[14]=b.heave||0;u[15]=b.mesh.slot
   for(let j=0;j<4;j++){
    const a=b.rolls?.[j]||0
    u[16+j]=sin(a);u[20+j]=cos(a);u[24+j]=b.chassis?.wheelRise?.[j]||0
   }
   u[28]=b.rivalPaint??carColors[b.color%8]??bodyPalette[3]
   u[29]=b.retired?-1:+!!b.braking;u[30]=+dark;u[31]=b.fx?.soot||0
   u.fill(0,32)
   if(b.crush)for(let j=0;j<b.crush.length&&j<4;j++)u.set(b.crush[j],32+8*j)
  }
  active.count=count
  E.rivalPoses(count)
 }
 function buffers(gl,mesh){
  if(mesh.gpu?.gl===gl)return mesh.gpu.vao
  const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(E.memory.buffer,mesh.vbo,mesh.vertices*32),gl.STATIC_DRAW)
  for(const [i,n,type,offset] of [[0,3,gl.FLOAT,0],[1,3,gl.FLOAT,12],[2,3,gl.UNSIGNED_BYTE,24],[3,1,gl.FLOAT,28]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,false,32,offset)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(E.memory.buffer,mesh.ibo,mesh.faces*3),gl.STATIC_DRAW)
  mesh.gpu={gl,vao,vbo,ibo}
  return vao
 }
 function submit(gl,u,glass,X,Y,Z,A,B,C,D,extent=0){
  if(!active?.count)return false
  const k=w*.5/f,l=h*.5/f
  let used=false
  for(let i=0;i<active.count;i++){
   const {mesh,pose:p}=active.queue[i]
   const dx=p[0]-X,dz=p[2]-Z
   // Cull only whole bounding volumes outside the camera or shadow box.
   if(extent){
    if(abs(dx)>extent+10||abs(dz)>extent+10)continue
   }else{
    const dy=p[1]-Y,z=A*dx+B*dz,d=D*z-C*dy
    if(d< -4||abs(B*dx-A*dz)>k*max(0,d)+4*(1+k)||abs(D*dy+C*z)>l*max(0,d)+4*(1+l))continue
   }
   if(!used){gl.uniform1i(u.mode,7);used=true}
   const solid=mesh.faces-mesh.glassFaces
   gl.bindVertexArray(buffers(gl,mesh))
   gl.uniform4fv(u.rivalRig,p)
   gl.drawElements(gl.TRIANGLES,3*(glass?mesh.glassFaces:solid),gl.UNSIGNED_SHORT,glass?6*solid:0)
  }
  if(used)gl.bindVertexArray(null)
  return used
 }
 return {assign,draw,release,submit,match}
})()

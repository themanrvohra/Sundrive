// Aurelia Motor Park. X and Z in the public API are world coordinates.
// Use the same arcs for the road mesh, surface tests, barriers, navigation
// graph, checkpoints and map, so the racing line never cuts an apex.
const RacePark=(()=>{
 const {U,Z,H}=Transit
 const gp=[
  [7130,-1790],[7640,-1790],[8260,-1790,88],[8260,-1560,135],
  [8470,-1440,108],[8570,-1570,90],[8840,-1660,155],[9080,-1530,109],
  [9060,-1300,123],[8770,-1040,155],[8380,-963,175],[8270,-1140,83],
  [8390,-1300,48],[7930,-1370,115],[7740,-1260,120],[7680,-999,96],
  [7380,-1000,184],[7140,-1225,124],[7010,-1210,130],[6800,-995,104],
  [6580,-1030,120],[6530,-1440,138],[6580,-1790,131],[6770,-1790],[7130,-1790]
 ]
 const rally=[
  [7090,-2190],[7500,-2190],[7620,-2190,40],[7640,-2340,38],[7870,-2440,39],[7800,-2260,37],[7920,-2190,36],[8050,-2380,46],
  [8200,-2420,78],[8430,-2310,65],[8580,-2140,55],[8870,-2090,104],
  [9090,-2300,50],[8960,-2480,80],[8770,-2500,61],[8510,-2750,30],
  [8780,-2800,58],[8940,-2680,44],[9090,-2730,52],[9090,-3090,72],
  [8870,-3160,62],[8580,-3100,125],[8390,-2840,58],[8410,-2630,45],
  [8210,-2660,67],[7970,-2860,115],[7890,-3130,83],[7520,-3140,50],
  [7420,-2990,60],[7570,-2860,50],[7790,-2840,48],[7770,-2600,57],
  [7560,-2520,84],[7260,-2760,104],[7080,-3070,74],[6720,-3120,60],
  [6540,-2940,78],[6660,-2720,66],[7050,-2670,54],[7180,-2420,38],
  [6650,-2500,65],[6540,-2290,71],[6630,-2190,69],[6770,-2190],[7090,-2190]
 ]
 const roads=[],destinations=[],verges=[],sections=new Map(),solids=new Map()
 // Each cell stores only segments whose expanded bounding box intersects it.
 const cell=(X,V)=>floor((X-U)/48)+128*floor((V-Z)/48)
 function insert(grid,item,a,b,c,d,margin){
  for(let j=floor((b-Z-margin)/48);j<=floor((d-Z+margin)/48);j++)
   for(let i=floor((a-U-margin)/48);i<=floor((c-U+margin)/48);i++){
    let id=i+128*j,p=grid.get(id)
    if(!p)grid.set(id,p=[])
    p.push(item)
   }
 }
 function wall(X,V,w,d,a=0){
  const b={x:X,z:V,w:w/2,d:d/2,a}
  const dx=abs(cos(a))*b.w+abs(sin(a))*b.d,dz=abs(cos(a))*b.d+abs(sin(a))*b.w
  insert(solids,b,X-dx,V-dz,X+dx,V+dz,18)
 }
 function barriers(solve,X=x,V=z){
  const nearby=solids.get(cell(X,V))
  if(nearby)for(let b of nearby)solve(b,false)
 }
 const unit=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz);return [dx/l,dz/l]}
 function ribbon(name,raw,width,style='access'){
  const points=[],path=[],bends=[],dirt=style==='rally',track=style==='gp'||dirt
  let total=0
  function add(u,v,bend){
   const X=U+u,V=Z+v,pre=points.at(-1)
   if(pre){
    const [x,z]=pre,l=hypot(X-x,V-z)
    if(l<.01)return
    const A=(X-x)/l,B=(V-z)/l
    const p={x,z,A,B,l,s:total,bend,width,dirt,style}
    insert(sections,p,min(x,X),min(z,V),max(x,X),max(z,V),width+5)
    total+=l;path.push(p)
   }
   points.push([X,V])
  }
  for(let i=0;i<raw.length;i++){
   const [u,v,r]=raw[i]
   if(!r){add(u,v);continue}
   const [a,b]=unit(raw[i-1],raw[i]),[c,d]=unit(raw[i],raw[i+1])
   const sweep=Math.atan2(a*d-b*c,a*c+b*d),radius=Math.sign(sweep)*r
   const tangent=radius*Math.tan(sweep/2)
   const u0=u-tangent*a,v0=v-tangent*b
   add(u0,v0)
   const bend={s:total,r,dir:-Math.sign(sweep),sweep,n:bends.length+1}
   // Limit both chord length and angular step to keep smooth, connected
   // outside edges through the tight switchbacks.
   const n=ceil(abs(sweep)*max(r/10,8))
   for(let j=1;j<=n;j++){
    const h=sweep*j/n,f=radius*sin(h),g=radius*(1-cos(h))
    add(u0+f*a-g*b,v0+f*b+g*a,bend)
   }
   bend.end=total;bends.push(bend)
  }
  function normal(a,b){
   const k=1+a.A*b.A+a.B*b.B
   return [(a.B+b.B)/k,-(a.A+b.A)/k]
  }
  for(let i=0;i<path.length;i++){
   const p=path[i],pre=path[i-1]||(track?path.at(-1):p),next=path[i+1]||(track?path[0]:p)
   p.left=normal(pre,p);p.right=normal(p,next)
   const n=ceil(p.l/38)
   for(let j=0;j<n;j++){
    const section=(t,norm)=>[p.x+p.A*p.l*t,p.z+p.B*p.l*t,...norm]
    const a=section(j/n,j?[p.B,-p.A]:p.left),b=section((j+1)/n,j===n-1?p.right:[p.B,-p.A])
    verges.push({a,b,w:width,style,bend:p.bend,s:p.s+p.l*j/n,l:p.l/n})
   }
  }
  const course={name,points,width,dirt,style,path,total,bends}
  roads.push(course)
  if(track){
   const count=3*ceil(total/(dirt?132:183))
   Object.assign(course,{park:true,id:roads.length-1,turns:bends.length,sectorLengths:[total/3,total/3,total/3],
    spawn:[points[0][0]-29,points[0][1],PI/2],gates:Array.from({length:count},(_,i)=>total*(i+1)/count)})
   course.gates[count-1]=total
   // Narrow the 120 Hz track-limit query to the handful of segments
   // between the previous and current gate, including a small overlap.
   let a=0,b=0
   course.timing=[0,...course.gates].map(d=>point(course,d))
   course.spans=course.gates.map((d,j)=>{
    const prev=course.gates[j-1]||0
    while(a+1<path.length&&path[a].s+path[a].l<prev-8)a++
    while(b+1<path.length&&path[b+1].s<=d+8)b++
    return [a,b]
   })
  }
  return course
 }
 const courses=[ribbon('Aurelia Grand Prix',gp,8.1,'gp'),ribbon('Red Bluff Rally',rally,6.25,'rally')]
 // Split the spine, both pit lanes and the paddock at every intersection.
 // Portal vertices must match their counterparts in the neighboring regions.
 ribbon('Highland Link',[[6390,-2560],[6390,-1990],[6390,-1440],[6390,-800]],6)
 for(let v of [-2560,-1440])ribbon('Motor Park West',[[6150,v],[6390,v]],6)
 ribbon('Paddock Avenue',[[6390,-1990],[6840,-1990],[6960,-1990],[7250,-1990],[7420,-1990]],6)
 ribbon('Grand Prix Pit Lane',[[6770,-1790],[6820,-1823,44],[6840,-1823],[7130,-1823],[7420,-1823],[7500,-1823,75],[7640,-1790]],5.6,'pit')
 ribbon('Rally Service Lane',[[6770,-2190],[6820,-2157,44],[6840,-2157],[7090,-2157],[7420,-2157],[7440,-2157,51],[7500,-2190]],5.6,'pit')
 for(let u of [6840,7420])ribbon('Team Access',[[u,-2157],[u,-2072],[u,-1990],[u,-1909],[u,-1823]],5.2)
 for(let v of [-2072,-1909])ribbon('Parking',[[6840,v],[6960,v],[7105,v],[7250,v],[7420,v]],5)
 for(let u of [6960,7250])ribbon('Public Access',[[u,-2072],[u,-1990],[u,-1909]],5)
 const pads=[[7130,-1826,543,28],[7130,-2154,543,28],[7125,-1909,554,45],[7125,-2072,554,45],[7130,-1872,546,24]]
 function poi(name,u,v,type='Racing'){destinations.push({name,x:U+u,z:Z+v,type})}
 poi(courses[0].name,7130,-1790);poi(courses[1].name,7090,-2190)
 poi('Aurelia Paddock',7105,-1909,'Parking')
 poi('Red Bluff Service Park',7090,-2157)
 function surface(X,V){
  if(!contains(X,V))return 0
  const list=sections.get(cell(X,V))
  let paved=false
  if(list)for(let p of list){
   const dx=X-p.x,dz=V-p.z,q=clamp(dx*p.A+dz*p.B,0,p.l)
   if((dx-p.A*q)**2+(dz-p.B*q)**2<=(p.width+.03)**2){
    if(p.dirt)return 2
    paved=true
   }
  }
  if(paved)return 1
  for(let i=0;i<pads.length;i++){
   const pad=pads[i]
   if(abs(X-U-pad[0])<pad[2]/2&&abs(V-Z-pad[1])<pad[3]/2)return 1
  }
  return 0
 }
 // Lap timing uses plane intersections instead of proximity triggers.
 // The launch apron is outside the timed distance. A signed crossing
 // starts the clock, each split and the finish use sub-tick interpolation.
 const times=new Map(),splitTimes=new Map()
 const keyFor=i=>'sundrive.aurelia.v1.'+i+'.'+(Dispatch.state.edition||Dispatch.state.car)
 function read(key){
  if(times.has(key))return times.get(key)
  let value=0
  try{value=Number(localStorage.getItem(key))}catch{}
  return Number.isFinite(value)&&value>0?value:0
 }
 const best=i=>read(keyFor(i))
 function readSplits(key){
  if(splitTimes.has(key))return splitTimes.get(key)
  try{
   const a=JSON.parse(localStorage.getItem(key+'.splits'))
   if(Array.isArray(a)&&a.length===3&&a.every(t=>Number.isFinite(t)&&t>0)&&abs(a[0]+a[1]+a[2]-read(key))<.001)return a
  }catch{}
  return null
 }
 function start(index=0,grid=false){
  if(Dispatch.busy||!Dispatch.onIsland)return flash('Finish your trip and visit Aurelia')
  const c=courses[index]
  if(!c)return
  closeRace();clearNav()
  if(grid)reset(...racePoint(c,-32,-2.35))
  else reset(...c.spawn)
  const key=keyFor(index)+(grid?'.race.'+raceDifficulty:'')
  const r={...c,c,key,mode:+!grid,kind:grid?'race':'trial',time:-3,bots:[],place:grid?4:1,gate:0,started:false,
   prevX:x,prevZ:z,traffic,best:read(key),benchmark:readSplits(key),sectors:[],off:0,penalty:0,flashEnd:0,split:'',missed:false}
  if(grid)for(let i=0;i<3;i++)entrant(r,-11-7*i,i%2?-2.35:2.35,[1,7,2][i])
  return stageRace(r)
 }
 function restart(){if(race?.c.park)return start(race.c.id,!race.mode)}
 function advance(r,dt){
  if(r.finished)return
  if(r.time<0){r.time=min(0,r.time+dt);return}
  if(r.started)r.time+=dt
  advanceField(r,dt)
  checkTiming(r,dt)
  if(!r.mode){
   const t=r.started?r.gates[r.gate]??r.total:0
   const [X,V,a]=r.timing[r.started?min(r.gate+1,r.timing.length-1):0]
   const d=t+(x-X)*sin(a)+(z-V)*cos(a)
   r.progress=clamp(d,r.started?r.gates[r.gate-1]||0:-32,t)
   racePlace(r,r.progress)
  }
 }
 function checkTiming(r,dt){
  const [X,V,a]=r.timing[r.started?r.gate+1:0],A=sin(a),B=cos(a)
  const before=(r.prevX-X)*A+(r.prevZ-V)*B,now=(x-X)*A+(z-V)*B
  const dx=x-r.prevX,dz=z-r.prevZ
  r.prevX=x;r.prevZ=z
  // An excursion onto escape roads costs time. Allow a moment on the
  // kerb without charging the same trip across the grass every tick.
  if(r.started){
   const [start,end]=r.spans[r.gate]
   let on=false
   for(let i=start;i<=end;i++){
    const p=r.path[i]
    const d=clamp((x-p.x)*p.A+(z-p.z)*p.B,0,p.l)
    if((x-p.x-d*p.A)**2+(z-p.z-d*p.B)**2<(r.width+1.1)**2){on=true;break}
   }
   if(on)r.off=0
   else{
    const old=r.off;r.off+=dt
    if(old<.55&&r.off>=.55){r.time+=2;r.penalty+=2;r.split='Track limits  +2 s';r.flashEnd=r.time+2.4}
   }
  }
  if(before>0||now<0||now===before)return
  const remain=now/(now-before)
  if(abs((x-X-remain*dx)*B-(z-V-remain*dz)*A)>r.width+1.1){r.missed=true;return}
  r.missed=false
  if(!r.started){r.started=true;r.time=dt*remain;return}
  const t=r.time-dt*remain
  r.gate++
  if(r.gate%(r.gates.length/3)===0){
   const split=t-(r.previous||0)
   r.previous=t;r.sectors.push(split)
   r.split='Sector '+r.sectors.length+'  '+formatRace(split);r.flashEnd=t+2.7
   if(r.benchmark){
    const delta=t-r.benchmark.slice(0,r.sectors.length).reduce((a,b)=>a+b,0)
    r.split+='  ·  '+(delta>=0?'+':'')+delta.toFixed(2)+' s'
   }
  }
  if(r.gate===r.gates.length){r.time=t;r.finished=true}
 }
 function display(r){
  const d=r.started?r.gates[r.gate]??r.total:0,[X,V,a]=racePoint(r,d)
  const range=hypot(x-X,z-V),bearing=Math.atan2(X-x,V-z)-yaw
  const distance=n=>km?round(n)+' m':round(n*3.28084)+' ft'
  let label=r.c.name
  if(r.time<0)label='Start in '+ceil(-r.time)+'  ·  '+label
  else if(!r.started)label='Go!  ·  Cross the line'
  else if(r.flashEnd>r.time)label=r.split
  else if(speed*cos(yaw-a)<-2.4)label='Wrong way'
  else{
   const next=r.bends.find(b=>b.end>d-range)
   if(next&&next.s-d+range<150)label='Turn '+next.n+(next.dir>0?' right':' left')+'  ·  '+(next.s-d+range<3?'Now':distance(next.s-d+range))
   else if(r.total-d+range<160)label='Finish straight'
  }
  const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(round(bearing*4/PI)%8+8)%8]
  const info=r.started?formatRace(r.time)+'   ·   '+min(r.gate+1,r.gates.length)+'/'+r.gates.length+'   '+arrow+' '+distance(range):
   (r.best?'Best  '+formatRace(r.best)+'   ·   ':'')+(km?(r.total/1000).toFixed(2)+' km':(r.total/Transit.mile).toFixed(2)+' mi')+'   ·   1 lap'
  return [label,r.mode?info:'P'+r.place+'/4  ·  '+info]
 }
 function results(r){
  const pb=read(r.key)
  r.record=!pb||r.time<pb
  if(r.record){
   times.set(r.key,r.time);splitTimes.set(r.key,r.sectors.slice())
   try{
    localStorage.setItem(r.key,String(r.time))
    localStorage.setItem(r.key+'.splits',JSON.stringify(r.sectors))
   }catch{}
  }
  eventNote((r.mode?'Lap  ':'P'+r.place+' / 4  ·  ')+formatRace(r.time)+(r.record?'  ·  New best':'  ·  Best '+formatRace(pb))+(r.penalty?'  ·  +'+r.penalty+' s included':''))
 }
 const white=0xfff8e5,red=0xe03627,gold=0xffb62d,coal=0x182733,teal=0x068483,steel=0x7d8687
 let atlas=0,clay=0,detail=0
 // The clay is generated in track space. Ruts weave gently across each
 // 12.5 m tile. Stones have a lit face and shadow, the shoulders are loose.
 function soil(b,n){
  const rnd=randomStream(5944),[silt,hollows,clumps,sand]=grainFields(n,1873,[4,13,62,141])
  noise(b,n,(u,v)=>{
   const f=u/n,t=tau*v/n,a=silt(u,v),h=hollows(u,v),g=clumps(u,v),s=sand(u,v)
   const d=f+.008*cos(t)+.006*sin(2*t)+.003*sin(5*t)
   const loose=clamp(7*abs(f-.5)-2.23+.36*(h-.5),0,1)
   let rut=0
   for(const k of [.17,.31,.44,.57,.68,.81]){
    const dx=abs(d-k+.007*sin(19*k+t*2))
    rut+=max(0,.034-dx)*650+max(0,.011-dx)*1650
   }
   const q=41*(a-.5)+36*(h-.5)+(g-.5)*45+(s-.5)*26+(rnd()-.5)*(49+38*loose)-rut-17*loose
   return [192+q,132+q*.87,85+q*.75]
  })
  for(let i=0;i<n*11;i++){
   const u=n*rnd(),v=n*rnd(),r=(.35+rnd()**3*2.5)*(abs(u-n/2)>.34*n?1.65:.77)*n/512
   b.fillStyle='#40241991';b.fillRect(u-.45*r,v+.38*r,1.65*r,r)
   b.fillStyle=i%3?'#e1bf8ca8':'#664332bf';b.fillRect(u,v,1.34*r,r*.84)
  }
 }
 function lettering(b,n){
  b.scale(n/512,n/512)
  const names=['AURELIA   GP','RED BLUFF   RALLY','PIT   LANE','SERVICE   PARK','GRAND   PRIX','RED   BLUFF',
   'PADDOCK','MOTOR   PARK','A U R E L I A','CIRCUIT    01','RALLY    02','SECTOR   1','PARKING','SECTOR   2','RACE   CONTROL','APEX   OIL']
  const palette=['#122935','#a62b1c','#007472','#181d25','#064a64','#ab3b1a','#123240','#152638','#047675','#152738','#cc4213','#2a5140','#216294','#212528','#121b25','#efd446']
  b.textAlign='center';b.textBaseline='middle'
  for(let i=0;i<16;i++){
   const u=i%2*256,v=(i>>1)*48,accent=i%2?'#f9c435':'#30e6c5'
   b.fillStyle=palette[i];b.fillRect(u,v,256,48)
   b.fillStyle=accent
   for(let k=0;k<3;k++){
    b.beginPath()
    b.moveTo(u+5+6*k,v+36);b.lineTo(u+12+6*k,v+12)
    b.lineTo(u+16+6*k,v+12);b.lineTo(u+9+6*k,v+36);b.fill()
   }
   b.fillStyle=i===15?'#8a1814':'#fff9ec';b.font='italic 900 32px Inter,Arial,sans-serif'
   b.fillText(names[i],u+139,v+25,210)
  }
  for(let i=0;i<16;i++){
   const u=i%8*64,v=384+(i>>3)*64
   b.fillStyle=i<3?'#ffffff':i<5?'#ffc42b':'#172736';b.fillRect(u,v,64,64)
   b.fillStyle=i<5?'#181922':'#fff4da';b.font='900 46px Inter,Arial,sans-serif'
   if(i===3||i===4){
    b.save();b.translate(u+32,v+32);b.scale(i===3?-1:1,1);b.beginPath()
    for(let p of [[-22,-25],[-1,-25],[23,0],[-1,25],[-22,25],[2,0]])b.lineTo(...p)
    b.fill();b.restore()
   }else b.fillText(i<3?String(150-50*i):String(i-4).padStart(2,'0'),u+32,v+34,54)
  }
 }
 function seating(b,n){
  b.scale(n/256,n/256)
  const R=randomStream(3020)
  // Four alternating paint panels, checkers, and rows of spectators.
  for(let i=0;i<4;i++){
   b.fillStyle=i%2?'#e33a30':'#f7f2e7';b.fillRect(i*64,0,64,64)
   for(let j=0;j<64;j+=5){
    b.fillStyle='#2f1d272e';b.fillRect(i*64+j,0,1.1,64)
    b.fillStyle='#ffffff42';b.fillRect(i*64+j+1.1,0,.95,64)
   }
  }
  for(let i=0;i<16;i++)for(let j=0;j<4;j++){
   b.fillStyle=(i+j)%2?'#151a20':'#fff9e8';b.fillRect(i*16,64+j*16,16,16)
  }
  b.fillStyle='#243544';b.fillRect(0,128,256,64)
  for(let i=0;i<3;i++){
   const v=129+20*i
   for(let j=0;j<31;j++){
    const u=2+8.15*j+R(),y=v+R()*4
    b.fillStyle='#107581';b.fillRect(u,y+7,7,9)
    if(R()<.12)continue
    b.fillStyle=['#894e34','#edb484','#aa6a48','#f9d9bb'][floor(R()*4)]
    b.fillRect(u+.6,y,4.4,5.4)
    b.fillStyle=R()<.7?'#271913':'#f04a25';b.fillRect(u+.4,y-.3,5,1.7)
    b.fillStyle=['#174f62','#f2ce41','#266a83','#ce321d','#91bdc8','#e0d5bb','#252330'][floor(R()*7)]
    b.fillRect(u-.7,y+4.9,7.5,7.1)
    b.fillStyle='#251f2d';b.fillRect(u-.3,y+12,3,4.7);b.fillRect(u+3.5,y+12,3,4.7)
   }
  }
  b.fillStyle='#14181c';b.fillRect(0,192,256,32)
  for(let i=0;i<9;i++)for(let j=0;j<4;j++){
   let u=256*i/9,v=193+j*7.5
   b.fillStyle='#24272b';b.fillRect(u+1,v,26,6.7)
   b.fillStyle='#4e5053';b.fillRect(u+3,v,11,1.5)
  }
  b.fillStyle='#d9dfde';b.fillRect(0,224,256,32)
  for(let j=0;j<8;j++){
   b.fillStyle=j%2?'#0b787a':'#fff9e8'
   b.fillRect(j*32,224,32,32)
   b.fillStyle='#22252b5e';b.fillRect(j*32,224,1,32)
   b.fillRect(j*32+1,250,31,6)
  }
 }
 function allocate(p,paint){
  const used=(E.surface(ti)-E.surface(1))/4+(4*images[ti].width**2-1)/3
  while(p>=8&&used+(4*(1<<p)**2-1)/3>32*1024*1024)p--
  return ti<255&&p>=8?texture(p,paint):0
 }
 function init(){
  if(!atlas)atlas=allocate(9,lettering)
  if(!clay)clay=allocate(9,soil)
  if(clay)images[clay].relief=[8,.88,.89,2]
  if(!detail)detail=allocate(8,seating)
  if(!ready){prepareTrack();preparePaddock();prepareTerrain();ready=true}
 }
 function patch(a,b,c,d,m,u,v,s,t,color=W){
  tri(a,b,c,color,m,u,v,s,v,s,t)
  tri(a,c,d,color,m,u,v,s,t,u,t)
 }
 function face(X,V,y,w,h,index,a=0){
  const u=index<16?index%2*256:(index%8)*64,v=index<16?(index>>1)*48:384+((index-16)>>3)*64
  const pt=(s,t)=>[X+s*w*.5*cos(a),H+y+t*h,V-s*w*.5*sin(a)]
  patch(pt(-1,1),pt(1,1),pt(1,0),pt(-1,0),atlas|solid,(u+2)/512,(v+2)/512,
   (u+(index<16?254:62))/512,(v+(index<16?46:62))/512)
 }
 function objects(r){
  // Ground-anchored direction markers illuminate the currently valid gate
  // and two ahead. Only the current pair can register a split.
  for(let j=r.started?r.gate:-1;j<min(r.gate+3,r.gates.length);j++){
   const [X,V,a]=racePoint(r,j<0?0:r.gates[j])
   if(abs(X-x)>280||abs(V-z)>280)continue
   const focus=j===(r.started?r.gate:-1),finish=j===r.gates.length-1||j<0
   const col=focus?0xffbf35:0x70c9bc
   orient(X,V,a,()=>{
    if(finish){
     for(let i=-2;i<=2;i++){
      const lit=r.time<0&&i+2<=floor(5*(3+r.time)/3)
      front(i*.74,H+5.31,-.89,.53,.53,lit?0xff2917:r.time<0?0x481813:0x4ef0ab,solid)
     }
    }
    for(let k of [-1,1]){
     const p=k*(r.width+.92)
     box(p,H+.08,0,.18,3.6,.16,coal)
     box(p,H+.93,0,.26,2.83,.21,col,solid)
     const tip=[p-k*.97,H+2.56,-.025]
     for(let t of [-1,1])line([p,H+2.56+t*.91,-.025],tip,.105,col,solid)
    }
   })
  }
 }
 // Map relief follows the same irregular escarpment outlines as the mesh.
 // Keep the small driving map local. Only the atlas needs a whole circuit.
 function map(b,scale,large){
  if(!large&&(x<U+5850||x>U+9550||z<Z-3560||z>Z-500))return
  b.save()
  b.fillStyle='#496d54';b.beginPath();b.moveTo(U+6150,Z-800)
  for(let p of coastPath)b.lineTo(U+p[0],Z+p[1])
  b.closePath();b.fill()
  b.fillStyle='#776343';b.beginPath()
  for(let p of coastPath){
   b.lineTo(U+p[0],Z+p[1])
   if(p[1]===divide)break
  }
  for(let i=basin.length-1;i>=0;i--)b.lineTo(U+basin[i][0],Z+basin[i][1])
  b.closePath();b.fill()
  if(scale>.034)for(const o of rocks){
   if(o.r<36||!large&&(abs(o.X-x)>235+o.r||abs(o.V-z)>235+o.r))continue
   const draw=(k,c)=>{
    b.beginPath()
    for(let i=0;i<o.points.length;i++){
     const pt=o.points[i].at(k)
     b.lineTo(pt[0],pt[2])
    }
    b.closePath();b.fillStyle=c;b.fill()
   }
   draw(0,o.dirt?'#886044':'#3c644c')
   if(o.r>58&&scale>.056)draw(-1,o.dirt?'#a3724b':'#53855b')
  }
  b.fillStyle='#788b8c'
  for(let [u,v,w,d] of pads)b.fillRect(U+u-w/2,Z+v-d/2,w,d)
  if(scale>.054){
   for(let [u,v,w,d] of [[7144,-1750,396,18],[7144,-1850,514,21],[7091,-2215,160,11],[7094,-2133,261,10]]){
    b.fillStyle='#243b43';b.fillRect(U+u-w/2,Z+v-d/2,w,d)
    b.fillStyle=v< -2010?'#d68c54':'#52af9b';b.fillRect(U+u-w/2,Z+v-d/2,w,d*.34)
   }
  }
  b.lineJoin=b.lineCap='round'
  for(let pass=0;pass<2;pass++)for(let r of roads){
   b.beginPath()
   let lift=true
   for(let i=0;i<r.path.length;i++){
    const p=r.path[i],pt=r.points[i+1]
    if(!large&&(x<min(p.x,pt[0])-255||x>max(p.x,pt[0])+255||
       z<min(p.z,pt[1])-255||z>max(p.z,pt[1])+255)){lift=true;continue}
    if(lift)b.moveTo(p.x,p.z)
    lift=false;b.lineTo(pt[0],pt[1])
   }
   b.strokeStyle=pass?r.park?r.dirt?'#ffb16c':'#e6ecef':'#a2afb0':'#23353b'
   b.lineWidth=max(2*r.width,(r.park?1.68:1.12)/scale)+(pass?0:max(2.5,1.04/scale))
   b.stroke()
  }
  if(scale>.08)for(let c of courses){
   const [a,d]=c.points[0],r=clamp(2.5/scale,2,18)
   for(let i=0;i<3;i++)for(let k=0;k<2;k++){
    b.fillStyle=(i+k)%2?'#16232e':'#fff7e6'
    b.fillRect(a+(i-1.5)*r,d+(k-1)*r,r,r)
   }
  }
  b.restore()
 }
 const vertex=(a,d,y)=>[a[0]+a[2]*d,H+y,a[1]+a[3]*d]
 function strip(p,lo,hi,h,color,m=0,pitch=9){
  const {a,b,l,s}=p
  patch(vertex(a,lo,h),vertex(a,hi,h),vertex(b,hi,h),vertex(b,lo,h),m,0,s/pitch,(hi-lo)/pitch,(s+l)/pitch,color)
 }
 function roadBase(p){
  const {w,style}=p
  if(style==='rally'){
   strip(p,-w,w,.037,clay?W:0xe48b58,(clay||rockTex)|256,2*w)
  }else if(style==='gp'){
   strip(p,-w,w,.039,0xe0e0e4,asphalt|road)
  }else strip(p,-w,w,style==='pit'?.028:.031,0xc3c4c6,asphalt|road)
 }
 // Trackside artwork. World-space structures are placed once, then
 // selected at stream build time. Their collision shapes are independent
 // of graphics quality, camera direction, and distance culling.
 const features=[],rocks=[],trees=[],soft=[]
 function feature(X,V,r,range,draw){features.push({X,V,r,range,draw})}
 function point(c,d,k=0){
  if(d<0)d+=c.total
  const p=c.path.find(p=>p.s+p.l>=d)||c.path.at(-1),s=d-p.s
  return [p.x+p.A*s+p.B*k,p.z+p.B*s-p.A*k,Math.atan2(p.A,p.B)]
 }
 function wallLine(a,b,w=.44){
  const u=b[0]-a[0],v=b[2]-a[2]
  wall((a[0]+b[0])*.5,(a[2]+b[2])*.5,w,hypot(u,v)+.04,Math.atan2(u,v))
 }
 function flag(X,V,h,c,large=false){
  const r=large?1.36:.94
  line([X,H,V],[X,H+h,V],.054,steel)
  for(let i=0;i<4;i++){
   const pt=(s,t)=>[X+s*r*.59,H+h-.12-r*(1.25*t+.12*sin(s*1.6)),V+r*(s*.18+.15*cos(s*2.1))]
   const tint=shadeColor(c,1-.19*sin(i*2.2))
   quad(pt(i,0),pt(i+1,0),pt(i+1,.46),pt(i,.46),tint)
   quad(pt(i,.46),pt(i+1,.46),pt(i+1,.57),pt(i,.57),white)
   quad(pt(i,.57),pt(i+1,.57),pt(i+1,1),pt(i,1),tint)
  }
 }
 function canopy(X,V,c,sz=1){
  const pt=(i,j,h,r=1)=>[X+sz*i*3*r,H+h*sz,V+sz*j*3*r]
  for(let k=0;k<4;k++){
   const i=k<2?1:-1,j=k===1||k===2?1:-1
   line(pt(i,j,0,.96),pt(i,j,3.08,.96),.058,white)
   quad(pt(i,j,3.15),pt(-j,i,3.15),pt(-j,i,2.79),pt(i,j,2.79),dark(c,.91))
   tri(pt(i,j,3.15),pt(-j,i,3.15),pt(0,0,4.71),dark(k%2?white:c,.95-.09*k))
  }
  box(X,H,V,3.85*sz,sz,1.67*sz,c)
  box(X,H+sz,V,4*sz,.08,1.82*sz,white)
 }
 function barrierFace(p,k,close){
  const {a,b,l,s,bend}=p,t=p.edge[k>0?1:0],v=p.edgeEnd[k>0?1:0]
  const pa=(h,d=0)=>vertex(a,k*(t+d),h),pb=(h,d=0)=>vertex(b,k*(v+d),h)
  if(!t||!v)return
  const covered=bend&&bend.dir!==k
  const color=covered?teal:0xc0bcb5
  if(covered&&detail)patch(pa(1.16),pb(1.16),pb(.02),pa(.02),detail,s/14,.882,(s+l)/14,.985)
  else quad(pa(1.16),pb(1.16),pb(.02),pa(.02),color)
  quad(pa(1.16),pb(1.16),pb(1.16,.47),pa(1.16,.47),white)
  quad(pa(1.16,.47),pb(1.16,.47),pb(.02,.47),pa(.02,.47),0xb5b6ad)
  if(!close)return
  if(covered&&bend.r<100){
   patch(pa(1,-.7),pb(1,-.7),pb(.025,-.7),pa(.025,-.7),detail,s/6,.758,(s+l)/6,.867)
   quad(pa(1,-.7),pb(1,-.7),pb(1),pa(1),coal)
  }
  if(!covered){
   const c=floor(s/54)%4
   quad(pa(.28,-.025),pb(.28,-.025),pb(.04,-.025),pa(.04,-.025),c%2?teal:0x314756)
   if(l>15){
    const X=(a[0]+b[0]+(a[2]*t+b[2]*v)*k)*.5,V=(a[1]+b[1]+(a[3]*t+b[3]*v)*k)*.5
    const angle=Math.atan2(b[0]-a[0],b[1]-a[1])+PI*.5*k
    face(X-.05*sin(angle),V-.05*cos(angle),.36,4.4,.73,[8,9,15,8][c],angle)
   }
  }
  // Raked catch fence at the grandstand and on the outside of turns.
  if(!covered&&!(a[1]===Z-1790&&k<0))return
  const n=ceil(l/5.4)
  for(let i=0;i<n;i++){
   const between=(h,offset)=>{
    const p=pa(h,offset),q=pb(h,offset),r=i/n
    return [p[0]+(q[0]-p[0])*r,p[1],p[2]+(q[2]-p[2])*r]
   }
   line(between(1.11,.21),between(3.42,.21),.051,steel)
   line(between(3.42,.21),between(3.83,-.41),.051,steel)
  }
  for(let h of [1.64,2.15,2.65,3.17,3.8]){
   const d=h>3.4?-.37:.21
   quad(pa(h,d),pb(h,d),pb(h+.028,d),pa(h+.028,d),steel)
  }
 }
 // A widening gravel trap buys extra space on the outside of each bend.
 function escapeWidth(c,d,k){
  let outer=0
  for(let b of c.bends)if(b.dir!==k){
   const t=max(b.s-d,d-b.end,0)
   if(t<62)outer=max(outer,1-t/62)
  }
  return 16+outer*15
 }
 // Timing gantries stand exactly over each intermediate sector line.
 // The GP bridges use triangulated beams. The rally has lighter banner
 // poles with a single tensioned canvas strip.
 function splitLine(c,i){
  const [X,V,a]=point(c,c.total*i/3),r=c.width+3.16,w=2*r,accent=c.dirt?red:teal
  for(let k of [-1,1])wall(X+k*r*cos(a),V-k*r*sin(a),.85,1.14,a)
  feature(X,V,r,590,near=>{
   orient(X,V,a,()=>{
    for(let k of [-1,1]){
     box(k*r,H+.04,0,.82,1.34,1.08,accent)
     box(k*r,H+1.37,0,.88,.13,1.14,white)
     if(c.dirt)line([k*r,H+1.44,0],[k*r,H+8.18,0],.087,steel)
     else{
      box(k*r,H+1.47,0,.48,6.41,.92,coal)
      line([k*r,H+4.11,0],[k*(r-2.31),H+6.7,0],.166,steel)
     }
    }
    if(c.dirt){
     quad([-r,H+7.61,0],[r,H+7.61,0],[r,H+6.14,0],[-r,H+6.14,0],red)
     for(let k of [-1,1])line([-r,H+6.88+.75*k,0],[r,H+6.88+.75*k,0],.05,coal)
    }else{
     box(0,H+6.12,0,w+.5,1.77,.97,coal)
     box(0,H+7.89,0,w+.87,.18,1.14,accent)
     if(near)for(let j=0;j<16;j++){
      const u=w*j/16-r
      line([u,H+6.89+(j%2?.65:-.65),-.54],[u+w/16,H+6.89+(j%2?-.65:.65),-.54],.08,steel)
     }
    }
    const front=c.dirt?-.09:-.69
    face(0,front,6.21,8.73,1.36,i===1?11:13)
    face(0,c.dirt?.09:.57,6.21,8.73,1.36,c.dirt?10:9,PI)
    for(let k of [-1,1])face(k*(r+4.53)/2,front,6.4,min(5.08,r-4.82),.94,c.dirt?5:8)
    if(!c.dirt)rect(0,0,2*c.width,.11,H+.061,white,striping|256)
   })
  })
 }
 // Vary the racing line through the approach, apex and exit. These
 // darkened aggregate bands use the road's UVs, so grains stay aligned.
 function wearLine(d){
  for(let b of courses[0].bends){
   if(d<b.s-131)break
   if(d>b.end+67)continue
   const t=(d-b.s)/(b.end-b.s)
   let lane=t<0?-2.25*clamp((d-b.s+131)/60,0,1):t>1?-1.63*(1-(d-b.end)/67):-2.05+6.18*sin(t*PI)
   let wear=t<0?clamp((d-b.s+131)/84,0,1):t>1?1-(d-b.end)/67:1
   return [b.dir*lane,wear]
  }
  return [0,0]
 }
 function worn(p){
  if(!p.wear)return
  const [left,right,g]=p.wear,{a,b,w,s,l}=p
  for(let k of [-1,1]){
   const u=left+k*.86,v=right+k*.86,r=.34
   const A=vertex(a,u-r,.042),B=vertex(a,u+r,.042),C=vertex(b,v+r,.042),D=vertex(b,v-r,.042)
   const color=dark(0xe0e0e4,1-.124*g),m=asphalt|road
   tri(A,B,C,color,m,(w+u-r)/9,s/9,(w+u+r)/9,s/9,(w+v+r)/9,(s+l)/9)
   tri(A,C,D,color,m,(w+u-r)/9,s/9,(w+v+r)/9,(s+l)/9,(w+v-r)/9,(s+l)/9)
  }
 }
 // Keep edge paint and lane markings outside crossroads. Stops face the
 // minor road and the parking rows have marked pedestrian crossings.
 function crossroads(){
  const junctions=new Map()
  function end(X,V,dx,dz,w){
   const id=X+','+V
   if(!junctions.has(id))junctions.set(id,{X,V,dirs:[]})
   junctions.get(id).dirs.push([dx,dz,w])
  }
  for(let r of roads)if(!r.park)for(let i=0;i<r.path.length;i++){
   const p=r.path[i],b=r.points[i+1]
   end(p.x,p.z,p.A,p.B,p.width);end(b[0],b[1],-p.A,-p.B,p.width)
  }
  for(let {X,V,dirs} of junctions.values()){
   if(dirs.length<2||dirs.some(([a,b])=>abs(a*b)>.001))continue
   const dx=dirs.find(([a])=>abs(a)<.1)?.[2],dz=dirs.find(([,b])=>abs(b)<.1)?.[2]
   if(!dx||!dz)continue
   feature(X,V,12,280,near=>{
    rect(X,V,dx*2,dz*2,H+.058,0xc3c4c6,asphalt|road,2*dx/9,2*dz/9)
    if(!near)return
    for(let [a,b,w] of dirs){
     const distance=a?dx:dz
     if(dirs.length===4?abs(b)<.1:dirs.some(([u,v])=>a*u+b*v<-.999))continue
     orient(X,V,Math.atan2(a,b),()=>{
      rect(-w*.5,distance+.84,w-.48,.46,H+.064,white,striping|256)
      if(dirs.length!==4)return
      for(let i=-4;i<=4;i++)rect(i*1.06,distance+3.66,.57,2.96,H+.065,white,striping|256)
     })
    }
   })
  }
 }
 function prepareTrack(){
  crossroads()
  for(let c of courses){splitLine(c,1);splitLine(c,2)}
  for(let p of verges){
   const {a,b,w,s,l,bend,style}=p
   if(style==='gp'){
    const u=(a[0]+b[0])*.5-U
    const [start,pre]=wearLine(s),[finish,post]=wearLine(s+l)
    if(pre+post>.2)p.wear=[start,finish,(pre+post)*.5]
    p.edge=[];p.edgeEnd=[]
    for(let k of [-1,1]){
     const gap=k>0&&a[1]===Z-1790&&(u<6860&&u>6700||u>7500&&u<7685)
     const lo=gap?0:escapeWidth(courses[0],s,k),hi=gap?0:escapeWidth(courses[0],s+l,k)
     p.edge.push(lo);p.edgeEnd.push(hi)
     if(lo)wallLine(vertex(a,k*(lo+.23),0),vertex(b,k*(hi+.23),0))
    }
   }
   if(style==='rally'&&bend&&bend.r<=62){
    // Stacked bales outside the most technical gravel corners.
    const k=-bend.dir
    const t=vertex(a,k*(w+6.9),0)
    wall(t[0],t[2],1.43,2.46,Math.atan2(b[0]-a[0],b[1]-a[1]))
   }
  }
  for(let c of courses)for(let bend of c.bends){
   const {s,end,dir,r,n}=bend
   const prev=c.bends[n-2]
   if(!c.dirt)for(let i=0;i<3;i++){
    const d=s-150+50*i
    if(prev&&d<prev.end+12)continue
    const [X,V,a]=point(c,d,-dir*(c.width+2.86))
    feature(X,V,2,360,()=>{
     orient(X,V,a,()=>{
      for(let k of [-1,1])line([k*.54,H,0],[k*.54,H+1.93,0],.052,steel)
      box(0,H+.78,0,1.77,1.51,.096,coal)
      face(0,-.052,.81,1.70,1.45,i+16)
     })
    })
   }
   const count=c.dirt?max(2,round((end-s)/23)):1
   for(let j=0;j<count;j++){
    const d=c.dirt?s+(end-s)*(j+.18)/count:s+(end-s)*.44
    const [X,V,t]=point(c,d,-dir*(c.width+(c.dirt?4:11)))
    const a=t-dir*.44
    feature(X,V,2,310,()=>{
     line([X,H,V],[X,H+2.3,V],.063,coal)
     face(X,V,.96,1.49,1.46,dir<0?19:20,a)
    })
   }
   if(!c.dirt||r<65){
    const [X,V]=point(c,s,dir*(c.width+(c.dirt?4.64:5.16)))
    feature(X,V,4,260,()=>flag(X,V,5.68,c.dirt?red:teal))
   }
  }
 }
 function roadDetail(p,close){
  const {style,w,a,b,s,l,bend}=p
  if(style==='gp'){
   if(close)worn(p)
   for(let k of [-1,1]){
    const end=p.edgeEnd[k>0?1:0],start=p.edge[k>0?1:0]
    if(start&&end){
     const d=k*(w+.74)
     if(max(start,end)>16.01){
      quad(vertex(a,d,.004),vertex(b,d,.004),vertex(b,k*end,.004),vertex(a,k*start,.004),0xe8d0ad,beachSand,l/7,2.15)
     }
     barrierFace(p,k,close)
    }
    if(bend){
     const outer=bend.dir!==k
     strip(p,k*w,k*(w+(outer?3.46:2.35)),.031,outer?0x198278:0x2b745e,striping|256)
     const r=w+1.16
     patch(vertex(a,k*w,.053),vertex(b,k*w,.053),vertex(b,k*r,.098),vertex(a,k*r,.098),
      detail|256,s/7,.009,(s+l)/7,.238)
     quad(vertex(a,k*r,.098),vertex(b,k*r,.098),vertex(b,k*(r+.09),.032),vertex(a,k*(r+.09),.032),0xa6988d)
    }
    strip(p,k*(w-.23),k*w,.055,white,striping|256,3.5)
   }
  }else if(style==='pit'){
   for(let k of [-1,1])strip(p,k*(w-.17),k*w,.041,gold,striping|256,4)
  }else if(style==='access'){
   const pt=(t,k)=>[a[0]+t*(b[0]-a[0])+k*a[2],H+.052,a[1]+t*(b[1]-a[1])+k*a[3]]
   const highway=abs(a[0]-U-6390)<.02&&abs(b[0]-U-6390)<.02,portal=max(a[0],b[0])<=U+6390.02
   for(let k of [-1,1]){
    const line=highway?.58:portal?.28:.47
    strip(p,k*(w-line+.084),k*(w-line-.084),.051,white,striping|256)
    if(highway||portal){
     const offset=highway?.167:.118,half=highway?.073:.051
     strip(p,k*(offset-half),k*(offset+half),.052,gold,striping|256)
    }
   }
   if(highway||portal)return
   const n=ceil(l/11)
   for(let j=0;j<n;j++){
    const lo=(j+.36)/n,hi=(j+.68)/n
    quad(pt(lo,-.09),pt(lo,.09),pt(hi,.09),pt(hi,-.09),gold,256)
   }
  }else{
   // Irregular loose gravel fringe, flexible stage tape and reflective
   // stakes. Leave the openings to the service road clear of furniture.
   for(let k of [-1,1]){
    const nearPit=k<0&&a[1]===Z-2190&&a[0]-U<7520&&a[0]-U>6710
    if(nearPit)continue
    const pa=(h,d=0)=>vertex(a,k*(w+3+d),h),pb=(h,d=0)=>vertex(b,k*(w+3+d),h)
    if(bend||l<25){
     quad(pa(.77),pb(.77),pb(.69),pa(.69),floor(s/17)%2?white:0xf35b25,solid)
     line(pa(0),pa(1.04),.043,0xb09965)
     if(bend&&bend.dir!==k&&bend.r<=62){
      const [X,,V]=pa(0,3.9)
      orient(X,V,Math.atan2(b[0]-a[0],b[1]-a[1]),()=>{
       box(0,H,0,1.43,1.07,2.46,0xd4a45f,fieldTex,2,2)
       for(let q of [-1,1])box(0,H,q*.66,1.46,1.09,.061,white)
      })
     }
    }else{
     for(let i=0;i<2;i++){
      const t=vertex(i?b:a,k*(w+1.76),0),X=t[0],V=t[2]
      line([X,H,V],[X,H+.94,V],.06,white)
      line([X,H+.7,V],[X,H+.86,V],.074,k>0?red:coal,solid)
     }
    }
    if(!close)continue
    const n=ceil(l/2.8)
    for(let i=0;i<n;i++){
     const t=sin(s*1.85+i)*.59
     const dx=a[0]+(b[0]-a[0])*(i+.42)/n,dz=a[1]+(b[1]-a[1])*(i+.42)/n
     const u=dx+k*a[2]*(w+t*2),v=dz+k*a[3]*(w+t*2)
     const r=.13+t*.18
     tri([u-r,H+.041,v-r],[u+r*1.54,H+.043,v],[u,H+.045+r*.55,v+r],t>0?0xb17242:0x996849)
    }
   }
  }
 }
 // Paddock architecture, spectator seating and grid furniture.
 function gantry(c,near){
  const [X,V]=c.points[0],h=c.width+3.58,color=c.dirt?red:teal
  orient(X,V,PI/2,()=>{
   for(let k of [-1,1]){
    box(h*k,H,0,.81,7.9,1.51,coal)
    box(h*k,H+.2,0,1.28,2,1.8,color)
    box(h*k,H+2.24,0,1.3,.22,1.84,white)
    line([h*k,H+4.66,0],[(h-2.2)*k,H+6.64,0],.21,color)
   }
   box(0,H+6.12,0,2*h+1.2,2.52,1.56,coal)
   box(0,H+8.64,0,2*h+1.48,.12,1.78,color)
   box(0,H+6.1,0,2*h+1.4,.14,1.71,gold)
   box(0,H+5.14,-.26,4.47,1.03,1.13,0x10161c)
   for(let i=-2;i<=2;i++)front(i*.74,H+5.31,-.834,.53,.53,0x492522)
   for(let k of [-1,1]){
    face(0,k*.789,6.25,13.84,2.37,c.id,k>0?PI:0)
    for(let j of [-1,1]){
     const pt=(t,b)=>[j*(6.92+t*(h-6.44)),H+6.25+b*2.29,k*.793]
     patch(pt(0,1),pt(1,1),pt(1,0),pt(0,0),detail|solid,0,.254,(h-6.44)/9.16,.497)
    }
   }
   patch([-c.width,H+.073,-.6],[c.width,H+.073,-.6],[c.width,H+.073,.6],[-c.width,H+.073,.6],
    detail|256,0,.258,c.width*2/4.8,.49)
   if(!near)return
   for(let k of [-1,1]){
    rect(0,k*.72,c.width*2,.18,H+.069,white,striping|256)
    for(let i=0;i<13;i++){
     const d=-7-i*6.25-(k<0?3.1:0),lane=k*c.width*.45
     if(c.dirt&&i>1)continue
     rect(lane,d,3.27,.15,H+.064,white,striping|256)
     for(let s of [-1,1])rect(lane+1.56*s,d-.68,.15,1.25,H+.064,white,striping|256)
    }
   }
  })
 }
 function grandstand(X,V,temporary,close){
  const step=temporary?32:44,h=temporary?7.1:11.4,depth=temporary?11:18
  const edge=-depth/2
  orient(X,V,temporary?PI:0,()=>{
   const back=depth/2,shade=temporary?red:teal
   box(0,H,0,step,.96,depth,0x6a6d6c)
   box(0,H+.93,back-2.48,step,h-.93,4.96,temporary?0x7e7975:0x495964,glass[2],2,1)
   for(let k of [-1,1])tri([step*k/2,H+.91,edge],[step*k/2,H+h,back-2.04],[step*k/2,H+.91,back-2.04],0xc5b7a1)
   const row=(u,t)=>[u,H+1+t*(h-1),edge+t*(depth-2.04)]
   for(let j=0;j<3;j++){
    const t=step/3,u=-step/2+j*t+.7,v=u+t-1.43
    for(let i=0;i<4;i++){
     const a=i/4,b=a+.25
     patch(row(u,a),row(v,a),row(v,b),row(u,b),detail,0,.743,1,.504)
    }
    if(!close)continue
    for(let i=0;i<17;i++){
     const a=i/17,b=a+1/17
     quad(row(v,a),row(v+1.44,a),row(v+1.44,b),row(v,b),i%2?white:0xb1aca2)
    }
    line(row(v+.08,.02),row(v+.08,.98),.087,steel)
   }
   if(!temporary){
    // Large cantilevered roofs rise toward the straight.
    const roof=(u,d)=>[u,H+h+4.44-.114*d,d]
    quad(roof(-step/2,back),roof(step/2,back),roof(step/2,edge-4.04),roof(-step/2,edge-4.04),0xf0e8da)
    box(0,H+h+5.12,edge-4,step,.93,.32,shade)
    for(let q of [-1,1]){
     const u=q*step*.412
     line([u,H,back-.67],[u,H+h+7.36,back-.67],.24,coal)
     line([u,H+h+7.29,back-.66],roof(u,edge-3.66),.056,steel)
     line([u,H+h-3.48,back-1.53],roof(u,-4.05),.15,steel)
     line(roof(u,back),roof(u,edge-3.9),.22,coal)
     if(close)flag(u,back-.71,h+10.17,q<0?gold:shade)
    }
    if(close){
     for(let j=-2;j<=2;j++){
      const u=j*8
      box(u,H+h+4.76,edge-3.65,2.24,.43,.47,steel)
      front(u,H+h+4.8,edge-3.9,1.98,.29,white,solid)
     }
    }
   }else{
    for(let k of [-1,1])flag(k*step*.47,back,12.35,k>0?red:gold)
   }
   box(0,H+.75,edge-.28,step,.64,.26,shade)
   if(close){
    for(let q of [-1,1])face(q*8,edge-.424,.81,4.46,.56,temporary?1:8)
    for(let t of [1.55,1.97])line([-step/2,H+t,edge],[step/2,H+t,edge],.042,steel)
    for(let i=-10;i<=10;i++)line([i*step/20,H+.91,edge],[i*step/20,H+1.98,edge],.041,steel)
   }
  })
 }
 function garage(X,V,j,close){
  const color=[teal,0x174d62,red,0x26353f][j%4]
  box(X,H,V,43.71,5.54,20,0xacb7b4)
  box(X,H+5.5,V-.52,43.87,3.87,19.1,0x485868,glass[4],2,1)
  box(X,H+9.36,V,44,.38,21,white)
  box(X,H+5.12,V+9.54,44,.94,4.47,color)
  box(X,H+6.06,V+9.84,44,.12,4.74,white)
  for(let i=-2;i<=2;i++){
   const u=X+8.51*i,q=V+10.07
   front(u,H,q,7.89,4.81,coal)
   front(u,H+.18,q+.036,7.39,4.44,0xddd9cf,rollup)
   if(!close)continue
   face(u+2.98,q+.085,3.16,1.15,1.15,j+21,PI)
   rect(u,q+7.01,7.1,8.48,H+.052,0xabb0b5,paving|256)
   for(let k of [-1,1])rect(u+k*3.56,q+7.01,.13,8.48,H+.064,white,256)
   for(let k of [-1,1])box(u+k*3.93,H,q+.23,.26,4.88,.38,color)
  }
  if(close){
   face(X,V+11.79,5.17,8.49,.84,j%3===0?8:j%3===1?0:15,PI)
   line([X-21.79,H+6.96,V+11.44],[X+21.79,H+6.96,V+11.44],.052,coal)
   for(let k=-8;k<=8;k++)line([X+k*2.7,H+6.96,V+11.43],[X+k*2.7,H+6.09,V+11.43],.041,steel)
   for(let k=-1;k<=1;k++){
    box(X+k*12,H+9.76,V,4.24,1.18,3.46,0x7d8481,vent)
    box(X+k*12,H+10.9,V,4.45,.09,3.82,0xd5d1c6)
   }
   flag(X+17.32,V+5.15,14.33,j%2?gold:teal)
  }
 }
 function tower(X,V,near){
  box(X,H,V,21.14,13.12,19.75,coal,glass[4],1.6,1.7)
  for(let j=0;j<3;j++){
   const y=H+13.11+4.26*j,w=23.8+j*2.58
   box(X,y,V,w,.36,20+1.73*j,white)
   box(X,y+.38,V,w-1.39,3.9,19.31+1.73*j,0x547276,glass[3],1,.68)
   if(near)for(let s of [-1,1])box(X+s*(w*.5-1.04),y,V,.51,4.16,19.57+1.73*j,teal)
  }
  box(X,H+25.8,V,31.5,.81,25.26,teal)
  box(X,H+26.61,V,29.86,1.06,24.41,coal)
  face(X,V+12.24,26.62,9,1.04,14,PI)
  box(X,H+27.61,V,6,11.3,6,coal)
  for(let t=0;t<4;t++){
   const a=t*PI/2
   for(let j=0;j<4;j++)face(X-sin(a)*3.03,V-cos(a)*3.03,28+j*2.72,2.52,2.41,24-j,a)
  }
  flag(X,V,44.76,gold,true)
 }
 const paddockCars=[]
 function parkVisitor(X,V,k,a){
  // Use an existing traffic mesh and its actual footprint in each occupied
  // bay. Keep only the resident low-detail body for this static row.
  const ids=['nine11','m2','r34','mx5','grsupra','gtr','mustang','camaro']
  const model=fleet.find(m=>m.id===ids[k%ids.length])
  if(!model)return
  const donor={...model,fine:null,size:0}
  const car={x:X,z:V,a,donor,bodyColor:carColors[k%carColors.length]}
  paddockCars.push(car)
  wall(X,V,2*model.spec.width,2*model.spec.len,a)
 }
 function visitors(limit){
  const order=paddockCars.filter(b=>(x-b.x)**2+(z-b.z)**2<123**2)
  order.sort((a,b)=>streetDistance(a)-streetDistance(b))
  for(let car of order){
   const first=E.size()
   const m=car.donor,p=m.ranges[1],r=rollingRims[m.rim][2]
   if(first+p[2]+256*p[3]+4*(r[1]-r[0])>limit)break
   showTraffic(car,16,true)
   E.pose(first,0,H+.034,0,0,1)
  }
 }
 function parking(X,V,close){
  for(let t of [-1,1]){
   const v=V+t*10.64
   for(let i=-7;i<=7;i++){
    const u=X+i*3.4
    rect(u,v,.12,5.91,H+.049,white,striping|256)
   }
   if(!close)continue
   line([X,H,V+t*15.67],[X,H+7.27,V+t*15.67],.079,steel)
   face(X,V+t*15.66,4.73,5.24,.88,12,t>0?0:PI)
  }
 }
 function transporter(X,V,index,near){
  const color=[teal,red,0x2a364e,0x2c6a86][index%4]
  const whiteCab=index%2===0
  orient(X,V,0,()=>{
   box(0,H+.52,0,15.74,.43,2.31,coal)
   box(-1.84,H+.94,0,12.14,3.13,2.58,white)
   box(-1.84,H+.95,0,12.17,.42,2.62,color)
   box(-1.84,H+3.81,0,12.17,.2,2.62,color)
   box(6.16,H+.94,0,3.31,1.13,2.5,whiteCab?white:color)
   box(6.04,H+1.94,0,3.21,1.44,2.39,coal)
   box(6,H+3.36,0,3.37,.29,2.58,whiteCab?white:color)
   for(let k of [-1,1]){
    face(-1.84,k*1.303,1.73,9.81,1.82,[0,15,8,14][index%4],k<0?0:PI)
    for(let s of [-6.6,-5.28,4.23,6.78]){
     if(!near){box(s,H,k*1.04,1.08,1.02,.36,coal);continue}
     rod([s,H+.554,k*.84],[s,H+.554,k*1.27],.55,.55,0x1b1f27,9)
     for(let j=0;j<9;j++){
      const at=(a,r)=>[s+sin(a)*r,H+.554+cos(a)*r,k*1.271]
      tri(at(0,0),at(tau*j/9,.55),at(tau*(j+1)/9,.55),0x21242b)
      const hub=(i,r)=>[s+sin(tau*i/9)*r,H+.554+cos(tau*i/9)*r,k*1.284]
      tri(hub(0,0),hub(j,.32),hub(j+1,.32),steel)
     }
    }
    box(6.25,H+1.83,k*1.22,.13,1.56,.09,color)
    box(7.72,H+2.33,k*1.39,.26,.44,.19,coal)
    box(7.87,H+.83,k*.88,.11,.23,.52,white,solid)
    box(-7.93,H+1.21,k*1.01,.11,.16,.39,red)
   }
  })
 }
 const staff=[]
 function officials(limit){
  if(typeof walkers!=='undefined'&&!walkers)return
  for(let [u,v,a,k] of staff){
   if(abs(U+u-x)>55||abs(Z+v-z)>55)continue
   const [i,j]=customers[4+(k%2)]
   if(E.size()+j-i+140>limit)break
   const first=E.size()
   E.instance(i,j,0,0,0,1)
   E.pose(first,0,-.218,0,0,1)
   const coat=k%2?0xf46221:0xfeb916
   rod([0,.92,.02],[0,1.27,.04],.17,.22,coat,8)
   rod([0,1.03,.02],[0,1.08,.025],.192,.2,white,8)
   oval(0,1.614,.075,.131,.083,.151,coat,7,3)
   box(0,1.58,.16,.259,.029,.21,coat)
   box(0,1.16,.421,.294,.24,.046,coal)
   E.pose(first,U+u,H,Z+v,sin(a),cos(a))
  }
 }
 // A compact silhouette keeps the paddock visible from aircraft when
 // the local stream has switched to its distant terrain budget.
 function aerialPaddock(){
  for(let j=-4;j<=4;j++){
   const X=U+7144+j*44,V=Z-1750
   box(X,H,V,43.9,11.48,17.96,0x33566a)
   quad([X-22,H+14.72,V+9],[X+22,H+14.72,V+9],[X+22,H+17.21,V-13],[X-22,H+17.21,V-13],j%2?white:0xd2d3cf)
  }
  box(U+7143,H,Z-1850,525,9.71,20,0x909396)
  box(U+7165,H+9.7,Z-1850,28,16.3,22,0x37606a)
  box(U+7165,H+26,Z-1850,6,12,6,coal)
  box(U+7091,H,Z-2215,159,6.9,11,0x973832)
  for(let j=0;j<19;j++)box(U+6970+j*14,H,Z-2133,9,5.25,9,[gold,white,red,teal,coal][j%5])
  for(let c of courses){
   const [X,V]=c.points[0]
   box(X,H+6.12,V,1.56,2.52,2*c.width+8.3,c.dirt?red:teal)
   for(let k of [-1,1])box(X,H,V+k*(c.width+3.58),1.41,6.14,.81,c.dirt?red:teal)
  }
 }
 function preparePaddock(){
  for(let j=0;j<13;j++){
   const X=U+6905+j*38,V=Z-1872
   feature(X,V,10,319,near=>transporter(X,V,j,near&&abs(x-X)<76&&abs(z-V)<76))
   wall(X,V,15.86,2.6)
  }
  for(let i=0;i<7;i++){
   staff.push([7010+43*i,-1807.65,-.42,i],[6984+42*i,-2138.4,PI+.46,i+1])
  }
  for(let c of courses){
   const [X,V]=c.points[0]
   feature(X,V,62,850,near=>gantry(c,near))
   for(let k of [-1,1])wall(X,V+k*(c.width+3.58),1.8,1.28)
  }
  for(let j=-4;j<=4;j++){
   const X=U+7144+j*44,V=Z-1750
   feature(X,V,26,830,near=>grandstand(X,V,false,near));wall(X,V,44,18)
  }
  for(let j=-2;j<=2;j++){
   const X=U+7091+j*32,V=Z-2215
   feature(X,V,18,430,near=>grandstand(X,V,true,near));wall(X,V,32,11)
  }
  for(let i=0;i<11;i++){
   const X=U+6904+i*44+(i>5?39:0),V=Z-1850
   feature(X,V,24,605,near=>garage(X,V,i,near));wall(X,V,43.7,20)
  }
  const X=U+7165,V=Z-1850
  feature(X,V,20,1120,near=>tower(X,V,near));wall(X,V,21.14,19.75)
  for(let j=0;j<19;j++){
   const X=U+6970+j*14,V=Z-2133
   const c=[gold,white,red,teal,coal][j%5]
   feature(X,V,6,375,near=>{
    canopy(X,V,c,1.57)
    if(near){
     flag(X+5,V-3.42,7.85,c)
     face(X,V-4.76,4.41,4.74,.48,j%2?3:10)
     for(let q of [-1,1])box(X+q*3.21,H,V-1.94,1.41,.93,1.46,coal)
    }
   })
   wall(X,V,9.39,9.39)
  }
  for(let j=0;j<14;j++){
   const X=U+6990+j*16,V=Z-2176
   feature(X,V,4,380,()=>flag(X,V,7.42,[red,white,gold][j%3],true))
   wall(X,V,.17,.17)
  }
  for(let j=0;j<11;j++){
   const X=U+6890+47*j,V=Z-1809.3
   feature(X,V,6,370,()=>{
    box(X,H,V,6.74,1.21,2.21,coal)
    box(X,H+2.83,V,7.14,.16,2.62,[red,teal,gold][j%3])
    for(let k of [-1,1])box(X+3.13*k,H,V,.11,2.9,.12,steel)
    face(X,V+1.14,.24,5.28,.87,8,PI)
   })
   wall(X,V,6.74,2.21)
  }
  for(let v of [-1909,-2072])for(let u of [6890,7006,7062,7118,7174,7360]){
   const X=U+u,V=Z+v
   feature(X,V,31,330,near=>parking(X,V,near))
   for(let t of [-1,1]){
    const k=abs(floor(7*u-3*v)+t*37),i=k%14-7
    parkVisitor(X+i*3.4+1.7,V+t*10.64,k,t>0?PI:0)
   }
  }
  for(let j=0;j<2;j++){
   const X=U+6680,V=Z-1990
   const a=j?PI:0
   feature(X,V,19,490,()=>{
    const u=X+j*13
    for(let k of [-1,1])box(u,H,V+k*8.45,.84,7.61,.93,coal)
    box(u,H+6.28,V,1.09,1.67,17.97,teal)
    face(u+(j?.56:-.56),V,6.31,15,1.58,7,PI/2+a)
   })
   for(let k of [-1,1])wall(X+j*13,V+k*8.45,.84,.93)
  }
  for(let u of [6425,6520,6610,6750,6830])for(let k of [-1,1]){
   const X=U+u,V=Z-1990+k*11.7
   feature(X,V,4,290,()=>flag(X,V,7.89,k<0?red:teal,true))
  }
  // Two-sided wayfinding at the west and central T junctions.
  for(let [u,v,a,i,left] of [
   [6401,-1440,PI/2,7,false],[6401,-2560,PI/2,7,true],
   [6378,-1982,PI,7,true],[6378,-1998,0,7,false],
   [6853,-1977,PI/2,4,true],[6853,-2003,PI/2,5,false],
   [6853,-1838,0,2,false],[6853,-2141,PI,3,true],
   [6948,-1976,PI/2,12,true],[6948,-2004,PI/2,12,false],
   [7440,-1990,PI/2,4,true],[7440,-1990,PI/2,5,false]
  ]){
   const X=U+u,V=Z+v
   const h=u===7440&&left?3.45:1.94
   feature(X,V,4.6,293,()=>{
    orient(X,V,a,()=>{
     for(let k of [-1,1])line([k*2.81,H,0],[k*2.81,H+h+.8,0],.095,steel)
     box(0,H+h,0,8.26,1.49,.13,coal)
     face(0,-.075,h+.08,5.47,1.29,i)
     face(left?-3.38:3.38,-.08,h+.08,1.25,1.29,left?19:20)
    })
   })
   wall(X,V,8.26,.15,a)
  }
 }
 // Stone outcrops follow a common footprint for every level of detail.
 // Register their silhouette walls once. Keep grade changes off the road
 // surface so that rally, grass and paved wheel contacts all share y = H.
 function mesa(X,V,r,h,dirt,seed){
  const R=randomStream(seed),n=r>50?10:r>9?7:5
  const base=R()*tau,points=[],rings=dirt&&r>9?[0,.31,.39,.81,.89,1]:[0,.58,1]
  for(let i=0;i<n;i++){
   const a=base+tau*i/n,s=r*(.76+R()*.24),u=cos(a)*s,v=sin(a)*s
   const crown=.73+R()*.27
   points.push(rings.map(t=>{
    const k=1-(dirt?.50:.81)*t+(t>0&&t<1?(R()-.5)*.14:0)
    return [X+u*k+.16*r*t*t,H-.07+t*h*crown,V+v*k-.06*r*t]
   }))
  }
  for(let i=0;i<n;i++)wallLine(points[i][0],points[(i+1)%n][0],.63)
  const col=dirt?[0xd4875b,0xb36746,0xc67d51,0xebae7c][seed%4]:[0x75904b,0x6c8e53,0x85a456,0x889251][seed%4]
  rocks.push({X,V,r,h,col,dirt,points})
 }
 function drawRock(o,near){
  const {X,V,h,r,points,dirt,col}=o
  const top=[X+r*.12,H+h*.93,V-.052*r]
  const levels=points[0].length,n=points.length
  for(let i=0;i<n;i++){
   const a=points[i],b=points[(i+1)%n]
   const light=.82+.15*(a[0][1]+a[0][2]-V-H+.07-(a[0][0]-X))/r
   const u=hypot(a[0][0]-b[0][0],a[0][2]-b[0][2])/10
   const skin=dirt||h/r>.62?rockTex:fieldTex
   const step=near?1:levels-1
   for(let j=0;j<levels-1;j+=step){
    const gain=levels===6?[.99,1.23,.94,.73,1.06][j]:1
    const p=a[j],q=b[j],c=b[j+step],d=a[j+step]
    const m=shadeColor(col,light*gain)
    tri(p,q,c,m,skin,0,p[1]/9,u,q[1]/9,u,c[1]/9)
    tri(p,c,d,m,skin,0,p[1]/9,u,c[1]/9,0,d[1]/9)
   }
   tri(a.at(-1),b.at(-1),top,col,fieldTex,0,0,u,0,.5,r*.035)
  }
 }
 function sapling(X,V,h,k){
  trees.push({X,V,h,k})
  if(h>5)wall(X,V,.47,.47)
 }
 function shrub(X,V,r){
  soft.push({X,V,r})
 }
 function distantTree(X,V,h,k){
  const a=X*4.7+V*.67
  const tint=[0x628447,0x37644b,0x869246,0xa9a453][k]
  line([X,H,V],[X,H+h*.55,V],.017*h,0x4b392e)
  // Offset leafy sprays form a full crown, including when viewed from above.
  for(let j=0;j<7;j++){
   const q=a+j*2.4,r=h*(.31-j*.014),A=sin(q),B=cos(q)
   const pt=(u,t)=>[X+r*(u*A+t*B*.54),H+h*(.34+j*.072)+r*(t+.11*u),V+r*(u*B-t*A*.54)]
   quad(pt(-1,.98),pt(1,.98),pt(1,-.91),pt(-1,-.91),shadeColor(tint,.79+.084*j),sprays[j%2?0:2]|cut)
  }
 }
 function drawShrub({X,V,r}){
  for(let i=0;i<3;i++){
   const a=X+i*2.03,u=r*cos(a),v=r*sin(a)
   const color=V<Z-2000?0xb6a75f:0x839647
   quad([X-u,H+r*.85,V-v],[X+u,H+r,V+v],[X+u,H,V+v],[X-u,H,V-v],color,sprays[2]|cut)
  }
 }
 function prepareTerrain(){
  const R=randomStream(938105)
  // Compute once in a coarse spatial index even if a flight first sees the
  // area several kilometres away. No road testing inside a rendering pass.
  const candidates=new Map()
  for(let {path} of roads)for(let p of path){
   const q=p.x+p.l*p.A,t=p.z+p.l*p.B
   insert(candidates,p,min(p.x,q),min(p.z,t),max(p.x,q),max(p.z,t),208)
  }
  function clearance(X,V,green=false){
   const u=X-U,v=V-Z
   let room=min(u-6152,-802-v,rimClearance(u,v))
   if(u>6420&&u<7520&&v> -2250&&v< -1704)return -1
   const list=candidates.get(cell(X,V))
   if(list)for(let p of list){
    const dx=X-p.x,dz=V-p.z,t=clamp(dx*p.A+dz*p.B,0,p.l)
    const m=p.style==='gp'?green?34:37:p.dirt?green?16:19:green?11:14
    room=min(room,sqrt((dx-p.A*t)**2+(dz-p.B*t)**2)-m)
    if(room<1)return room
   }
   return room
  }
  for(let i=0;i<540;i++){
   const X=U+6166+3070*R(),V=Z-3240+2425*R(),dirt=V<Z-2010
   let r=min(166,clearance(X,V))
   if(r<24)continue
   for(let o of rocks)r=min(r,hypot(o.X-X,o.V-V)-o.r*.58)
   if(r<31)continue
   r*=.78+R()*.21
   const h=r*(dirt?.32+R()*.58:.17+R()*.38)
   mesa(X,V,r,h,dirt,9121+i)
  }
  // Lower ledges, scrub and copses around the driving corridor.
  for(let c of courses){
   for(let d=0;d<c.total;d+=16+R()*14){
    const k=R()<.5?-1:1
    const [X,V]=point(c,d,k*((c.dirt?24:48)+R()*44))
    const r=min(28,clearance(X,V))
    if(r>4&&c.dirt&&R()>.28)mesa(X,V,r*.83,r*(.34+R()*.71),true,731+floor(d))
    for(let i=0;i<4;i++){
     const [u,v]=point(c,d+R()*23,k*((c.dirt?17:36)+R()*64))
     if(clearance(u,v,true)<.4)continue
     if(c.dirt&&R()<.63)shrub(u,v,1.24+R()*2.49)
     else sapling(u,v,6.2+R()*13,floor(R()*(c.dirt?4:3)))
    }
    if(c.dirt){
     const [u,v]=point(c,d,(-k)*(9.56+R()*3.61))
     if(abs(v-Z+2190)>25||u>U+7550)shrub(u,v,.43+.86*R())
    }
   }
  }
  for(let i=0;i<220;i++){
   const X=U+6168+510*R(),V=Z-3120+2230*R()
   if(clearance(X,V,true)>7)sapling(X,V,7+10*R(),floor(3*R()))
  }
  for(let v of [-1944,-2036])for(let u=6480;u<7400;u+=21){
   if([6840,6960,7250].every(t=>abs(u-t)>14))sapling(U+u,Z+v,8.68+3.72*R(),floor(R()*3))
  }
  // Close the island rim with a continuous visible steel rail.
  for(let j=1;j<coastPath.length;j++){
   const [u,v]=coastPath[j-1],[X,V]=coastPath[j]
   const at=(t,h)=>[U+u+t*(X-u),H+h,Z+v+t*(V-v)]
   wallLine(at(0,0),at(1,0),.52)
   const n=ceil(hypot(X-u,V-v)/4.9)
   feature(U+(X+u)/2,Z+(V+v)/2,34,545,near=>{
    quad(at(0,.41),at(0,.96),at(1,.96),at(1,.41),0x969f9f)
    if(near)for(let i=0;i<n;i++)line(at(i/n,0),at(i/n,1.09),.069,steel)
   })
  }
 }
 function landscape(plane,budget,limit){
  const near=budget>14000,range=near?budget<41000?430:635:0
  const camera=(o,r=0)=>max(abs(o.X-x),abs(o.V-z))-r
  const heights=[]
  for(let o of rocks){
   const d=camera(o,o.r)
   if(d<(near?range:0)+o.h*(near?12:26)||plane&&o.h>28)heights.push([d/(o.h+18),d,o])
  }
  heights.sort((a,b)=>a[0]-b[0])
  const rockLimit=near?min(limit,E.size()+budget*.21):limit
  for(let [,d,o] of heights){
   const count=o.points.length*(d<range*.58?2*o.points[0].length-1:3)
   if(E.size()+count>rockLimit)continue
   const detail=d<range*.58
   emit(o,detail?'near':'far',()=>drawRock(o,detail))
  }
  if(!near)return
  const plants=[]
  for(let o of trees){
   const d=(x-o.X)**2+(z-o.V)**2
   if(d<range*range)plants.push([d,o])
  }
  plants.sort((a,b)=>a[0]-b[0])
  // Keep enough triangles for a far canopy behind each detailed tree.
  let spent=0
  for(let [d,{X,V,h,k}] of plants){
   if(E.size()+18>limit)break
   if(d<235**2&&spent<budget*.34){
    const t=V*.431+X*1.53,item=specimens[k][floor(abs(X+V))%3],close=d<44**2
    const a=close?item.start:item.farStart,b=close?item.end:item.farEnd
    if(E.size()+b-a+min(plants.length,370)*18<limit){
     const first=E.size()
     E.instance(a,b,0,0,h*sin(t),h*cos(t))
     E.pose(first,X,H,V,0,1)
     spent+=b-a
     continue
    }
   }
   distantTree(X,V,h,k)
  }
  for(let o of soft)if(camera(o)<min(range,275)&&E.size()+6<=limit)drawShrub(o)
 }
 // The foreshore runs from the town breakwater along the southern bays
 // then turns north to the highland cliff. Two monotone stretches let us
 // tile the land without triangles bridging a cove or filling the sea.
 function shoreline(points,axis,seed){
  const R=randomStream(seed),out=[points[0]]
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],u=b[0]-a[0],v=b[1]-a[1]
   const n=ceil(hypot(u,v)/64)
   for(let k=1;k<n;k++){
    const p=[a[0]+u*k/n,a[1]+v*k/n]
    p[1-axis]+=(R()-.5)*17
    out.push(p)
   }
   out.push(b)
  }
  return out
 }
 const turn=8620,divide=-1940
 const southRim=shoreline([[6150,-3260],[6230,-3244],[6320,-3195],[6415,-3245],[6500,-3210],
  [6620,-3170],[6740,-3200],[6840,-3254],[6940,-3230],[7010,-3180],[7140,-3140],[7230,-3070],
  [7300,-3135],[7420,-3210],[7610,-3254],[7690,-3218],[7800,-3250],[7950,-3213],[8020,-3150],
  [8045,-3060],[8160,-3010],[8260,-2950],[8350,-2998],[8450,-3175],[8550,-3220],[turn,-3260]],0,1594)
 const eastRim=shoreline([[turn,-3260],[8750,-3244],[8880,-3213],[9040,-3184],[9130,-3131],
  [9170,-3040],[9241,-2950],[9190,-2840],[9160,-2690],[9090,-2645],[9025,-2590],[9070,-2490],
  [9140,-2400],[9215,-2290],[9160,-2220],[9030,-2120],[8980,-2060],[8840,-1990],[8820,divide],
  [8880,-1880],[8795,-1800],[9020,-1700],[9140,-1620],[9235,-1510],[9180,-1410],[9140,-1330],
  [9160,-1250],[9040,-1140],[8930,-1050],[8900,-960],[8970,-890],[9145,-865],[9250,-800]],1,3190)
 const coastPath=southRim.concat(eastRim.slice(1))
 const basin=[[6150,-2930],[6310,-2700],[6520,-2090],[6740,-2010],[6870,-2071],
   [7360,-2040],[7590,-2080],[7860,-1850],[8280,-2020],[turn,divide]]
 function border(points,axis,d){
  let i=0,j=points.length-1
  while(i+1<j){
   const k=(i+j)>>1
   if(points[k][axis]>d)j=k
   else i=k
  }
  const a=points[i],b=points[j],t=(d-a[axis])/(b[axis]-a[axis])
  return a[1-axis]+t*(b[1-axis]-a[1-axis])
 }
 function contains(X,V){
  const u=X-U,v=V-Z
  if(u<6149.99999||u>9250.00001||v< -3260||v> -800)return false
  return u<=turn?v>-2940||v>=border(southRim,0,u)-.00001:u<=border(eastRim,1,v)+.00001
 }
 function rimClearance(u,v){
  if(!contains(U+u,Z+v))return -1
  let room=Infinity
  for(let i=1;i<coastPath.length;i++){
   const [a,b]=coastPath[i-1],[c,d]=coastPath[i],p=c-a,q=d-b
   const t=clamp(((u-a)*p+(v-b)*q)/(p*p+q*q),0,1)
   room=min(room,(u-a-p*t)**2+(v-b-q*t)**2)
  }
  return sqrt(room)-2
 }
 function ground(){
  function land(a,b,c,d,dry){
   const pt=p=>[U+p[0],H-.018,Z+p[1]]
   const uv=p=>[(p[0]+p[1]*.13)/14,(p[1]-.13*p[0])/14]
   const tint=dry?0xb9a570:0x85ae69
   if(a[0]!==b[0]||a[1]!==b[1])tri(pt(a),pt(b),pt(c),tint,fieldTex,...uv(a),...uv(b),...uv(c))
   tri(pt(a),pt(c),pt(d),tint,fieldTex,...uv(a),...uv(c),...uv(d))
  }
  for(let i=1;i<southRim.length;i++){
   const a=southRim[i-1],b=southRim[i]
   const c=[b[0],border(basin,0,b[0])],d=[a[0],border(basin,0,a[0])]
   land(a,b,c,d,true)
   land(d,c,[b[0],-800],[a[0],-800],false)
  }
  for(let i=1;i<eastRim.length;i++){
   const a=eastRim[i-1],b=eastRim[i]
   land([turn,a[1]],a,b,[turn,b[1]],b[1]<=divide)
  }
 }
 function coast(){
  let previous
  for(let j=0;j<coastPath.length;j++){
   const [u,v]=coastPath[j],rim=[U+u,H-.018,Z+v]
   const a=coastPath[max(0,j-1)],b=coastPath[min(j+1,coastPath.length-1)]
   const norm=unit(a,b),last=j===coastPath.length-1
   const dx=last?1:j?norm[1]:0,dz=last?0:j?-norm[0]:-1
   const seed=last?0:sin(j*5.628)
   const edge=j?11+6.4*seed:1.48
   const toe=j?16+5.8*seed+abs(seed)*9.5:1.48
   const knee=[U+u+dx*edge,H*(.43+.092*seed),Z+v+dz*edge]
   const sea=[U+u+dx*toe,-9,Z+v+dz*toe]
   if(previous){
    const [p,q,t]=previous,dirt=v< -1900
    quad(p,rim,knee,q,shadeColor(dirt?0xc08a63:0xb3aaa2,.91+.16*seed),rockTex,4.45,2.23)
    quad(q,knee,sea,t,shadeColor(dirt?0x92654e:0x9d9890,.83+.12*seed),rockTex,4.45,2.72)
   }
   previous=[rim,knee,sea]
  }
 }
 // Geometry is independent of weather and camera pose. Cache each rock
 // the first time a detail level is actually seen, and the common road
 // deck once. A build then copies native triangles into this frame's slot.
 function emit(item,key,draw){
  const data=item[key]
  if(data){
   const dest=E.appendDistrict(data.length/22)
   if(dest){new Float32Array(E.memory.buffer,dest,data.length).set(data);return}
  }
  const begin=E.size()
  draw()
  const end=E.size(),src=E.carStorage(begin,end)
  if(src)item[key]=new Float32Array(E.memory.buffer,src,(end-begin)*22).slice()
 }
 // Fragments of the headlands rise through the water in the larger coves.
 const stacks=[[6330,-3243,10,12],[7208,-3170,24,31],[7248,-3165,12,14],[8180,-3120,18,28],
  [8148,-3150,11,12],[9220,-3150,20,23],[9200,-3183,11,9],[9180,-2528,24,35],[9214,-2542,11,15],
  [9080,-1850,25,32],[9103,-1890,14,21],[9147,-1874,7,9],[9030,-957,22,18]]
 function seaStacks(){
  const R=randomStream(52023)
  for(let [u,v,r,h] of stacks){
   let cap=[U+u-r*.17,-6+h,Z+v],first,prior
   for(let i=0;i<=7;i++){
    const a=i*tau/7,s=r*(.64+R()*.34),A=s*cos(a),B=s*sin(a)
    const outer=[U+u+A,-8,Z+v+B],inner=[U+u+.69*A,-6+h*.62,Z+v+.69*B]
    const crown=[U+u+.43*A-r*.16,-6+h*(.84+R()*.15),Z+v+.43*B]
    const p=i===7?first:[outer,inner,crown]
    if(!i)first=p
    else{
     const tint=v<-1800?0xb27350:0xa69787,k=.89+.12*sin(a)
     quad(prior[0],p[0],p[1],prior[1],dark(tint,k*.76),rockTex,2,1.5)
     quad(prior[1],p[1],p[2],prior[2],shadeColor(tint,k*1.18),rockTex,1.3,.9)
     tri(prior[2],p[2],cap,tint,rockTex)
    }
    prior=p
   }
  }
 }
 function distantDetail(){
  // Individual trees would exceed the aerial budget. Stagger small
  // silhouettes at existing grove positions and retain the apex markings.
  for(let i=0;i<trees.length;i+=7){
   const {X,V,h,k}=trees[i],w=h*.39
   const tip=[X,H+h*1.11,V],c=[0x42643d,0x365834,0x50602f,0x845e2d][k]
   for(let j=0;j<3;j++){
    const at=t=>[X+w*sin(t*tau/3),H+.04,V+w*cos(t*tau/3)]
    tri(at(j),at(j+1),tip,shadeColor(c,.83+.13*j))
   }
  }
  for(let p of verges)if(p.style==='gp'&&p.bend){
   const k=p.bend.dir
   strip(p,p.w*k,(p.w+2.22)*k,.045,floor(p.s/10)%2?white:red,256)
  }
 }
 const base={}
 function network(){
  ground();coast()
  for(let [u,v,w,d] of pads)groundPatch(U+u,Z+v,w,d,H+.016,0xabb0b3,asphalt|road,8)
  for(let p of verges)roadBase(p)
 }
 let ready=false
 function build(plane,limit){
  const first=E.size(),budget=limit-first,near=budget>14000
  if(budget<2)return
  if(budget<420)return rect(U+7700,Z-2030,3100,2460,H-.025,0x82ab6e,fieldTex,280,265)
  const meshSize=4*(southRim.length-1)+2*(eastRim.length-1)-1+2*pads.length+2*verges.length+4*(coastPath.length-1)
  if(!ready||budget<meshSize)return ground()
  emit(base,'deck',network)
  if(budget>=6300)emit(base,'stacks',seaStacks)
  if(!near&&budget>=7300)emit(base,'aerial',distantDetail)
  const range=near?budget<41000?355:budget<66000?500:663:0
  const nearby=[]
  if(near)for(let p of verges){
   const d=max(abs(p.a[0]-x),abs(p.a[1]-z))
   if(d<range+44&&E.size()+2<=limit){
    if(p.style==='gp')strip(p,-p.w-1.5,p.w+1.5,.012,0x9a9893,asphalt|road)
    if(p.style==='rally')strip(p,-p.w-1.8,p.w+1.8,.007,0xe3ad75,rockTex|256,8)
   }
   if(d<range)nearby.push([d,p])
  }
  if(near){
   const far=plane?.alt>130
   const visible=[]
   for(let item of features){
    const d=max(abs(x-item.X),abs(z-item.V))-item.r
    if(d<item.range)visible.push([d,item])
   }
   visible.sort((a,b)=>a[0]-b[0]);nearby.sort((a,b)=>a[0]-b[0])
   const end=limit-budget*.29
   if(!plane)visitors(min(end-6200,E.size()+budget*.23))
   // Nearby physical obstacles take priority over long-distance detail.
   for(let [d,p] of nearby){
    if(E.size()+128>end)break
    roadDetail(p,!far&&d<range*.42)
   }
   for(let [d,item] of visible){
    if(E.size()+460>end)break
    item.draw(!far&&d<range*.5)
   }
   if(!plane)officials(end)
  }else if(E.size()+420<=limit)aerialPaddock()
  landscape(plane,budget,limit)
 }
 return {contains,surface,barriers,courses,roads,destinations,map,init,build,start,restart,advance,display,results,objects,best}
})()

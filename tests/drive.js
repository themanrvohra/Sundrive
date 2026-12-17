const fs=require('fs'),assert=require('assert')
const E=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('/tmp/sun.wasm'))).exports
const read=f=>fs.readFileSync('src/'+f+'.js','utf8')
const ground=read('world').replace(/function texture[\s\S]*?function noise/,'function texture(p,paint){let id=++ti;images[id]={};new Uint32Array(E.memory.buffer,E.allocTex(id,p),(1<<p)**2).fill(0xff988156);E.mip(id);return id}\nfunction noise')
let program=read('game').replace(/^await loadStage.*$/gm,'')
new Function("E","assert","fs",ground+read('geometry')+read('car')+read('impacts')+read('roadfleet')+read('footpaths')+read('actors')+read('events')+read('physics')+read('collection')+program.slice(program.indexOf('function onUpperRoad()'),program.indexOf('function paintScene()'))+read('gps').split('function pathMap')[0]+read('region')+read('approach')+read('districts')+read('frontier')+program.slice(program.indexOf('world();'),program.indexOf('let hardware'))+program.slice(program.indexOf('let x=2.57'),program.indexOf('function resize'))+program.slice(program.indexOf('function collision('),program.indexOf('function draw()'))+`
const $=()=>({});let low=false,ultra=false,ac=null;w=1280;f=720
console.log({worldEnd,dynamicStart,carRanges})
console.log('World',nodes.length,edges.length,edges.reduce((tot,e)=>tot+metric(...e),0),forest.length,ti)
for(let t=1027;t<6509;t++)assert(abs(E.ground(t+1)-E.ground(t))<.15,'height discontinuity '+t)
console.log('Island grade continuous')
assert(estates.length===6&&gateLights.length===84)
for(let s of [-1,1])for(let Z of pierStops)for(let u=1466;u<1595;u+=1){
 assert(paved(s*u,Z),'Unpaved pier at '+[s*u,Z])
 assert(!collision(s*u,Z,1.2),'Pier blocked at '+[s*u,Z])
}
for(let [X,Z] of [[942,765.5],[-1010,933.5],[1468.5,-1596]])assert(!collision(X,Z,1.2)&&paved(X,Z))
console.log('Estates, six pier approaches and travel points OK')
let seen=new Set([nodes[0]])
for(let n of seen)for(let a of n.next)seen.add(a)
console.log('Orphaned',nodes.length-seen.size)
assert(seen.size===nodes.length)
assert(paved(940,2094)&&!collision(940,2094,1.24))
assert(shallows(940,2017)&&!shallows(940,2094))
for(let Z=-2934;Z< -2821;Z++)assert(abs(E.ground(Z+1)-E.ground(Z))<.14)
for(let X=-1450;X<=1450;X+=2)assert(!collision(X,-2893,1.3),'closed beach at '+X)
for(let X of [-1176,-840,-504,-168,168,504,840,1176]){
 for(let Z=-2772;Z>=-2893;Z--)for(let lane of [-2.1,0,2.1])assert(!collision(X+lane,Z,1.36),'Beach road '+X+','+Z)
}
for(let X=433;X<1027;X+=1)for(let offset of [-8,0,8]){
 assert(paved(X,3964+offset)&&!collision(X,3964+offset,1.2),'Airstrip blocked at '+X)
}
for(let Z=3730;Z<=3900;Z++)assert(paved(719,Z)&&!collision(719,Z,1.18))
for(let v of [[168,-2849],[940,2099],[717,3900],[-2,-2771],[842,-1448],[0,6310],[-634,5290],[0,3444],[1210,2138],[-1090,2140],[-750,2570]]){
 destination=snap(...v);navigation(true);assert(routeLength>2000&&routeLength<7200)
 console.log('GPS test',v,routeLength)
}
destination=null
navigation(true,true)
assert(depots.some(d=>metric(destination,[d.x+5,d.z+5])<.1))
console.log('Route to service bay',destination.slice(),routeLength)
destination=null
let blocked=new Set()
for(let p of routes)for(let s=5;s<p.dist-3;s+=2){
 let [a,b]=roadSample(p,s)
 let {d}=closestRoad(a,b)
 assert(d<.02)
 for(let o of cells.get(cellID(floor(a/24),floor(b/24)))||[])if(abs(a-o.x)<o.w+p.half-.86&&abs(b-o.z)<o.d+p.half-.86)blocked.add(p.name+' '+[o.x,o.z,o.w,o.d].map(v=>round(v)).join('/'))
}
console.log('Obstructed:',[...blocked].slice(0,40))
assert(!blocked.size)
actors();furnish();vegetation(0,1);console.log('Dynamic tris',E.size()-dynamicStart)
let start=performance.now()
E.rewind(dynamicStart)
let checked=0
for(let lowMode of [0,1])for(let X of [339,-339,255,-255])for(let side of [-1,1]){
 let city=abs(X)===339
 let lo=city?-405:531,hi=city?151:916
 for(let q=lo;q<hi;q+=47){
  E.settings(1,0,lowMode,0,2,0,0,0,1,0,1,2.89,0)
  E.render(160,120,120,X,2.2,q,0,side,.14,.99,X,q+6*side,0,side,0xff9602,...carRanges[0],dynamicStart,1,0)
  for(let j=73;j<=114;j+=3)for(let i=68;i<93;i+=4){
   let mat=E.materialAt(i,j);assert(!(mat&2048)&&mat>=0,'pavement gap at '+[X,q,i,j,mat]);checked++
  }
 }
}
console.log('Road samples OK',checked)
start=performance.now();for(let i=0;i<5;i++){E.render(960,620,617,2.57,2.24,25+i,0,1,.142,.99,2.57,31+i,0,1,0xff9602,...carRanges[0],dynamicStart,0,0)}
console.log('time/frame',(performance.now()-start)/5)
destination=snap(170,650);navigation(true);console.log('GPS',route.map(p=>p.slice(0,2)),routeLength)
assert(route.some(p=>p[1]===168)&&route.some(p=>p[1]===516))
for(let b of movers)if(abs(b.x)<5)console.log('start',b.x,b.z)
traffic=false
function advance(seconds,k){keys=k;for(let i=0;i<seconds*120;i++)step(1/120)}
for(let wet of [false,true])for(let model=0;model<3;model++){
 clearDynamics();vehicle=model;rain=wet;speed=yaw=0;x=2.57;z=31
 advance(16,{w:true});console.log('drive',vehicle,rain,speed,z);assert(z>509)
 speed=25;let init=z;advance(4,{'s':true});assert(speed===0);advance(.12,{});advance(.61,{s:true});console.log('brake and reverse',z-init,speed);assert(speed<0)
 speed=10;x=0;z=65;advance(1.4,{a:true});console.log('turn',x,z,yaw,speed);assert(yaw<-.55)
 advance(3,{' ':true});assert(abs(speed)<.1)
}
let maxyaw=0,maxlat=0,maxcam=0,after=0
traffic=false
for(let wet of [false,true])for(let model=0;model<4;model++)for(let mph of [65,100,130]){
 clearDynamics();vehicle=model;rain=wet;speed=mph/2.237;steer=angle=yaw=0;x=-6;z=250
 advance(.32,{d:true});let a=yaw;assert(omega>.02)
 advance(.30,{});assert(omega===0&&lat===0)
 maxyaw=max(maxyaw,abs(omega));maxlat=max(maxlat,abs(lat));maxcam=max(maxcam,abs(angle-yaw));after=max(after,abs(yaw-a))
 advance(.7,{});assert(omega===0&&lat===0&&hitTimer===0)
}
console.log('24 release tests at 0.30s peak residual', {maxyaw,maxlat,maxcam,after})
vehicle=0;rain=false;clearDynamics();speed=25;angle=yaw=PI/2;steer=0;x=6.7;z=334
advance(.062,{});console.log('flat wall',speed,damage,omega,dents);assert(speed<0&&damage>.15&&dents.length===1)
clearDynamics();assert(damage===0&&dents.length===0)
speed=23;angle=yaw=.63;x=6.99;z=334;advance(.05,{})
console.log('angle wall',speed,damage,omega,dents);assert(damage>0&&abs(omega)>.1)
clearDynamics();traffic=true;let testCar={x:.61,z:340,a:0,ox:0,oz:0,oa:0,vx:0,vz:0,spin:0,stun:0,v:0};localTraffic=[testCar]
speed=24;angle=yaw=0;x=0;z=335;advance(.048,{})
console.log('traffic',speed,damage,testCar.vz,testCar.spin);assert(testCar.vz>4&&testCar.stun>0&&abs(testCar.spin)>.1)
clearDynamics();speed=0;angle=yaw=0;x=2.57;z=31
for(let i=0;i<3;i++){
 vehicle=i;actors();furnish();vegetation(0,1);particles(.01);console.log("geometry",E.size())
 E.settings(1,0,0,0,2,0,0,0,1,0,1,models[i].wb,i)
 let then=performance.now();for(let j=0;j<4;j++)E.capture(j,x,z,dynamicStart,E.size(),0)
 console.log('probe ms',(performance.now()-then)/4)
 let startTime=performance.now()
 for(let j=0;j<5;j++)E.render(960,540,520,1.2,2,25,.21,.98,.093,.99,x,z,0,1,paint,...carRanges[vehicle],dynamicStart,0,0)
 console.log('ms',(performance.now()-startTime)/5)
}
E.helm(0,1)
for(let i=4;i<models.length;i++){
 vehicle=i;loadVehicle(i);clearDynamics()
 E.settings(1,0,0,0,2,0,0,0,1,0,1,models[i].wb,models[i].cab??0)
 let range=carRanges[i],n=range[1]-range[0]
 let p=E.pack(...range,1,0);let data=new Float32Array(E.memory.buffer,p,n*30)
 assert(data.every(Number.isFinite),models[i].name+' mesh')
 assert(n>20000&&n<90000)
 console.log('model geometry',models[i].name,n)
 E.pack(...range,1,2);assert(E.batchSize()>6)
 E.render(336,190,200,x,2.5,z-7,0,1,.12,.99,x,z,0,1,paint,...range,dynamicStart,0,0)
}
for(let i=0;i<models.length;i++){
 upholstery=i%4+1;alloy=i%3+1;vehicle=i;loadVehicle(i)
 let range=carRanges[i]
 assert(range[0]===garageBase&&range[1]===dynamicStart)
 let p=E.pack(...range,1,0)
 assert(new Float32Array(E.memory.buffer,p,(range[1]-range[0])*30).every(Number.isFinite))
}
upholstery=alloy=0
for(let i=0;i<4;i++){loadVehicle(i);assert(carRanges[i][0]<garageBase)}
console.log('All custom cabins and factory meshes OK')
loadVehicle(0);vehicle=0;traffic=false
for(let [X,Z,A,t] of [[422.5,135,0,20],[2.6,994,0,22],[-639,2142.5,-PI/2,14]]){
 clearDynamics();x=X;z=Z;speed=30;angle=yaw=A;advance(t,{w:true});console.log('Drive corridor',x,z,damage);assert(!damage&&hypot(x-X,z-Z)>t*47)
}
x=2.57;z=31;yaw=angle=speed=0;clearDynamics()
for(let id=0;id<4;id++){
 E.pack(...carRanges[id],1,2);let sz=E.batchSize();assert(sz>=2&&sz<600)
 E.pack(...carRanges[id],1,0);assert(E.batchSize()===carRanges[id][1]-carRanges[id][0])
}
let peaks=0;for(let [tx,tz] of [[-126,42],[0,40],[253,836],[84,-86],[163,721],[0,305],[126,-210],[50,539]]){
 x=tx;z=tz;for(let a of [0,2,3.8]){
   actors(sin(a),cos(a));furnish();vegetation(sin(a),cos(a));peaks=max(peaks,E.size())
 }
}
console.log('Peak scene size',peaks,'of',2010000)
x=2.57;z=31;vehicle=0;rain=false;actors();furnish();vegetation(0,1)
let then=performance.now()
for(let i=0;i<4;i++)E.capture(i,x,z,dynamicStart,E.size(),0)
let orig=new Uint32Array(E.memory.buffer,E.environment(),192*192*4).slice()
for(let i=0;i<4;i++)E.capture(i,x,z+18,dynamicStart,E.size(),0)
let curr=new Uint32Array(E.memory.buffer,E.environment(),192*192*4)
let diff=0;for(let i=0;i<curr.length;i++)diff+=orig[i]!==curr[i]
console.log('Changed probe samples after moving',diff,'of',curr.length)
assert(diff>4000)
traffic=false;clearDynamics();x=2.57;z=232;angle=yaw=speed=0;vehicle=3;rain=false
// Slot 3 now defaults to a Lanzador. Load the Roadster's actual physics
// profile for its standing-start test, then restore the garage lineup.
const storedCar=models[vehicle]
models[vehicle]={...storedCar,...collection.find(c=>c.id==='roadster').spec}
assert(models[vehicle].coldGas&&models[vehicle].ev)
advance(.6,{w:true});console.log('Boost result',speed*2.237,'mph',launch);assert(abs(speed*2.237-60)<.001)
models[vehicle]=storedCar
for(let m=0;m<4;m++){
 vehicle=m;clearDynamics();x=-4;z=232;angle=yaw=0;speed=21
 advance(.32,{d:true,' ':true});advance(.22,{w:true,d:true})
 console.log('slide',m,lat,drift,yaw,x)
 assert(drift>.75&&lat< -2)
 advance(.7,{});console.log("slide end",x,lat,damage);assert(!damage&&!drift&&abs(lat)<.1)
}
assert(nodes.some(p=>p[0]===504&&p[1]===-588))
assert(nodes.some(p=>p[0]===336&&p[1]===1020))
ultra=true;rain=true;traffic=true
for(let [tx,tz] of [[2.57,31],[2.57,537],[0,896],[-452,-560]]){
 x=tx;z=tz;actors(0,1);furnish();let glEnd=E.size()
 E.settings(1,1,2,0,2,0,0,0,1,0,1,2.89,3)
 for(let j=0;j<4;j++)E.capture(j,x,z,dynamicStart,E.size(),1)
 let view=E.render(480,330,310,x,2,z-6,0,1,.1,.995,x,z,0,1,paint,...carRanges[3],dynamicStart,0,0,glEnd)
 let n=E.collect(tx,tz)
 let faces=[0,1,2,3].map(k=>E.faceElements(tx,tz,k))
 assert(faces.every(m=>m>0&&m<=n&&m%3===0)&&faces.reduce((a,b)=>a+b)<n*4)
 console.log('Probe triangles',n*4/3,'to',Math.round(faces.reduce((a,b)=>a+b)/3))
 let c=E.visibleCity(tx,tz,0,1,1,.2);assert(c>0&&c<worldEnd*3&&c%3===0);assert(E.size()<1730000)
 assert(n>0&&n<=worldEnd*3)
 console.log('Ultra at',x,z,E.size(),n/3)
}
superUltra=true;let previews=new Set()
for(let mode=0;mode<9;mode++){
 x=2.57;z=31;climate=mode;rain=climate===3||climate===4||climate===7;actors(0,1);furnish()
 let n=E.size();assert(n<1730000)
 E.atmosphere(renderClimate(),mode%3,0)
 E.settings(1,+rain,3,0,2,0,0,0,1,0,1,2.89,0)
 for(let j=0;j<4;j++)E.capture(j,x,z,dynamicStart,n,+rain)
 let p=E.render(560,350,345,x,2,z-6,0,1,.1,.995,x,z,0,1,paint,...carRanges[0],dynamicStart,0,0,n)
 let data=new Uint32Array(E.memory.buffer,p,560*350)
 previews.add(data.reduce((a,v)=>a+(v&255),0))
 console.log("Super Ultra scene",mode,n)
}
assert(previews.size===9)
traffic=true
assert(trafficShare(8)>trafficShare(12)&&trafficShare(12)>trafficShare(1))
climate=7;animateTraffic(1/30)
assert(movers.some(b=>b.offShift)&&localTraffic.every(b=>!b.offShift))
let sleeping=movers.find(b=>b.offShift),pos=sleeping.p
animateTraffic(.03);assert.strictEqual(pos,sleeping.p)
climate=1;rain=false;animateTraffic(.03);assert(!movers.some(b=>b.offShift))
for(let i=0;i<1200;i++){clock+=1/30;animateTraffic(1/30)}
console.log('movers',movers.filter(b=>b.v>0).length)
assert(movers.every(b=>b.rolls?.every(Number.isFinite)))
{
 const car={x:x+4,z:z+3,a:0,oa:0,ox:0,oz:0,color:2,limit:13}
 let previous=speed;speed=31
 rollTraffic(car,car.x,car.z-.338,0,1/30)
 assert(car.rolls.every(v=>abs(v-1)<.001))
 let before=car.rolls.slice()
 rollTraffic(car,car.x,car.z,0,1/30)
 assert.deepStrictEqual(before,car.rolls)
 function renderBot(){
  E.rewind(dynamicStart);showTraffic(car,0,false)
  let n=E.size()-dynamicStart,p=E.pack(dynamicStart,E.size(),0,0)
  let data=new Float32Array(E.memory.buffer,p,n*30).slice()
  assert(data.every(Number.isFinite))
  return data
 }
 const off=renderBot()
 rollTraffic(car,car.x,car.z-.12,0,1/30)
 const rolling=renderBot()
 assert(rolling.length===off.length&&rolling.some((v,i)=>v!==off[i]))
 car.a=.06;rollTraffic(car,car.x,car.z-.32,0,1/30)
 assert(trafficWheel(car,0)===0&&trafficWheel(car,3)>trafficWheel(car,2)&&trafficWheel(car,2)>0)
 assert(car.rolls[0]>car.rolls[1])
 for(let i=0;i<20;i++)rollTraffic(car,car.x,car.z-.21,car.a,1/30)
 assert(abs(trafficWheel(car,3))<.001)
 speed=previous
 console.log('Wheel rotation, stopped rims, and steering OK')
}

traffic=false;walkers=false
x=426;z=350;angle=yaw=0;vehicle=0;speed=0;E.rewind(dynamicStart)
E.settings(1,0,0,0,0,0,0,0,1,0,1,2.89,0);E.atmosphere(0,1,0)
function marineFrame(sea){
 E.planar(sea?380:0,sea?230:0,252,x,4.5,z,.8,.6,.236,.971,dynamicStart,dynamicStart)
 let ptr=E.render(380,230,252,x,4.5,z,.8,.6,.236,.971,x,z,0,1,paint,...carRanges[0],dynamicStart,1,0)
 return new Uint32Array(E.memory.buffer,ptr,380*230).slice()
}
let unlit=marineFrame(false),wave=marineFrame(true),changed=0
for(let j=0;j<wave.length;j++)if(wave[j]!==unlit[j])changed++
assert(changed>500)
console.log('Water reflection changed pixels',changed)
E.planar(0,0,0,0,0,0,0,1,0,1,0,0)
for(let Z of [1210,1313,1400,1488,1840,2020,2590,2990,3120,3270,3415,3530,3666,3740,3900,4020,4112,4320]){
 x=2.81;z=Z;let grade=(E.ground(z+1)-E.ground(z-1))*.5
 E.incline(grade,0,1);E.elevation(E.ground(z))
 let p=E.render(236,151,152,x,2.3+E.ground(z-6),z-6,0,1,.152-grade,Math.cos(.152-grade),x,z,0,1,paint,...carRanges[0],dynamicStart,1,0)
 for(let j=92;j<135;j+=3)for(let i=110;i<127;i+=4)assert(E.materialAt(i,j)&256,'rural road '+[z,i,j,E.materialAt(i,j)])
}
console.log('Rural hill road samples OK')
E.elevation(0);E.incline(0,0,1)
let buf=new Uint8Array(E.memory.buffer,E.beams(),384*384*4)
E.clearBeams(0,0);assert(buf.every(v=>v===0))
E.beam(0,0,0,1,1,1,1,2.4)
assert(buf[(201*384+193)*4+1]>10&&buf[(182*384+193)*4]>70&&buf[(192*384+192)*4+3]>70)
console.log('Vehicle light and contact field OK')
{
 let initial=yaw
 function sample(a,cloudy){
  yaw=a;E.clearBeams(x,z);carShade(cloudy)
  return (i,j)=>buf[((192+j)*384+192+i)*4+3]
 }
 let occ=sample(0,false)
 assert(occ(0,0)>135&&occ(5,6)<12&&occ(2,-8)>occ(2,8))
 let clear=occ(2,-8)
 assert(sample(0,true)(2,-8)<clear)
 occ=sample(PI/2,true)
 assert(occ(4,0)>occ(0,4))
 yaw=initial
 console.log('Car contact, rounded falloff, heading and sunlight OK')
}
traffic=false;vehicle=4
for(let d of depots){
 for(let sign of [-1,1]){
  x=d.x+sign*5;z=d.z-28;yaw=0;clearDynamics()
  speed=7.5;advance(4.75,{})
  assert(!damage&&abs(x-d.x-sign*5)<.01&&z>=d.z-3,'Garage '+d.x+' / '+[x,z,damage])
 }
}
console.log('Drive-through checks for all service bays OK')
console.log('Testing endless ring and save coordinates',E.propCount())
let baseline=E.propCount(),cityCars=movers
for(let mode of [1,2,3]){
 z=trailOrigin;x=2.55;startTrail(mode,0)
 assert(horizon.filter(Boolean).length===19)
 let sample=horizon[0].last
 assert(movers.length===24)
 traffic=true;let total=0
 for(let p of horizon)if(p){total+=p.last-p.first;assert(p.last-p.first<=STRIDE)}
 for(let i=0;i<=26;i++){
  let d=i*430
  z=trailOrigin+d-trailOffset;x=trailX(z)+2.55
  let height=E.ground(z),X=x
  refreshTrail();animateTraffic(.05)
  assert(abs(groundDelta(height,z))<.02&&abs(X-trailX(z)-2.55)<.01)
  assert(paved(x,z))
  assert(abs(z-trailOrigin+trailOffset-d)<.001)
  assert(horizon.filter(Boolean).length===19)
  assert(E.propCount()<65000)
 }
 function groundDelta(h,z){return h-E.ground(z)}
 console.log('Endless',mode,total,'triangles',E.propCount()-baseline,'props')
 startTrail(0);assert(movers===cityCars&&E.propCount()===baseline)
}
climate=8;x=2.5;rain=false
for(let [mode,Z,enabled] of [[0,0,true],[0,190,false],[0,536,false],[0,3490,false],[0,3990,false],[1,trailOrigin+39,true],[2,trailOrigin+39,false],[3,trailOrigin+39,false]]){
 endless=mode;z=Z;E.clearBeams(x,z);prepareLighting()
 assert.strictEqual(cityExposure()>0,enabled,'lighting mask '+mode+' '+Z)
 if(enabled)assert(lightingPixels.some((v,i)=>i%4!==3&&v>0))
 else{
  const baseline=lightingPixels.slice()
  climate=6;E.clearBeams(x,z);prepareLighting()
  assert(baseline.every((v,i)=>v===lightingPixels[i]),'Urban accent light outside downtown')
  climate=8
 }
 assert.strictEqual(renderClimate(),6)
}
endless=0;x=4;z=0;climate=0
function sampleShade(time){
 clock=time;E.clearBeams(x,z);E.rewind(dynamicStart)
 pedestrian({...people[0],h:false,X:0,Z:-time,s:1,w:20,rate:1,phase:28})
 return lightingPixels.filter((v,i)=>i%4===3)
}
let poseA=sampleShade(0),poseB=sampleShade(.25)
assert(poseA.some(v=>v>20)&&poseB.some(v=>v>20))
assert(poseA.some((v,i)=>v!==poseB[i]))
console.log('Night boundaries and walking shadows OK')
traffic=false;endless=0
for(let c of courses){
 let r=raceGrid(c),blocked=[]
 for(let d=0;d<r.total;d+=2)for(let lane of [-2.55,2.55]){
  let [X,Z,a]=racePoint(r,d,lane)
  for(let l of [-1.5,0,1.5])if(collision(X+sin(a)*l,Z+cos(a)*l,1))blocked.push([X,Z])
 }
 assert(!blocked.length)
 console.log(c.name,r.total,r.gates.length,'obstructions',blocked.length,blocked.slice(0,2))
 ;[x,z,yaw]=racePoint(r,0,-2.55)
 for(let j=0;j<120;j++)advanceRace(r,1/60)
 assert(r.bots[0].d===9&&r.gate===0)
 race=r;E.rewind(dynamicStart);raceObjects();assert(E.size()>dynamicStart,'Race gates should render independently of the rival mesh pass');race=null
 for(let j=0;j<60*(6+r.total/18)&&!r.finished;j++){
  ;[x,z,yaw]=racePoint(r,max(0,r.time)*18,-2.55)
  advanceRace(r,1/60)
 }
 assert(r.finished&&r.bots.every(b=>Number.isFinite(b.x)))
 for(let mode of [1,2,3]){
  let solo=raceGrid(c,mode)
  assert(!solo.bots.length)
  speed=29;drift=.51;lat=5;hitTimer=0
  ;[x,z,yaw]=racePoint(solo,0)
  for(let j=0;j<120;j++)advanceRace(solo,1/60)
  assert(!solo.points&&!solo.gate&&!solo.peak)
  for(let j=0;j<60*(6+solo.total/speed)&&!solo.finished;j++){
   ;[x,z,yaw]=racePoint(solo,max(0,solo.time)*speed,0)
   advanceRace(solo,1/60)
  }
  assert(solo.finished&&solo.gate===solo.gates.length&&solo.split>0&&solo.place===1)
  if(mode===2)assert(solo.points>1000&&solo.chain>0)
  if(mode===3)assert(abs(solo.peak-speed)<.01)
  console.log(c.name,challengeNames[mode],round(solo.time*100)/100,'s',round(solo.points),solo.peak)
 }
 console.log('finish',r.place,r.time,r.bots.map(b=>round(b.d)))
}
`)(E,assert,fs)

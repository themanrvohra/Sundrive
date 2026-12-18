// Exercise the same rain projection and wiper geometry as the playable build.
const fs=require('fs'),assert=require('assert')
const source=name=>fs.readFileSync('src/'+name+'.js','utf8')
function between(name,a,b){
 let text=source(name),i=text.indexOf(a),j=text.indexOf(b,i+1)
 assert(i>=0&&j>i)
 return text.slice(i,j)
}
const code=between('impacts','const wakeSamples','let rubberAnchor')+
 between('game','const droplets=','let lastPaint=')
new Function('assert',`
const {abs,sin,cos,max,min,floor,ceil,hypot,sqrt}=Math,tau=Math.PI*2,clamp=(n,a,b)=>min(b,max(a,n))
let seed=15,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let clock=1,rain=true,x=-3,z=-16,yaw=0,models=[{wb:2.8}],vehicle=0,hop=0,lat=0,omega=0,speed=20
let cam=0,climate=3,w=1280,h=720,f=780,low=false,hardware=false,rainDetail=1,downpour=1,bladePhase=0,wiperSetting=0
let indoor=false,interiorZone=()=>indoor,E={ground:()=>0,materialAt:()=>0}
let edition=null,orbit=0,tilt=0,localDriver={adjust:{x:0,y:0,z:0}},cracks=0,crackedGlass=()=>cracks++
let last,streaks=0,beadCount=0,measure=false,stack=0
let ctx=new Proxy({
 createRadialGradient:()=>({addColorStop(){}}),
 save(){stack++},restore(){stack--;assert(stack>=0)},
 moveTo(a,b){last=[a,b]},
 lineTo(a,b){
  if(!measure)return
  let len=hypot(a-last[0],b-last[1])
  assert(len>0&&len<=h*(climate===4?.013:.009)+1e-6)
  streaks++
 },
 drawImage(img,...args){assert(args.every(Number.isFinite));if(beads.includes(img))beadCount++}
},{get:(o,k)=>o[k]||(()=>{})})
let canvas={},document={createElement:()=>({getContext:()=>ctx})},$=()=>canvas
`+code+`
for(let i=0;i<41;i++){displaceWater(false);z+=.25;clock+=.0125}
buildWake()
const mask=(i,j)=>wakePixels[(192+j)*384+192+i]
assert(mask(-10,-54)>100&&mask(10,-54)>100&&mask(0,-54)===0)
let peak=mask(-10,-54)
clock+=.75;buildWake();assert(mask(-10,-54)<peak)
clock+=3;buildWake();assert(wakePixels.every(n=>!n))
for(climate of [3,4,7])for(speed of [-8,0,24,67,112])for(cam of [0,1,2,3])for(low of [true,false]){
 measure=true;streaks=0
 drawShower(x,2,z-7,0,1,0,1)
 assert(streaks>5)
 measure=false
 showRain(x,2,z-7,0,1,0,1)
 assert(stack===0)
}
cam=2;low=false;speed=0;climate=3
wiperSetting=3;beadCount=0;glassRain(.139,-.434,false)
let unwiped=beadCount
wiperSetting=2;bladePhase=2.71;beadCount=0;glassRain(.139,-.434,false)
assert(beadCount>0&&beadCount<unwiped)
edition={original:true}
for(orbit of [Math.PI,-Math.PI,Math.PI/2,-Math.PI/2]){
 beadCount=0
 showRain(x,2,z,0,1,0,1);windshieldCrack()
 assert(!beadCount&&!cracks&&stack===0)
}
orbit=.42;tilt=.09
ctx.save();const pane=windshield();ctx.restore()
assert(pane.project(0,0)[0]<w/2-300&&pane.project(0,0)[1]<h/2)
windshieldCrack();assert.equal(cracks,1)
indoor=true;beadCount=streaks=0;measure=true
showRain(x,2,z,0,1,0,1)
assert(!beadCount&&!streaks)
console.log('120 rain projections, wiper clearance, tunnel exclusion and wheel tracks passed')
`)(assert)

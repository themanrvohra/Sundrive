const fs=require('fs'),assert=require('assert')
const code=fs.readFileSync('src/physics.js','utf8')
new Function('assert',`
const {min,max,abs,sin,cos,sqrt}=Math,clamp=(x,l,h)=>min(h,max(l,x))
let z=242,x=0,yaw=0,angle=0,steer=0,speed=0,rain=false,keys={},drag=null,slide=0,orbit=0,tilt=0,bump=0
const interiorZone=(x,z)=>Math.abs(x)<10&&z>1420&&z<1804
function onHighway(){return false}function contacts(){}function repair(){}function rubber(){}
`+code+`
function start(mph){clearDynamics();x=yaw=angle=0;z=242;speed=mph/2.237}
function run(t,buttons){keys=buttons;for(let i=0;i<Math.round(t*120);i++)step(1/120)}
for(let j=-55;j<60;j++){
 let u=j*.137,v=-j*.27,w=filmAt(u,v)
 assert(w>=0&&w<=1&&abs(w-filmAt(u+64,v-64))<1e-10)
 assert(wetTraction(w,45,false,0)<wetTraction(w,5,false,0))
}
for(vehicle=0;vehicle<models.length;vehicle++){
 start(65);run(.45,{s:true,d:true})
 assert(dive<0&&roll>0&&abs(roll)<.11)
 run(1.6,{})
 assert(abs(roll)<.001&&abs(dive)<.006)
 clearDynamics();assert(rollRate===0&&pitchRate===0)
}
vehicle=0
start(65);run(6,{s:true});assert(speed===0&&stopTrace.done)
run(.12,{});run(.4,{s:true});assert(speed<0)
brakeHold=false
for(boostMode of [0,1])for(vehicle=0;vehicle<models.length;vehicle++){
 let previous=0
 for(climate of [0,3,4]){
 rain=climate>=3
 start(60);let duration=0
 while(speed>0&&duration<8){run(1/120,{s:true});duration+=1/120}
 let distance=z-242
 assert(distance>previous);previous=distance
 assert(stopTrace.done&&abs(stopTrace.dist-distance)<.001&&stopTrace.jet===!!boostMode&&stopTrace.peak>0)
 assert(distance>(boostMode?12:20)&&distance<(rain?62:42)&&speed===0)
 run(.26,{s:true});assert(speed===0);run(.38,{s:true});assert(speed<0)
 start(100);run(.5,{w:true,d:true});let degrees=yaw*180/Math.PI
 assert(degrees>8);run(.3,{});assert(lat===0&&omega===0)
 start(100);run(.5,{s:true,d:true});let trail=yaw*180/Math.PI
 assert(trail>7&&speed<42)
 start(65);run(.32,{' ':true,d:true});run(.16,{w:true,d:true})
 assert(drift>.7&&lat< -2);run(.39,{a:true});assert(drift===0&&lat<0&&lat>-2)
 start(85);run(.28,{d:true});run(.24,{a:true});assert(omega<-.2)
 console.log(boostMode,vehicle,climate,distance.toFixed(2),degrees.toFixed(2),trail.toFixed(2))
 }
}
vehicle=0;climate=0;rain=false
boostMode=2
start(60);run(.35,{s:true});assert(pressure===1&&gasBrake===0)
run(.35,{s:true,b:true});assert(pressure<.92&&gasBrake>.99)
for(let j=0;j<4;j++){
 speed=26.822;z=240;run(1.4,{s:true,b:true})
}
assert(pressure<.002&&boostLock&&gasBrake===0)
speed=0;run(.7,{});assert(pressure<.22&&boostLock)
run(13,{});assert(pressure===1&&!boostLock)
run(.1,{s:true,b:true});assert(speed<0&&gasBrake===0)
start(0);pad.acc=.4;run(.5,{});assert(speed>0&&speed<2.4)
pad.acc=0;pad.dec=.5;pad.jet=true;run(.5,{});assert(speed<=0)
pad.dec=0;pad.jet=false;manual=true;start(0);run(5,{w:true})
assert(speed<15&&speed>12);selectedGear=2;run(2,{w:true});assert(speed>20)
console.log('Manual braking, tank depletion, recharge, reverse, analog triggers and manual shifts OK')
`)(assert)

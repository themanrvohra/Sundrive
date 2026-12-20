// Compare the seven production airframes with recorded V34 manual inputs.
// Values are positions in metres, pitch/roll in radians and remaining fuel
// in kg. Round to suppress tiny cross-platform differences in trig functions.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {A,T}=new Function(['transit','aero'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+';return {A:Aviation,T:Transit}')()
function response(m){
 const p=A.start(m.id,0)
 Object.assign(p,{ground:false,airborne:true,y:T.H+650,alt:650,vx:m.cruise*.81,
  brake:false,gear:m.id===0,gearDown:+(m.id===0),flaps:0,flapTravel:0,throttle:.6,spool:.57,mode:2})
 const samples=[]
 for(let i=0;i<600;i++){
  A.step(p,{roll:i<120?.33:i<245?-.31:0,pitch:i<150?.16:i<400?-.13:.09,rudder:i<90?.21:0},1/120,.65)
  assert(!p.failed)
  if(i===119||i===599)samples.push([p.x,p.y,p.z,p.pitch,p.roll,p.fuel].map(v=>+v.toFixed(5)))
 }
 return samples
}
const v34=[
 [[1863.30983,684.9856,3963.58017,0.08713,0.49575,127.99377],[2066.6186,683.50281,3937.95303,0.04273,0.0127,127.96835]],
 [[1925.26147,684.55354,3963.4159,0.0869,0.47856,4599.86972],[2383.78013,683.05208,3932.90868,0.0524,0.0127,4599.33855]],
 [[1995.54133,689.18508,3962.86355,0.09829,0.47944,5099.75992],[2726.27775,751.90618,3913.10232,0.13936,0.0127,5098.77648]],
 [[2065.18569,693.34144,3962.29235,0.10353,0.48623,6099.15666],[3072.35106,808.35996,3895.76116,0.167,0.0127,6095.70198]],
 [[1995.93935,686.69026,3963.10851,0.09239,0.47387,16399.37211],[2738.43954,721.54045,3920.40243,0.10367,0.0127,16396.80002]],
 [[2016.09187,687.11513,3963.26372,0.08557,0.41673,92998.03015],[2835.96483,734.1913,3919.05722,0.11056,0.01272,92989.96084]],
 [[2012.753,686.10225,3963.39165,0.08187,0.40241,185995.44472],[2818.51591,719.20214,3923.56295,0.0943,0.01273,185976.78443]]
]
for(const m of A.types)assert.deepEqual(response(m),v34[m.id],m.name)
console.log("All seven V34 manual flight responses match")

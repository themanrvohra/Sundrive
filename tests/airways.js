// Fly each airway without mutating position. Exercise full taxi, crosswind,
// heavy loading, flight director tracking, intercept and runway rollout.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {T,A}=new Function(fs.readFileSync('src/transit.js','utf8')+fs.readFileSync('src/aero.js','utf8')+';return {T:Transit,A:Aviation}')()
let flights=0,maxTracking=0,worstTouch=0,slowest=0,highTaxi=0
assert.equal(A.routeLength(0).toFixed(3),T.gap.toFixed(3))
for(let via=1;via<=2;via++){
 assert(A.routeLength(via)>T.gap+700)
 for(const m of A.types)for(const from of [0,1]){
  const p=A.apron(A.start(m.id,from))
  p.payload=m.mass*.055
  p.ap=true;p.brake=false;p.via=via
  const fixes=new Set()
  let error=0,remaining=0,peak=0
  for(let i=0;i<240000&&!p.secured&&!p.failed;i++){
   A.step(p,{},1/120,.5+.45*Math.sin(i/8900+via*m.id))
   if(i%90===0){
    fixes.add(A.nextFix(p).name)
    if(p.taxi)highTaxi=Math.max(highTaxi,Math.abs(p.centerError))
    if(p.airborne&&p.remaining<T.gap-4200){
     peak=Math.max(Math.abs(p.z-p.center),peak)
     if(error<Math.abs(p.crossTrack)){error=Math.abs(p.crossTrack);remaining=p.remaining}
    }
   }
  }
  assert(p.secured&&!p.failed&&p.landed===1-from,[via,m.name,from,p.failed,p.phase,p.x,p.z,error,remaining].join(' '))
  assert(fixes.has(via===1?'NORTH':'SOUTH')&&fixes.has('MERGE'),m.name)
  assert(peak>3500&&p.distance>A.routeLength(via),m.name+' skipped the ocean fix')
  maxTracking=Math.max(error,maxTracking)
  slowest=Math.max(p.elapsed,slowest)
  worstTouch=Math.max(p.impact,worstTouch)
  flights++
 }
}
console.log({flights,maxTracking,highTaxi,worstTouch,slowest})
assert(highTaxi<3&&maxTracking<500&&worstTouch<3)

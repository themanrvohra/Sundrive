// Deterministic timing trace. No graphics driver or display required.
const assert=require('node:assert/strict')
const src=require('node:fs').readFileSync('src/game.js','utf8')
const adjust=new Function(src.slice(src.indexOf('function tuneWindow'),src.indexOf('let automatic='))+'return tuneWindow')()
const s={tier:3,scale:1,good:0,cool:0}
for(const tier of [2,1,0]){
 adjust(s,28,23)
 assert.equal(s.tier,tier)
 assert.equal(s.scale,1)
}
for(let i=0;i<8;i++)adjust(s,28,23)
assert.equal(s.scale,.90)
for(let i=0;i<45;i++)adjust(s,16.7,10)
assert.equal(s.tier,4)
assert.equal(s.scale,1)
for(let i=0;i<20;i++)adjust(s,16.7,15)
assert.equal(s.tier,4)
adjust(s,16.7,20)
assert.equal(s.tier,3)
for(let i=0;i<3;i++)adjust(s,15,10)
assert.equal(s.tier,3)
console.log('Auto backoff, scale floor, recovery and throttling passed')
// With the camera pitched up at elevation 45 the old lamp depth went
// negative. Project the same lamps on flat and elevated roads.
const lamps=new Function('ctx','up','E','pitch',`
 const extra=false,edition=null,roadBase=E.ground,z=0,curb=0,hop=0,w=2191,h=1022,cam=0,d=6.18,f=940,yaw=0,a=0
 const {sin,cos}=Math,C=sin(pitch),D=cos(pitch),isBraking=true
 ${src.slice(src.indexOf('function lampScale'),src.indexOf('function paintScene'))}
 ${src.slice(src.indexOf(' function glow('),src.indexOf(" ctx.globalCompositeOperation='screen'",src.indexOf(' function glow(')))}
 ${src.slice(src.indexOf(' const relativeHeight='),src.indexOf(" ctx.globalCompositeOperation='source-over'",src.indexOf(' const relativeHeight=')))}
 glow(10,20,-1,'red');glow(10,20,Infinity,'red')
`)
function radii(height,pitch){
 const values=[]
 lamps({createRadialGradient(x,y,a,u,v,r){
  assert(Number.isFinite(r)&&r>0)
  values.push(r)
  return {addColorStop(){}}
 },fillRect(){}},height+1.18,{ground:()=>height},pitch)
 return values
}
assert.equal(radii(45,-.16).length,2)
for(const angle of [-.16,0,.15])assert.deepEqual(radii(45,angle).map(Math.round),radii(0,angle).map(Math.round))
console.log('Elevated rear lamps and invalid glow rejection passed')

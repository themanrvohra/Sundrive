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
assert.equal(s.scale,.82)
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

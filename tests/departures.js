// Quick departure uses the live flight director and 120 Hz dynamics.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {A,T}=new Function(['transit','aero'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+';return {A:Aviation,T:Transit}')()
for(const {id} of A.types)for(const island of [0,1])for(const wet of [0,1]){
 const p=A.lineup(A.start(id,island))
 assert.equal(A.runway(p.x,p.z),island)
 assert(Math.abs((p.remaining-1640)/1609.344-5)<1e-7)
 p.ap=true;p.brake=false
 let stowed=false,down=false
 for(let i=0;i<60000&&!p.secured&&!p.failed;i++){
  A.step(p,{},1/120,wet)
  if(p.gearDown<.02)stowed=true
  if(stowed&&p.gearDown>.98)down=true
 }
 assert.equal(p.landed,1-island,p.failed||p.phase)
 assert(p.secured&&!p.failed&&p.airborne&&(id===0||down))
 console.log(A.types[id].name,T.code(island),wet?'wet':'dry',p.elapsed.toFixed(1)+'s',p.impact.toFixed(2)+'m/s')
}

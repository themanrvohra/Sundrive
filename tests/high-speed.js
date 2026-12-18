// Follow a fast pass on the actual traffic clock and hit a trunk at 110 m/s.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(error=>{
 console.error(error.stack.slice(0,840));process.exitCode=1
})
async function check(){
 const test=code.replace('Dispatch.init()',`globalThis.crossing=function(assert){
  const dt=1/120
  for(const group of [forest,vergeBeds,meadow])for(const point of group){
   const X=point.x??point[0],V=point.z??point[1]
   const {d,s}=closestRoad(X,V)
   if(s)assert(d>=s.half+.6,'Plant in '+s.path.name+' at '+X+', '+V)
  }
  const indexed=o=>cells.get(cellID(floor(o.x/24),floor(o.z/24)))||[]
  for(const o of forest)assert(indexed(o).some(p=>p.x===o.x&&p.z===o.z),'Unprotected trunk')
  console.log(forest.length,'trunk collisions indexed and',vergeBeds.length+meadow.length,'shrubs checked')
  const b=movers.find(m=>m.axis===1&&m.straight&&m.dir===1&&!m.path&&abs(m.x)<120&&abs(m.z)<150)
  assert(b)
  x=b.x-55;z=b.z+4;yaw=PI/2;speed=112;traffic=true
  b.v=29;b.offShift=false
  const id=b.donor
  for(let k=0;k<132;k++){
   const start=b.p
   clock+=dt;x+=speed*dt
   if(k%4===0)animateTraffic(4*dt,dt);else substepTraffic(dt)
   const travel=(b.p-start+b.total)%b.total
   assert(Math.abs(travel-b.v*dt)<1e-7,'Traffic jumped by '+travel+' on tick '+k)
   assert(b.donor===id&&Number.isFinite(b.lastStreetX+b.lastStreetZ))
   if(abs(x-b.x)<30)assert(localTraffic.includes(b))
  }
  traffic=false
  for(const v of [-1,1]){
   const o=forest.find(o=>abs(o.x)<1150&&o.z>1150&&indexed(o).every(b=>b.x===o.x&&b.z===o.z||
    abs(b.x-o.x)>b.w+3||abs(b.z-o.z)>b.d+7))
   assert(o)
   reset(o.x,o.z-v*6,v<0?PI:0)
   speed=110
   for(let k=0;k<7&&!damage;k++){
    const oldZ=z;z+=v*dt*speed;contacts(dt,x,oldZ)
   }
   assert(damage>0&&Number.isFinite(speed)&&speed<100&&(o.z-z)*v>1.3,'Trunk pass-through')
  }
  console.log('132 continuous traffic ticks at 112 m/s and both trunk impacts passed')
 };Dispatch.init()`)
 await eval(test);globalThis.crossing(assert)
}

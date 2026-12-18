// No browser, clock, network, or optional dependencies. Use the shipping flight integrator.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {T,A}=new Function(fs.readFileSync('src/transit.js','utf8')+fs.readFileSync('src/aero.js','utf8')+';return {T:Transit,A:Aviation}')()
assert(Math.abs(T.U-T.P-8*1609.344)<1e-8)
assert(T.shops.length>=40&&T.homes.filter(p=>p.i===1).length>3000)
assert.equal(A.runways.length,4)
assert.deepEqual(A.runways.map(([z,l,w])=>[Math.round(l/.3048),Math.round(w/.3048)]),[[14500,200],[12000,200],[10000,150],[8400,150]])
for(const [z,l,w] of A.runways)for(const side of [0,1]){
 const X=T.field(side)
 assert.equal(A.runway(X+l/2-.01,T.Z+z+w/2-.01),side)
 assert.equal(A.runway(X+l/2+.01,T.Z+z),-1)
 assert.equal(A.runway(X,T.Z+z-w/2-.01),-1)
}
assert.equal(T.fairways.length,18)
assert.equal(new Set(T.fairways.map(p=>p.slice(0,2).join(','))).size,18)
assert.equal(T.tour.length,6)
for(const p of T.tour)assert(T.onCourse(p.x-T.U,p.z-T.Z))
for(let i=1;i<T.cartWay.length;i++){
 const [u,v]=T.cartWay[i-1],[x,z]=T.cartWay[i]
 for(let k=0;k<100;k++)assert(T.onCourse(u+(x-u)*k/100,v+(z-v)*k/100))
}
for(const from of [0,1])for(const m of A.types)for(let lane=0;lane<4;lane++){
 if(!A.allowed(m.id,lane)){assert.throws(()=>A.start(m.id,from,true,lane));continue}
 const p=A.apron(A.start(m.id,from,true,lane))
 if(lane)p.payload=m.mass*.055
 for(let i=0;i<120;i++)A.step(p,{pitch:1},1/120,0)
 assert.equal(p.spool,0)
 p.engine=p.battery=p.ap=true;p.brake=false
 const phases=new Set()
 for(let n=0;n<235000&&!p.secured&&!p.failed;n++){
  A.step(p,{},1/120,from)
  phases.add(p.phase)
 }
 assert(p.taxiStep===2&&!p.taxi,m.name+' taxi '+p.failed+' '+p.x+' '+p.z)
 assert(p.airborne&&p.maxAlt>(m.id===0?122:100)&&p.fuel<m.tank,[m.name,lane,p.failed,p.x,p.z].join(' '))
 assert(p.distance>=T.gap&&p.elapsed>T.gap/(m.cruise*1.2))
 assert(p.secured&&p.landed===1-from&&!p.failed,m.name+' '+lane+' '+p.failed)
 for(const name of ['Taxi','Takeoff','Climb','Final','Rollout','Parked'])assert(phases.has(name),name+' '+m.name)
 console.log(T.code(from),A.runwayName(lane,from),m.name,Math.round(p.distance)+' m',Math.round(p.elapsed)+' s',p.impact.toFixed(2)+' m/s')
}
for(const failed of ['gear','water','impact']){
 const p=A.start(1,0)
 Object.assign(p,{ground:false,airborne:true,y:T.H+.02,vy:failed==='impact'?-12:-1,vx:37,gear:failed!=='gear',x:failed==='water'?T.P+18000:T.U})
 for(let i=0;i<10&&!p.failed;i++)A.step(p,{},1/120,0)
 assert(p.failed&&!p.secured,failed)
}
for(let i of [0,1]){
 const s=T.fresh(true);s.island=i
 for(let k=0;k<7;k++)for(let n=0;n<15;n++){
  const j=T.createOffer(s,k,T.terminals[i],18,1,n%[5,7,4,1,1,1,1][k])
  assert(j.path.every(id=>T.locations[id].i===i)&&j.base>0&&j.expires===30)
  if(k===2)assert.equal(j.path.length,[6,11,21,31][n%4])
  const bad=T.settle(s,{...j,elapsed:j.eta*3,quality:3})
  const good=T.settle(s,j)
  assert(good.amount>bad.amount&&good.stars>bad.stars)
 }
}
console.log('Flight, damage and job checks passed')

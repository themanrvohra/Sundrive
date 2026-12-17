// Run node tests/racepark.js [dist/index.html] after building the game.
// SCENES=/existing/directory also saves frames from the production renderer.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1500));process.exitCode=1})
async function check(){
 const store=new Map()
 localStorage.getItem=k=>store.get(k)??null
 localStorage.setItem=(k,v)=>store.set(k,v)
 const stress=process.argv.includes('--stress')
 const src=code.replace('Dispatch.init()',`globalThis.sim={
  R:RacePark,D:Dispatch,A:Aurelia,L:Lands,E,T:Transit,snap,nearest,point:racePoint,
  get race(){return race},get traffic(){return traffic},get loc(){return [x,z,yaw,speed]},
  move(u,v,a=PI/2){x=u;z=v;yaw=angle=a},paint(){frame=null;draw()},
  clock(dt){clock+=dt;advanceRace(race,dt)},
  drive(axis,acc,brake){pad.axis=axis;pad.acc=acc;pad.dec=brake;step(1/120)},
  close(value=false){pad.axis=pad.acc=pad.dec=0;closeRace(value)}
 };Dispatch.init()`)
 await eval(src)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 const {R,T,E,D,A}=sim,{U,Z,H}=T
 ;[...$('dispatch').querySelectorAll('button')].find(b=>b.textContent.startsWith('Free Roam')).click()
 D.state.island=1;D.state.unlocked=true
 const {abs,max,min,hypot,sin,cos,atan2,PI}=Math
 const zero=()=>sim.clock(1/120)
 let count=0
 const openings=[[6150,-2560],[6150,-1440],[6390,-800]]
 for(let [u,v] of openings)assert.equal(R.surface(U+u,Z+v),1)
 assert.equal(R.courses.length,2)
 assert.deepEqual(R.courses.map(c=>c.turns),[21,41])
 for(let c of R.courses){
  assert.deepEqual(c.points[0],c.points.at(-1))
  assert.equal(c.gates.at(-1),c.total)
  assert.equal(c.gates.length%3,0)
  assert(c.gates.every((v,i)=>v>(c.gates[i-1]||0)))
  assert.equal(R.surface(...c.spawn),c.dirt?2:1)
 }
 // Each portal, pit and parking row must share an exact graph vertex.
 const key=p=>p[0]+','+p[1],graph=new Map()
 for(let r of R.roads){
  let last=null
  for(let p of r.points){
   const k=key(p)
   if(!graph.has(k))graph.set(k,new Set())
   if(last){graph.get(last).add(k);graph.get(k).add(last)}
   last=k
  }
 }
 const seen=new Set([key([U+6150,Z-1440])])
 for(let id of seen)for(let k of graph.get(id))seen.add(k)
 assert.equal(seen.size,graph.size)
 for(let p of R.destinations){
  assert(seen.has(key([p.x,p.z])))
  const q=sim.snap(p.x,p.z)
  assert(hypot(p.x-q[0],p.z-q[1])<.001)
 }
 const connected=new Set(sim.snap(T.terminals[1].x,T.terminals[1].z).ends)
 for(let n of connected)for(let q of n.next)connected.add(q)
 for(let p of R.destinations)assert(sim.snap(p.x,p.z).ends.every(n=>connected.has(n)))
 // Inspect the centre and both sides of each corridor, using the same
 // oriented obstacle records as the swept contact solver.
 let nearest=Infinity
 function obstacle(b){
  const dx=px-b.x,dz=pz-b.z,a=b.a||0
  const d=hypot(max(0,abs(dx*cos(a)-dz*sin(a))-b.w),max(0,abs(dx*sin(a)+dz*cos(a))-b.d))
  if(d<nearest)nearest=d
  if(d<1.2)assert.fail('Blocked at '+[px-U,pz-Z]+' by '+[b.x-U,b.z-Z,b.w,b.d])
 }
 let px,pz
 for(let r of R.roads)for(let p of r.path){
  for(let d=.05;d<p.l;d+=.85)for(let k of [-1,0,1]){
   const lane=k*(r.width-1.52)
   px=p.x+p.A*d+p.B*lane;pz=p.z+p.B*d-p.A*lane
   assert(R.surface(px,pz)>0,r.name+' at '+[px-U,pz-Z])
   if(r.park)assert.equal(A.onRoad(px,pz),r.dirt?2:1)
   assert(abs(sim.L.height(px,pz)-H)<.01)
   sim.move(px,pz)
   A.boundary(obstacle);count++
  }
 }
 console.log('Checked',count,'road samples on',seen.size,'vertices. Minimum margin',nearest.toFixed(2),'m')
 function capture(tag,point){
  if(!process.env.SCENES)return
  if(point)sim.move(...point)
  sim.paint()
  fs.writeFileSync(process.env.SCENES+'/'+tag+'.png',$('screen').tile.toBuffer('image/png'))
 }
 function meshTest(n,stride,plane=null){
  const base=E.size()
  R.build(plane,base+n)
  const length=E.size()-base
  assert(length<=n)
  if(n>=4100)assert(length>2400)
  if(stride&&length){
   const mesh=new Float32Array(E.memory.buffer,E.carStorage(base,E.size()),length*22)
   for(let j=0;j<mesh.length;j+=22*stride){
    for(let k=0;k<18;k++)assert(Number.isFinite(mesh[j+k]))
    for(let k=0;k<18;k+=6){
     const u=mesh[j+k]-U,y=mesh[j+k+1],v=mesh[j+k+2]-Z
     const coast=!R.contains(U+u,Z+v)
     assert(y>=(coast?-9:H-1)&&y<H+200,'Invalid vertex '+[u,y,v])
    }
   }
  }
  E.rewind(base)
 }
 for(let c of R.courses){
  const i=c.id
  sim.move(...c.spawn)
  for(let n of [0,2,1200,4100,28000,48000,72000])meshTest(n,n===48000?1:0)
  if(stress){
   let draws=0
   for(let d=0;d<c.total;d+=167.33){
    sim.move(...sim.point(c,d))
    for(let cap of [4400,8000,28000,36000,58000,81000]){
     meshTest(cap,17,cap===8000?{alt:320}:null);draws++
    }
   }
   console.log(c.name,draws,'scenery budget checks')
  }
  const active=sim.traffic
  A.explore()
  for(let button of $('aureliaExplore').querySelectorAll('[data-route]')){
   const id=Number(button.dataset.route)
   assert(Number.isInteger(id)&&A.poi[id],'Broken route button')
  }
  const btn=$('aureliaExplore').querySelector('[data-trial="'+i+'"]')
  assert(btn&&!btn.disabled);btn.click()
  let r=sim.race
  assert(r?.c===c&&!sim.traffic&&r.time<0)
  assert.equal(R.best(i),0)
  capture(i?'rally':'gp')
  for(let t=0;t<380;t++)zero()
  assert.equal(r.started,false);assert.equal(r.time,0)
  const [x,z]=c.points[0]
  sim.move(x-2,z+c.width+3);zero();sim.move(x+3,z+c.width+3);zero()
  assert(!r.started&&r.missed)
  sim.nearest();assert(sim.race&&sim.race!==r)
  r=sim.race;assert.deepEqual(sim.loc.slice(0,3),c.spawn)
  while(r.time<0)zero()
  sim.move(x-1,z);zero();sim.move(x+1,z);zero()
  assert(r.started&&r.time>0)
  const gate=r.gates[0]
  sim.move(...sim.point(r,gate-1,r.width+7));zero()
  sim.move(...sim.point(r,gate+1,r.width+7));zero()
  assert(r.missed&&!r.gate)
  sim.move(...sim.point(r,gate-1));zero()
  assert.equal(r.gate,0,'Reverse crossing')
  sim.move(...sim.point(r,gate+1));zero()
  assert.equal(r.gate,1)
  sim.move(...sim.point(r,gate+5,r.width+8))
  for(let j=0;j<135;j++)zero()
  assert.equal(r.penalty,2)
  sim.close();assert.equal(sim.traffic,active)
  // Follow a target a short way up the ribbon. Only pedal and steering
  // inputs are supplied during this lap. The normal 120 Hz solver drives
  // the player car through the actual collision and gate code.
  r=R.start(i)
  let j=0,error=0,top=0,target=c.dirt?12.5:17.5
  const ticks=Math.ceil((c.total/target+75)*120)
  for(let q=0;q<ticks&&!r.finished;q++){
   zero()
   if(r.time<0)continue
   const [X,V,yaw,speed]=sim.loc
   let offset=-Infinity,d=-29
   if(r.started){
    let p=r.path[j]
    while(j<r.path.length-1&&(X-p.x)*p.A+(V-p.z)*p.B>=p.l)p=r.path[++j]
    d=p.s+(X-p.x)*p.A+(V-p.z)*p.B
    offset=abs((X-p.x)*p.B-(V-p.z)*p.A);error=max(error,offset)
   }else d=X-x
   if(stress){
    // Plan a braking zone using the next curves and their radii.
    target=c.dirt?37:62
    for(const b of c.bends){
     if(d>b.end+2)continue
     target=min(target,Math.sqrt(b.r*(c.dirt?4.7:6.3)+2*(c.dirt?3.42:5.8)*max(0,b.s-d-8)))
    }
   }
   top=max(top,speed)
   const look=stress?max(7.5,speed*.65):max(7,speed*.77)
   let [u,v]=sim.point(r,d+look)
   const command=2*hypot(4,speed*speed/(c.dirt?7.5:9.7))*sin(atan2(u-X,v-V)-yaw)/look
   sim.drive(min(1,max(-1,command)),max(0,min(1,(target-speed)*.58+.17)),stress?max(0,min(1,(speed-target)*.53)):0)
   if(offset>c.width)assert.fail('Departed at '+[d,offset,X-U,V-Z,speed,yaw])
  }
  assert(r.finished,c.name+' stalled at '+[r.gate,sim.loc])
  assert.equal(r.gate,r.gates.length);assert.equal(r.penalty,0);assert.equal(r.sectors.length,3)
  assert(abs(r.sectors.reduce((a,b)=>a+b,0)-r.time)<1e-7)
  console.log(c.name,(c.total/1000).toFixed(3),'km',r.gate,'gates. Driven time',r.time.toFixed(2),'s, max offset',error.toFixed(2),'m, peak',Math.round(top*2.23694),'mph')
  sim.close(true)
  assert(r.record);assert.equal(R.best(i),r.time);assert.equal(sim.traffic,active)
  assert.equal(Number(store.get(r.key)),r.time)
  R.results({...r,time:r.time+4})
  assert.equal(R.best(i),r.time)
  const prior=D.state.edition
  D.state.edition='other-vehicle';assert.equal(R.best(i),0);D.state.edition=prior
  A.explore()
  assert($('aureliaExplore').textContent.includes('Best lap'))
  assert.deepEqual(JSON.parse(store.get(r.key+'.splits')),r.sectors)
  const attempt=R.start(i)
  assert.deepEqual(attempt.benchmark,r.sectors)
  while(attempt.time<0)zero()
  sim.move(x+.5,z);zero()
  // Walk through one sector to check cumulative delta and reset behavior.
  for(let d=3;d<c.total/3+5;d+=3){
   sim.move(...sim.point(c,d));sim.clock(.1)
  }
  assert.equal(attempt.sectors.length,1)
  assert(R.display(attempt)[0].includes('Sector 1'))
  assert(/[+-][0-9]+[.][0-9]{2} s/.test(attempt.split))
  sim.close();assert.equal(R.best(i),r.time)
  const first=c.bends[0]
  capture(i?'switchback':'first-turn',sim.point(c,first.s-24))
  capture(i?'rally-split':'gp-split',sim.point(c,c.total/3-35))
 }
 console.log('Race park tests passed')
}

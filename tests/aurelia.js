// Run node tests/aurelia.js after build.sh. Uses the production map,
// navigation solver, physics colliders and menu callbacks in one session.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process)
 .catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const saves=new Map()
 localStorage.getItem=k=>saves.get(k)||null
 localStorage.setItem=(k,v)=>saves.set(k,v)
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 $('atlas').getBoundingClientRect=()=>({left:20,top:120,width:353,height:456})
 await eval(code.replace('Dispatch.init()',`
  globalThis.worldTest={D:Dispatch,A:Aurelia,H:Highlands,R:RacePark,T:Transit,L:Lands,reset,gps,snap,entireMap,
   explore(){pause(true);selectTab(2)},
   frame(){E.rewind(dynamicStart);Lands.invalidate();Lands.scene(Dispatch.state,null);return E.size()},
   get state(){return {x,z,yaw,orbit,tilt,destination,route,routeLength,paused,cam}},
   clear(){clearNav();traffic=walkers=false},
   firstPerson(){selectView(2)}
  }
  Dispatch.init()`))
 assert(lastTick,$('load').textContent)
 lastTick(t+=100)
 const w=global.worldTest,{A,H,R,D,T,L}=w,{U,Z}=T
 $('dispatch').querySelector('button').click()
 w.explore()
 assert($('aureliaExplore').hidden&&!$('pacificExplore').hidden)
 $('resume').click()
 D.state.island=1;D.state.unlocked=true
 const airport=T.terminals[1],start=()=>{w.clear();w.reset(airport.x,airport.z)}
 start()
 assert(D.state.free)
 assert.equal(new Set(A.poi.map(p=>p.flag)).size,A.poi.length)
 assert(A.poi.every(p=>p.flag>0))
 assert(A.poi.length>=17&&A.poi.length===new Set(A.poi.map(p=>p.name)).size)
 const origin=w.snap(airport.x,airport.z)
 const connected=new Set(origin.ends)
 for(const n of connected)for(const q of n.next)connected.add(q)
 const panel=$('aureliaExplore')
 w.explore()
 assert(!panel.hidden&&$('pacificExplore').hidden&&$('pacificSave').hidden)
 assert.equal(panel.querySelectorAll('[data-go]').length,A.poi.length)
 assert.equal(panel.querySelectorAll('[data-route]').length,A.poi.length+2)
 for(const btn of panel.querySelectorAll('button[data-route],button[data-go]'))
  assert(A.poi[+(btn.dataset.route??btn.dataset.go)],'Unreachable menu item '+btn.outerHTML)
 for(const [i,p] of A.poi.entries()){
  const q=w.snap(p.x,p.z)
  assert(Math.hypot(p.x-q[0],p.z-q[1])<.035,p.name+' is off the road')
  assert(q.ends.every(n=>connected.has(n)),p.name+' has no road from airport')
  assert.equal(A.pickPin(p.x,p.z,.6),p)
  assert.equal(A.landmarks()[i][0],p.name)
  start();w.explore()
  panel.querySelector('[data-route="'+i+'"]').click()
  assert(!$('gpsPane').hidden,p.name+' did not open map')
  const {destination,route,routeLength}=w.state
  assert(destination&&route.length>2&&routeLength>=Math.hypot(airport.x-p.x,airport.z-p.z)-25,p.name)
  assert(Math.hypot(destination[0]-p.x,destination[1]-p.z)<.035)
  assert.equal($('landmark').value,String(i))
  if(p.x>A.seam)assert(route.some(q=>Math.abs(q[0]-A.seam)<.04),p.name+' skips connector')
  w.entireMap();w.gps(false)
  w.explore();panel.querySelector('[data-go="'+i+'"]').click()
  const s=w.state,view=innerWidth>innerHeight&&p.wide||p
  assert(!s.paused&&!s.destination&&Math.hypot(s.x-view.x,s.z-view.z)<.04,p.name)
  assert([s.orbit,s.yaw,s.tilt,L.height(s.x,s.z)].every(Number.isFinite))
  assert(D.state.aureliaSeen&p.flag,p.name+' discovery was not saved')
  const count=w.frame()
  assert(count<1765000,p.name+' budget '+count)
 }
 console.log(A.poi.length+' places checked from the airport, including route, map, Go and loading each drive')
 let count=0
 for(const v of A.gates){
  for(let i=0;i<=70;i++){
   const a=U+6080+i,b=Z+v
   assert(L.surface(a,b),'gate surface '+[i,v])
   assert(Math.abs(L.height(a,b)-T.H)<.03)
   count++
  }
 }
 let high=0
 for(const road of [...R.roads,...H.roads]){
  const pts=road.points
  for(let j=1;j<pts.length;j++){
   const [X,V]=pts[j-1],dx=pts[j][0]-X,dz=pts[j][1]-V,n=Math.ceil(Math.hypot(dx,dz)/4)
   let last=L.height(X,V)
   for(let i=1;i<=n;i++){
    const a=X+dx*i/n,b=V+dz*i/n,alt=L.height(a,b)
    assert(A.onRoad(a,b),road.name+' missing surface '+[a-U,b-Z])
    assert(Number.isFinite(alt)&&Math.abs(last-alt)<.82,road.name+' elevation seam '+[a-U,b-Z,last,alt])
    high=Math.max(high,alt-T.H)
    last=alt;count++
   }
  }
 }
 assert(high>200)
 const peak=A.natural.find(p=>p.name==='Starwatch Observatory')
 const h=L.height(peak.x,peak.z)
 const plane={airborne:true,ground:false,x:peak.x,z:peak.z,vx:0,vz:0,vy:-18,y:h+80,alt:h+80-T.H}
 A.clearance(plane)
 assert(Math.abs(plane.agl-80)<.01&&plane.terrainWarning&&!plane.failed)
 plane.vy=10;A.clearance(plane);assert(!plane.terrainWarning)
 plane.y=h-.1;A.clearance(plane);assert(plane.failed&&plane.agl===0)
 plane.x=U;plane.z=Z;A.clearance(plane);assert(plane.agl===plane.alt&&!plane.terrainWarning)
 console.log('Highland terrain clearance, climb cue and unchanged runway datum passed')
 w.explore()
 assert.equal(+panel.querySelector('progress').getAttribute('value'),A.poi.length)
 $('resume').click()
 w.firstPerson();w.explore();panel.querySelector('[data-go="0"]').click()
 assert.equal(w.state.cam,2)
 assert.equal(w.state.orbit,0)
 D.state.free=false;w.explore()
 assert.equal(panel.querySelectorAll('[data-go]').length,0)
 D.state.job={kind:0,path:[0],stage:0};A.explore()
 for(const b of panel.querySelectorAll('[data-trial]'))assert(b.disabled)
 D.state.job=null;D.state.island=0;D.state.free=true;w.reset(2.57,31)
 w.explore();assert(panel.hidden&&!$('pacificExplore').hidden)
 w.gps(true);assert(!$('landmark').textContent.includes('Veil Falls'))
 console.log(count+' road samples, '+high.toFixed(0)+' m road elevation above airport, camera settings and career restrictions passed')
}

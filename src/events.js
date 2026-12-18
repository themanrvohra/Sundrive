let race=null,notice='',noticeEnd=0
function eventNote(msg){notice=msg;noticeEnd=clock+4}
const courses=[
 {name:'Bay Bridge Sprint',points:[[0,-252],[0,936]],pace:51},
 {name:'Downtown Circuit',points:[[0,-315],[0,84],[252,84],[252,-420],[0,-420],[0,-315]],pace:32},
 {name:'Oakwood Loop',points:[[0,588],[0,936],[-168,936],[-168,768],[-252,768],[-252,516],[0,516],[0,588]],pace:27},
 {name:'North Freeway',points:[[0,1080],[0,2690]],pace:62},
 {name:'Runway 09 · Drag',points:[[2110,3964],[2512.336,3964]],pace:73},
 {name:'PCA · Runway Mile',points:[[2110,3964],[3719.344,3964]],pace:85},
 {name:'Summit Ascent',road:'Summit Road',points:[[-887,3240],[-733,3060],[-510,3120],[-228,3030],[0,3220],[294,3120],[500,2810]],pace:27},
 {name:'Pacifica Endurance',points:[[0,-535],[0,3450]],pace:48}
]
function trackFor(c){
 // The mountain road bows well away from the chords of its control
 // polygon. Use the same curve for the pavement, gates, racers and tows.
 const road=c.road&&typeof routes!=='undefined'&&routes.find(p=>p.name===c.road)
 if(road){
  const path=road.pieces.map(({x,z,A,B,len,start})=>({x,z,A,B,l:len,s:start}))
  const total=road.dist,n=ceil(total/60)
  const gates=Array.from({length:n},(_,i)=>total*((i+1)/n))
  return {path,gates,total}
 }
 let raw=c.points,pts=[raw[0]],total=0
 function add(p){let d=metric(pts.at(-1),p);if(d>.01){total+=d;pts.push(p)}}
 for(let j=1;j<raw.length-1;j++){
  let a=raw[j-1],b=raw[j],d=raw[j+1],radius=c===courses[2]?12:17
  for(let i=0;i<=16;i++){
   let t=i/16
   add(b.map((v,k)=>v+radius*((a[k]-v)*(1-t)**2/metric(a,b)+(d[k]-v)*t*t/metric(b,d))))
  }
 }
 add(raw.at(-1))
 let path=[],gates=[],s=0
 for(let j=1;j<pts.length;j++){
  let a=pts[j-1],b=pts[j],l=metric(a,b)
  path.push({x:a[0],z:a[1],A:(b[0]-a[0])/l,B:(b[1]-a[1])/l,s,l})
  if(l>36)for(let k=1;k<=ceil(l/80);k++)gates.push(s+l*k/ceil(l/80))
  s+=l
 }
 return {path,gates,total}
}
function racePoint(r,d,lane=0){
 if(r.c?.meridian)return Peninsula.sample(r,d,lane)
 let p=r.path.find(p=>p.s+p.l>=d)||r.path.at(-1)
 return [p.x+p.A*(d-p.s)+p.B*lane,p.z+p.B*(d-p.s)-p.A*lane,Math.atan2(p.A,p.B)]
}
// Event modes share the route and checkpoint validation. No score is
// collected in free drive. Split times are per course, mode and vehicle.
const challengeNames=['Race','Time trial','Drift','Speed trap']
function eventKey(c,mode){
 return mode?'pacifica.challenge.'+mode+'.'+vehicle+'.'+c.name:'pacifica.best.'+c.name
}
const skillNames=['Easy','Novice','Average','Hard','Very Hard','Ultra Hard','Impossible']
let raceDifficulty=2
function entrant(r,d,lane,color,tint){
 const [X,Z,a]=racePoint(r,d,lane)
 const b={rival:r.bots.length+1,x:X,z:Z,a,lane,base:lane,d,v:0,lat:0,spin:0,braking:false,
  color,rivalPaint:tint,ox:0,oz:0,oa:0,vx:0,vz:0,damage:0}
 r.bots.push(b)
 return b
}
function raceGrid(c,mode=0){
 let r={...trackFor(c),c,time:-3,gate:0,bots:[],place:mode?1:4,mode,points:0,chain:0,peak:0,split:0,previous:0}
 if(!mode)for(let i=0;i<3;i++){
  const lane=(i%2?-1:1)*(c===courses[0]?3.45:2.55)
  entrant(r,i<2?9:0,lane,[1,7,2][i])
 }
 return r
}
// Queue the countdown behind the actual meshes. Cancelling a download
// or leaving to choose a car must never start a stale race later.
function stageRace(r){
 race=r;r.difficulty=raceDifficulty;r.traffic=traffic
 traffic=false;localTraffic=[];noticeEnd=0
 $('quitRace').hidden=false;$('traffic').disabled=true
 $('traffic').setAttribute('aria-pressed','false');$('raceTraffic').hidden=false
 $('reset').textContent='Back on track';$('hint').hidden=true
 RaceRecovery.init(r)
 if(!r.bots.length){r.ready=Promise.resolve(true);return r}
 r.waiting=true
 const issue=()=>{
  if(r===race){
   closeRace();eventNote('Could not load the grid · Retry in Explore')
   if(paused)flash('Could not load the grid')
  }
  return false
 }
 const timer=setTimeout(()=>{if(r.waiting&&race===r)issue()},60000)
 r.loadTimer=timer
 r.ready=Promise.resolve().then(()=>race===r&&RivalModels.assign(r)).then(ok=>{
  if(r!==race)return false
  if(!ok)return issue()
  for(const b of r.bots)RivalPhysics.init(b)
  Drivers.init(r)
  r.waiting=false;dirty=true
  return true
 }).catch(issue).finally(()=>clearTimeout(timer))
 return r
}
function racePlace(r,progress){
 let pos=1
 for(const b of r.bots)if(!b.retired&&(b.done||!r.finished&&b.d>progress))pos++
 r.place=pos
}
function advanceField(r,dt){
 if(!r.bots.length||!r.drivers)return
 // Physics and controllers run at the same fixed rate even when a test
 // or slow frame supplies a longer interval.
 const n=max(1,ceil(dt*120-1e-8)),h=dt/n
 for(let i=0;i<n;i++){
  RaceContacts.capture(r)
  Drivers.step(r,h)
  RaceContacts.step(r,h)
  RivalFX.step(r,h)
  for(const b of r.bots)if(b.retired&&!b.outPosted){
   b.outPosted=true;r.outUntil=clock+2.1
   r.outNote='Car '+b.rival+' retired'
  }
 }
}
function advanceRace(r,dt){
 if(r.finished||r.waiting)return
 if(r.c?.park)RacePark.advance(r,dt)
 else if(r.c?.meridian)Peninsula.advance(r,dt)
 else advanceStreet(r,dt)
 if(r.recovery)RaceRecovery.update(r,dt)
}
function advanceStreet(r,dt){
 r.time+=dt
 if(r.time<0)return
 advanceField(r,dt)
 if(r.cup?.type==='rush'&&r.time>=r.cup.limit){r.cup.expired=true;r.finished=true;return}
 let gate=r.gates[r.gate],p=racePoint(r,gate),gap=metric(p,[x,z])
 let along=(x-p[0])*sin(p[2])+(z-p[1])*cos(p[2])
 let side=abs((x-p[0])*cos(p[2])-(z-p[1])*sin(p[2]))
 let finish=r.gate===r.gates.length-1
 if(r.mode===2){
  let onCourse=r.path.some(p=>{
   let u=clamp((x-p.x)*p.A+(z-p.z)*p.B,0,p.l)
   return (p.x+u*p.A-x)**2+(p.z+u*p.B-z)**2<100
  })
  if(onCourse&&speed>6&&drift>.22&&abs(lat)>1.4&&hitTimer<=0&&cos(yaw-p[2])>-.3){
   r.chain=min(4,r.chain+dt)
   r.points+=dt*speed*min(1,abs(lat)/speed)*12*(1+.5*r.chain)
  }else r.chain=hitTimer>0?0:max(0,r.chain-3*dt)
 }
 let oldGate=r.gate
 if(((finish||r.cup?.type==='line')?side<9&&along>=0&&along<4:gap<12)&&cos(yaw-p[2])>.05)r.gate++
 if(r.gate!==oldGate){
  if(r.cup)CoastCup.cross(r,(x-p[0])*cos(p[2])-(z-p[1])*sin(p[2]))
  r.split=r.time-r.previous;r.previous=r.time
  if(r.mode===3)r.peak=max(r.peak,max(0,speed)*cos(yaw-p[2]))
 }
 let progress=clamp(gate-gap,r.gates[r.gate-1]||0,gate)
 r.finished=r.gate===r.gates.length
 racePlace(r,progress)
}
function raceObjects(){
 let r=race
 if(r.c?.park)return RacePark.objects(r)
 if(r.c?.meridian)return Peninsula.objects(r)
 for(let j=r.gate;j<min(r.gate+3,r.gates.length);j++){
  let [X,Z,a]=racePoint(r,r.gates[j])
  orient(X,Z,a,()=>{
   let c=j===r.gate?0xffbd3c:0xb0c8c6
   for(let s of [-1,1]){
    box(s*6.4,0,0,.13,4,.13,ink)
    box(s*6.4,1.3,0,.18,2.7,.18,c,solid)
    front(s*5.94,2.26,0,.84,1.74,c,solid)
   }
   if(j===r.gates.length-1){
    for(let i=0;i<32;i++)for(let k=0;k<2;k++)rect(-6.2+i*.4,k*.4, .4,.4,.055,(k+i)%2?ink:W,solid)
    for(let i=0;i<32;i++)for(let k=0;k<2;k++)front(-6.2+i*.4,3.55+k*.4,0,.4,.4,(k+i)%2?ink:W,solid)
   }
   if(r.cup?.type==='line')CoastCup.target(r,j)
   else if(j!==r.gates.length-1)for(let k of [-1,1])line([k*1.26,3.29,0],[0,2.69,0],.11,c,solid)
  })
 }
}

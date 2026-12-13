// Free-drive police follow the street network to the sighting, then the actual
// path taken by the player. A running pursuit owns the original patrol car.
let pursuit=null,grace=0,race=null,notice='',noticeEnd=0
function eventNote(msg){notice=msg;noticeEnd=clock+4}
function interceptPath(b){
 if(endless){
  let p=[],n=ceil(abs(b.z-z)/5)
  for(let i=1;i<n;i++){let Z=b.z+(z-b.z)*i/n;p.push([trailX(Z),Z])}
  return p
 }
 const src=snap(b.x,b.z),dst=snap(x,z)
 if(src.ends.every(p=>dst.ends.includes(p)))return []
 let open=new Set(src.ends),dist=new Map(),via=new Map()
 for(let p of open)dist.set(p,metric(src,p))
 while(open.size){
  let q,cost=Infinity
  for(let p of open){let d=dist.get(p)+metric(p,dst);if(d<cost){q=p;cost=d}}
  if(dst.ends.includes(q)){
   let path=[dst]
   while(q){path.unshift(q);q=via.get(q)}
   return path
  }
  open.delete(q)
  for(let p of q.next){
   let d=dist.get(q)+metric(q,p)
   if(d<(dist.get(p)??Infinity)){via.set(p,q);dist.set(p,d);open.add(p)}
  }
 }
 return []
}
function endChase(msg=''){
 if(!pursuit)return
 let b=pursuit.car
 b.alertUntil=0;b.turn=0
 if(msg&&pursuit.stop>=3){
  // Remain at the roadside until the player leaves the scene.
  b.parkedWarning=true;b.v=0;b.braking=true
 }else if(b.trail)trailCar(b);else locate(b)
 pursuit=null;grace=clock+10
 if(msg)eventNote(msg)
}
function startChase(b){
 pursuit={car:b,points:[...interceptPath(b),[x,z]],escape:0,stop:0,gap:hypot(x-b.x,z-b.z)}
 b.alertUntil=Infinity
}
function chaseStep(b,dt){
 let h=pursuit,pts=h.points,oldX=b.x,oldZ=b.z,oldA=b.a
 if(metric(pts.at(-1),[x,z])>3)pts.push([x,z])
 h.gap=hypot(x-b.x,z-b.z)
 h.escape=h.gap>125?h.escape+dt:max(0,h.escape-2*dt)
 h.stop=h.gap<10&&abs(speed)<2.4&&b.stun<=0?h.stop+dt:0
 if(h.escape>=4||h.stop>=3){endChase(h.escape>=4?'Escaped  ·  Patrol lost':'Pulled over  ·  Warning issued');return}
 if(b.stun>0){b.braking=true;return}
 while(pts.length>1&&metric(pts[0],[b.x,b.z])<max(3,b.v*.2))pts.shift()
 let [X,Z]=pts.length===1?[x,z]:pts[0]
 let angle=Math.atan2(X-b.x,Z-b.z)-b.a
 angle=Math.atan2(sin(angle),cos(angle))
 let target=min(58,abs(speed)+10+h.gap*.13,sqrt(22*max(0,h.gap-5)))
 if(abs(angle)>.52)target=min(target,7)
 if(pts.length>2){
  let p=pts[min(4,pts.length-1)],next=Math.atan2(p[0]-X,p[1]-Z)
  if(cos(next-b.a)<.84)target=min(target,sqrt(75+19*hypot(X-b.x,Z-b.z)))
 }
 b.braking=b.v>target+1
 b.v+=clamp(target-b.v,-16*dt,10*dt)
 const yawStep=dt*min(2.7,.58+b.v*.31)
 b.a+=clamp(angle,-yawStep,yawStep)
 const d=min(hypot(X-b.x,Z-b.z),b.v*dt)*max(0,cos(angle))
 b.x+=sin(b.a)*d;b.z+=cos(b.a)*d
 rollTraffic(b,oldX,oldZ,oldA,dt)
}
const courses=[
 {name:'Bay Bridge Sprint',points:[[0,-252],[0,936]],pace:51},
 {name:'Downtown Circuit',points:[[0,-315],[0,84],[252,84],[252,-420],[0,-420],[0,-315]],pace:32},
 {name:'Oakwood Loop',points:[[0,588],[0,936],[-168,936],[-168,768],[-252,768],[-252,516],[0,516],[0,588]],pace:27}
]
function trackFor(c){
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
 let p=r.path.find(p=>p.s+p.l>=d)||r.path.at(-1)
 return [p.x+p.A*(d-p.s)+p.B*lane,p.z+p.B*(d-p.s)-p.A*lane,Math.atan2(p.A,p.B)]
}
function raceGrid(c){
 let r={...trackFor(c),c,time:-3,gate:0,bots:[],place:3}
 for(let i=0;i<3;i++){
  let lane=(i%2?-1:1)*(c===courses[0]?3.45:2.55),d=i<2?9:0,[x,z,a]=racePoint(r,d,lane)
  r.bots.push({rival:true,x,z,a,lane,d,v:0,limit:c.pace*(1-i*.066),color:[1,7,2][i],ox:0,oz:0,oa:0,vx:0,vz:0,spin:0,stun:0})
 }
 return r
}
function advanceRace(r,dt){
 r.time+=dt
 if(r.time<0)return
 for(let b of r.bots){
  if(b.stun||abs(b.ox)+abs(b.oz)+abs(b.vx)+abs(b.vz)+abs(b.spin)+abs(b.oa)>.0001)recoverTraffic(b,dt)
  if(b.stun>0||b.done)continue
  let target=b.limit,oldX=b.x,oldZ=b.z,oldA=b.a
  for(let u=4;u<=68;u+=4)if(cos(racePoint(r,b.d+u)[2]-oldA)<.97){target=min(target,sqrt(105+17*max(0,u-6)));break}
  for(let o of r.bots)if(o.lane===b.lane&&o.d>b.d&&!o.done)target=min(target,o.v+max(-8,(o.d-b.d-7)*2))
  b.braking=target+1<b.v;b.v=max(0,b.v+clamp(target-b.v,-11*dt,8.8*dt))
  b.d+=dt*b.v
  ;[b.x,b.z,b.a]=racePoint(r,b.d,b.lane)
  rollTraffic(b,oldX,oldZ,oldA,dt)
  if(b.d>=r.total){b.done=true;b.v=0}
 }
 let gate=r.gates[r.gate],p=racePoint(r,gate),gap=metric(p,[x,z])
 let along=(x-p[0])*sin(p[2])+(z-p[1])*cos(p[2])
 let side=abs((x-p[0])*cos(p[2])-(z-p[1])*sin(p[2]))
 let finish=r.gate===r.gates.length-1
 if((finish?side<9&&along>=0&&along<4:gap<12)&&cos(yaw-p[2])>.05)r.gate++
 let progress=clamp(gate-gap,r.gates[r.gate-1]||0,gate)
 r.place=1+r.bots.filter(b=>b.d>progress).length
 if(r.gate===r.gates.length){r.place=1+r.bots.filter(b=>b.done).length;r.finished=true}
}
function raceObjects(){
 let r=race
 for(let b of r.bots)if(!b.done&&hypot(x-b.x,z-b.z)<365){
  showTraffic(b,0,false);E.beam(b.x,b.z,sin(b.a),cos(b.a),1,+!!b.braking,+(climate>=2),2.25)
 }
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
   }else for(let k of [-1,1])line([k*1.26,3.29,0],[0,2.69,0],.11,c,solid)
  })
 }
}

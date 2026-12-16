// Map driving assist. Follow the road graph using the same steering rack,
// brakes and tire solver as the driver. Distances and velocities are SI.
const roadPilot=(()=>{
 const button=$('autoDrive'),status=$('pilotState'),output={gas:0,brake:0,axis:0}
 let trip=null
 function stop(message){
  if(!trip)return
  trip=null;turnSwitch=0;turnStarted=false;navFix=null
  output.gas=output.brake=output.axis=0
  button.textContent='Start FSD';status.hidden=true
  if(message)flash(message)
 }
 // Search by incoming edge when the ordinary shortest route starts
 // backwards or takes a hairpin at a merge. Two approaches to the same
 // junction have different reachable exits. Never snap the car around.
 function forward(src,dst){
  const [a,b]=src.ends
  const first=(a[0]-b[0])*sin(yaw)+(a[1]-b[1])*cos(yaw)>0?a:b
  const open=new Set(),visits=new Map()
  function offer(p,from,prev,cost){
   let entries=visits.get(p)
   if(!entries){entries=new Map();visits.set(p,entries)}
   const old=entries.get(from)
   if(old&&old.cost<=cost)return
   if(old)open.delete(old)
   const entry={p,from,prev,cost,score:cost+metric(p,dst)}
   open.add(entry);entries.set(from,entry)
  }
  offer(first,first===a?b:a,null,metric(first,src))
  while(open.size){
   let best
   for(const item of open)if(!best||item.score<best.score)best=item
   open.delete(best)
   const {p,from,cost}=best
   const dx=p[0]-from[0],dz=p[1]-from[1],d=hypot(dx,dz)
   const allowed=q=>(q[0]-p[0])*dx+(q[1]-p[1])*dz>=-.75*d*metric(p,q)
   if(dst.ends.includes(p)&&(metric(p,dst)<.22||allowed(dst))){
    const path=[dst]
    for(let t=best;t;t=t.prev)path.push(t.p)
    path.push(src)
    return path.reverse()
   }
   for(const q of p.next)if(q!==from&&allowed(q))offer(q,p,best,cost+metric(p,q))
  }
  return []
 }
 // Aurelia uses a 160 m street grid and the same signal phase as
 // Pacifica. The southeast golf course replaces the last few blocks.
 function aureliaGrid(X,Z){
  const i=(X-Transit.U)/160,j=(Z-Transit.Z)/160
  return i>=15&&i<=38&&abs(j)<=20&&!(i>=30&&j<=-16)
 }
 function plan(path){
  const line=[],bends=[],stops=[]
  for(const p of path)if(!line.length||metric(line.at(-1),p)>.22)line.push(p)
  if(line.length<2)return
  const dir=(a,b)=>[(b[0]-a[0])/metric(a,b),(b[1]-a[1])/metric(a,b)]
  const rays=line.slice(1).map((p,i)=>dir(line[i],p))
  const pts=[]
  let total=0
  function add(p){
   const last=pts.at(-1),d=last?metric(last,p):0
   if(last&&d<.025)return
   total+=d;p.s=total;pts.push(p)
  }
  for(let i=0;i<line.length;i++){
   const p=line[i],[X,Z]=p,[a,b]=rays[max(0,i-1)],[c,d]=rays[min(rays.length-1,i)]
   const dot=a*c+b*d,cross=b*c-a*d
   if(dot<-.75)return
   const suburb=Z>=509&&Z<1030&&abs(X)<470
   const city=Z<168&&Z>=-505&&abs(X)<430
   const aurelia=!endless&&aureliaGrid(X,Z)
   // The depot spur is already centred on the right-hand lift.
   // A second lane offset would put the bumper through the post.
   const bay=i===line.length-1&&depots.some(t=>hypot(t.x+5-X,t.z+5-Z)<.25)
   const lane=bay?0:(aurelia?3.22:suburb?2.03:city?2.55:2.33)/(1+dot)
   const M=[X+(b+d)*lane,Z-(a+c)*lane]
   const corner=dot<.96
   const arrive=total+(pts.length?metric(pts.at(-1),M):0)
   if(i>0&&i<line.length-1&&corner)bends.push({s:arrive,sign:Math.sign(cross)})
   const spacing=aurelia?160:84,u=aurelia?X-Transit.U:X,v=aurelia?Z-Transit.Z:suburb?Z-516:Z
   const marked=city||aurelia||(suburb&&abs(X)<336&&Z<1020)
   if(!endless&&i>0&&marked&&abs(u-spacing*round(u/spacing))<.1&&abs(v-spacing*round(v/spacing))<.1){
    const at=arrive-(suburb?12.4:aurelia?15.35:16.85)+(corner?Math.sign(cross)*lane:0)
    if(at>1)stops.push({s:at,axis:+(abs(a)>abs(b)),suburb,wait:0})
   }
   if(!corner){add(M);continue}
   const reach=min((cross>0?10:14)*(suburb?.81:1),.46*metric(p,line[i-1]),.46*metric(p,line[i+1]))
   for(let k=0;k<=12;k++){
    const t=k/12,u=(1-t)**2,v=t*t
    add([M[0]+reach*(v*c-u*a),M[1]+reach*(v*d-u*b)])
   }
  }
  if(total<4)return
  let j=1
  const samples=[]
  for(let i=0,N=ceil(total/1.55);i<=N;i++){
   const s=i*total/N
   while(j<pts.length-1&&pts[j].s<s)j++
   const p=pts[j-1],q=pts[j],t=(s-p.s)/(q.s-p.s)
   const X=p[0]+(q[0]-p[0])*t,Z=p[1]+(q[1]-p[1])*t
   samples.push({X,Z,s,cap:Z>509&&Z<1030&&abs(X)<500?10:onHighway(X,Z)&&!aureliaGrid(X,Z)?21:14})
  }
  const ds=total/(samples.length-1)
  samples.at(-1).cap=0
  for(let i=samples.length-2;i>=0;i--){
   const p=samples[i],a=samples[max(0,i-2)],b=samples[min(samples.length-1,i+2)]
   const ax=p.X-a.X,az=p.Z-a.Z,bx=b.X-p.X,bz=b.Z-p.Z
   const k=2*abs(ax*bz-az*bx)/max(.001,hypot(ax,az)*hypot(bx,bz)*hypot(ax+bx,az+bz))
   p.cap=min(p.cap,sqrt(3.6/max(.0001,k)),sqrt(samples[i+1].cap**2+5.4*ds))
  }
  return {samples,ds,total,bends,stops,pts,at:0,progress:0,goal:destination,check:0,cap:99,label:'',impact:damage}
 }
 // Keep guidance on the chosen forward route, even when a shorter
 // path behind the driver would normally make GPS say "Turn around".
 function guide(){
  if(!trip||trip.goal!==destination)return false
  const {pts,bends,progress,total}=trip
  routeLength=max(0,total-progress)
  route=[[x,z]]
  for(const p of pts)if(p.s>progress)route.push(p)
  const turn=bends.find(b=>b.s>progress+1)
  $('direction').textContent=turn?(turn.sign>0?'Right':'Left')+' in '+round(turn.s-progress)+' m':'Continue'
  $('remaining').textContent=routeLength>=1000?(routeLength/1000).toFixed(1)+' km':round(routeLength)+' m'
  $('directions').hidden=false
  return true
 }
 function explain(message){
  if(!$('gpsPane').hidden)$('mapHelp').textContent=message
  else flash(message)
 }
 function start(){
  if(Dispatch.plane||race)return explain('FSD is available during road trips')
  if(!destination){if($('gpsPane').hidden)gps(true);return explain('Choose a destination on the map')}
  if(speed<-.3||runningGear.flip||runningGear.rate)return explain('Stop the car before starting FSD')
  navigation(true)
  if(!destination||!route.length)return explain('Choose a destination farther away')
  if(metric([x,z],route[0])>10)return explain('Move closer to the selected road')
  const src=route[0],next=route.find(p=>metric(src,p)>1)
  const reverse=next&&(next[0]-src[0])*sin(yaw)+(next[1]-src[1])*cos(yaw)<-.2
  let planNow=reverse?null:plan(route)
  if(!planNow&&!endless&&metric(src,destination)>4)planNow=plan(forward(src,destination))
  if(!planNow)return explain(reverse?'Turn toward the route first':'Choose a reachable destination farther ahead')
  const near=planNow.samples[min(6,planNow.samples.length-1)]
  if((near.X-x)*sin(yaw)+(near.Z-z)*cos(yaw)<-1)return explain('Turn toward the route first')
  trip=planNow;guide()
  if(paused)gps(false)
  button.textContent='Stop FSD';status.hidden=false;status.textContent='FSD · Starting'
  flash('FSD on · Steer or use a pedal to take over')
 }
 function command(dt,v){
  if(!trip)return null
  if(keys.w||keys.s||keys.a||keys.d||keys[' ']||pad.acc>.04||pad.dec>.04||pad.hand||abs(pad.axis)>.08||
    trip.goal!==destination||damage>trip.impact+.002||race||Dispatch.plane||speed<-.8){
   stop('FSD off · Manual control');return null
  }
  const q=trip,{samples:path,ds}=q
  const f=sin(yaw),c=cos(yaw),a=max(0,speed)
  let best=Infinity,nearest=q.at
  for(let i=max(0,q.at-2);i<=min(path.length-1,q.at+10);i++){
   const p=path[i],r=(p.X-x)**2+(p.Z-z)**2
   if(r<best){best=r;nearest=i}
  }
  q.at=nearest
  if(best>144){stop('FSD off · Return to the road');return null}
  const now=path[nearest],ahead=path[min(nearest+1,path.length-1)],prev=path[max(0,nearest-1)]
  const along=((x-now.X)*(ahead.X-prev.X)+(z-now.Z)*(ahead.Z-prev.Z))/(ahead.s-prev.s)
  const s=now.s+along,remaining=q.total-s
  q.progress=s
  const goal=path[min(path.length-1,nearest+ceil((4.65+.46*a)/ds))]
  const dx=goal.X-x,dz=goal.Z-z,k=2*(dx*c-dz*f)/max(12,dx*dx+dz*dz)
  const lock=v.lock??[.676,.616,.713,.683][vehicle]??.65
  const gain=physicsMode<2&&handling!==0?1.28:1
  const steer=k*hypot(v.wb/Math.tan(lock),a*a/(9.81*v.mu*gain))*(physicsMode===0?.87:1.06)
  output.axis=clamp(steer,-.99,.99)
  while(q.bends.length&&q.bends[0].s<s-7)q.bends.shift()
  turnSwitch=q.bends.length&&q.bends[0].s-s<34?q.bends[0].sign:0
  const decel=rain?2.15:3.15
  let target=min(now.cap||sqrt(4*max(0,remaining)),sqrt(4.3*max(0,remaining-.45)),(v.limit??78)*.82)
  if(rain)target*=.81
  let label=''
  const crossing=q.stops[0]
  if(crossing){
   const gap=crossing.s-s
   const light=crossing.suburb?2:lights(crossing.axis)
   if(gap<-.9||gap<2&&light===0||light===1&&gap<a*a/9+.7)q.stops.shift()
   else if(light){
    if(crossing.suburb&&gap<1.3&&a<.32)crossing.wait+=dt
    if(crossing.wait>.97)q.stops.shift()
    else{label=crossing.suburb?'Stop sign':'Signal';target=min(target,sqrt(2*decel*max(0,gap-.48)))}
   }
  }
  // Check the current travel corridor and crossing vehicles at 12 Hz.
  q.check-=dt
  if(q.check<=0){
   q.check=1/12;q.cap=99
   const nose=v.len||2.3
   const streamed=x>1700&&!endless&&typeof Lands!=='undefined'&&Lands.trafficAhead
   const cars=streamed?Lands.trafficAhead():traffic?movers:[]
   for(const b of cars){
    if(b.offShift||!traffic&&!b.park)continue
    const X=b.x+(b.ox||0)-x,Z=b.z+(b.oz||0)-z
    if(abs(X)>62||abs(Z)>62)continue
    const front=X*f+Z*c,side=X*c-Z*f
    if(front<.25||front>57)continue
    const heading=b.a+(b.oa||0)-yaw,velocity=b.stun?0:(b.v||0)
    const same=cos(heading),forward=velocity*same
    if((same>.65||b.park||b.stun)&&abs(side)<2.02){
     const gap=front-nose-(b.spec?.len||2.28)-1.8
     q.cap=min(q.cap,sqrt(max(0,forward**2+6*gap)),max(0,forward+gap*.82-.87*a))
    }else if(abs(same)<.65&&front<max(12,a*2.4)&&abs(side+sin(heading)*velocity*min(2,front/max(3,a)))<3.4)
     q.cap=min(q.cap,sqrt(6*max(0,front-nose-3.4)))
   }
   if(walkers)for(const b of people){
    if(!b.cross||b.outer||abs(b.X-x)>72||abs(b.Z-z)>72)continue
    const phase=(clock+(b.h?0:12))%48
    const t=(phase<24?1:-1)*(23.8*curbDistance(phase%24-.08-(b.phase%1)*.22,10.19,.49)/10.19-11.9)
    const X=b.X+(b.h?b.s*29.98:t)-x,Z=b.Z+(b.h?t:b.s*29.98)-z
    const dist=X*f+Z*c
    if(dist>0&&dist<32&&abs(X*c-Z*f)<2.45)q.cap=min(q.cap,sqrt(6*max(0,dist-nose-1.95)))
   }
  }
  if(q.cap<target){label='Yield';target=q.cap}
  if(remaining<1.1&&a<.32){
   output.gas=0;output.brake=.74;output.axis=0
   if(a<.06){roadPilot.stop();clearNav();flash('Destination reached · FSD off')}
   return output
  }
  const delta=target-a
  const accel=min(3.25,max(-8,delta*2.1))
  output.gas=delta>-.16&&target>.13?clamp((accel+.33)*v.mass/max(1,min(v.drive,v.power/max(a,1))),.054,.81):0
  output.brake=target<.14&&a<.3?.58:delta<-.16?clamp(-accel/10,.061,1):0
  const metricSpeed=km&&!edition?.original
  const message='FSD · '+(label||'Set '+round(target*(metricSpeed?3.6:2.237))+(metricSpeed?' km/h':' mph'))+'  ×'
  if(q.label!==message){status.textContent=q.label=message}
  return output
 }
 function toggle(){if(trip)stop('FSD off');else start()}
 button.onclick=toggle;status.onclick=toggle
 return {toggle,start,stop,guide,command,get active(){return !!trip},get gas(){return output.gas},get brake(){return output.brake}}
})()

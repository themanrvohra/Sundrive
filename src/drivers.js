// Physical race drivers. The route below is a plan for steering and pedals.
// Only the vehicle solver and contacts move the body during ordinary racing.
const Drivers=(()=>{
 // Launch reaction (s), throttle, straight pace, corner pace, clean braking
 // (m/s²) and headway (s). None of these change the chassis or tire model.
 const settings=[
  [.75,.37,.51,.62,3.2,.91],
  [.54,.52,.64,.73,4.1,.77],
  [.36,.69,.77,.81,5.0,.64],
  [.22,.87,.91,.89,6.1,.5],
  [.12,1,1,.97,7.1,.39],
  [.073,1,1.022,1.004,7.48,.345],
  [.036,1,1.045,1.035,7.86,.30]
 ]
 function route(r,level){
  const length=r.lengthM||r.total,n=ceil(length/2),ds=length/n
  const P=r.path,loop=!!(r.c.meridian||r.c.park),dirt=!!r.c.dirt
  const cfg=settings[level]
  const X=new Float64Array(n+1),Z=new Float64Array(n+1)
  const A=new Float32Array(n+1),B=new Float32Array(n+1)
  const cap=new Float32Array(n+1),bend=new Float32Array(n+1)
  for(let i=0,j=0;i<=n;i++){
   const d=i*ds
   while(j<P.length-1&&P[j].s+P[j].l<d)j++
   const p=P[j]
   X[i]=p.x+p.A*(d-p.s);Z[i]=p.z+p.B*(d-p.s)
  }
  const index=i=>loop?(i+n)%n:clamp(i,0,n)
  // Meridian's shortcuts meet the main circuit at an angle. Round those
  // hard junctions over 16 m each way to leave a drivable inside line.
  if(r.c.meridian){
   const w=round(16/ds),xs=X.slice(),zs=Z.slice()
   for(let j=1;j<P.length;j++){
    const a=P[j-1],b=P[j]
    if(a.A*b.A+a.B*b.B>.9)continue
    const k=round(b.s/ds)
    for(let i=k-w;i<=k+w;i++){
     let u=0,v=0
     for(let t=i-w;t<=i+w;t++){u+=xs[index(t)];v+=zs[index(t)]}
     X[i]=u/(2*w+1);Z[i]=v/(2*w+1)
    }
   }
  }
  // Use a several-metre chord for the normal. Small facets on a round
  // corner must not make the opponent twitch its steering wheel.
  for(let i=0;i<=n;i++){
   const j=index(i-2),k=index(i+2)
   const dx=X[k]-X[j],dz=Z[k]-Z[j],len=hypot(dx,dz)
   A[i]=dx/len;B[i]=dz/len
  }
  const maxSpeed=r.c.meridian?85:dirt?53:r.c.park?79:min(91,r.c.pace*1.46)
  const half=loop?5:2
  for(let i=0;i<=n;i++){
   const j=index(i-half),k=index(i+half)
   const curve=(A[k]*B[j]-B[k]*A[j])/(2*half*ds)
   bend[i]=curve
   const radius=1/max(.0001,abs(curve))
   // Leave room for the inside lane. A tight street corner on the
   // shortest radius is materially slower than a track sweeper.
   cap[i]=min(maxSpeed*cfg[2],sqrt((dirt?5.2:8.45)*max(4,radius-2.8))*cfg[3])
  }
  // Work backwards from each corner, so the approach speed can actually
  // be shed over the remaining road. Repeat across a multi-lap seam.
  const decel=cfg[4]*(dirt?0.65:1)
  for(let i=(loop?2*n:n)-1;i>=0;i--){
   const k=i%n
   cap[k]=min(cap[k],sqrt(cap[k+1]**2+2*decel*ds))
   if(loop&&k===0)cap[n]=cap[0]
  }
  return {X,Z,A,B,bend,cap,ds,n,length,loop,cfg,dirt,decel,
   limit:r.c.meridian?9:r.width||6,elapsed:0}
 }
 // Unwrapped distance retains lap count. Lookups just before the start
 // and beyond the finish use the actual tangent on an open road.
 function sample(g,d,p){
  const q=(g.loop?((d%g.length)+g.length)%g.length:d)/g.ds
  const i=clamp(floor(q),0,g.n-1),f=q-i
  p.x=g.X[i]+f*(g.X[i+1]-g.X[i]);p.z=g.Z[i]+f*(g.Z[i+1]-g.Z[i])
  p.A=g.A[i]+f*(g.A[i+1]-g.A[i]);p.B=g.B[i]+f*(g.B[i+1]-g.B[i])
  p.cap=g.cap[i]+f*(g.cap[i+1]-g.cap[i])
  p.bend=g.bend[i]
 }
 // Restrict the projection to the nearby part of the current lap. Across
 // a hairpin an unrelated stretch of asphalt can be just a few metres away.
 function project(g,b){
  const h=b.driver,p=h.here
  let d=h.arc
  for(let j=0;j<2;j++){
   sample(g,d,p)
   d+=clamp((b.x-p.x)*p.A+(b.z-p.z)*p.B,-2.1,2.1)
  }
  sample(g,d,p)
  h.arc=d
  h.deviation=hypot(b.x-p.x,b.z-p.z)
  b.lane=(b.x-p.x)*p.B-(b.z-p.z)*p.A
 }
 function init(r){
  if(!r.bots.length)return
  const g=r.drivers=route(r,clamp(r.difficulty??2,0,settings.length-1))
  for(let i=0;i<r.bots.length;i++){
   const b=r.bots[i]
   const spread=r.difficulty===6?.24:r.difficulty===5?.57:1
   const pace=1-spread*(.058*i/max(2,r.bots.length-1)+.013*(i*7%5))
   const lane=(b.lane<0?-1:1)*(g.dirt?2.08:2.48)
   const h=b.driver={arc:b.d,goal:lane,offset:lane,here:{},ahead:{},safe:{},pace,
    corner:min(1,sqrt(b.spec.mu/1.16)),
    top:min(b.spec.limit,r.match?.ceiling??Infinity)*min(1,g.cfg[2]),
    acceleration:(r.match?.acceleration||0)*g.cfg[1]*pace,requested:b.v,
    wait:g.cfg[0]+.027*(i*3%7),signal:0,reverse:0,stuck:0,out:0,high:b.d,
    next:0,recoveries:0,control:{steer:0,throttle:0,brake:0,reverse:false}}
   sample(g,b.d,h.here)
   markSafe(b)
  }
 }
 function markSafe(b){
  const h=b.driver,s=h.safe
  s.d=h.arc;s.lane=b.lane;s.next=h.next
 }
 function clear(r,b,X,Z){
  if(hypot(X-x,Z-z)<14)return false
  for(const o of r.bots)if(o!==b&&!o.done&&hypot(X-o.x,Z-o.z)<12)return false
  return true
 }
 // A tow is a last resort after the driver cannot reverse free, or when
 // the car has left the circuit. Preserve race time, tire wear and damage.
 function tow(r,g,b){
  const h=b.driver,s=h.safe,p=h.ahead
  for(let i=0;i<9;i++){
   const d=s.d-i*8
   sample(g,d,p)
   const X=p.x+s.lane*p.B,Z=p.z-s.lane*p.A
   if(!clear(r,b,X,Z))continue
   b.x=X;b.z=Z;b.a=Math.atan2(p.A,p.B)
   RivalPhysics.settle(b)
   b.d=h.arc=h.high=d;b.lane=s.lane
   h.goal=h.offset=(s.lane<0?-1:1)*(g.dirt?2.08:2.48)
   h.next=s.next
   while(h.next>0&&r.gates[h.next-1]>d)h.next--
   h.stuck=h.out=h.reverse=h.signal=h.requested=0;h.recoveries++;h.wait=.5
   sample(g,d,h.here)
   markSafe(b)
   return
  }
 }
 function timing(r,g,b,dt){
  const h=b.driver,last=h.arc
  project(g,b)
  if(b.retired)return
  const d=h.arc,side=h.deviation
  // Validate timing lines from measured motion. Neither speed nor a
  // racing-line target awards distance or progress through a corner.
  const gate=r.gates[h.next]
  if(last<=gate&&d>=gate&&d>last&&side<g.limit+.8){
   h.next++
   if(h.next===r.gates.length){
    b.d=r.total;b.done=true
    b.finishTime=g.elapsed-dt*(d-gate)/(d-last)
    return
   }
  }
  const ahead=d>r.gates[h.next]+.5
  b.d=side>g.limit+4?h.safe.d:min(d,r.gates[h.next])
  if(side>g.limit+4||ahead)h.out+=dt
  else h.out=0
  if(d>h.high+.35){
   h.high=d;h.stuck=0
   if(side<g.limit-1.3&&d<r.gates[h.next]&&abs(b.spin)<1.1&&d-h.safe.d>3.5)markSafe(b)
  }else if(!h.wait)h.stuck+=dt
  if(h.out>2.7||h.stuck>7.5)tow(r,g,b)
 }
 function trafficPlan(r,g,b,dt){
  const h=b.driver,p=h.here
  let lead=Infinity,gap=Infinity,other=Infinity,blocked=false
  const lane=h.goal,second=-lane
  let margin=0,escape=Infinity
  function observe(d,offset,v,disabled=false){
   if(g.loop)d-=round(d/g.length)*g.length
   if(d< -max(10,v*.78)||d>max(55,b.v*4))return
   // A stalled start in the middle of a Meridian grid leaves the other
   // column occupied. Slip past on the wide outside of the grid instead.
   if(r.c.meridian&&h.arc<0&&g.elapsed>.45&&disabled&&abs(v)<.7&&d> -8&&abs(offset)<3.6){
    if(offset*lane>0){
     margin=max(margin,abs(offset)+3.1-abs(lane))
     if(d>0&&abs(offset-b.lane)<2.35)escape=min(escape,3+max(0,d-13)*.65)
     return
    }
    blocked=true
   }
   // A stopped car astride the centre line leaves both shoulders open.
   // Allow extra clearance instead of treating both lanes as blocked.
   if(abs(offset)<.65&&v<max(3,b.v*.84)){
    margin=max(margin,1.3)
    return
   }
   if(abs(offset-second)<2.5){
    if(d<max(10,.8*b.v)&&d> -max(8,v*.68))blocked=true
    if(d>0)other=min(other,d)
   }
   if(d>.01&&(abs(offset-h.offset)<2.55||abs(offset-b.lane)<2.55||abs(offset-lane)<2.55)&&d<gap){
    gap=d;lead=max(0,v)
   }
  }
  for(const o of r.bots){
   if(o===b||o.done||abs(o.x-b.x)+abs(o.z-b.z)>450)continue
   const d=o.driver.arc-h.arc
   observe(d,o.lane,o.v,o.retired)
   if(o.driver.goal*lane<0&&abs(d)<10&&o.driver.signal>.5)blocked=true
  }
  const dx=x-b.x,dz=z-b.z
  if(abs(dx)+abs(dz)<460){
   // Use measured track distance around bends when available. Within
   // a few car lengths the direct observation also catches a spin.
   const s=r.recovery
   if(s?.tangent&&abs(dx)+abs(dz)>22){
    const a=s.tangent
    observe(s.at-h.arc,s.laneNow,speed*(sin(yaw)*a.A+cos(yaw)*a.B),true)
   }else observe(dx*p.A+dz*p.B,b.lane+dx*p.B-dz*p.A,speed*(sin(yaw)*p.A+cos(yaw)*p.B),true)
  }
  h.signal=max(0,h.signal-dt)
  const closing=b.v-lead
  if(!margin&&!blocked&&!h.signal&&gap<max(17,b.v*.85+max(0,closing)*2.75)&&other>gap+12&&
     (lead<2||closing>1.2&&abs(p.bend)<.0075&&b.v>5)){
   h.goal=second;h.signal=2.5
  }
  // Smooth the steering target through a pass. A step of two lane
  // widths at racing speed overloads the front tires.
  const target=h.goal+Math.sign(h.goal)*margin
  const shift=dt*(b.v<7?24:3)
  h.offset+=clamp(target-h.offset,-shift,shift)
  if(gap===Infinity)return escape
  const tail=gap-6.4
  const free=lead+clamp((tail-b.v*g.cfg[5])*.85,-8,55)
  const safety=sqrt(max(0,lead*lead+2*g.decel*max(0,tail)))
  return max(0,min(escape,free,safety))
 }
 function decide(r,g,b,dt,wet){
  const h=b.driver,u=h.control,p=h.here,t=h.ahead
  u.steer=u.throttle=u.brake=0;u.reverse=false
  if(b.retired)return
  if(h.wait>0){h.wait=max(0,h.wait-dt);if(b.v<1)u.brake=1;return}
  const v=max(0,b.v)
  let target=trafficPlan(r,g,b,dt)
  const pace=h.pace*wet
  sample(g,h.arc+v*0.28+1.7,t)
  target=min(target,h.top*h.pace,min(p.cap,t.cap)*pace*h.corner)
  // The steering target lies beyond the front axle. Keep the preview
  // short enough to turn through tight intersections at low speeds.
  const S=sin(b.a),C=cos(b.a),facing=S*p.A+C*p.B
  if(facing<.5||abs(b.lane)>g.limit-1)target=min(target,5)
  // For unmatched slow classes (e.g. the cart), aim for a fixed launch
  // rate agreed at grid selection. Only the pedals can deliver that pace.
  if(h.acceleration){
   h.requested=min(target,min(h.requested,v+1.5)+h.acceleration*dt)
   target=h.requested
  }
  if(!h.reverse&&h.stuck>2&&h.stuck<2.2&&v<1.5)h.reverse=1.1
  if(h.reverse>0){
   h.reverse=max(0,h.reverse-dt)
   u.reverse=true;u.throttle=b.v> -3?.38:0
   u.steer=clamp((S*p.B-C*p.A)*1.5,-1,1)
   return
  }
  const look=abs(h.offset)>4&&v<7?3.5:clamp(3.6+.67*v,5,45)
  sample(g,h.arc+look,t)
  const dx=t.x+h.offset*t.B-b.x,dz=t.z-h.offset*t.A-b.z
  let curve=2*(dx*C-dz*S)/max(10,dx*dx+dz*dz)
  if(facing<-.5)curve=(p.A*C-p.B*S>0?1:-1)*.24

  // Account for sideways travel during the preview. Allow the normal
  // tire slip in a corner, then countersteer excess slip and yaw rate.
  const slip=b.lat/max(v,4),bend=(t.bend+p.bend)*.5
  const expected=bend*(1.2-v*v/(g.dirt?67:100))
  const aim=curve-1.4*slip/look
  const understeer=1+clamp((v-8)*.009,0,.5)
  const yawError=v*(bend+aim)*.5-b.spin
  const feedback=clamp((v-6)*.15,0,1)*(.22*(slip-expected)+.08*yawError)
  u.steer=clamp(RivalPhysics.steering(b,aim*understeer)+feedback/(b.spec.lock||.66),-1,1)

  const error=target-b.v
  // Unwind the wheel before asking for full power. In a high torque
  // car, flooring it at the apex can overwhelm the loaded rear tires.
  const load=abs(b.spin)*v/((g.dirt?6.4:9.8)*h.corner*wet)
  const reserve=clamp(min((1.15-load)*2.5,1.7-abs(b.lat)*.58),.08,1)
  u.throttle=clamp(.11+.44*error,0,min(reserve,g.cfg[1]*h.pace))
  u.brake=clamp(-.48*error,0,1)
 }
 function step(r,dt){
  const g=r.drivers
  if(!g||!(dt>0))return
  // A rolling grid moves through the last second of the countdown.
  if(!g.elapsed&&r.rolling)for(const b of r.bots){
   const h=b.driver
   h.arc=h.high=b.d;h.requested=b.v
   sample(g,b.d,h.here);markSafe(b)
  }
  const film=clamp(roadWater(),0,1)
  const wet=1-.205*film
  do{
   const slice=min(dt,1/120);dt-=slice
   g.elapsed+=slice
   // Read the same world snapshot for every decision to avoid race
   // ordering artifacts in side-by-side pairs.
   for(const b of r.bots)if(!b.done)decide(r,g,b,slice,wet)
   for(const b of r.bots)if(!b.done){
    RivalPhysics.step(b,b.driver.control,slice,r)
    timing(r,g,b,slice)
   }
  }while(dt>1e-8)
 }
 return {init,step}
})()

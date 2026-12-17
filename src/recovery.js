// A race return is a change of pose, not a new start. Keep the clock,
// earned gates, vehicle damage, tire condition and consumables intact.
const RaceRecovery=(()=>{
 const forming=r=>(r.c.meridian||r.c.park)&&!r.started
 function init(r){
  const p=r.path[0],dx=x-p.x,dz=z-p.z
  const grid=forming(r)?min(-1,dx*p.A+dz*p.B):0
  r.recovery={grid,d:grid,lane:dx*p.B-dz*p.A,gate:-1,away:0,wrong:0,late:0,
   shield:0,notice:0,count:0,width:r.c.park?r.width:r.c.meridian?8:streetWidth(r.c)}
 }
 function streetWidth(c){
  if(c===courses[2]||c===courses[6])return 6.6
  return c===courses[4]||c===courses[5]?10:9
 }
 // Cache a slice of the current lap. Projecting onto the entire circuit
 // could put a car on the wrong side of a hairpin, or ahead by a lap.
 function section(r,s){
  const grid=forming(r)
  if(s.gate===r.gate&&s.forming===grid)return
  const lower=grid?s.grid:r.gates[r.gate-1]||0
  s.upper=grid?0:r.gates[r.gate]
  s.base=r.lengthM&&!grid?floor((lower+.000001)/r.lengthM)*r.lengthM:0
  // A street checkpoint credits cars as they enter its 12 m circle.
  s.lower=r.c.park||r.c.meridian?lower:max(0,lower-12)
  if(s.d>s.upper||s.d<s.lower-.01){s.d=s.lower;s.lane=0}
  s.gate=r.gate;s.forming=grid
  const path=r.path
  let i=0,j=path.length-1
  while(i<j){
   const k=floor((i+j+1)/2)
   if(path[k].s<=s.lower-s.base)i=k;else j=k-1
  }
  s.first=i
  while(i+1<path.length&&path[i+1].s<s.upper-s.base)i++
  s.last=i
 }
 function project(r,s){
  let error=Infinity
  for(let i=s.first;i<=s.last;i++){
   const p=r.path[i],start=p.s+s.base,dx=x-p.x,dz=z-p.z
   const along=dx*p.A+dz*p.B,lane=dx*p.B-dz*p.A
   const u=clamp(along,s.forming?s.grid:max(0,s.lower-start),min(p.l,s.upper-start))
   const d2=(along-u)**2+lane*lane
   if(d2>=error)continue
   error=d2;s.tangent=p;s.laneNow=lane;s.at=start+u
   s.past=i===s.last?along-u:0
  }
  return sqrt(error)
 }
 // Car dimensions are half extents. Test the other car's projection in
 // our frame so a vacant adjacent lane remains available on a busy grid.
 function occupied(r,X,Z,a,margin){
  if(!r.bots.length)return false
  const A=sin(a),B=cos(a),me=bodyGeometry(models[vehicle])
  for(const b of r.bots){
   if(b.done)continue
   const dx=b.x+(b.ox||0)-X,dz=b.z+(b.oz||0)-Z
   if(abs(dx)>24||abs(dz)>24)continue
   const da=b.a+(b.oa||0)-a,cs=abs(cos(da)),sn=abs(sin(da))
   const w=b.spec?.width||1,l=b.spec?.len||2.5
   if(abs(dx*B-dz*A)<me.width+w*cs+l*sn+margin&&
      abs(dx*A+dz*B)<me.length+l*cs+w*sn+margin)return true
  }
  return false
 }
 function pose(r,s){
  // Leave enough road to cross a missed timing line again. Never move
  // ahead of the last valid point to avoid a car occupying that space.
  const target=max(s.lower,min(s.d,s.upper-5))
  const lane=clamp(s.lane,-2.55,2.55)
  for(const back of [0,6,12]){
   const d=max(s.lower,target-back)
   for(const offset of [lane,-2.55,2.55,0]){
    const [X,Z,a]=racePoint(r,d,offset)
    if(!occupied(r,X,Z,a,.5))return [X,Z,a,d,offset]
   }
   if(d===s.lower)break
  }
  return [...racePoint(r,target,lane),target,lane]
 }
 function halt(){
  speed=lat=omega=steering=steer=drift=driftSide=powerSlide=slide=slip=longAcc=0
  curb=curbPitch=curbRoll=heave=heaveSpeed=bumpLoad=roll=dive=rollRate=pitchRate=0
  shock=shockV=punch=punchV=hop=hopV=bump=hitTimer=impactGlide=markTimer=0
  spinFront=spinRear=wheelUse=tractionCut=brakeCycle=brakePressure=gasBrake=0
  shiftHold=torqueCut=lastGear=launch=0;armed=false;selectedGear=1
  for(const v of [wheelRise,damperVelocity,compression,brakeSlip,releaseValve])v.fill(0)
  for(const t of tireState)t.load=t.ratio=t.angle=t.rim=t.fx=t.fy=t.brake=t.travel=0
  const h=runningGear
  h.initialized=false;h.ax=h.ay=h.flip=h.rate=h.rest=h.clutch=h.regen=0
  stopTrace=rubberAnchor=null;wakeSamples.length=0
  orbit=tilt=0;drag=null;dirty=true;probeFlags=-1
 }
 function restore(r){
  if(!r?.recovery||r.finished||r.time<0)return false
  const s=r.recovery
  section(r,s)
  const [X,Z,a,d,lane]=pose(r,s)
  x=X;z=Z;angle=yaw=a
  halt()
  s.d=d;s.lane=lane;s.away=s.wrong=s.late=0;s.count++
  s.shield=1.15;s.notice=1.45
  if(r.c.park){r.prevX=X;r.prevZ=Z;r.off=0;r.missed=false}
  if(r.c.meridian){r.pit=0;r.pitZone=r.pitDone=false;r.progress=d}
  if(r.mode===2)r.chain=0
  return true
 }
 function update(r,dt){
  const s=r.recovery
  if(!s||r.finished||r.time<0)return
  s.notice=max(0,s.notice-dt)
  // Do not re-enable contacts inside a passing car, even at low speed.
  if(s.shield>0)s.shield=s.shield>dt?s.shield-dt:occupied(r,x,z,yaw,.06)?.05:0
  section(r,s)
  // The same timing line is shared with the recessed PIR pit lane. Treat
  // the approach, service apron and exit as part of the course after
  // the first start. A missed start still needs a return to the grid.
  if(r.c.meridian&&(!s.forming||x<=r.path[0].x)&&x>=-3265&&x<=-2300&&
     z>=1073&&z<1107&&r.path[s.last].z===r.path[0].z){
   s.away=s.wrong=s.late=0
   return
  }
  const gap=project(r,s),p=s.tangent
  const forward=p.A*sin(yaw)+p.B*cos(yaw)
  const velocity=speed*forward+lat*(p.A*cos(yaw)-p.B*sin(yaw))
  const beyond=gap-s.width
  const reversed=velocity< -3.5||forward<-.58&&velocity<.5
  const stuck=!!runningGear.rest||beyond>-.8&&abs(speed)<1&&forward<.52
  s.away=beyond>2.5||stuck?s.away+dt:0
  s.wrong=reversed?s.wrong+dt:0
  // Aurelia scores a swept crossing. A car can stop just past the
  // line after missing the posts, even inside the usual verge allowance.
  s.late=r.missed||s.past>.05?s.late+dt:0
  if(s.away>=(beyond>22?.075:beyond>8?.33:.94)||s.late>=.28||s.wrong>=1.4){
   restore(r)
   return
  }
  if(beyond<-.2&&forward>.55&&velocity>=-.5&&s.past<=0&&!runningGear.flip&&
     abs(omega)<1.8&&hop<.28&&s.at>s.d){
   s.d=s.at;s.lane=s.laneNow
  }
 }
 return {init,update,restore,protected:r=>r?.recovery?.shield>0,
  message:r=>r?.recovery?.notice>0?'Back on track':''}
})()

// Contact solver. World X/Z velocities, metric dimensions, angular speed in rad/s.
const barriers=[],wreckage=[],dents=[],tireMarks=[]
let shock=0,shockV=0,punch=0,punchV=0,hop=0,hopV=0,bump=0,markTimer=0,damage=0
function wallContact(x,z,w,d,a=0){barriers.push({x,z,w:w/2,d:d/2,a})}
const cells=new Map(),cellID=(a,b)=>a+512*b
function prepareWalls(){
 for(let [w,start,end,dir] of [[514,-598,178,-1],[343,509,1027,1]]){
  for(let s of [-1,1]){

   if(s>0&&dir<0){wallContact(209.8,178,399.6,.7);wallContact(472.2,178,83.6,.7)}
   else wallContact((w+10)*.5*s,dir<0?end:start,w-10,.7)
  }

 }
 for(let s of [-1,1])wallContact(9.8*s,343.5,.54,331)
 for(let b of [...obstacles,...barriers]){
  const pad=b.a?Math.hypot(b.w,b.d):0
  const ex=(pad||b.w)+7,ez=(pad||b.d)+7
  for(let i=floor((b.x-ex)/24);i<=floor((b.x+ex)/24);i++)
   for(let j=floor((b.z-ez)/24);j<=floor((b.z+ez)/24);j++){
    let id=cellID(i,j);if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(b)
   }
 }
 for(let b of parkedCars){b.park=true;b.a=b.s===1?0:PI}
 let serial=0
 for(let b of [...movers,...parkedCars]){
  b.serial=serial++;b.crush=null
  b.ox=0;b.oz=0;b.oa=0;b.vx=0;b.vz=0;b.spin=0;b.stun=0
  if(typeof streetVehicle==='function')streetVehicle(b,!!b.park)
 }
}
// Maintain separate contact patches for the front, rear and sides. A
// later light scrape must never straighten a panel on the opposite end.
function markTraffic(b,u,v,nx,nz,power,span){
 const marks=b.crush??=[]
 const prior=marks.find(d=>hypot(d[0]-u,d[1]-v)<.41&&d[2]*nx+d[3]*nz>.8)
 if(prior){
  prior[4]=max(prior[4],power)
  prior[5]=max(prior[5],span)
 }else marks.push([u,v,nx,nz,power,span])
 marks.sort((a,b)=>b[4]-a[4])
 if(marks.length>4)marks.length=4
}
function recoverTraffic(b,dt){
 const stalled=b.stun>0
 b.stun=max(0,b.stun-dt)
 // Dissipate the impulse through tire friction. Keep stopped wrecks
 // in place while visible and steer recoverable vehicles back gradually.
 const nearby=abs(b.x+b.ox-x)<460&&abs(b.z+b.oz-z)<460
 const stay=nearby&&!b.rival&&(b.park||b.stranded||b.crush?.[0]?.[4]>.63)
 if(stay&&!b.park)b.stun=max(b.stun,.04)
 const sliding=b.stun>0||stay, k=sliding?0:2.1
 if(stalled&&!sliding&&nearby&&!b.rival&&!b.park&&typeof resumeTraffic==='function')resumeTraffic(b)
 const velocity=hypot(b.vx,b.vz)
 const loss=sliding?min(1,dt*((rain?3.7:6.1)/max(.001,velocity)+.58)):min(1,dt*3)
 b.vx=b.vx*(1-loss)-b.ox*k*dt;b.vz=b.vz*(1-loss)-b.oz*k*dt
 b.spin+=(-b.oa*k-b.spin*(sliding?2.3:3.1))*dt
 if(b.rolls&&sliding&&velocity>.05){
  const a=b.a+b.oa,r=b.donor?.radius||.338,d=(b.vx*sin(a)+b.vz*cos(a))*dt
  for(let i=0;i<4;i++)b.rolls[i]+=(d-(i%2?1:-1)*b.spin*dt*(b.donor?.hub||.85))/r
 }
 b.ox=clamp(b.ox+b.vx*dt,-12,12);b.oz=clamp(b.oz+b.vz*dt,-12,12)
 if(abs(b.ox)===12&&b.vx*b.ox>0)b.vx=0
 if(abs(b.oz)===12&&b.vz*b.oz>0)b.vz=0
 b.oa+=b.spin*dt
 if(abs(b.oa)>PI)b.oa=Math.atan2(sin(b.oa),cos(b.oa))
 if(!nearby&&!sliding&&!b.rival)b.crush=null
}
function crashSound(force){
 if(!ac||mute)return
 if(fieldAudio?.collision(force))force*=.48
 let t=ac.currentTime
 let buf=ac.createBuffer(1,ac.sampleRate*.62,ac.sampleRate),data=buf.getChannelData(0)
 for(let j=0;j<data.length;j++){let p=j/ac.sampleRate;data[j]=(Math.random()*2-1)*(.55+.45*sin(p*181))*Math.exp(-p*7.7)}
 for(let [hz,offset,level] of [[215,0,1.85],[2450,.018,.33],[7800,.11,.18]]){
  let s=ac.createBufferSource(),eq=ac.createBiquadFilter(),g=ac.createGain()
  s.buffer=buf;eq.type='bandpass';eq.frequency.value=hz;g.gain.value=level*force
  s.connect(eq);eq.connect(g);g.connect(mixNodes.collision);s.start(t+offset)
 }
 let o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(123,t);o.frequency.exponentialRampToValueAtTime(31,t+.28)
 g.gain.value=.59*force;g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g);g.connect(mixNodes.collision);o.start(t);o.stop(t+.36)
}
// Keep a copy of only the active, damaged body. A wheel or cabin rebuild
// discards this snapshot. Always start from the original mesh on repair.
let pristineBody=null,needsCrush=false
function restorePanels(){
 if(!pristineBody)return
 const {offset,bytes}=pristineBody
 new Uint8Array(E.memory.buffer,offset,bytes.length).set(bytes)
 pristineBody=null
 needsCrush=dents.length>0
}
// Only remove a housing if it protrudes from the door and fits in a
// small, isolated cluster. Flat or integrated mirrors stay attached.
function releaseMirror(view,side,bit){
 const {width,roof}=bodyGeometry(models[vehicle])
 const wb=models[vehicle].wb,low=.53*roof,high=.94*roof,limit=.47*wb
 const n=view.byteLength/4
 const points=new Float32Array(view.buffer,view.byteOffset,n)
 const flags=new Int32Array(view.buffer,view.byteOffset,n)
 let tip=0,y=0,z0=0
 for(let i=0;i<n;i+=22){
  if(flags[i+21]&4194304)continue
  for(let j=i;j<i+18;j+=6){
   const u=side*points[j],v=points[j+1],p=points[j+2]
   if(u>tip&&v>low&&v<high&&p>-.06&&p<limit){tip=u;y=v;z0=p}
  }
 }
 if(tip<width+.037)return
 let count=0,Y=0,Z=0
 for(let i=0;i<n;i+=22){
  if(flags[i+21]&4194304)continue
  const u=side*points[i],v=points[i+1],p=points[i+2]
  if(u<tip-.053||v<low||v>high||p<-.06||p>limit)continue
  if(abs(y-v)>.205||abs(z0-p)>.226)return
  Y+=v;Z+=p;count++
 }
 if(count<8)return
 y=Y/count;z0=Z/count
 const plane=max(tip-.197,width-.023)
 for(let i=0;i<n;i+=22){
  if(flags[i+21]&4194304)continue
  if(side*(points[i]+points[i+6]+points[i+12])<3*plane||
     abs(points[i+1]+points[i+7]+points[i+13]-3*y)>.42||
     abs(points[i+2]+points[i+8]+points[i+14]-3*z0)>.63)continue
  // Degenerate just this triangle in the scratch mesh. No reindexing or
  // changes to the other parts' material and texture offsets.
  for(let j=i;j<i+3;j++)points[j+6]=points[j+12]=points[j]
 }
 if(runningGear.detached&bit)return
 runningGear.detached|=bit
 const c=cos(yaw),s=sin(yaw),u=side*(tip-.097)
 wreckage.push({x:x+c*u+s*z0,z:z-s*u+c*z0,y,
  vx:s*speed*.3+side*c*1.76,vz:c*speed*.3-side*s*1.76,vy:2.19,yaw:yaw+side*.23,
  life:5.1,sparks:false,kind:3,size:.119,c:paint})
}
function looseHousing(p,y){
 const c=cos(p.yaw),s=sin(p.yaw),r=p.size
 const point=(a,b,d)=>[p.x+r*(c*a+s*d),y+r*b,p.z+r*(c*d-s*a)]
 const ring=(i,edge)=>point(cos(tau*i/10)*edge,sin(tau*i/10)*edge*.52,edge<1?.465:-.33)
 for(let j=0;j<10;j++){
  const a=ring(j,1),b=ring(j+1,1),d=ring(j,.76),e=ring(j+1,.76)
  quad(a,b,e,d,p.c,plastic)
  tri(d,e,point(0,0,.76),p.c,plastic)
  tri(a,b,point(0,0,-.36),j<6?0x8892a4:0xc5d5e0,plastic)
 }
}

function refreshPanels(){
 if(!needsCrush||!dents.length)return
 const [first,last]=carRanges[vehicle]
 const offset=E.carStorage(first,last)
 if(!offset)return
 const view=new Uint8Array(E.memory.buffer,offset,(last-first)*88)
 if(pristineBody&&pristineBody.offset===offset&&pristineBody.bytes.length===view.length)
  view.set(pristineBody.bytes)
 else pristineBody={offset,bytes:view.slice()}
 if(runningGear.mirrors&&!(typeof editionCabin!=='undefined'&&editionCabin)){
  if(runningGear.mirrors&1)releaseMirror(view,-1,1)
  if(runningGear.mirrors&2)releaseMirror(view,1,2)
 }
 E.foldBody(first,last)
 needsCrush=false
}
function damageReadout(){
 const h=runningGear
 if(h.rest)return 'OVERTURNED'
 if(h.flip)return ''
 if(tireState.some(t=>t.flat>.5))return 'FLAT TIRE'
 if(tireState.some(t=>t.fade>.11))return 'BRAKE FADE'
 if(h.coolant>116)return 'OVERHEAT'
 if(h.engine>.42)return 'ENGINE'
 if(abs(h.toe)>.012)return 'ALIGNMENT'
 return ''
}
function showCondition(){
 const h=runningGear
 const body=$('carCondition')
 body.textContent=['Body '+round(100*(1-damage))+'%','Drive '+round(100*(1-h.engine))+'%',
  'Brakes '+round(100*(1-h.brakes))+'%',h.lamps?'Lamp out':'Lights OK'].join(' · ')
 const grades=$('tireGrades')
 tireState.forEach((t,i)=>{
  const g=grades.children[i],value=round(t.temp)
  g.children[1].textContent=value+'°'
  g.children[2].textContent=t.flat>.38?'Flat':round((1-t.wear)*100)+'%'
  g.classList.toggle('worn',t.bent>.36||t.flat>.3||t.wear>.65||value>108)
 })
 const notes=[]
 if(typeof Dispatch!=='undefined'&&Dispatch.paidCar?.())notes.push('Repair due $'+Dispatch.bill().repair.toFixed(2))
 if(h.absorbed>0)notes.push('Crush '+(h.absorbed/1000).toFixed(1)+' kJ')
 if(h.scrape>25)notes.push('Scrape '+(h.scrape/1000).toFixed(1)+' kJ')
 const rotor=max(...tireState.map(t=>t.rotor))
 if(rotor>85)notes.push('Disc '+round(rotor)+' °C'+(tireState.some(t=>t.fade>.11)?' · Brake fade':''))
 if(h.cooling>.2)notes.push('Coolant '+round(h.coolant)+' °C')
 if(h.gearbox>.26)notes.push('Slow shifts')
 if(h.detached)notes.push('Mirror lost')
 if(h.rest)notes.push('Overturned')
 if(abs(h.toe)>.012)notes.push('Alignment')
 $('impactDetail').textContent=notes.length?notes.join(' · '):'Tread remaining and temperature in °C'
}
function crackedGlass(project){
 const h=runningGear
 if(!h.glass)return
 const contact=dents.find(d=>d[3]<-.62)||dents[0]
 const side=contact&&contact[0]<0?-1:1
 const [x,y]=project(side<0?-.215:.49,-.126)
 const radius=clamp(h.glass,.1,1)*min(w,canvas.height)*.31
 ctx.save()
 ctx.translate(x,y)
 ctx.strokeStyle='rgba(222,240,255,.54)';ctx.lineWidth=clamp(.00062*w,.6,1.42)
 const spoke=(i,k)=>{
  let a=i*.711+.14*sin(k*7.93+i*4.22),r=radius*k*.129*(.69+.27*cos(i*1.16))
  return [cos(a)*r,sin(a)*r]
 }
 ctx.beginPath()
 for(let i=0;i<9;i++){
  ctx.moveTo(0,0)
  for(let k=1;k<8;k++){
   const p=spoke(i,k)
   ctx.lineTo(...p)
   if((k+i)%3===0&&k<5){ctx.lineTo(...spoke((i+1)%9,k+.27));ctx.moveTo(...p)}
   if(k===4||k===6){
    const v=spoke(i,k+1)
    ctx.lineTo(1.1*p[0]+.16*v[1],p[1]-.31*v[0]);ctx.moveTo(...p)
   }
  }
 }
 ctx.stroke();ctx.restore()
}
function repair(){
 restorePanels();needsCrush=false
 wakeSamples.length=0
 impactGlide=0
 rubberAnchor=null
 resetChassis()
 wreckage.length=dents.length=0
 damage=hitTimer=0;E.clearDamage();shock=shockV=punch=punchV=hop=hopV=bump=0
}
function bodyGeometry(v){
 const width=v.width??(vehicle===2?.953:1.018)
 const length=v.len??[2.363,2.5,2.075,2.338][vehicle]
 const roof=typeof edition!=='undefined'&&edition?.bounds?.roof||1.05+v.height*.97
 return {width,length,roof}
}
// The gravitational barrier depends on actual track and centre of mass.
// A low side impulse is a suspension jolt. Only a trip with enough angular
// energy to lift the CG past the outside tire can become a rollover.
function tripVehicle(change,side){
 const v=models[vehicle],h=runningGear
 if(h.flip||h.rate||physicsMode===0||v.len>4)return
 if(typeof Dispatch!=='undefined'&&Dispatch.started&&Dispatch.state.car>=16)return
 const {width,roof}=bodyGeometry(v)
 const half=v.hub??width-.14,cg=v.height
 const inertia=(width*width+roof*roof*.25)/3+cg*cg+half*half
 const rate=abs(change)*max(0,cg-.154)/inertia
 const barrier=9.81*(Math.hypot(half,cg)-cg)
 if(rate*rate*inertia*.5<barrier*1.2)return
 h.flip=.001*Math.sign(side)
 h.rate=clamp(rate,0,10.5)*Math.sign(side)
 h.foot=half;h.roof=roof;h.rest=0
 launch=0;drift=0;gasBrake=0;h.initialized=false
 if(typeof selectView==='function'&&(cam===2||cam===3))selectView(0)
}
function tumble(dt){
 const v=models[vehicle],h=runningGear,g=9.81,angle0=h.flip
 const quarter=PI/2,side=sin(angle0),up=cos(angle0)
 const half=h.foot,cg=up>0?v.height:h.roof-v.height
 // The active support switches between the tire, door sill and roof rail.
 // Lose angular energy on each contact with the road.
 if(h.rate){
  const radius=up>0?half:half*.868
  const slope=Math.sign(side)*radius*up-Math.sign(up)*cg*side
  const I=(half*half+h.roof*h.roof*.25)/3+radius*radius+cg*cg
  h.rate+=dt*(-g*slope/I-.29*h.rate)
  h.flip+=dt*h.rate
  if(floor(angle0/quarter)!==floor(h.flip/quarter)){
   h.rate*=.57
   const section=round(h.flip/quarter)
   const contactEnergy=abs(h.rate)
   if(contactEnergy>.57){
    damage=min(1,damage+.018*contactEnergy)
    if(section%4!==0)h.glass=max(h.glass,min(1,contactEnergy*.39))
    if(typeof Dispatch!=='undefined')Dispatch.recordDamage?.(true)
    crashSound(min(.68,contactEnergy*.19))
    hopV=max(hopV,min(.86,contactEnergy*.214))
   }
   if(contactEnergy<.43){
    h.rest=section%4
    h.flip=h.rest*quarter;h.rate=0
    if(h.rest&&typeof document!=='undefined')flash(race?'Overturned · Returning to track':'Overturned · Reset position')
   }else if(!h.flip)h.flip=Math.sign(h.rate)*.0001
  }
 }
 const dx=x,dz=z,heading=yaw
 const d=Math.hypot(speed,lat),loss=dt*(rain?3.67:5.4)
 const drag=d?max(0,1-loss/d):0
 let rot=omega*dt,along=speed*cos(rot)+lat*sin(rot)
 lat=(lat*cos(rot)-speed*sin(rot))*drag;speed=along*drag
 omega*=Math.exp(-1.29*dt);yaw+=rot
 x+=dt*(sin(yaw)*speed+cos(yaw)*lat)
 z+=dt*(cos(yaw)*speed-sin(yaw)*lat)
 roll*=Math.exp(-10*dt);dive*=Math.exp(-10*dt)
 for(let t of tireState)t.rim*=Math.exp(-dt*.97)
 for(let i=0;i<4;i++)wheelRoll[i]=(wheelRoll[i]+tireState[i].rim*dt/(v.wheelRadii?.[i]??axleRadius(v)))%tau
 angle=smooth(angle,yaw,6,dt)
 contacts(dt,dx,dz,heading)
}
function damagedPose(){
 const h=runningGear,t=tireState
 let s=sin(h.flip),c=cos(h.flip),foot=0
 if(h.flip){
  // Use the hull of the loaded body so a coupe and a van rest on their
  // actual rooflines when turned over. Include tire contact points.
  foot=max(0,abs(s)*h.foot)
  const hull=typeof edition!=='undefined'&&edition?.bounds?.points
  if(hull){
   for(let j=0;j<hull.length;j+=3)foot=max(foot,-hull[j]*s-hull[j+1]*c)
  }else foot=abs(s)*h.foot+max(0,-h.roof*c)
 }
 E.crashPose(s,c,foot,h.lamps,t[0].bent,t[1].bent,t[2].bent,t[3].bent,t[0].flat,t[1].flat,t[2].flat,t[3].flat)
 refreshPanels()
}
// Distance to the clipped pressure patch in local right/forward axes.
// Project the part onto the segment, not the X or Z bounding interval.
// On a slanted impact the affected wheels, lights and doors can differ.
function panelDistance(u,z,a,b,dx,dz,span){
 const t=clamp((u-a)*dz-(z-b)*dx,-span,span)
 return Math.hypot(u-a-t*dz,z-b+t*dx)
}
function onImpact(a,b,nx,nz,strength,work,span,lateral,scrape=0,tangentSpeed=0){
 const h=runningGear,v=models[vehicle]
 const abrasion=scrape/v.mass
 if(strength<.94&&abrasion<.42)return
 const {width,length}=bodyGeometry(v)
 const sx=sin(yaw),cx=cos(yaw),dx=cx*nx-sx*nz,dz=sx*nx+cx*nz
 const frontal=abs(dz)>.65,nearFront=frontal&&dz<0,side=a<0?-1:1
 span=clamp(span,0,frontal?width:length)
 // Only debounce the actual panel already touching a barrier. Keep a
 // second impact on a different corner, even within the same tick.
 const match=dents.find(d=>Math.hypot(a-d[0],b-d[1])<.34&&dx*d[2]+dz*d[3]>.81)
 if(hitTimer>0&&match&&match===h.lastPanel&&strength<h.impact*.75&&scrape<=h.scrape*1.2+150)return
 // Shape the crush zone using the axle overhang, door length and loaded
 // contact width. A broad barrier distributes load across both rails.
 // Tangential work strips paint, with only a shallow metal displacement.
 const reach=frontal?clamp(length-.5*v.wb,.52,1.24):clamp(.26*v.wb,.55,.99)
 const support=clamp(span/(frontal?width:.57*v.wb),0,1)
 const shell=clamp((.61+.39*reach)*(1.11-.11*support)*(v.style==='classic'?1.08:1),.79,1.21)
 const scuff=clamp(.035*sqrt(abrasion),0,.151)
 const power=clamp(max(scuff,(strength-.8)/25*shell),.003,1)
 const health=clamp((strength-4)/25,0,1)
 const rattle=clamp((strength-.75)/19,0,1)
 const gap=(u,z)=>panelDistance(u,z,a,b,dx,dz,span)
 if(!frontal&&strength>8&&gap(side*width,.46)<.5)h.mirrors|=side<0?1:2
 if(!hitTimer||strength>h.impact*1.15)crashSound(clamp(strength/22,.033,1),work)
 hitTimer=.038+.112*rattle;bump=max(bump,rattle);h.impact=strength;h.absorbed=work;h.scrape=scrape
 shockV=clamp(shockV+dx*rattle*2.47,-3.5,3.5)
 punchV=clamp(punchV+dz*rattle*1.37,-2,2)
 hopV=max(hopV,max(0,rattle-.53)*1.13)
 const radius=(frontal?.68+.46*power:.52+.24*power)*(.85+.17*reach+.11*support)
 // Sliding carries a scratch along the face. Never let this extra paint
 // damage enlarge the patch used for suspension or headlight breakage.
 const trail=min(frontal?.24:.71,abs(tangentSpeed)*.032)*clamp(abrasion*.33,0,1)
 const markSpan=min(span+trail,frontal?width:length)
 h.lastPanel=match
 if(match){match[4]=min(1,Math.hypot(match[4],power));match[5]=max(match[5],radius);match[6]=max(match[6],markSpan)}
 else{
  if(dents.length===12){
   let k=0
   for(let i=1;i<12;i++)if(dents[i][4]<dents[k][4])k=i
   if(power>dents[k][4])dents.splice(k,1)
  }
  if(dents.length<12){
   h.lastPanel=[a,b,dx,dz,power,radius,markSpan]
   dents.push(h.lastPanel)
  }
 }
 damage=min(1,damage+clamp((work+.17*scrape)/(v.mass*960),.0003,.85))
 const tough=physicsMode===0?.25:physicsMode===1?.68:1
 const energy=health*tough
 // Corner damage generally misses the powertrain. Front and rear drives
 // concentrate gearbox failures at different ends of the chassis.
 const center=frontal?1-.38*clamp((abs(a)-span)/width,0,1):.82
 const powered=nearFront?(v.awd??.2):1-(v.awd??.2)
 h.engine=min(1,h.engine+energy*energy*center*(nearFront?.79:frontal?.43:.27))
 h.cooling=min(1,h.cooling+center*(nearFront?.93:.08)*energy)
 h.gearbox=min(1,h.gearbox+energy*energy*center*(frontal?.31+.29*powered:.17))
 h.glass=max(h.glass,clamp((strength-14)*.061,0,1)*(nearFront?1:.47))
 // Contact width is the clipped patch, not the whole bumper on a sideswipe.
 for(let i=0;i<4;i++){
  const position=(i&1?1:-1)*(v.hub??width-.16),axle=(i<2?1:-1)*v.wb*.5
  const delta=gap(position,axle)
  const load=clamp((1.42-delta)/(frontal?.74:1),0,1)
  const wheel=tireState[i]
  wheel.bent=min(1,wheel.bent+energy*load)
  wheel.flat=max(wheel.flat,clamp((energy*load-.44)*3.4,0,1))
  h.brakes=min(1,h.brakes+load*energy*.23)
  const lens=(i&1?1:-1)*(v.hub??width-.22)
  if(strength>9&&gap(lens,(i<2?1:-1)*(length-.12))<.54)h.lamps|=1<<i
 }
 h.toe=.028*(tireState[1].bent-tireState[0].bent)+.014*(tireState[3].flat-tireState[2].flat)
 if(typeof Dispatch!=='undefined')Dispatch.recordDamage?.(true)
 if(power>.23&&typeof document!=='undefined'){
  const paid=typeof Dispatch!=='undefined'&&Dispatch.paidCar?.()
  flash((h.engine>.36?'Engine damaged':h.lamps?'Lamp damage':'Impact')+(race?'':paid?' · Fleet for repairs':' · Repair & reset'))
 }
 E.clearDamage()
 for(const d of dents)E.dent(...d)
 needsCrush=true
 if(abs(dx)>.7&&strength>9)tripVehicle(abs(lateral),Math.sign(dx))
 if(strength<5)return
 const X=x+a*cx+b*sx,Z=z-a*sx+b*cx
 const carry=clamp(tangentSpeed*.69,-27,27)
 for(let i=0;i<4+power*32&&wreckage.length<164;i++){
  const sparks=i%4===0,q=rnd()*tau,r=(1+rnd()*6)*power
  const kind=i%7===1&&power>.61?2:i%3===1?1:0
  const shift=(rnd()*2-1)*span
  wreckage.push({x:X+nx*.11+nz*shift,y:.31+rnd()*.47,z:Z+nz*.11-nx*shift,
   vx:nx*r+sin(q)*r+nz*carry,vz:nz*r+cos(q)*r-nx*carry,vy:1.1+rnd()*power*4.5,yaw:q,
   life:sparks?.17+rnd()*.21:2.66+rnd()*2.15,sparks,kind,
   size:(.013+rnd()*.048)*(kind===2?2.7:1),
   c:kind===1?pick([0xa0bfc9,0xb5d9eb,0xeaf6ff]):pick([paint,0x292832,0x9a9c9f,0x151719,0x46454a])})
 }
}
// Return the face with its normal closest to the chosen contact normal.
// Coordinates along the contact tangent are sorted, to allow interval clipping.
function impactFace(c,s,w,d,tx,tz,nx,nz,sign,shift){
 const nr=c*nx-s*nz,nf=s*nx+c*nz
 let right=abs(nr)>abs(nf)
 const scale=right?Math.sign(nr)*w*sign:Math.sign(nf)*d*sign
 const mid=shift+(right?c*tx-s*tz:s*tx+c*tz)*scale
 const extent=abs(right?s*tx+c*tz:c*tx-s*tz)*(right?d:w)
 const depth=(right?nr:nf)*scale
 const slope=(right?nf:nr)/(right?s*tx+c*tz:c*tx-s*tz)
 return {lo:mid-extent,hi:mid+extent,normal:t=>depth+(t-mid)*slope}
}
// Player and race opponents share the swept contact solver. Each body
// keeps its own velocities. A contact never adds a spring to the race line.
function rivalHit(b,dv,X,Z,work){
 if(dv<=.95)return
 RivalPhysics.impact(b,dv,X,Z)
 RivalFX.impact(b,dv,X,Z,work)
}
const RaceContacts={
 capture(r){
  for(const b of r.bots){b.prevRaceX=b.x;b.prevRaceZ=b.z}
 },
 step(r,dt){
  const a=r.bots
  for(let i=0;i<a.length;i++){
   const b=a[i]
   if(b.done)continue
   const dx=b.x-b.prevRaceX,dz=b.z-b.prevRaceZ
   if(!(dx*dx+dz*dz<max(4,160*dt)**2)){b.prevRaceX=b.x;b.prevRaceZ=b.z}
   solveVehicle(dt,b.prevRaceX,b.prevRaceZ,b,r,i)
  }
 }
}
function solveVehicle(dt,oldX,oldZ,bot,field,index){
 let X0=bot?bot.x:x,Z0=bot?bot.z:z,spinA=bot?bot.spin:omega
 const heading=bot?bot.a:yaw,s=sin(heading),c=cos(heading),cfg=bot?bot.spec:models[vehicle]
 const forward=bot?bot.v:speed,right=bot?bot.lat:lat
 const w=bot?cfg.width:bodyGeometry(cfg).width,d=bot?cfg.len:bodyGeometry(cfg).length
 const im=1/cfg.mass,ii=1/yawInertia(cfg)
 let changed=false,vx=s*forward+c*right,vz=c*forward-s*right
 function solve(b,mobile){
  const racer=mobile&&b.rival
  let bx=mobile?b.x+b.ox:b.x,bz=mobile?b.z+b.oz:b.z
  const bw=mobile?b.spec?.width??.936:b.w,bd=mobile?b.spec?.len??2.27:b.d
  let dx=X0-bx,dz=Z0-bz
  const motionX=X0-oldX,motionZ=Z0-oldZ
  // Use relative displacement for moving rivals. Do not treat a track
  // recovery as a one-tick, high-speed drive across the whole field.
  let travelX=racer?b.x-(b.prevRaceX??b.x):0,travelZ=racer?b.z-(b.prevRaceZ??b.z):0
  if(mobile&&!racer&&Number.isFinite(b.lastStreetX)&&Number.isFinite(b.lastStreetZ)){
   travelX=bx-b.lastStreetX;travelZ=bz-b.lastStreetZ
  }
  if(travelX*travelX+travelZ*travelZ>max(4,dt*160)**2)travelX=travelZ=0
  const maxD=b.a||mobile?bw+bd:0
  if(abs(dx)>(maxD||bw)+d+w+abs(motionX)+abs(travelX)||abs(dz)>(maxD||bd)+d+w+abs(motionZ)+abs(travelZ))return
  const A=mobile?b.a+b.oa:b.a||0,S=sin(A),C=cos(A)
  let nx=0,nz=0,depth=1e5,enter=-1,exit=1,hitX=0,hitZ=0
  // Slab times on all four separating axes, including narrow poles.
  // Angles are sampled per 120 Hz tick. Translation is swept continuously.
  function axis(u,v){
   const radius=w*abs(c*u-s*v)+d*abs(s*u+c*v)+bw*abs(C*u-S*v)+bd*abs(S*u+C*v)
   const end=dx*u+dz*v,travel=(motionX-travelX)*u+(motionZ-travelZ)*v,start=end-travel
   const sep=radius-abs(end)
   if(sep<depth){depth=sep;let side=end<0?-1:1;nx=u*side;nz=v*side}
   if(abs(travel)<1e-8)return sep>0
   const t1=(-radius-start)/travel,t2=(radius-start)/travel
   if(min(t1,t2)>enter){
    enter=min(t1,t2)
    hitX=travel<0?u:-u;hitZ=travel<0?v:-v
   }
   exit=min(exit,max(t1,t2))
   return enter<=exit&&exit>=0
  }
  if(!axis(C,-S)||!axis(S,C)||!axis(c,-s)||!axis(s,c))return
  let remain=0
  if(enter>=0&&enter<=1){
   remain=dt*(1-enter)
   bx-=travelX*(1-enter);bz-=travelZ*(1-enter)
   X0=oldX+motionX*enter;Z0=oldZ+motionZ*enter;dx=X0-bx;dz=Z0-bz
   nx=hitX;nz=hitZ;depth=0
  }else if(depth<0)return
  const tx=nz,tz=-nx,offset=dx*tx+dz*tz
  const me=impactFace(c,s,w,d,tx,tz,nx,nz,-1,0)
  const them=impactFace(C,S,bw,bd,tx,tz,nx,nz,1,-offset)
  let l=max(me.lo,them.lo),r=min(me.hi,them.hi)
  if(r<l)r=l=(l+r)*.5
  const gap=t=>me.normal(t)+dx*nx+dz*nz-them.normal(t)
  const gl=gap(l),gr=gap(r)
  if(gl>.002||gr>.002){
   const cut=clamp((.002-gl)/(gr-gl||1),0,1)
   if(gl>gr)l+=(r-l)*cut
   else r=l+(r-l)*cut
  }
  if(r-l<.032)l=r=(l+r)*.5
  const inv=mobile?1/(b.spec?.mass||b.mass||(b.park?1880:1420+90*((b.color||0)%5))):0
  const rot=mobile?(b.spec?.wb&&b.spec.mass?1/yawInertia(b.spec):inv/(.31*bw*bw+.34*bd*bd)):0
  const ux=racer?S*b.v+C*b.lat:mobile?b.vx+S*(b.v||0):0
  const uz=racer?C*b.v-S*b.lat:mobile?b.vz+C*(b.v||0):0
  const spinB=mobile?b.spin:0
  const sep=min(depth+.001,.65)/(im+inv)
  X0+=nx*sep*im;Z0+=nz*sep*im
  if(racer){b.x-=nx*sep*inv;b.z-=nz*sep*inv}
  else if(mobile){b.ox-=nx*sep*inv;b.oz-=nz*sep*inv}
  const closing=t=>-((vx-ux)*nx+(vz-uz)*nz-spinA*t+spinB*(t+offset))
  const jA=closing(l),jB=closing(r),approach=max(jA,jB)
  if(approach<.01){
   if(remain){X0+=motionX*(1-enter);Z0+=motionZ*(1-enter)}
   return
  }
  // Resolve both endpoints together. The 2x2 effective mass matrix
  // includes yaw inertia about the two centres of gravity. A negative
  // pressure would imply pulling on an edge, so drop that endpoint.
  const K=(i,j)=>im+inv+ii*i*j+rot*(i+offset)*(j+offset)
  const k0=K(l,l),k1=K(r,r),k2=K(l,r),det=k0*k1-k2*k2
  // Bumpers spring back from a tap. Crushing sheet metal at higher
  // closing speeds absorbs considerably more of the normal impulse.
  const e=approach<1?.015:clamp((mobile?.31:.255)/(1+(approach/10)**1.55),.038,.25)
  let jl=0,jr=0
  if(r>l&&det>1e-19){
   jl=(k1*jA-k2*jB)*(1+e)/det
   jr=(k0*jB-k2*jA)*(1+e)/det
  }
  if(r===l||jl<0||jr<0||jl+jr<1e-8){
   // Compare the single-support solutions by normal work. Equal speeds
   // on an offset face still have different effective masses. Choosing
   // the first endpoint on a tie made mirrored grazes turn differently.
   if(max(0,jA)**2*k1>=max(0,jB)**2*k0){jl=(1+e)*jA/k0;jr=0}
   else{jr=(1+e)*jB/k1;jl=0}
  }
  const j=jl+jr,t=(l*jl+r*jr)/j,n=me.normal(t)
  const px=tx*t+nx*n,pz=tz*t+nz*n,qx=px+dx,qz=pz+dz
  const arm=-t,arm2=-(t+offset),ht=n,ht2=n+dx*nx+dz*nz
  const slipNow=(vx-ux)*tx+(vz-uz)*tz+spinA*ht-spinB*ht2+j*(arm*ht*ii+arm2*ht2*rot)
  const friction=(mobile?.33:.285)*(rain?.74:1)*j
  const tangentK=im+inv+ht*ht*ii+ht2*ht2*rot
  const jt=clamp(-slipNow/tangentK,-friction,friction)
  const ix=nx*j+tx*jt,iz=nz*j+tz*jt
  changed=true;vx+=ix*im;vz+=iz*im;spinA=clamp(spinA+(pz*ix-px*iz)*ii,-7.3,7.3)
  if(!bot&&approach>3.5)impactGlide=max(impactGlide,min(.54,.014*approach)*min(1,.09+.32*abs(spinA)))
  if(mobile){
   const postX=ux-ix*inv,postZ=uz-iz*inv
   b.spin=clamp(b.spin-(qz*ix-qx*iz)*rot,-7.3,7.3)
   if(racer){
    b.v=postX*S+postZ*C;b.lat=postX*C-postZ*S
    if(remain){b.x+=(postX*dt-travelX)*(1-enter);b.z+=(postZ*dt-travelZ)*(1-enter)}
   }else{
    b.vx=postX;b.vz=postZ;b.stun=1.55+min(3,approach*.09);b.v=0
   }
  }
  // Integrate J·v using the mean pre- and post-impulse velocities.
  // Friction at the contact is a separate energy sink from crush work.
  const share=im/(im+inv)
  const work=.5*(jl*jA+jr*jB)*(1-e)*share
  const scrape=max(0,-jt*(slipNow+.5*jt*tangentK))*share
  // Position the visible patch at its geometric centre. Its centre of
  // pressure (t) can be the very edge of a wide contact during a spin.
  const mid=(l+r)*.5,anchor=me.normal(mid)
  if(mobile){
   const dv=sqrt(max(0,(jl*jA+jr*jB)*(1-e)*(1-share)*inv))
   const compression=clamp((dv-.95)/23,0,1)
   const rub=clamp(.035*sqrt(scrape*(1-share)*inv/share),0,.151)
   if(max(compression,rub)>.001){
    const X=tx*mid+nx*anchor+dx,Z=tz*mid+nz*anchor+dz
    markTraffic(b,clamp(X*C-Z*S,-bw,bw),clamp(X*S+Z*C,-bd,bd),
     -nx*C+nz*S,-nx*S-nz*C,max(compression,rub),(r-l)*.5)
    if(racer)rivalHit(b,dv,clamp(X*C-Z*S,-bw,bw),clamp(X*S+Z*C,-bd,bd),work*(1-share)/share)
   }
  }
  const localX=(tx*mid+nx*anchor)*c-(tz*mid+nz*anchor)*s
  const localZ=(tx*mid+nx*anchor)*s+(tz*mid+nz*anchor)*c
  const dv=sqrt(max(0,2*work*im))
  if(bot){
   const crush=clamp(max((dv-.95)/23,.035*sqrt(scrape*im)),0,1)
   if(crush>.001){
    markTraffic(bot,localX,localZ,nx*c-nz*s,nx*s+nz*c,crush,(r-l)*.5)
    rivalHit(bot,dv,localX,localZ,work)
    if(dv>4&&typeof ac!=='undefined'&&ac&&!mute){
     const q=hypot(x-X0,z-Z0)
     if(q<65&&ac.currentTime>=(race?.soundAfter||0)){
      if(race)race.soundAfter=ac.currentTime+.095
      crashSound(min(.62,dv/36)/(1+q*q*.009))
     }
    }
   }
  }else{
   x=X0;z=Z0;omega=spinA
   onImpact(localX,localZ,nx,nz,dv,work,(r-l)*.5,(ix*c-iz*s)*im,scrape,slipNow)
  }
  if(remain){X0+=vx*remain;Z0+=vz*remain}
 }
 if(bot){
  if(field.c.park)RacePark.barriers(solve,X0,Z0)
  else{
   for(const b of cells.get(cellID(floor(X0/24),floor(Z0/24)))||[])solve(b,false)
   if(X0>1540&&typeof Lands!=='undefined')Lands.raceBarriers(solve,X0,Z0)
  }
  // Every unordered pair gets exactly one equal and opposite impulse.
  for(let j=index+1;j<field.bots.length;j++){
   const b=field.bots[j]
   if(!b.done&&abs(X0-b.x)<9&&abs(Z0-b.z)<9)solve(b,true)
  }
  bot.x=X0;bot.z=Z0;bot.spin=spinA
  if(changed){bot.v=vx*s+vz*c;bot.lat=vx*c-vz*s}
 }else{
  if(!endless&&typeof Lands!=="undefined")Lands.barriers(solve,dt)
  if(endless)trailContacts(solve)
  else for(let b of cells.get(cellID(floor(X0/24),floor(Z0/24)))||[])solve(b,false)
  if(traffic){for(let b of parkedCars)solve(b,true);for(let b of localTraffic)solve(b,true)}
  if(race&&race.bots.length&&!RaceRecovery.protected(race))for(let b of race.bots)if(!b.done)solve(b,true)
  x=X0;z=Z0;omega=spinA
  if(changed){speed=vx*s+vz*c;lat=vx*c-vz*s}
 }
}
function contacts(dt,oldX=x,oldZ=z,oldYaw=yaw){
 solveVehicle(dt,oldX,oldZ,null,null,0)
 if(wreckage.length)advanceWreckage(dt)
 hitTimer=max(0,hitTimer-dt);bump*=Math.exp(-9*dt)
 shockV+=(-shock*193-shockV*21)*dt;shock+=shockV*dt
 punchV+=(-punch*141-punchV*12)*dt;punch+=punchV*dt
 hopV-=9.81*dt;hop+=hopV*dt;if(hop<0){hop=0;hopV=-hopV*.19}
}
// Track the rear axle in world space, retaining only the last few seconds.
// The local 32 m mask follows the camera car. Each texel is 8.3 cm.
const wakeSamples=[],wakePixels=new Uint8Array(384*384)
function displaceWater(off){
 if(!rain){wakeSamples.length=0;return}
 let last=wakeSamples[wakeSamples.length-1]
 if(off||hop>.07||interiorZone(x,z)||abs(speed)<1.3){
  if(last&&last.valid)wakeSamples.push({valid:false,time:clock})
  return
 }
 let v=models[vehicle],s=sin(yaw),c=cos(yaw),width=(v.width||1)-.16
 let u=x-s*v.wb*.5,r=z-c*v.wb*.5
 let gap=last&&last.valid?hypot(last.u-u,last.r-r):Infinity
 if(gap<.19&&clock-last.time<.16)return
 wakeSamples.push({u,r,a:width*c,b:-width*s,time:clock,valid:true,join:gap<3,force:clamp(abs(speed)*.076,.25,1)})
 if(wakeSamples.length>480)wakeSamples.shift()
}
function buildWake(){
 wakePixels.fill(0)
 let life=climate===4?1.48:3.25
 while(wakeSamples.length&&clock-wakeSamples[0].time>life)wakeSamples.shift()
 for(let i=1;i<wakeSamples.length;i++){
  let a=wakeSamples[i-1],b=wakeSamples[i]
  if(!b.join||!a.valid||abs(x-b.u)>19||abs(z-b.r)>19)continue
  let strength=255*b.force*(1-(clock-b.time)/life)**2
  for(let side=-1;side<=1;side+=2){
   let X=(a.u-x+a.a*side)*12+191.5,Z=(a.r-z+a.b*side)*12+191.5
   let dx=(b.u-a.u+(b.a-a.a)*side)*12,dz=(b.r-a.r+(b.b-a.b)*side)*12
   let steps=max(1,ceil(hypot(dx,dz)))
   for(let n=0;n<=steps;n++){
    let u=X+dx*n/steps,v=Z+dz*n/steps
    if(u<2||v<2||u>=382||v>=382)continue
    for(let j=ceil(v-2);j<=v+2;j++)for(let k=ceil(u-2);k<=u+2;k++){
     let q=(u-k)**2+(v-j)**2,p=j*384+k
     if(q<4)wakePixels[p]=max(wakePixels[p],strength*min(1,(4-q)*.36))
    }
   }
  }
 }
}
let rubberAnchor=null
// Sample both rear contact patches at physics frequency. At low frame rates
// a handbrake turn still leaves continuous, curved tracks on the pavement.
function rubber(dt,off){
 displaceWater(off)
 let strength=clamp(max(slip*1.9,hitTimer*5,(keys[' ']||pad.hand)?.94:0,(brakePressure-.77)*1.85),0,1)
 const sand=off&&(z< -2853&&z> -2924||typeof Aurelia!=="undefined"&&!endless&&x>Transit.U+6090&&Aurelia.onRoad(x,z)===2)
 if(sand)strength=.33+.34*strength
 if((off&&!sand)||strength<.143||abs(speed)<(sand?.82:3)||hop>.074){rubberAnchor=null;return}
 markTimer-=dt
 if(markTimer>0)return
 markTimer=min(.041,.59/abs(speed))
 let c=cos(yaw),s=sin(yaw),v=models[vehicle],axle=v.wb*.5
 const streamed=typeof Lands!=='undefined'&&!endless&&x>1540&&Lands.extension(x,z)
 const point=(side,w)=>{
  const offset=side*(v.hub??((v.width||1)-.157))+w
  const X=x+c*offset-s*axle,Z=z-s*offset-c*axle
  const Y=streamed?Lands.height(X,Z)+.084:sand?-.047:.032
  return [X,Y,Z]
 }
 let track=[point(-1,-.093),point(-1,.093),point(1,-.093),point(1,.093)]
 if(rubberAnchor&&rubberAnchor.streamed===streamed&&rubberAnchor.sand===sand&&hypot(track[0][0]-rubberAnchor[0][0],track[0][2]-rubberAnchor[0][2])<3){
  tireMarks.push({from:rubberAnchor,to:track,sand,streamed,strength:strength*(rain?.53:1),time:clock})
  if(tireMarks.length>890)tireMarks.shift()
 }
 track.sand=sand;track.streamed=streamed;rubberAnchor=track
}
// Integrate debris at the same 120 Hz as the car, including gravity
// while the camera is elsewhere. Store its height relative to the road.
// Streamed airports and Aurelia already use world-space elevations.
function chipGround(u,v){
 return typeof Lands!=='undefined'&&!endless&&u>1250?Lands.height(u,v):E.ground(v)
}
function advanceWreckage(dt){
 for(let i=wreckage.length-1;i>=0;i--){
  const p=wreckage[i]
  p.life-=dt
  if(p.life<=0){wreckage.splice(i,1);continue}
  if(p.asleep)continue
  const base=p.base??chipGround(p.x,p.z)
  const air=Math.exp(-dt*(p.sparks?2.9:p.kind===1?1.16:.56))
  p.vx*=air;p.vz*=air
  p.x+=p.vx*dt;p.z+=p.vz*dt
  p.base=chipGround(p.x,p.z)
  p.y+=base-p.base+(p.vy-4.905*dt)*dt
  p.vy-=9.81*dt
  const deck=typeof Lands!=='undefined'&&!endless&&p.x>1540&&Lands.extension(p.x,p.z)
  const floor=(deck?.079:.024)+p.size*(p.kind===3?.5:.12)
  if(p.y<floor){
   const incoming=max(0,-p.vy)
   const bounce=p.sparks?.14:p.kind===1?.37:.26
   const speed=Math.hypot(p.vx,p.vz)
   const friction=rain?.35:p.sparks?.86:.59
   const loss=friction*(1+bounce)*incoming
   const scale=speed>.001?max(0,1-loss/speed):0
   p.y=floor
   p.vy=incoming>.53?incoming*bounce:0
   p.vx*=scale;p.vz*=scale
   if(!p.vy&&speed*scale<.065)p.asleep=true
  }
  p.yaw+=(p.vy*2+p.vx*.34)*dt
 }
}
function particles(dt,streamed=false){
 while(tireMarks.length&&clock-tireMarks[0].time>34)tireMarks.shift()
 for(let m of tireMarks){
  let {from:a,to:b,strength,time}=m
  if(m.streamed!==streamed||abs(a[0][0]-x)>147||abs(a[0][2]-z)>147)continue
  let shade=shadeColor(0xffffff,1-.696*strength*clamp((34-clock+time)/6,0,1))
  for(let j of [0,2]){
   if(!m.sand)quad(a[j],a[j+1],b[j+1],b[j],shade,asphalt|256,.035,.085)
   else {
    // Reuse the beach aggregate for the compacted tracks.
    let start=j=>[a[j][0],a[j][1]+.006,a[j][2]],end=j=>[b[j][0],b[j][1]+.006,b[j][2]]
    quad(start(j),start(j+1),end(j+1),end(j),shade,beachSand|256,.095,.19)
   }
  }
 }
 for(const p of wreckage){
  const {x:X,z:Z,size:r}=p
  if(abs(X-x)>150||abs(Z-z)>150)continue
  const Y=p.y+(streamed?(p.base??chipGround(X,Z)):0)
  if(p.sparks)line([X,Y,Z],[X-.026*p.vx,Y-.026*p.vy,Z-.026*p.vz],.009,0xffca5d,solid)
  else {
   const dx=r*cos(p.yaw),dz=r*sin(p.yaw)
   if(p.kind===3){looseHousing(p,Y)}else if(p.kind===2){
    const Y0=max(.018,Y+dz*.35)
    quad([X-dx,Y,Z+dz],[X+dx,Y,Z-dz],[X+dx-.55*dz,Y0,Z-dz-.55*dx],[X-dx-dz*.32,Y0,Z+dz-dx*.32],p.c)
    tri([X-dx,Y,Z+dz],[X+dx,Y,Z-dz],[X-dx*.7,Y+.24*r,Z+dz*.7],0x252831)
   }else tri([X-dx,Y,Z+dz],[X+dx,Y+dz*.34,Z-dz],[X-dz,Y+r*.3,Z-dx],p.c)
  }
 }
}

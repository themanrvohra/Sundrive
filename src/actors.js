let clock=0,rain=false,traffic=true,walkers=true,movers=[],people=[],fleet=[],localTraffic=[]
const lights=axis=>{let t=(clock+axis*12)%24;return t<8.8?0:t<10.6?1:2}
// All playable cars and ambient traffic share these sRGB body paints.
const roadPaints={'Black':0x16181d,'Dark blue':0x172f52,'White':0xebedee,'Silver':0x999fa7,'Red':0xae1924}
const bodyPalette=Object.values(roadPaints)
const carColors=[0,1,2,3,4,0,2,3].map(i=>bodyPalette[i])
function legalShade(rgb){
 if(bodyPalette.includes(rgb))return rgb
 const r=rgb>>16&255,g=rgb>>8&255,b=rgb&255
 if(r>g*1.48&&r>b*1.42&&r>70)return bodyPalette[4]
 if(b>r*1.27&&b>g*1.10&&b>45)return bodyPalette[1]
 const l=r*.24+g*.64+b*.12
 return bodyPalette[l<78?0:l>203?2:3]
}
function makeTraffic(){
 trafficHardware()
 bakeRoadFleet()
 // Each boulevard is a loop with a semicircular turn at either end.
 function lane(axis,base,start,end,offset,density,limit){
  let length=end-start,total=2*(length+PI*offset)
  for(let i=0;i<density;i++){
   let p=(i+rnd()*.65)*total/density
   let b={axis,base,start,end,offset,p,total,length,v:limit*.8,limit:limit*(.91+.13*rnd()),color:floor(rnd()*carColors.length),stopAt:null,wait:0,cleared:null}
   if(!axis&&base===0&&i===0)b.p=245
   locate(b);if(hypot(b.x-2.5,b.z-31)<19){b.p+=37;locate(b)}movers.push(b)
  }
 }
 for(let i=-5;i<=5;i++)lane(0,i*84,-588,i?168:1020,i?2.36:2.55,i?7:12,13)
 for(let i=-6;i<2;i++)lane(1,i*84,-504,504,2.6,9,12.8)
 for(let i=-3;i<=3;i++)if(i)lane(0,i*84,516,1020,2.73,2,9)
 for(let j=0;j<6;j++)lane(1,516+j*84,-336,336,2.55,2,8)
 for(let i of [0,1,2,3,4,5,6,...avenues.concat(districtRoads).map(r=>routes.indexOf(r))]){
  let path=routes[i],fast=path.half>9,length=path.dist-34,offset=fast?5.96:2.46,limit=fast?26:13
  let total=2*(length+PI*offset),n=floor(total/(i>=18?515:fast?246:334))
  for(let j=0;j<n;j++){
   let p=total*(j+.42*rnd())/n
   let b={path,p,limit:limit*(.89+rnd()*.18),v:limit*.88,offset,total,length,start:17,end:path.dist-17,color:floor(rnd()*carColors.length)}
   locate(b);movers.push(b)
  }
 }
 for(let [X,Z,h,w] of [...streets,...trailheads.flatMap(([x,z])=>[[x,z-36,true,11,1],[x,z+36,true,11,1],[x-36,z,false,11,1],[x+36,z,false,11,1]])]){
  let n=Z>1027?5:w>15?3:1
  for(let i=0;i<n;i++)people.push({X,Z,h,w,cross:i===2&&w===20&&Z<145&&Z> -575&&abs(X)<486&&(abs(X+Z)/42)%3===1,s:rnd()<.5?-1:1,phase:rnd()*114,rate:1.05+.6*rnd(),size:.91+rnd()*.16,shirt:pick([0xcb6846,0x3b4e60,0x38685f,0xebe5de,0x342c43,0xd7b34c,0xc7dafa,0x3c576e,0x843747,0x8a7054,0x234643,0xc1988e,0x935349,0x677977,0x9eacaf,0x272632]),skin:pick([0x87543e,0xce8f6b,0xf4c7a3,0x754536,0xc37e53,0xe5b78d,0x623927,0x995e48]),pants:pick([0x31344b,0x222a2c,0x466688,0x725453,0x292929,0x705d43,0x47514c,0x423740])})
 }
}
function locate(b){
 let half=b.total*.5,s=b.p<half?1:-1,u=b.p%half,bend=max(0,(u-b.length)/b.offset)
 let along=(s>0?b.start:b.end)+s*(min(u,b.length)+sin(bend)*b.offset),side=s*cos(bend)*b.offset
 if(b.path){
  let fraction=b.pass||0
  let p=fraction*fraction*(3-2*fraction)
  let [x,z,a]=roadSample(b.path,along,side-s*p*3.44,true)
  if(b.changing&&b.signalDelay<=0)a+=Math.atan2(3.44*6*fraction*(1-fraction)*b.indicator/2.88,max(7,b.v))
  b.x=x;b.z=z;b.a=a+(s<0?PI:0)-bend;b.dir=s;b.straight=u<b.length;return
 }
 b.x=b.axis?along:b.base+side;b.z=b.axis?b.base-side:along
 b.a=b.axis*PI*.5+(s<0?PI:0)-bend;b.dir=s;b.straight=u<b.length
}
// Resume driving at the point reached during a slide. Keep only the
// lateral error for lane recovery so rear impacts cannot pull cars
// backwards to the spot where the contact occurred.
function resumeTraffic(b){
 if(!Number.isFinite(b.p)||!b.trail&&!b.total)return
 const X=b.x+b.ox,Z=b.z+b.oz,a=b.a+b.oa
 const along=b.ox*sin(b.a)+b.oz*cos(b.a)
 if(b.trail){b.p+=along*b.dir;trailCar(b)}
 else{b.p=(b.p+along+b.total)%b.total;locate(b)}
 b.ox=X-b.x;b.oz=Z-b.z;b.oa=Math.atan2(sin(a-b.a),cos(a-b.a))
 const s=sin(b.a),c=cos(b.a)
 b.v=max(0,b.vx*s+b.vz*c)
 b.vx-=b.v*s;b.vz-=b.v*c
}
// Reuse a coarse grid. Only cars in adjacent cells can affect braking.
const carsByCell=new Map()
function clearSpawn(){
 subTraffic.length=0
 for(let b of movers)if(abs(b.x-x)<6&&abs(b.z-z)<6){
  if(b.trail){b.p+=14;trailCar(b)}else{b.p=(b.p+14)%b.total;locate(b)}
 }
 localTraffic=traffic?movers.filter(b=>!b.offShift&&abs(b.x+b.ox-x)<46&&abs(b.z+b.oz-z)<46):[]
}
// Follow the right-hand lane until a slower vehicle is in range. A passing
// driver reserves an opening in the adjacent lane and checks both directions
// again before moving back. Longitudinal distance stays on the spline.
function passLane(b,dt,neighbors){
 if(!b.path||b.path.grid||b.offset<5.9)return
 let q=b.p%(b.total*.5)
 if(!b.straight||q<8){b.pass=0;b.indicator=0;b.changing=false;return}
 let t=b.pass||0
 if(!b.changing&&clock>=(b.decision||0)){
  b.decision=clock+.36
  let slow=false,blocked=false,center=t>.5?5.96:2.52
  function check(X,Z,V){
   let dx=X-b.x,dz=Z-b.z
   let f=dx*sin(b.a)+dz*cos(b.a)
   let l=dx*cos(b.a)-dz*sin(b.a)+b.offset-3.44*t
   if(abs(l-5.96)<1.98&&f>4&&f<60&&V<b.limit-1.26)slow=true
   if(abs(l-center)<2.14&&f> -max(13,11+(V-b.v)*2)&&f<max(17,10+(b.v-V)*2))blocked=true
  }
  check(x,z,speed*cos(yaw-b.a))
  for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++){
   for(let o=carsByCell.get(neighbors+i+j);o;o=o.behind){
    if(o===b||o.path!==b.path||o.dir!==b.dir)continue
    check(o.x+o.ox,o.z+o.oz,o.v)
    if(o.changing&&abs(o.p-b.p)<26)blocked=true
   }
  }
  let left=b.length-q
  if(!blocked&&((!t&&slow&&left>230&&q>77&&b.v>9)||(t===1&&(!slow||left<150)))){
   b.changing=true;b.indicator=t===1?1:-1;b.signalDelay=.54
  }
 }
 if(b.changing){
  b.signalDelay-=dt
  if(b.signalDelay<=0){
   t=clamp(t-(b.indicator||1)*dt/2.88,0,1)
   if(t===0||t===1){b.changing=false;b.indicator=0;b.decision=clock+2.48}
  }
 }
 if(b.length-q<74&&t>0){
  t=min(t,clamp((b.length-q-4)/70,0,1));b.indicator=t>0?1:0;b.changing=false
 }
 b.pass=t
}
// Cars join and leave the pool outside even the longest forward view.
// A fixed hash distributes commuters over all routes without reshuffling.
function trafficShare(h){
 const delta=t=>Math.abs(h-t)
 const peak=Math.max(0,1-Math.min(delta(8),delta(17.5))*.4)
 return clamp(.39+.43*clamp(min(h-4,23.5-h)/3,0,1)+.18*peak,.39,1)
}
// Keep lane decisions on the 30 Hz clock, but advance nearby bodies,
// wheel rotation and the contact sweep on every 120 Hz physics tick.
const subTraffic=[]
function rollStreet(b,dt){
 const X=b.x,Z=b.z,A=b.a
 if(b.trail)trailCar(b,dt)
 else{b.p=(b.p+dt*b.v)%b.total;locate(b)}
 rollTraffic(b,X,Z,A,dt)
}
function saveTrafficPose(b){
 b.lastStreetX=b.x+b.ox;b.lastStreetZ=b.z+b.oz
}
function substepTraffic(dt){
 if(!traffic)return
 for(const b of subTraffic){
  saveTrafficPose(b)
  if(b.stun||abs(b.ox)+abs(b.oz)+abs(b.oa)>.0001)recoverTraffic(b,dt)
  if(!b.park&&!b.stun&&!b.offShift)rollStreet(b,dt)
 }
}
function animateTraffic(dt,tick=dt){
 subTraffic.length=0
 if(!traffic)return
 carsByCell.clear()
 const share=typeof dayMode!=="undefined"&&dayMode?trafficShare(islandHour):climate>=6?.48:1
 let id=0
 for(let o of movers){
  id++
  if(!o.trail&&!o.stun&&(abs(o.x-x)>460||abs(o.z-z)>460))o.offShift=(id*137%347)>=share*347
  if(o.offShift){o.rolls??=[0,0,0,0];continue}
  let k=128*floor((o.x+o.ox)/98)+floor((o.z+o.oz)/98)
  o.behind=carsByCell.get(k);carsByCell.set(k,o)
 }
 for(let b of parkedCars){
  if(abs(b.x+b.ox-x)<48&&abs(b.z+b.oz-z)<48){
   saveTrafficPose(b);subTraffic.push(b)
   if(b.stun||abs(b.ox)+abs(b.oz)+abs(b.oa)>.0001)recoverTraffic(b,tick)
  }else if(b.stun||abs(b.ox)+abs(b.oz)+abs(b.oa)>.0001)recoverTraffic(b,dt)
 }
 for(let b of movers){
  if(b.offShift)continue
  const close=abs(b.x+b.ox-x)<135&&abs(b.z+b.oz-z)<135
  const interval=close?tick:dt
  if(close){saveTrafficPose(b);subTraffic.push(b)}
  if(b.stun||abs(b.ox)+abs(b.oz)+abs(b.oa)>.0001)recoverTraffic(b,interval)
  if(b.stun>0){b.braking=true;continue}
  if(b.trail){rollStreet(b,interval);continue}
  let p=b.axis?b.x:b.z,s=b.dir,sub=b.z>=509,shift=b.axis?0:(sub?516:0)
  let target=b.straight?(b.path?b.limit:sub?8.2:b.limit):4
  const slick=rain&&!interiorZone(b.x,b.z)
  if(slick)target*=climate===4?.78:.9
  if(b.straight){
   // Leave enough room to slow for the end of a boulevard, even at 60 mph.
   let remaining=b.length-b.p%(b.total*.5)
   target=min(target,sqrt(16+max(0,remaining-.4)*7.6))
  }
  const crossing=shift+(s>0?ceil((p-shift+.02)/84):floor((p-shift-.02)/84))*84
  const ahead=s*(crossing-p),gap=ahead-(sub?12.2:16.6)
  if(!b.path&&b.straight&&crossing>b.start&&crossing<b.end&&gap>-.8){
   if(sub){
    if(b.cleared!==crossing){
     if(gap<.55&&b.v<1){b.wait+=dt;if(b.wait>1+(b.axis?.5:0)){b.cleared=crossing;b.wait=0}}
     target=min(target,sqrt(max(0,gap)*7))
    }
   }else if((b.axis||crossing<168)&&lights(b.axis)!==0)target=min(target,sqrt(max(0,gap)*9))
  }
  if(ahead>35)b.cleared=null
  if(b.path&&b.path.grid&&b.straight&&b.z<170){
   let axis=b.path.grid-1,dir=axis?Math.sign(sin(b.a)):Math.sign(cos(b.a)),u=axis?b.x:b.z+588
   let next=168*(dir>0?ceil(u/168):floor(u/168)),dist=dir*(next-u)-16.6
   if(dist>-.8&&dist<101&&lights(axis)!==0)target=min(target,sqrt(max(0,dist)*9))
  }
  let A=sin(b.a),B=cos(b.a)
  function yieldTo(xx,zz,dist){
   let dx=xx-b.x,dz=zz-b.z,q=dx*A+dz*B
   if(q>0&&q<(b.path?94:31)&&abs(dx*B-dz*A)<1.98)target=min(target,sqrt(max(0,q-dist-(slick?b.v*.32:0))*(slick?7.4:9)))
  }
  const nose=b.spec?.len??2.27
  yieldTo(x,z,nose+(models[vehicle].len??2.27)+1.46)
  let base=128*floor(b.x/98)+floor(b.z/98)
  passLane(b,dt,base)
  for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++)for(let o=carsByCell.get(base+i+j);o;o=o.behind)if(o!==b){
   if(o.stun||cos(o.a-b.a)>.6||b.axis&&sub)yieldTo(o.x+o.ox,o.z+o.oz,nose+(o.spec?.len??2.27)+1.16)
  }
  b.braking=target+1<b.v||b.v<.4
  b.v+=clamp(target-b.v,(slick?-5.25:-6)*dt,(slick?2.18:2.7)*dt)
  rollStreet(b,interval)
 }
 localTraffic=movers.filter(b=>!b.offShift&&abs(b.x+b.ox-x)<46&&abs(b.z+b.oz-z)<46)
}
// Sam and Maya, CC0 by Innerscene. Each rig carries the original joint
// weights, two garment LODs and one palette per unique animation frame.
// Both resolutions use the same phase and joints, including for shadows.
const sidewalkClips=[
 // offset, frame count, distance per stride (metres)
 [0,10,0], [10,24,1.27], [34,24,1.43], [58,22,1.998], [80,10,2.24], [90,24,1.27]
]
const townRig=streetClips.map(raw=>{
 const src=Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer
 const stride=12*56+16*3
 const frames=new Int16Array(src,0,114*stride)
 let pos=frames.byteLength
 const lod=[0,1].map(()=>{
  const [n,count]=new Uint16Array(src,pos,2)
  const rest=Float32Array.from(new Int16Array(src,pos+4,n*3),x=>x/16384)
  const joints=Uint16Array.from(new Uint8Array(src,pos+4+6*n,n*4),x=>x*12)
  const weight=Float32Array.from(new Uint8Array(src,pos+4+10*n,n*4),x=>x/255)
  pos+=4+14*n
  const faces=Uint16Array.from(new Uint16Array(src,pos,count*3),x=>x*3)
  const mat=new Uint8Array(src,pos+count*6,count)
  pos+=7*count+(count%2)
  return {rest,joints,weight,faces,mat,p:new Float32Array(n*3)}
 })
 const bones=new Float32Array(stride),joint=i=>bones.subarray(672+i*3,675+i*3)
 const limbs=[0,6].map(i=>({ankle:joint(i),knee:joint(i+1),hip:joint(i+2),shoulder:joint(i+3),elbow:joint(i+4),hand:joint(i+5)}))
 limbs.spine=[joint(12),joint(13),joint(14),joint(15)]
 return {stride,frames,lod,bones,limbs}
})
function poseWalker(rig,detail,clip,phase,breath,motion,girth){
 const {frames,lod,stride,bones:k,limbs}=rig
 const [start,count]=sidewalkClips[clip]
 const u=phase*count,j=floor(u),f=u-j
 const a=(start+j)*stride,b=(start+(j+1)%count)*stride
 const v=breath*10,i=floor(v),mix=v-i,d=i*stride,e=((i+1)%10)*stride
 // Blend out of locomotion before pivoting at the curb. Idle is a real
 // animated stance from the same rig, not a snapshot held indefinitely.
 const fa=(1-f)*motion/16384,fb=f*motion/16384,fd=(1-mix)*(1-motion)/16384,fe=mix*(1-motion)/16384
 for(let q=0;q<stride;q++)k[q]=frames[q+a]*fa+frames[q+b]*fb+frames[q+d]*fd+frames[q+e]*fe
 const mesh=lod[detail?0:1],{p,rest,joints,weight}=mesh
 let ground=2
 for(let j=0,h=0;j<p.length;j+=3,h+=4){
  const x=rest[j],y=rest[j+1],z=rest[j+2]
  let X=0,Y=0,Z=0
  for(let u=h;u<h+4;u++){
   const l=joints[u],r=weight[u]
   if(!r)continue
   X+=r*(k[l]*x+k[l+1]*y+k[l+2]*z+k[l+3])
   Y+=r*(k[l+4]*x+k[l+5]*y+k[l+6]*z+k[l+7])
   Z+=r*(k[l+8]*x+k[l+9]*y+k[l+10]*z+k[l+11])
  }
  ground=min(ground,Math.fround(Y))
  p[j]=X*girth;p[j+1]=Y;p[j+2]=Z
 }
 // Plant the support foot at the pavement. Preserve the airborne interval
 // in the running cycle when the imported clip lifts both soles.
 if(clip===4)ground-=Math.max(0,min(.05,ground-.003))*motion
 for(let t=1;t<p.length;t+=3)p[t]-=ground
 for(let t=672;t<stride;t+=3){k[t]*=girth;k[t+1]-=ground}
 return mesh
}
const walkerTones=new Map()
function fabricTone(rgb){
 let ramp=walkerTones.get(rgb)
 if(!ramp){
  ramp=Uint32Array.from({length:16},(_,i)=>shadeColor(rgb,.42+.05*i))
  walkerTones.set(rgb,ramp)
 }
 return ramp
}
function stepRig(b,close,style,hair,progress,motion,crossing){
 const seed=floor(b.phase*59),rig=townRig[abs(floor(b.phase*11))%2]
 const carry=!rain&&!b.jog&&!crossing&&seed%5===0
 const clip=b.jog?(b.rate>=2.9?4:3):rain||carry?5:crossing?3:b.rate>1.44?2:1
 const phase=(progress/(sidewalkClips[clip][2]*b.size)+abs(b.phase)*.19)%1
 const breath=(clock*(.26+.012*(seed%8))+abs(b.phase))%1
 const {p,faces,mat}=poseWalker(rig,close,clip,phase,breath,motion,.91+(seed%13)*.017)
 const colors=[b.shirt,b.pants,b.skin,hair,style%2?0xe4ded4:0x232029,0x211812,0x1a202e,0x7a92ab,0xb7aba0,shadeColor(b.shirt,style%2?.63:1.13)].map(fabricTone)
 for(let i=0,h=0;i<mat.length;i++,h+=3){
  const material=mat[i]&15
  if(!carry&&(material===6||material===7))continue
  const a=faces[h],c=faces[h+1],d=faces[h+2]
  E.tri(p[a],p[a+1],p[a+2],0,0,p[c],p[c+1],p[c+2],1,0,p[d],p[d+1],p[d+2],1,1,colors[material][mat[i]>>4],0,0,0,0)
 }
 return rig.limbs
}
// A smooth velocity ramp with its analytic integral. Progress advances
// in metres so foot motion slows exactly when horizontal travel slows.
function curbVelocity(t){return t*t*(3-2*t)}
function curbDistance(t,length,ramp){
 if(t<=0)return 0
 if(t>=length)return length
 const v=min(t,length-t),q=v/ramp
 const d=(v>=ramp?v-.5*ramp:ramp*q*q*q*(1-.5*q))*length/(length-ramp)
 return t>length*.5?length-d:d
}
function pedestrian(b){
 const timer=(clock*b.rate+b.phase)%118,segment=timer%59,returning=timer>=59
 const ramp=(.61+.15*sin(b.phase))*b.rate
 let progress=curbDistance(segment,56,ramp)
 let motion=curbVelocity(clamp(min(segment,56-segment)/ramp,0,1))
 let t=(returning?-1:1)*(progress-28)
 let turn=curbVelocity(clamp((segment-56.58)/1.84,0,1))
 let a=(b.h?PI/2:0)+PI*(returning?1+turn:turn)
 // Keep right when passing. Stay on the concrete apron around shops.
 const lane=(b.h?-1:1)*(returning?-1:1)*(.34+.09*sin(b.phase*5))*motion
 const side=b.beach?0:b.pier?(b.jog?-20.1:-18.23):b.Z>1027?b.s*13:b.s*(b.w>15?13.17:9.01)
 let X=b.X+(b.h?t:side+lane),Z=b.Z+(b.h?side+lane:t)
 const crossing=b.cross&&!b.outer
 if(crossing){
  // Keep the entire crossing inside the green and amber clearance window.
  const phase=(clock+(b.h?0:12))%48,elapsed=phase%24,sign=phase<24?1:-1
  const start=.08+(b.phase%1)*.22,dt=elapsed-start,duration=10.19
  progress=23.8*curbDistance(dt,duration,.49)/duration
  motion=curbVelocity(clamp(min(dt,duration-dt)/.49,0,1))
  t=sign*(progress-11.9)
  X=b.X+(b.h?b.s*29.98:t);Z=b.Z+(b.h?t:b.s*29.98)
  turn=curbVelocity(clamp((elapsed-20.6-(b.phase%1)*.8)/1.69,0,1))
  a=(b.h?0:PI/2)+(sign>0?0:PI)+turn*PI
 }
 if((X-x)**2+(Z-z)**2>(superUltra?185:ultra?150:102)**2||!b.outer&&Z<1027&&(abs(X)>512||abs(Z)>1026||Z< -597||Z>177&&Z<510))return
 let distance=hypot(X-x,Z-z),near=distance<(low?20:ultra?70:49),close=distance<(low?13:ultra?38:28)
 let shift=clamp((7-distance)*.19,0,.87)*b.s
 if(!crossing){if(b.h)Z+=shift;else X+=shift}
 let q=progress*4.47,bob=.02*sin(2*q)*motion,k=b.size
 let first=E.size(),style=floor(b.phase*23)%4,hair=[0x201a1a,0x5a3426,0x18141a,0x835530][floor(b.phase*7)%4]
 // A pair of short steps turns the body as the walker changes direction.
 // Fade to standing at either end of the pivot.
 const stepping=sin(PI*turn)
 const gait=stepRig(b,close,style,hair,progress+.92*turn*b.size,max(motion,.41*stepping),crossing&&stepping<.001)
 gait.canopy=null
 if(rain&&!b.jog){
  // Walk_Carry keeps the right wrist near the chest. The canopy follows
  // that wrist instead of stretching to a freely swinging left hand.
  const hand=gait[1].hand,canopy=gait.canopy=[hand[0]*.72,1.988+.03*(hand[1]-1.1),.13+hand[2]*.32]
  line(hand,canopy,.012,metal)
  let k=near?32:12,color=[0x30415c,0xd68027,0xb83e38,0x165766][style]
  for(let j=0;j<k;j++){
   let pt=(a,t)=>[canopy[0]+.666*t*cos(a),canopy[1]+.045-.231*t*t+.024*t*cos(a*8),canopy[2]+.656*t*sin(a)]
   let a=j*tau/k,c=(j+1)*tau/k
   for(let i=0;i<(near?4:1);i++){
    let t=i/(near?4:1),u=(i+1)/(near?4:1)
    quad(pt(a,t),pt(c,t),pt(c,u),pt(a,u),shadeColor(color,.92+.17*sin(a)+.14*(1-t)))
   }
   if(near)line(pt(a,1),pt(c,1),.007,0xe6e3d7)
  }
 }
 a+=.033*sin(q+.7)*motion+.05*(1-motion)*sin(clock*1.29+b.phase)
 let floorY=crossing?.027+.137*clamp((abs(t)-9.89)*2,0,1):b.beach?-.064:b.pier?.029:b.outer?(Z>509?-.103:.065):Z>1027?-.02:Z>509?.18:.164
 E.pose(first,X,floorY,Z,sin(a)*k,cos(a)*k)
 if(distance<60)walkerShade(X,Z,a,k,gait,bob,distance)
}
function actors(A=0,B=1){
 function visible(X,Z,r){
  let u=X-x,v=Z-z,d=u*u+v*v
  if(d<(ultra?55:41)**2)return true
  if(d>r*r)return false
  let l=u*A+v*B
  return l>0&&abs(B*u-A*v)<l*(w/f*.5)+18
 }
 E.rewind(dynamicStart);egrets();seaBreak();turbines();promenadeMotion()
 E.clearBeams(x,z);prepareLighting();cityNightDetails()
 let dark=climate>=2||interiorZone(x,z)
 carShade(dark)
 E.beam(x,z,sin(yaw),cos(yaw),2,+(!!keys[' ']||pad.hand||brakePressure>.08||shiftHold>0),+dark,models[vehicle].len||2.32)
 if(traffic){
  for(let b of parkedCars)if(abs(b.x-x)<69&&abs(b.z-z)<69)E.beam(b.x+b.ox,b.z+b.oz,sin(b.a+b.oa),cos(b.a+b.oa),0,0,0,b.spec.len)
  for(let b of movers)if(!b.offShift&&abs(b.x-x)<69&&abs(b.z-z)<69)E.beam(b.x+b.ox,b.z+b.oz,sin(b.a+b.oa),cos(b.a+b.oa),1,+!!b.braking,+(dark||interiorZone(b.x,b.z)),b.spec.len)
 }
 if(traffic){
  if(!streetPending&&typeof window!=='undefined'&&typeof Dispatch!=='undefined'&&Dispatch.state&&!paused)closeTraffic()
  // Draw the nearest vehicles first. A distant row of parked cars should
  // never consume the frame budget before an oncoming vehicle.
  streetDraw.length=0
  for(let b of parkedCars)if(visible(b.x,b.z,low?128:superUltra?405:ultra?350:255))streetDraw.push(b)
  for(let b of movers)if(!b.offShift&&visible(b.x,b.z,low?174:superUltra?515:ultra?465:338))streetDraw.push(b)
  streetDraw.sort((a,b)=>streetDistance(a)-streetDistance(b))
  for(let b of streetDraw)showTraffic(b,0,!!b.park)
 }
 if(race)raceObjects()
 if(walkers&&abs(z+2789)<137)cycleLane(visible)
 if(walkers)for(let b of people)if(visible(b.X,b.Z,low?72:superUltra?198:ultra?172:125))pedestrian(b)
}

// NYC-inspired lighting is a local layer on top of ordinary night.
// Use the same night sky, wetness and fog on either side of the bay.
const renderClimate=()=>climate===8?6:climate
function cityExposure(){
 if(climate!==8)return 0
 if(endless)return endless===1?1:0
 let t=clamp((178-z)/68,0,1)
 return t*t*(3-2*t)
}
const streetSources=new Map(),nearLamps=[]
const streetKey=(u,v)=>floor(u/64)+floor(v/64)*128
function recordLamp(X,Z){
 const key=streetKey(X,Z)
 if(!streetSources.has(key))streetSources.set(key,[])
 streetSources.get(key).push([X,Z])
}
// Sample continuously in car space to avoid a snapping, axis-aligned shadow.
function projectedSun(){
 if(typeof dayMode==='undefined'||!dayMode)return climate===1?[.245,-.17]:[.55,-1.75]
 let t=(islandHour-6)*PI/12,k=1/max(.388,sin(t))
 return [.194*k,cos(t)*k]
}
function carShade(dark){
 const layer=onUpperRoad()?384*384:0
 const [sx,sz]=projectedSun()
 let a=sin(yaw),b=cos(yaw),L=models[vehicle].len||2.32
 function lobe(u,v,w,l,fade){
  let q=(u/w)**2+(v/l)**2
  let t=clamp(.5+(1-q)*fade,0,1)
  return t*t*(3-2*t)
 }
 for(let j=173;j<205;j++)for(let i=174;i<210;i++){
  let dx=(i-191.5)/3,dz=(j-191.5)/3,u=dx*b-dz*a,v=dx*a+dz*b
  let oc=.66*lobe(u,v,1.13,L*1.12,.84)+.16*lobe(u,v,1.6,L*1.41,.51)
  let shade=0
  if(!dark){
   let p=sx*b-sz*a,q=sx*a+sz*b
   let body=lobe(u-.57*p,v-.57*q,1.12,L*1.08,1.22)
   let roof=lobe(u-1.22*p,v-1.22*q+.19,.98,L*.67,.84)
   shade=.38*max(body,roof)
  }
  let n=4*(layer+384*j+i)+3
  lightingPixels[n]=max(lightingPixels[n],round(255*(1-(1-oc)*(1-shade))))
 }
}
const lightingPixels=new Uint8Array(E.memory.buffer,E.beams(),384*384*8)
function prepareLighting(){
 nearLamps.length=0
 if(climate<5)return
 let exposure=cityExposure()
 if(!endless){
  let key=streetKey(x,z)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   let lamps=streetSources.get(key+i+128*j)
   if(!lamps)continue
   for(let p of lamps)if(abs(x-p[0])<78&&abs(z-p[1])<78)nearLamps.push(p)
  }
 }else if(endless===1){
  for(let j=floor((z-trailOrigin)/144)-1;j<=floor((z-trailOrigin)/144)+1;j++)
   for(let off of [39,81,123])for(let s of [-1,1])nearLamps.push([9.5*s,trailOrigin+144*j+off])
 }
 // White and amber fixtures work independently of downtown signs.
 if(!endless&&z>445&&z<1095){
  for(let [X,Z,s] of gateLights){
   if(abs(X-x)>97||abs(Z-z)>100)continue
   let gain=climate===5?.46:.92
   for(let j of [-1,1]){
    streetPool(X+j*5.2,Z+s*33.9,5,5,[77,51,23],gain)
    streetPool(X+j*27.8,Z+s*33.9,4.5,4.5,[51,35,16],gain)
   }
   streetPool(X,Z+s*11,7,8,[104,72,36],gain)
   streetPool(X,Z-s*22,13,8,[8,52,55],gain)
  }
 }
 if(!exposure){
  for(let [u,v] of nearLamps)streetPool(u,v,11,12,[41,34,26],climate===5?.4:.81)
  return
 }
 for(let [u,v] of nearLamps){
  if(!endless&&v>167){streetPool(u,v,11,12,[41,34,26],.81);continue}
  let tungsten=(round(abs(u)+abs(v)*.31)%4===1)
  streetPool(u,v,9,10,tungsten?[47,31,15]:[27,29,32],exposure)
 }
 // Actual retail frontages. A narrow apron of warm light under each canopy.
 if(endless===1){
  let base=floor((z-trailOrigin)/144)
  for(let j=base-1;j<=base+1;j++)for(let t of [39,81,123])for(let side of [-1,1])
   streetPool(side*17.8,trailOrigin+144*j+t,9,14,[73,47,25],exposure)
 }else{
  for(let w of windows){
   if(abs(w.x-x)>77||abs(w.z-z)>77||w.z>170)continue
   let side=abs(sin(w.a))>.5
   streetPool(w.x+sin(w.a)*1.4,w.z+cos(w.a)*1.4,side?6:12,side?12:6,w.style%4?[69,42,19]:[47,45,37],exposure)
  }
  if(z< -535||abs(x)>447){
   for(let i=round(x/168)-1;i<=round(x/168)+1;i++)for(let j=round((z+588)/168)-1;j<=round((z+588)/168)+1;j++){
    let X=i*168,Z=j*168-588
    if(abs(X)>1344||Z>84||Z< -2772)continue
    for(let s of [-1,1])for(let u of [-40,40]){
     if(abs(X+s*22)>504||Z+u< -588)streetPool(X+s*22,Z+u,12,15,[65,40,23],exposure)
     if(abs(X+u)>504||Z+s*22< -588)streetPool(X+u,Z+s*22,15,12,[59,39,24],exposure)
    }
   }
  }
 }
}
function streetPool(X,Z,rx,rz,color,gain){
 const u=191.5+3*(X-x),v=191.5+3*(Z-z)
 rx*=3;rz*=3
 if(u< -rx||u>384+rx||v< -rz||v>384+rz)return
 let left=max(0,ceil(u-rx)),right=min(383,floor(u+rx))
 for(let j=max(0,ceil(v-rz));j<=min(383,v+rz);j++){
  let b=((j-v)/rz)**2
  for(let i=left;i<=right;i++){
   let r=b+((i-u)/rx)**2
   if(r>=1)continue
   let f=gain*(1-r)**2/(1+2*r)*min(1,i/14,(383-i)/14,j/14,(383-j)/14)
   let n=4*(j*384+i)
   for(let a=0;a<3;a++)lightingPixels[n+a]=min(255,lightingPixels[n+a]+round(f*color[a]))
  }
 }
}
// Project the animated joints with the same horizontal sun vector used
// by the depth atlas. Night shadows diverge away from the nearest lamp.
function walkerShade(X,Z,a,k,legs,bob,distance,bike=false){
 let [dx,dz]=projectedSun(),density=.43,lightHeight=0
 if(climate>=2){density=.072;dx=-.12;dz=.31}
 if(climate>=5){
  let nearest=225
  for(let [u,v] of nearLamps){
   let d=(X-u)**2+(Z-v)**2
   if(d>=nearest)continue
   nearest=d;dx=(X-u)/7.8;dz=(Z-v)/7.8;lightHeight=7.8
  }
  density=.26*(1-nearest/225)**2
 }
 const A=sin(a),B=cos(a),fade=clamp((59-distance)/14,0,1)
 function point([u,y,v],contact=false){
  let h=contact?0:y*k,stretch=lightHeight?h/(1-h/lightHeight):h
  return [191.5+3*(X-x+(B*u+A*v)*k+dx*stretch),191.5+3*(Z-z+(B*v-A*u)*k+dz*stretch)]
 }
 // Smooth signed distance to a limb. Max coverage prevents double-dark
 // knees and overlapping arms. The mask is filtered by the road shader.
 function capsule(p,q,r,alpha,soft){
  let [u,v]=p,[m,n]=q,du=m-u,dv=n-v,inv=1/max(.0001,du*du+dv*dv)
  r*=3*k
  let e=r+soft,hi=min(383,floor(max(m,u)+e)),end=min(383,floor(max(v,n)+e)),lo=max(0,ceil(min(u,m)-e))
  for(let j=max(0,ceil(min(n,v)-e));j<=end;j++)for(let i=lo;i<=hi;i++){
   let t=clamp(((i-u)*du+(j-v)*dv)*inv,0,1)
   let val=clamp((e-hypot(i-u-t*du,j-v-t*dv))/(2*soft),0,1)
   let index=(j*384+i)*4+3
   lightingPixels[index]=max(lightingPixels[index],round(255*val*alpha*fade))
  }
 }
 if(bike)for(let v of [-.534,.534]){
  capsule(point([0,0,v-.089]),point([0,0,v+.089]),.057,.68,.54)
  let q=a=>point([0,.34+.32*cos(a),v+.32*sin(a)])
  for(let j=0;j<10;j++)capsule(q(j*tau/10),q((j+1)*tau/10),.034,density*.75,.48)
 }
 for(let leg of legs){
  let [t,y,v]=leg.ankle
  capsule(point([t,0,v-.035],true),point([t,0,v+.151],true),.112,.65*clamp(1-(y-.075)*5,0,1),.63)
  if(density<.025)continue
  let foot=point(leg.ankle),knee=point(leg.knee),elbow=point(leg.elbow)
  capsule(foot,knee,.075,density,.64)
  capsule(knee,point(leg.hip),.098,density,.76)
  capsule(point(leg.shoulder),elbow,.072,density*.86,.87)
  capsule(elbow,point(leg.hand),.056,density*.75,.87)
 }
 if(density>=.025){
  if(legs.spine){
   const [hip,chest,neck,head]=legs.spine
   capsule(point(hip),point(chest),.164,density,.68)
   capsule(point(chest),point(neck),.148,density,.8)
   capsule(point(legs[0].shoulder),point(legs[1].shoulder),.089,density*.95,.77)
   capsule(point(head),point([head[0],head[1]+.144,head[2]+.036]),.119,density*.92,.92)
  }else{
   capsule(point([0,.83+bob,0]),point([0,1.32+bob,.018]),.192,density,.83)
   capsule(point([0,1.46+bob,.03]),point([0,1.61+bob,.03]),.118,density*.87,.94)
  }
  if(rain&&!bike&&legs.canopy) capsule(point(legs.canopy),point(legs.canopy),.58,.095,1.21)
 }
}

const marqueeArt=[
 ['ORCHARD DELI','#fbbe71','#203732'],['BLEECKER PIZZA','#ff7862','#381d19'],
 ['WEST END JAZZ','#f7c387','#201d23'],['CANAL DINER','#e3e9d2','#213533'],
 ['BOWERY','#ff7861','#231c1a'],['UNION COFFEE','#f5ce86','#352820']
].map(([name,light,wall])=>texture(8,(b,n)=>{
 b.fillStyle=wall;b.fillRect(0,0,n,n)
 b.scale(1,5.76);b.lineWidth=.6;b.strokeStyle=light;b.shadowColor=light;b.shadowBlur=6
 b.strokeRect(3,3,250,38)
 b.font='bold 27px Georgia,serif';b.textAlign='center';b.textBaseline='middle'
 b.lineWidth=1.05;b.strokeText(name,128,23,228);b.shadowBlur=1;b.strokeStyle='#ffefd1';b.lineWidth=.45;b.strokeText(name,128,23,228)
}))
function cityNightDetails(){
 if(endless||!cityExposure())return
 for(let o of windows){
  if(o.z>148||abs(o.x-x)>115||abs(o.z-z)>115)continue
  const id=abs(round(o.x*7+o.z*13+o.a*11))%6
  orient(o.x,o.z,o.a,()=>{
   let width=abs(sin(o.a))>.5?8.1:9.1
   front(0,3.34,.307,-width,1.58,W,marqueeArt[id]|solid)
   if(id%2===0){
    box(0,3.13,.66,width,.18,1.24,id===0?0x214239:0x542926)
    front(0,3.15,1.29,width,.036,0xc89b5f,solid)
    for(let j=-12;j<=12;j++)front(j*.31,3.19,1.291,.071,.071,0xffdf99,solid)
   }
  })
 }
}
// Shared local wheel sections. All three levels keep each donor's tire
// diameter, spoke count, spoke phase and metal-to-rubber ratio.
const rollingRims=[]
function trafficHardware(){
 for(const [spokes,edge,tint,style] of [
   [5,.258,0xb6bec6,'split'],[10,.244,0xc0c5c9,'touring'],
   [6,.194,0x78808c,'truck'],[7,.233,0x818b98,'aero'],
   [8,.206,0xb3b6b9,'steel'],[6,.25,0x979fa8,'split']
 ]){
  const set=[]
  const at=(a,u,r)=>[u,.338+r*sin(a),r*cos(a)]
  const truck=style==='truck',steel=style==='steel',aero=style==='aero',split=style==='split'
  for(let level=0;level<3;level++){
   const start=E.size(),near=level===0,far=level===2,n=near?32:16
   for(let k=0;k<n;k++){
    const a=tau*k/n,b=tau*(k+1)/n
    const band=(u,v,r,t,col)=>quad(at(a,u,r),at(b,u,r),at(b,v,t),at(a,v,t),col)
    const cap=(u,r,col)=>tri(at(a,u,r),at(b,u,r),at(a,u,0),col)
    // A continuous tire shoulder closes the tread-to-sidewall gap when
    // the front wheels are turned. Set the rotor behind the barrel lip.
    if(near){
     band(-.116,-.096,.315,.338,0x16181e)
     band(-.096,.092,.338,.338,0x1c1e23)
     band(.092,.116,.338,.321,0x25282d)
     band(.116,.124,.321,edge+.014,0x1b1d23)
     band(.124,.121,edge+.014,edge,0x282a30)
     band(.121,.127,edge,edge-.011,tint)
     band(.127,.086,edge-.011,edge-.018,0x454954)
     cap(-.116,.315,0x11141a)
     cap(.086,edge-.018,0x191b20)
     if(truck&&k%2===0)quad(at(a,-.095,.339),at(a+.09,-.095,.339),at(a+.16,.095,.339),at(a+.07,.095,.339),0x292b30)
    }else if(!far){
     band(-.108,.099,.338,.338,0x191b21)
     band(.099,.121,.338,edge,0x202229)
     band(.121,.123,edge,edge-.017,tint)
     cap(-.108,.338,0x10131a)
     cap(.109,edge-.017,0x33373d)
     cap(.139,.052,0x666b74)
    }else{
     band(-.105,.098,.338,.338,0x191b21)
     cap(.098,.338,0x191b21)
     cap(.113,edge,steel?0x666a74:0x3b3f48)
     if(k%2===0)tri(at(a,.151,.053),at(2*b-a,.151,.053),at(a,.151,0),0x565960)
    }
   }
   if(near){
    for(let k=0;k<18;k++){
     const a=tau*k/18,b=tau*(k+1)/18
     const r=edge*(steel||aero?.87:.79)
     quad(at(a,.095,r),at(b,.095,r),at(b,.095,.063),at(a,.095,.063),steel||aero?0x656974:0x52555a)
     tri(at(a,.143,.052),at(b,.143,.052),at(0,.143,0),0x454853)
    }
   }
   for(let k=0;k<spokes;k++){
    const a=tau*k/spokes
    const width=aero?.318:truck?.151:steel?.24:.075
    const stem=aero?.37:truck?.30:steel?.33:.185
    const blade=(offset,w,finish)=>{
     const root=far?0:.045
     const shift=a+offset
     const p=at(a-stem,.134,root),q=at(a+stem,.134,root)
     const lip=far?.134:.126
     const r=at(shift+w,lip,edge-.004),s=at(shift-w,lip,edge-.004)
     if(near){
      const mid=at(a,.143,root),tip=at(shift,.133,edge-.004)
      quad(p,mid,tip,s,shadeColor(finish,.79))
      quad(mid,q,r,tip,finish)
      quad(p,s,at(shift-w,.111,edge-.004),at(a-stem,.113,root),shadeColor(finish,.48))
     }else if(far)tri(p,r,s,shadeColor(finish,.82))
     else quad(p,q,r,s,finish)
    }
    if(split){
     blade(.146,far?.126:.062,tint)
     blade(-.149,far?.114:.061,shadeColor(tint,.82))
    }else blade(aero?.228:.071,width+(far?.03:0),tint)
    if(near&&k<6){
     const angle=tau*k/min(6,spokes)
     quad(at(angle-.14,.145,.029),at(angle+.14,.145,.029),at(angle+.11,.145,.042),at(angle-.11,.145,.042),0xb1b5be)
    }
   }
   set.push([start,E.size()])
  }
  rollingRims.push(set)
 }
}

function rollTraffic(b,prevX,prevZ,prevA,dt){
 let dx=b.x-prevX,dz=b.z-prevZ,d=hypot(dx,dz)
 if(d>10||!Number.isFinite(d)){b.turn=0;return}
 let delta=Math.atan2(sin(b.a-prevA),cos(b.a-prevA))
 let curve=d>.0001?delta/d:0
 b.turn=(b.turn||0)+(clamp(curve,-.27,.27)-(b.turn||0))*(1-Math.exp(-dt*19))
 // Inner tires take the shorter path. Integrate travel so braking freezes the rim.
 const rolls=b.rolls||(b.rolls=[0,0,0,0])
 const track=b.donor?.hub??.864,wb=b.donor?.wb??2.886,radius=b.donor?.radius??.338
 for(let i=0;i<4;i++){
  let k=i%2?1:-1
  rolls[i]=(rolls[i]+hypot(d-k*track*delta,i>=2?wb*delta:0)/radius)%tau
 }
}
function trafficWheel(b,i){
 let k=i%2?1:-1,t=b.turn||0
 return i<2?0:clamp(Math.atan2(t*(b.donor?.wb||2.886),1-k*(b.donor?.hub||.864)*t),-.64,.64)
}
// Every id refers to a regular selectable garage car. The first two
// levels are resident. Stream the close-up shells after leaving the menu.
let streetPending=false,streetBytes
function decodeStreet(pack){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(pack)
 const raw=atob(pack),out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out
}
function bakeRoadFleet(){
 streetBytes=new Uint8Array(E.memory.buffer,E.streetSlot(),160000)
 for(const [id,lods] of Object.entries(npcBodies)){
  const donor=collection.find(c=>c.id===id)
  const {radius,wb,hub,len}=donor.spec
  const ranges=lods.map(decodeStreet)
  const rim=/^(raptor|bronco|defender|f150)$/.test(id)?2:/^(model3|cyber|taycan)$/.test(id)?3:
   /^(beetle|sprinter|volvo|micra)$/.test(id)?4:/^(r34|gtr|grsupra|mx5|camaro|mustang)$/.test(id)?5:
   /^(a8|m5|sclass|ghost|escalade|navigator|cx5|xc90|tucson|jetta|focus)$/.test(id)?1:0
  const [roof,seatZ]=npcCabins[id]
  const size=clamp(.56+.087*len+.162*roof,.93,1.14)
  fleet.push({id,spec:donor.spec,ranges,radius,wb,hub,len,rim,roof,seatZ,size})
 }
}
async function closeTraffic(){
 if(streetPending||!traffic||typeof collectionFiles==='undefined'||typeof DecompressionStream==='undefined')return
 streetPending=true
 try{
  const src=collectionFiles.streets
  // The previous Home Screen worker can still control the first updated tab.
  // Keep its cached detail mesh separate from this generation of traffic.
  const path=location.protocol==='file:'?'vehicles/streets.bin':'vehicles/streets.bin?v=31'
  const stream=src?new Blob([decodeStreet(src)]).stream():(await fetch(path)).body
  const data=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const view=new DataView(data)
  if(view.getUint32(0,false)!==0x53545231)throw Error('Street car header')
  let at=4
  const list=fleet.map(()=>{
   const n=view.getUint32(at,true);at+=4
   const vertices=view.getUint16(at,true),faces=view.getUint16(at+2,true)
   if(!vertices||vertices>10000||!faces||n>streetBytes.length||n!==4+9*vertices+7*faces)throw Error('Street car mesh')
   const model=new Uint8Array(data,at,n);at+=n;return model
  })
  if(at!==data.byteLength)throw Error('Street car package')
  fleet.forEach((car,j)=>car.fine=list[j])
 }catch{ /* The same donor and wheel rig remain available offline. */ }
}
// Keep exotics out of ordinary pools. Slides between LODs, advancing
// a traffic light and turning the camera must never change a car's model.
const streetMix=[
 [0,1,2,3,4,5,6,7,7,0,5,2,4,13,15,15,16,17,19,21,21,24,25,31,35,35,27],
 [2,3,6,7,8,2,1,3,5,6,0,2,15,17,18,21,23,26,27,28,29,30,31,35],
 [4,1,4,1,8,14,2,15,16,19,20,21,23,24,25,28,29],
 [3,8,9,5,6,9,8,2,9,14,13,2,17,18,26,27,29,30,30,35],
 [5,4,2,3,5,7,5,1,2,3,4,15,19,21,23,28,31],
 [11,12,13,14,0,1,16,22,24,25,32,33,34,10]
]
const exoticIds=['huracan','f488','p1','chiron']
// Keep the i8, 911, Urus and GT-R on the race grid. None of those cars
// should consume the one supercar slot in a group of 50 commuters.
const raceOnly=new Set([...exoticIds,'i8','nine11','urus-2019','gtr'])
const regularPools=streetMix.slice(0,5).map(pool=>pool.filter(i=>!raceOnly.has(Object.keys(npcBodies)[i])))
function streetHash(n){
 let a=Math.imul(n^(n>>>16),0x45d9f3b)
 a=Math.imul(a^(a>>>16),0x45d9f3b)
 return (a^(a>>>16))>>>0
}
function streetVehicle(b,parked){
 if(b.donor)return b.donor
 const X=b.x,Z=b.z
 const serial=b.serial??b.modelSeed??(parked?round(241*X+17*Z):b.p!=null?round(b.p*53)+17*b.color:b.color||0)
 const hash=streetHash(serial+307)
 const off=typeof Transit==='undefined'?X-16974.752:X-Transit.U
 const district=X>1680&&off<=2100?4:off>2100?(off>4880?2:off>3460?1:0):
   Z>1150?3:Z>509&&abs(X)>550?2:Z>509?1:0
 const pool=regularPools[typeof b.key==='string'&&b.key.startsWith('street:')?0:district]
 // A fixed slot in each consecutive fifty, independent of the frame
 // rate, traffic density, or camera. Race opponents have their own grid.
 const rare=((serial%50)+50)%50===17
 const model=b.donor=b.rival?fleet[streetMix[5][Number(b.rival)%streetMix[5].length]]:
   rare?fleet.find(m=>m.id===exoticIds[((floor(serial/50)%exoticIds.length)+exoticIds.length)%exoticIds.length]):fleet[pool[hash%pool.length]]
 b.spec??=model.spec
 b.matte=(hash>>>11)%4===0
 b.bodyColor=carColors[(hash>>>17)%carColors.length]
 return model
}
const streetDraw=[],islandDetail=new Map()
function streetDistance(b){
 return (b.x+(b.ox||0)-x)**2+(b.z+(b.oz||0)-z)**2
}
function streetDetail(b,car,range){
 // Hysteresis keeps a car coasting beside the camera at one level.
 // Streamed island cars are reconstructed each frame, keyed to the lane.
 const previous=b.key==null?b.streetLevel:islandDetail.get(b.key)
 // Switch up before a fast pass, with extra time to settle at speed.
 const lead=typeof speed==='number'?clamp((abs(speed)-28)*.20,0,16):0
 const near=(low?13:superUltra?48:ultra?39:27)*car.size+lead*.65
 const mid=(low?28:superUltra?92:ultra?75:55)*car.size+lead
 if(car.fine&&range<near*near*(previous===0?1.27:1))return 0
 if(range<mid*mid*(previous<=1?1.27:1))return 1
 return 2
}
function showTraffic(b,far,parked){
 const a=b.a+(b.oa||0),A=sin(a),B=cos(a),X=b.x+(b.ox||0),Z=b.z+(b.oz||0)
 const car=streetVehicle(b,parked),range=streetDistance(b)
 const tint=b.rivalPaint??b.bodyColor??carColors[b.color%8]??bodyPalette[3]
 const tick=b.indicator&&clock%.72<.36?b.indicator:0
 const dir=+!!(climate>=2||rain||interiorZone(X,Z))
 const start=E.size()
 let level=streetDetail(b,car,range)
 if(start>=1664000&&level===0)level=1
 if(start>=1705000)level=2
 let packet,rim
 for(;level<3;level++){
  packet=level===0?car.fine:car.ranges[level-1]
  rim=rollingRims[car.rim][level]
  const count=packet[2]+packet[3]*256+4*(rim[1]-rim[0])
  if(start+count+(parked?0:level===0?320:level===1?80:0)<=1765000)break
 }
 if(level===3)return
 if(b.key==null)b.streetLevel=level
 else{
  if(islandDetail.size>384)islandDetail.delete(islandDetail.keys().next().value)
  islandDetail.set(b.key,level)
 }
 const bob=parked?0:clamp((b.v||0)*.00046,0,.012)*sin((X+Z)*.37)
 streetBytes.set(packet)
 const hits=b.crush?.length||0
 for(let j=0;j<hits;j++)E.motorDent(j,...b.crush[j])
 E.motorBody(packet.length,X,Z,A,B,tint,+!!b.braking,tick,dir,bob,+!!b.matte,hits,plate)
 const scale=car.radius/.338
 for(let i=0;i<4;i++){
  const k=i%2?1:-1,u=k*car.hub,v=(i<2?-1:1)*car.wb*.5
  const yaw=a+trafficWheel(b,i),spin=b.rolls?.[i]||0
  E.rimBody(...rim,X+B*u+A*v,Z+B*v-A*u,k*sin(yaw)*scale,k*cos(yaw)*scale,scale,-k*sin(spin),cos(spin))
 }
 if(!parked&&level<2){
  const start=E.size(),headY=car.roof-.265,u=-car.spec.width*.405,v=car.seatZ
  const n=level===0?8:5
  oval(u,headY-.27,v-.03,.193,.225,.137,0x263040,n-1,3)
  oval(u,headY,v,.096,.129,.105,0x895c4a,n,level===0?5:3)
  oval(u,headY+.067,v-.026,.099,.084,.104,0x282120,n-1,level===0?4:3)
  if(level===0){
   // Incline the upper half of the steering wheel towards the cowl.
   const point=(a,r)=>[u+r*cos(a),headY-.283+r*sin(a),v+.342+r*sin(a)*.34]
   for(let j=0;j<12;j++){
    const a=j*tau/12,b=(j+1)*tau/12
    quad(point(a,.171),point(b,.171),point(b,.15),point(a,.15),0x151820)
   }
   for(let s of [-1,1]){
    const elbow=[u+s*.182,headY-.325,v+.104],grip=point(s>0?.4:PI-.4,.162)
    rod([u+s*.129,headY-.19,v],elbow,.059,.046,0x263040,5)
    rod(elbow,grip,.046,.031,0x263040,5)
    oval(...grip,.038,.047,.034,0x895c4a,4,3)
   }
  }
  E.pose(start,X,bob,Z,A,B)
 }
}

// Touring bicycles on two opposing lanes. Link crank, rear wheel and
// riders to distance traveled so a dropped frame cannot desync the feet.
function cycleLane(visible){
 if(climate===4||rain&&climate>=6)return
 for(let s of [-1,1])for(let i=0;i<12;i++){
  if((rain||climate>=6)&&i%3)continue
  const d=(clock*(s>0?4.9:5.7)+i*225+(s>0?139:54))%2700
  const X=s*(d-1350),Z=s>0?-2789.01:-2788.02
  if(!visible(X,Z,low?64:110))continue
  let dist=hypot(X-x,Z-z),fine=dist<32,n=fine?10:6
  let shirt=[0x008e8a,0xc75237,0x293467,0xf6b844,0xf0e9d9][i%5]
  let skin=[0x9b6049,0xefd4b9,0xd7986e][i%3],frame=[0xb0b8c5,0x305d80,0xeab069,0xd34834][i%4]
  const crank=d/(.342*2.89),gait=[],bob=.012*sin(crank*2),a=s*PI*.5
  orient(X,Z,a,()=>{
   const tube=(u,v,w,c)=>rod(u,v,w,w,c,fine?7:4)
   const hub=[0,.328,0],saddle=[0,.93,-.148],stem=[0,.92,.412]
   for(let side of [-1,1]){
    let offset=side*.534,center=[0,.371,offset]
    let count=fine?28:14
    let rim=(u,r,axle=0)=>[axle,.371+r*cos(u),offset+r*sin(u)]
    for(let j=0;j<count;j++){
     let u=tau*j/count,v=tau*(j+1)/count
     tube(rim(u,.322),rim(v,.322),.023,0x1d2326)
     if(fine){
      line(rim(u,.298),rim(v,.298),.008,0xabb2b9)
      if(j%2===0)line(rim(u+d/.342,.296),[0,.371,offset],.0025,0xa5a5a2)
     }
    }
    tube([-.064,.371,offset],[.064,.371,offset],.032,0x43434a)
    for(let u of [-1,1]){
     let axle=[.052*u,.371,offset]
     tube(axle,side<0?saddle:stem,.016,frame)
     if(side<0)tube(axle,hub,.016,frame)
    }
   }
   tube(hub,saddle,.02,frame);tube([0,.83,-.131],stem,.018,frame)
   tube(hub,[0,.737,.454],.024,frame)
   tube(stem,[0,1.032,.475],.017,metal)
   tube([-.269,1.032,.475],[.269,1.032,.475],.019,metal)
   oval(0,.951,-.151,.098,.042,.158,0x2a2730)
   if(fine){
    tube([-.111,.328,0],[.111,.328,0],.026,0xd7d8d3)
    tube([.077,.328,0],[.093,.328,0],.087,0x40404a)
    for(let u of [-1,1])line([.085,.328+u*.087,0],[.082,.371+u*.04,-.534],.008,0x393945)
   }
   oval(0,.865,-.266,.039,.025,.032,0xff3324,n,3,solid)
   if(climate>=5||rain)oval(0,.95,.477,.044,.035,.032,0xfff0c2,n,3,solid)
   shell([[.993,.15,.125,0,-.137],[1.105,.147,.127,0,-.086],[1.365,.2,.135,0,.051],[1.426,.111,.092,0,.108]],shirt,n)
   rod([0,1.37,.065],[0,1.5,.153],.085,.069,skin,n)
   if(fine)faceDetail(0,1.556,.146,skin,0x362321,0,0,9)
   else oval(0,1.555,.145,.106,.141,.119,skin,n)
   oval(0,1.65,.128,.129,.081,.174,0xfdf5e1,n,5)
   if(fine)for(let u of [-.051,0,.051])oval(u,1.716,.139,.012,.013,.086,0x303541,n,4)
   oval(0,.995,-.138,.169,.088,.128,0x242330,n,4)
   for(let side of [-1,1]){
    const t=.113*side,hip=[t,1.006,-.136],pedal=[t,.328+side*.163*cos(crank),side*.163*sin(crank)]
    let ankle=[t,pedal[1]+.085,pedal[2]-.058]
    // Two-link leg solution with the forward knee selected.
    let dy=hip[1]-ankle[1],dz=hip[2]-ankle[2],l=hypot(dy,dz)
    let h=sqrt(max(0,.401**2-l*l*.25))/l
    let knee=[t,ankle[1]+dy*.5-dz*h,ankle[2]+dz*.5+dy*h]
    let shoulder=[side*.172,1.378+bob,.065],elbow=[side*.244,1.137,.202],hand=[side*.218,1.04,.472]
    gait.push({ankle,knee,hip,shoulder,elbow,hand})
    tube([t*.74,.328,0],pedal,.013,0xb1b4bc)
    oval(t,pedal[1]+.046,pedal[2],.058,.046,.126,0xe6e3d7,n,3)
    rod(hip,knee,.087,.068,0x232836,n);rod(knee,ankle,.067,.041,skin,n)
    oval(...knee,.069,.071,.072,skin,n)
    rod(shoulder,elbow,.077,.053,shirt,n);rod(elbow,hand,.056,.033,skin,n)
    oval(...hand,.041,.047,.047,skin,n,3)
   }
  })
  if(dist<59)walkerShade(X,Z,a,1,gait,bob,dist,true)
 }
}

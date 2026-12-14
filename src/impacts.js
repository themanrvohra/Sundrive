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
  for(let i=floor((b.x-b.w-4)/24);i<=floor((b.x+b.w+4)/24);i++)
   for(let j=floor((b.z-b.d-4)/24);j<=floor((b.z+b.d+4)/24);j++){
    let id=cellID(i,j);if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(b)
   }
 }
 for(let b of parkedCars){b.park=true;b.a=b.s===1?0:PI}
 for(let b of [...parkedCars,...movers]){b.ox=0;b.oz=0;b.oa=0;b.vx=0;b.vz=0;b.spin=0;b.stun=0}
}
function recoverTraffic(b,dt){
 b.stun=max(0,b.stun-dt)
 let k=b.stun>0?0:3.3
 b.vx+=(-b.ox*k-b.vx*2.09)*dt;b.vz+=(-b.oz*k-b.vz*2.09)*dt;b.spin+=(-b.oa*k-b.spin*2.16)*dt
 b.ox=clamp(b.ox+b.vx*dt,-8,8);b.oz=clamp(b.oz+b.vz*dt,-8,8);b.oa=clamp(b.oa+b.spin*dt,-2.78,2.78)
}
function crashSound(force){
 if(!ac||mute)return
 let t=ac.currentTime
 let buf=ac.createBuffer(1,ac.sampleRate*.62,ac.sampleRate),data=buf.getChannelData(0)
 for(let j=0;j<data.length;j++){let p=j/ac.sampleRate;data[j]=(Math.random()*2-1)*(.55+.45*sin(p*181))*Math.exp(-p*7.7)}
 for(let [hz,offset,level] of [[215,0,1.85],[2450,.018,.33],[7800,.11,.18]]){
  let s=ac.createBufferSource(),eq=ac.createBiquadFilter(),g=ac.createGain()
  s.buffer=buf;eq.type='bandpass';eq.frequency.value=hz;g.gain.value=level*force
  s.connect(eq);eq.connect(g);g.connect(mixNodes.effects);s.start(t+offset)
 }
 let o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(123,t);o.frequency.exponentialRampToValueAtTime(31,t+.28)
 g.gain.value=.59*force;g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g);g.connect(mixNodes.effects);o.start(t);o.stop(t+.36)
}
function repair(){
 wakeSamples.length=0
 impactGlide=0;
 rubberAnchor=null
 dents.length=0;damage=hitTimer=0;E.clearDamage();shock=shockV=punch=punchV=hop=hopV=bump=0
}
function onImpact(a,b,nx,nz,strength){
 if(strength<1.7||hitTimer>0)return
 let power=clamp(strength/23,.08,1)
 hitTimer=.19;bump=power;crashSound(power)
 let sx=sin(yaw),cx=cos(yaw),dx=cx*nx-sx*nz,dz=sx*nx+cx*nz
 shockV=dx*power*4.5;punchV=dz*power*2.3;hopV=max(0,power-.38)*2.05
 let radius=.53+power*.68
 if(dents.length===12)dents.shift()
 dents.push([a,b,dx,dz,power,radius]);damage=min(1,damage+power*.21)
 if(power>.36&&typeof document!=="undefined")flash("Impact • R to repair")
 E.clearDamage()
 for(let d of dents)E.dent(...d)
 let X=x+a*cx+b*sx,Z=z-a*sx+b*cx
 for(let i=0;i<7+power*34;i++){
  let sparks=i%3===0,q=rnd()*tau,r=(1+rnd()*6)*power
  wreckage.push({x:X+nx*.15,y:.35+rnd()*.46,z:Z+nz*.15,vx:nx*r+sin(q)*r,vz:nz*r+cos(q)*r,vy:2+rnd()*power*5,yaw:q,life:sparks?.29+rnd()*.25:3+rnd()*2,sparks,size:.014+rnd()*.068,c:pick([paint,0x23252a,0xa8bfcd,0x151719,0x30313b])})
 }
}
function contacts(dt){
 let s=sin(yaw),c=cos(yaw),cfg=models[vehicle],w=cfg.width??(vehicle===2?.953:1.018),d=cfg.len??[2.363,2.5,2.075,2.338][vehicle]
 const im=1/cfg.mass,ii=1/(cfg.mass*.255*cfg.wb*cfg.wb)
 let changed=false,vx=s*speed+c*lat,vz=c*speed-s*lat
 function solve(b,mobile){
  let bx=mobile?b.x+b.ox:b.x,bz=mobile?b.z+b.oz:b.z,
   dx=x-bx,dz=z-bz,bw=mobile?.936:b.w,bd=mobile?2.27:b.d
  if(abs(dx)>bw+3.5||abs(dz)>bd+3.5)return
  let A=mobile?b.a+b.oa:b.a||0,S=sin(A),C=cos(A)
  let nx=0,nz=0,depth=1e5
  function axis(u,v){
   let h=dx*u+dz*v,sep=w*abs(c*u-s*v)+d*abs(s*u+c*v)+bw*abs(C*u-S*v)+bd*abs(S*u+C*v)-abs(h)
   if(sep<=0)return false
   if(sep<depth){depth=sep;let sign=h<0?-1:1;nx=u*sign;nz=v*sign}
   return true
  }
  if(!axis(C,-S)||!axis(S,C)||!axis(c,-s)||!axis(s,c))return
  // Use the centre of the overlapping contact interval along the tangent.
  let tx=nz,tz=-nx,offset=dx*tx+dz*tz
  let pt=w*abs(c*tx-s*tz)+d*abs(s*tx+c*tz),bt=bw*abs(C*tx-S*tz)+bd*abs(S*tx+C*tz)
  let side=(max(-pt,-bt-offset)+min(pt,bt-offset))*.5
  let rn=c*nx-s*nz,fn=s*nx+c*nz
  let a=abs(rn)>.10?-Math.sign(rn)*w:clamp(side*(c*tx-s*tz),-w,w)
  let f=abs(fn)>.10?-Math.sign(fn)*d:clamp(side*(s*tx+c*tz),-d,d)
  if(abs(fn)>.97)a=clamp(side*(c*tx-s*tz),-w,w)
  if(abs(rn)>.97)f=clamp(side*(s*tx+c*tz),-d,d)
  let px=a*c+f*s,pz=f*c-a*s,qx=px+dx,qz=pz+dz
  let inv=mobile?1/(b.park?2140:1420+90*((b.color||0)%5)):0,rot=inv/2.03
  let arm=pz*nx-px*nz,arm2=qz*nx-qx*nz
  let ux=mobile?b.vx+S*(b.v||0)+b.spin*qz:0,uz=mobile?b.vz+C*(b.v||0)-b.spin*qx:0
  let rx=vx+omega*pz-ux,rz=vz-omega*px-uz,approach=-(rx*nx+rz*nz)
  let sep=min(depth+.001,.65)/(im+inv)
  x+=nx*sep*im;z+=nz*sep*im
  if(mobile){b.ox-=nx*sep*inv;b.oz-=nz*sep*inv}
  if(approach<.01)return
  let j=approach*(1+clamp(.28-.007*approach,.075,.26))/(im+inv+arm*arm*ii+arm2*arm2*rot)
  // Resolve tangential slip after the normal impulse, including both
  // cars' angular velocity. Light sideswipes keep their forward momentum.
  let ht=pz*tx-px*tz,ht2=qz*tx-qx*tz
  let slip=rx*tx+rz*tz+j*(arm*ht*ii+arm2*ht2*rot)
  let friction=(mobile?.35:.31)*(rain?.74:1)*j
  let jt=clamp(-slip/(im+inv+ht*ht*ii+ht2*ht2*rot),-friction,friction)
  let ix=nx*j+tx*jt,iz=nz*j+tz*jt
  changed=true;vx+=ix*im;vz+=iz*im;omega=clamp(omega+(pz*ix-px*iz)*ii,-5,5)
  if(approach>3.5)impactGlide=max(impactGlide,min(.54,.014*approach)*min(1,.09+.32*abs(omega)))
  if(mobile){
   b.vx=clamp(ux-b.spin*qz-ix*inv,-30,30);b.vz=clamp(uz+b.spin*qx-iz*inv,-30,30)
   b.spin=clamp(b.spin-(qz*ix-qx*iz)*rot,-4.8,4.8)
   if(b.rival){
    // Preserve forward momentum on the route. Only lateral slip and
    // rotation belong in the damped body offset after a racing contact.
    let u=ux-ix*inv,v=uz-iz*inv
    b.v=clamp(u*S+v*C,0,90)
    b.vx=clamp(u-S*b.v,-14,14);b.vz=clamp(v-C*b.v,-14,14)
    b.stun=b.v<1&&approach>8?.45:0
   }else{b.stun=1.55+min(3,approach*.09);b.v=0}
  }
  onImpact(a,f,nx,nz,approach)
 }
 if(!endless&&typeof Lands!=="undefined")Lands.barriers(solve)
 if(endless)trailContacts(solve)
 else for(let b of cells.get(cellID(floor(x/24),floor(z/24)))||[])solve(b,false)
 if(traffic){for(let b of parkedCars)solve(b,true);for(let b of localTraffic)solve(b,true)}
 if(race)for(let b of race.bots)if(!b.done)solve(b,true)
 if(changed){speed=vx*s+vz*c;lat=vx*c-vz*s}
 hitTimer=max(0,hitTimer-dt);bump*=Math.exp(-9*dt)
 shockV+=(-shock*131-shockV*11)*dt;shock+=shockV*dt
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
 const sand=off&&z< -2853&&z> -2924
 if(sand)strength=.33+.34*strength
 if((off&&!sand)||strength<.143||abs(speed)<(sand?.82:3)||hop>.074){rubberAnchor=null;return}
 markTimer-=dt
 if(markTimer>0)return
 markTimer=min(.041,.59/abs(speed))
 let c=cos(yaw),s=sin(yaw),v=models[vehicle],axle=v.wb*.5
 let point=(side,w)=>[x+c*(side*((v.width||1)-.157)+w)-s*axle,sand?-.047:.032,z-s*(side*((v.width||1)-.157)+w)-c*axle]
 let track=[point(-1,-.093),point(-1,.093),point(1,-.093),point(1,.093)]
 if(rubberAnchor&&rubberAnchor.sand===sand&&hypot(track[0][0]-rubberAnchor[0][0],track[0][2]-rubberAnchor[0][2])<3){
  tireMarks.push({from:rubberAnchor,to:track,sand,strength:strength*(rain?.53:1),time:clock})
  if(tireMarks.length>890)tireMarks.shift()
 }
 track.sand=sand;rubberAnchor=track
}
function particles(dt){
 while(tireMarks.length&&clock-tireMarks[0].time>34)tireMarks.shift()
 for(let m of tireMarks){
  let {from:a,to:b,strength,time}=m
  if(abs(a[0][0]-x)>147||abs(a[0][2]-z)>147)continue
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
 for(let i=wreckage.length-1;i>=0;i--){
  let p=wreckage[i]
  p.life-=dt;if(p.life<=0){wreckage.splice(i,1);continue}
  p.vy-=dt*10.3;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt
  if(p.y<.056){p.y=.056;p.vy*=-.31;p.vx*=.72;p.vz*=.72}
  let {x:X,y:Y,z:Z,size:r}=p
  if(p.sparks)line([X,Y,Z],[X-.026*p.vx,Y-.026*p.vy,Z-.026*p.vz],.009,0xffca5d,solid)
  else {p.yaw+=p.vy*dt;tri([X-r,Y,Z],[X+r,Y+r*sin(p.yaw),Z],[X,Y+r*.3,Z+r*1.5],p.c)}
 }
}

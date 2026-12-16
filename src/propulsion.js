// One persistent sound graph for the aircraft fleet. Engine, fan, shaft,
// intake noise, slipstream, reverse and actuators are driven by the sim.
function aircraftSound(ac,out,effects,noise){
 const {hypot,min,max,abs,sin}=Math
 const gain=(target=out)=>{
  const g=ac.createGain();g.gain.value=0;g.connect(target);return g
 }
 const main=gain(),fx=gain(effects)
 const set=(a,v,time=.047)=>a.setTargetAtTime(v,ac.currentTime,time)
 function voice(wave,channel=main){
  const o=ac.createOscillator(),g=gain(channel)
  o.type=wave;o.frequency.value=32;o.connect(g);o.start()
  return (f,v)=>{set(o.frequency,min(.43*ac.sampleRate,max(5,f)),.024);set(g.gain,v,.031)}
 }
 function bed(kind,q,channel=main){
  const source=ac.createBufferSource(),g=gain(channel),b=ac.createBiquadFilter()
  source.buffer=noise;source.loop=true;b.type=kind;b.Q.value=q
  source.connect(b);b.connect(g);g.connect(channel);source.start(0,noise.duration*Math.random())
  return (freq,level)=>{set(b.frequency,freq,.07);set(g.gain,level,.068)}
 }
 const core=voice('sine'),shaft=voice('triangle'),blade=voice('sine'),overtone=voice('sine'),twin=voice('sine')
 const hum=voice('sine',fx),motor=voice('triangle',fx)
 const fan=bed('bandpass',.56),bypass=bed('lowpass',.56),roar=bed('bandpass',.62)
 const pump=bed('bandpass',1.3,fx),cabin=bed('bandpass',.57,fx)
 // Per-airframe pitch, engine count, blade tone, core/fan speed ratio,
 // exhaust resonance, intake gain. These are sound-design parameters.
 const signature=[
  [1,1,2,3.8,340,.38],       // Cessna, opposed piston
  [.91,2,6,9.1,473,.82],     // ATR, two governed propellers
  [1.27,2,20,8.2,716,1.1],   // ERJ, narrow high fan tone
  [1.48,2,18,9.7,1120,1.37], // twin jet
  [1.03,2,22,7.3,574,1],     // A318
  [.79,2,22,6.8,437,.86],    // A350
  [.73,4,24,6.2,359,.96]     // A380
 ]
 const compressor=voice('sine'),combustor=bed('bandpass',.85)
 const vortex=bed('bandpass',1.36),rumble=bed('lowpass',.72)
 let port,starboard,prev=null,prevN=0,prevTime=0,transient=0
 const stop=()=>{set(main.gain,0,.018);set(fx.gain,0,.018)}
 function update(p,m,audible){
  if(!audible)return stop()
  const t=p.elapsed,n=p.spool,jet=!m.prop,inside=p.camera===0||p.camera===2
  const [scale,count,blades,ratio,exhaust,intake]=signature[p.id]||signature[6]
  const dt=max(0,min(.2,t-prevTime))
  if(p!==prev||t<prevTime){prev=p;prevN=n;transient=0}
  transient=max(transient*Math.exp(-dt*3),min(1,max(0,n-prevN)/max(.005,dt)*2.3))
  prevN=n;prevTime=t
  const rev=p.reverse&&p.ground
  let doppler=1,falloff=1,pan=0
  if(p.camera===6&&p.flyby){
   const dx=p.flyby.x-p.x,dz=p.flyby.z-p.z,dy=p.flyby.y-p.y
   const d=max(.1,hypot(dx,dy,dz)),radial=(dx*p.vx+dy*p.vy+dz*p.vz)/d
   doppler=343/(343-max(-197,min(158,radial)))
   // The exterior mic stays put. Pan in the direction of travel and
   // ease toward centre as the aircraft recedes behind the observer.
   pan=.66*max(-1,min(1,radial/max(1,hypot(p.vx,p.vz))))
   const close=13+m.length*1.46
   falloff=min(1,1.29*close/(d+close*.18))
  }
  const beat=1+.021*sin(22*t+n*3)+.012*sin(47*t)
  const idle=min(1,14*n),rpm=idle*(.34+.66*n),power=n*n
  const propHz=p.id===1?9+12*Math.sqrt(n):11+34*n
  const base=(jet?24+n*82:propHz)*scale*doppler
  const wing=p.camera===3,front=p.camera===4
  const hiss=inside?.34:wing?1.22:front?1.15:1
  const tail=front?.54:wing?.78:inside?.75:1
  const n2=jet?(18+88*Math.sqrt(n))*scale*ratio*doppler:base*ratio
  set(main.gain,falloff*(inside?.6:1)*(.93+.06*count))
  set(fx.gain,inside?1:.54)
  core(base*(jet?1:2),rpm*(jet?.053:.062)*beat)
  shaft(base*(jet?2.97:p.id===0?1:3),rpm*(jet?.017:.035))
  blade(base*blades,rpm*(jet?.009*hiss:.038)*beat)
  overtone(n2,rpm*(jet?.015*hiss:.016))
  twin((jet?n2:base*blades)*(1.004+.0009*sin(t*2.37))+1.1,count===1?0:rpm*(jet?.01:.016))
  // Four engines beat against each other at slightly different speeds.
  if(count===4){
   port??=voice('sine');starboard??=voice('sine')
   port(base*(1.012+.002*sin(t*1.77)),rpm*.025)
   starboard(base*(.986-.001*sin(t*1.3)),rpm*.021)
  }else if(port){port(37,0);starboard(38,0)}
  compressor(n2*1.996,(jet||p.id===1)?idle*(.004+.011*transient)*hiss:0)
  fan((510+n*1830)*scale*doppler,(.033*idle+.185*n+.065*transient)*intake*hiss)
  bypass(((jet?144:95)+power*(jet?496:219))*doppler,(.096*rpm+.52*power)*(rev?1.6:1)*tail)
  roar((exhaust+n*1175)*doppler,rev?.285*rpm:power*(jet?.173*intake:.029)*tail)
  combustor((exhaust*.46+power*335)*doppler,jet?rpm*(.133+.223*power)*tail:0)
  vortex((1000*scale+1600*power)*doppler,hiss*idle*(rev?.177:.105*transient+.031*n))
  const buffetHz=115+56*power+24*scale
  rumble(buffetHz*doppler,jet?tail*power*(p.id===3?.69:.48)*(1+.13*sin(t*10.5)):.177*rpm)
  const moving=abs(+p.gear-p.gearDown)>.002,flaps=abs(p.flaps-p.flapTravel)>.001
  motor((moving?382:556)+sin(12*t)*17,moving?.016:flaps?.011:0)
  pump(720+310*p.gearDown+260*p.flapTravel,moving?.13:flaps?.046:0)
  hum(112*scale,inside&&p.battery?.004:0)
  // Gust energy follows the flight state, so the cockpit stays still
  // when parked or flying slowly. A near-stall adds low-frequency buffet.
  const gust=p.ground?0:min(1,abs(p.wind||0)*.155+(p.stall?.85:0))*min(1,p.ias/56)
  const buffet=gust*(.56+.21*sin(t*9.1)+.13*sin(t*16.7)+.09*sin(t*20.8))
  cabin((860+2*p.ias)*(1-.71*buffet),inside&&p.battery?.018+.009*rpm+.107*buffet:0)
  return {doppler,falloff,pan:pan*falloff}
 }
 return {update,stop}
}

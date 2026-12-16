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
 // Pitch scale, engine count and blade-tone harmonic in Aviation ID order.
 const signature=[
  [1,1,2],[.94,1,3],[1.19,1,5],[1.08,2,4],[1.23,2,20],
  [.957,2,18],[1.04,2,22],[.97,2,24],[.805,2,19],[.881,2,21],
  [.762,4,18],[.735,4,19],[.862,2,18],[1.045,2,20],[.944,3,18]
 ]
 let tailEngine
 const stop=()=>{set(main.gain,0,.018);set(fx.gain,0,.018)}
 function update(p,m,audible){
  if(!audible)return stop()
  const t=p.elapsed,n=p.spool,jet=!m.prop,inside=p.camera===0||p.camera===2
  const [scale,count,blades]=signature[p.id]||signature[6]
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
  const base=(jet?(24+n*82)*scale:p.id<2?(11+n*34)*scale:15+n*16)*doppler
  set(main.gain,falloff*(inside?.52:1)*(.93+.06*count))
  set(fx.gain,inside?1:.54)
  core(base*(jet?1:2),rpm*(jet?.038:.062)*beat)
  shaft(base*(jet?2.97:p.id<2?1:3),rpm*(jet?.013:.035))
  blade(base*blades,rpm*(jet?.008:.038)*beat)
  overtone(base*(jet?7.17:blades*2.01),rpm*(jet?.012:.016))
  twin((jet?base*7.17:base*blades)+1.1+scale*2.4,count===1?0:rpm*(jet?.006:.016))
  if(count===3){
   tailEngine??=voice('sine')
   tailEngine(base*(7.148+.006*sin(t*1.77))-.53,rpm*(.008+.003*power))
  }else if(tailEngine)tailEngine(80,0)
  fan((jet?510:230)+n*(jet?1830:730),(.029*idle+.147*n)*(jet?1:.47))
  bypass((jet?144:95)+power*(jet?496:219),(.096*rpm+.51*power)*(rev?1.48:1))
  roar((jet?920:550)+n*1175,rev?.29*rpm:power*(jet?.084:.029))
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

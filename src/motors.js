// Combustion profiles use firing events per two crank revolutions, idle,
// redline, intake resonance, exhaust brightness, bank imbalance, turbo and
// overrun. Electric profiles instead specify pole tone and reduction whine.
const motorProfiles=[
 ['Twin-turbo six',6,820,7400,440,.68,.22,1,.71],
 ['Quiet V6',6,620,5700,260,.35,.38,0,.05],
 ['Flat four',4,970,8250,620,.79,.83,0,.47],
 ['Dual motor',0,68,8.9,2.36,.58,.16],
 ['Truck V8',8,580,5450,245,.39,.88,0,.26],
 ['Rally turbo four',4,1080,7800,515,.83,.31,1.26,.97],
 ['Cross-plane V8',8,690,6250,320,.65,1,0,.83],
 ['Touring EV',0,51,5.7,3.12,.32,.07],
 ['Twin-turbo V8',8,1010,8450,630,.86,.21,.78,.8],
 ['Trail six',6,710,6100,308,.48,.55,0,.12],
 ['Turbo five',5,780,6750,395,.56,.43,.74,.39],
 ['Drift turbo six',6,1030,8050,550,.92,.34,1.36,1],
 ['Tri-motor EV',0,85,11.1,1.73,.75,.33],
 ['Naturally aspirated V12',12,1120,9500,865,1,.14,0,.89],
 ['Flat-plane V8',8,1230,9100,730,.96,.08,0,.94],
 ['Axial-flux EV',0,63,13.2,2.08,.63,.44],
 ['Delivery diesel',4,760,4600,274,.24,.5,1.08,.03],
 ['Heavy diesel',6,548,2400,136,.32,.7,1.34,0],
 ['City diesel',6,632,2850,189,.28,.59,.82,.02],
 ['Cart motor',0,51,20.3,1.68,.52,.11]
]
// Fourier series of one complete firing cycle. Unequal bank amplitudes
// recreate the subharmonics of a split exhaust without a sample loop seam.
function firingWave(ac,profile,bank){
 const [,n,,,res,bright,uneven]=profile
 const re=new Float32Array(65),im=new Float32Array(65)
 let power=0
 for(let h=1;h<65;h++){
  for(let i=0;i<n;i++){
   const side=n===8&&uneven>.5?[1,-1,-1,1,-1,1,1,-1][i]:i%2?1:-1
   const offset=(i+bank*.023*side+uneven*.019*Math.sin(4*i+res))/n
   const pulse=(1+side*uneven*(bank?-.5:.81)+.09*Math.sin(2.4*i+bright))*Math.exp(-h/(n*(bank?1.2:1.7+bright*1.9)))
   const phi=2*Math.PI*h*offset+.18*Math.sin(h*.53)
   re[h]+=Math.cos(phi)*pulse;im[h]+=Math.sin(phi)*pulse
  }
  power+=re[h]**2+im[h]**2
 }
 const norm=.94/Math.sqrt(power)
 for(let h=1;h<65;h++){re[h]*=norm;im[h]*=norm}
 return ac.createPeriodicWave(re,im,{disableNormalization:true})
}
function createPowertrain(ac,out,noise){
 const target=(param,v,t,s)=>param.setTargetAtTime(v,t,s)
 function filter(kind,hz,q,dest){
  const f=ac.createBiquadFilter();f.type=kind;f.frequency.value=hz;f.Q.value=q;f.connect(dest);return f
 }
 const pipe=filter('lowpass',500,.6,out),intake=filter('bandpass',490,1.4,out)
 const hiss=filter('bandpass',1600,.76,out)
 function layer(dest,air=false){
  const o=air?ac.createBufferSource():ac.createOscillator(),g=ac.createGain()
  if(air){o.buffer=noise;o.loop=true}
  g.gain.value=0;o.connect(g);g.connect(dest);o.start()
  return {o,g:g.gain}
 }
 const tail=layer(pipe),bank=layer(intake),breath=layer(intake,true),rush=layer(hiss,true),whistle=layer(out)
 const tones=[layer(out),layer(out),layer(out),layer(out)]
 const waves=new Map()
 let car=-1,last=-1,gear=0,pedal=0,rpm=0,boost=0,cut=0,blip=0,previousRev=0,lastEvent=-2
 function burst(time,hz,length,level,air=false){
  const src=air?ac.createBufferSource():ac.createOscillator(),g=ac.createGain()
  if(air){
   src.buffer=noise
   const f=filter('bandpass',hz,.95,g)
   f.frequency.setValueAtTime(hz,time)
   f.frequency.exponentialRampToValueAtTime(hz*.42,time+length)
   src.connect(f);src.start(time,Math.random())
  }else{
   src.type='triangle';src.frequency.setValueAtTime(hz,time)
   src.frequency.exponentialRampToValueAtTime(hz*.34,time+length)
   src.connect(g);src.start(time)
  }
  g.connect(out);g.gain.setValueAtTime(0,time)
  g.gain.linearRampToValueAtTime(level,time+(air?.008:.002))
  g.gain.exponentialRampToValueAtTime(.00001,time+length)
  src.stop(time+length+.01)
 }
 function pop(t,force){
  const pitch=157+Math.random()*92
  burst(t,pitch,.165,.38*force);burst(t,2100,.089,.49*force,true)
 }
 function update(index,speed,gas,brake,ratio,rev,sliding,torque,active,exhaust=false){
  const model=typeof edition!=='undefined'&&edition&&index===edition.base?edition:null
  const key=model?.id??index
  const t=ac.currentTime,p=model?.sound||motorProfiles[index],n=p[1]
  const fresh=key!==car||last<0||t-last>.6
  const dt=fresh?.016:clamp(t-last,0,.25)
  if(key!==car){
   if(n){
    if(!waves.has(key))waves.set(key,[firingWave(ac,p,0),firingWave(ac,p,1)])
    const pair=waves.get(key);tail.o.setPeriodicWave(pair[0]);bank.o.setPeriodicWave(pair[1])
   }
   car=key
  }
  if(fresh){boost=cut=blip=0;lastEvent=-2}
  if(!active||!n){
   for(const voice of [tail,bank,breath,rush,whistle])target(voice.g,0,t,.014)
  }
  if(!active||n)for(const tone of tones)target(tone.g,0,t,.013)
  if(!active){last=-1;return}
  if(!n){
   const [, ,base,k,whine,strength,dual]=p
   const moving=clamp(speed/7,0,1),regen=moving*(brake*.74+(1-gas)*.26)
   const pitch=base+speed*k,load=.14*moving+gas*.85+regen*.55
   const freq=[pitch,pitch*whine,pitch*(1.006+dual*.032),pitch*1.51+44]
   const amp=[.013+.062*load,.026*load*strength,.054*dual*load,.048*regen]
   for(let j=0;j<4;j++){
    target(tones[j].o.frequency,freq[j],t,.039);target(tones[j].g,amp[j],t,.046)
   }
  }else{
   const [,,idle,limit,res,stock,uneven,turbo,overrun]=p,bright=stock+(exhaust?.27:0),crackle=overrun+(exhaust?.34:0)
   const shift=!fresh&&ratio!==gear&&speed>5
   const lift=!fresh&&pedal>.51&&gas<.18&&previousRev>.41&&speed>5
   if(shift&&t-lastEvent>.11){
    lastEvent=t
    if(ratio>gear){
     cut=t+(index===6?.19:limit>8300?.072:.116)
     if(pedal>.34&&crackle>.65)pop(t+.018,.38*crackle)
    }else blip=t+.125
    burst(t,142,.14,.084+.09*pedal);burst(t,920,.09,.091,true)
   }
   if((lift||shift&&ratio>gear)&&boost>.18){
    burst(t,3400,.34,.205*boost,true)
    if(turbo>1)for(let j=1;j<=3;j++)burst(t+j*.058,2800-j*300,.08,.113*boost/j,true)
    boost*=.27
   }
   if(lift&&crackle>.2&&t-lastEvent>.13){
    lastEvent=t;pop(t+.042,crackle*previousRev)
    if(crackle>.75)pop(t+.123+.042*Math.random(),crackle*.51)
    if(crackle>.95)pop(t+.272,.32)
   }
   const load=clamp((t<blip?.78:gas)*(t<cut?.09:1)*(1-.57*torque),0,1)
   const wanted=Math.min(limit*1.012,Math.max(idle+gas*1100,limit*rev+sliding*gas*980)+(t<blip?460:0))
   rpm=fresh?wanted:smooth(rpm,wanted,wanted>rpm?17:12,dt)
   const norm=rpm/limit,flutter=1+(.003+.006*uneven)*(Math.sin(t*31)+.6*Math.sin(t*49))
   const cycle=rpm/120*flutter,limiter=norm>.989&&Math.sin(t*78)<0?.34:1
   const level=(.089+.091*norm+.196*load)*(t<cut?.37:1)*limiter
   target(tail.o.frequency,cycle,t,.017);target(bank.o.frequency,cycle*1.0017,t,.02)
   target(pipe.frequency,245+bright*norm*2200+load*510,t,.043)
   target(intake.frequency,res*(.68+norm*.91)+load*147,t,.04)
   target(tail.g,level*(exhaust?1.22:1),t,.014);target(bank.g,level*(.41+bright*.47),t,.026)
   target(breath.g,.018+.054*norm+.091*load,t,.035)
   boost=smooth(boost,turbo*load*clamp((norm-.26)*1.6,0,1),load>boost?4.2:10,dt)
   target(whistle.o.frequency,760+boost*1320+norm*235,t,.047)
   target(whistle.g,.017*boost,t,.045);target(rush.g,.102*boost,t,.038)
   target(hiss.frequency,1000+boost*1600,t,.064)
  }
  pedal=gas;gear=ratio;last=t;previousRev=rev
 }
 return update
}

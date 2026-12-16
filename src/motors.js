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
function createPowertrain(ac,out,noise,routes={},field=null){
 const tailOut=routes.exhaust||out,boostOut=routes.turbo||out,boxOut=routes.transmission||out
 const target=(param,v,t,s)=>param.setTargetAtTime(v,t,s)
 function filter(kind,hz,q,dest){
  const f=ac.createBiquadFilter();f.type=kind;f.frequency.value=hz;f.Q.value=q;f.connect(dest);return f
 }
 const pipe=filter('lowpass',500,.6,tailOut),intake=filter('bandpass',490,1.4,out)
 const hiss=filter('bandpass',1600,.76,boostOut)
 function layer(dest,air=false){
  const o=air?ac.createBufferSource():ac.createOscillator(),g=ac.createGain()
  if(air){o.buffer=noise;o.loop=true}
  g.gain.value=0;o.connect(g);g.connect(dest);o.start()
  return {o,g:g.gain}
 }
 const tail=layer(pipe),bank=layer(intake),breath=layer(intake,true),rush=layer(hiss,true),whistle=layer(boostOut),gears=layer(boxOut)
 const tones=[layer(out),layer(out),layer(out),layer(out)]
 const waves=new Map()
 let car=-1,lastBrake=0,last=-1,gear=0,pedal=0,rpm=0,boost=0,cut=0,blip=0,previousRev=0,lastEvent=-2
 function burst(time,hz,length,level,air=false,route=tailOut){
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
  g.connect(route);g.gain.setValueAtTime(0,time)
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
  if(key==='designer-scania'&&!fresh&&brake<.09&&lastBrake>.32){
   burst(t,2100,.44,.182,true,boxOut)
   burst(t+.078,680,.29,.107,true,boxOut)
  }
  lastBrake=brake
  const hybrid=n&&(/hybrid|phev/i.test(p[0])||key==='nsx')
  if(!active||n)for(let j=active&&hybrid?2:0;j<tones.length;j++)target(tones[j].g,0,t,.013)
  if(!active){last=-1;target(gears.g,0,t,.021);return}
  field?.tiresAt?.(sliding,brake,gas)
  target(gears.o.frequency,97+speed*(n?15+.79*(7-ratio):22),t,.044)
  target(gears.g,Math.min(.011,speed*.00024)*(.38+.62*gas),t,.053)
  if(!n){
   const [, ,base,k,whine,strength,dual]=p
   const moving=clamp(speed/7,0,1),regen=moving*(brake*.74+(1-gas)*.26)
   const pitch=base+speed*k,load=.14*moving+gas*.85+regen*.55
   field?.motor(key,p,0,load,speed,0,false)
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
    const up=ratio>gear
    field?.shot('contact',up?'shift':'select',boxOut,.094+.086*pedal,up?1.14+.18*pedal:1.06)
    burst(t,142,.14,.084+.09*pedal,false,boxOut);burst(t,920,.09,.091,true,boxOut)
   }
   if(key!=='designer-rtr'&&(lift||shift&&ratio>gear)&&boost>.18){
    burst(t,3400,.34,.158*boost,true,boostOut)
    field?.shot('contact','gate',boostOut,.172*boost,1.07+.18*boost)
    if(turbo>1)for(let j=1;j<=3;j++)burst(t+j*.058,2800-j*300,.08,.113*boost/j,true,boostOut)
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
   const quiet=key==='designer-ghost'?.51:key==='designer-may'?.63:key==='designer-lin'?.81:1
   const level=(.089+.091*norm+.196*load)*(t<cut?.37:1)*limiter*quiet
   target(tail.o.frequency,cycle,t,.017);target(bank.o.frequency,cycle*1.0017,t,.02)
   target(pipe.frequency,245+bright*norm*2200+load*510,t,.043)
   target(intake.frequency,res*(.68+norm*.91)+load*147,t,.04)
   target(tail.g,level*(exhaust?1.22:1),t,.014);target(bank.g,level*(.41+bright*.47),t,.026)
   target(breath.g,quiet*(.018+.054*norm+.091*load),t,.035)
   boost=smooth(boost,turbo*load*clamp((norm-.26)*1.6,0,1),load>boost?4.2:10,dt)
   field?.motor(key,p,rpm,load,speed,boost,t<cut||limiter<1)
   // A hybrid's electrical fundamental follows the axle and stays smooth
   // across shifts, even while the combustion banks cut for a gear change.
   if(hybrid){
    const rolling=clamp(speed/6,0,1),regen=rolling*(.65*brake+.35*(1-gas))
    const hz=72+speed*(6+res*.007)
    target(tones[0].o.frequency,hz,t,.046)
    target(tones[0].g,rolling*(.012+.019*gas),t,.036)
    target(tones[1].o.frequency,hz*(2.16+uneven*.8),t,.033)
    target(tones[1].g,rolling*(.012*gas+.026*regen),t,.047)
   }
   const blower=key==='trackhawk'||key==='ftype'||/supercharg/i.test(p[0])
   target(whistle.o.frequency,blower?190+norm*1790:760+boost*1320+norm*235,t,.047)
   target(whistle.g,blower?(.005+.025*load)*norm:quiet*.017*boost,t,.045);target(rush.g,quiet*.102*boost,t,.038)
   target(hiss.frequency,1000+boost*1600,t,.064)
  }
  pedal=gas;gear=ratio;last=t;previousRev=rev
 }
 return update
}

// Sound design parameters, in the same units as motorProfiles. They control
// synthesis, not the physics limits. Keep the key independent of Fleet slots.
const garageVoices={
 aventador:[12,1020,8550,812,.92,.19,0,.91],
 f40:[8,1040,7900,578,.96,.18,1.36,.98],
 m4:[6,820,7310,441,.71,.27,1.02,.69],
 '570s-2016':[8,920,8490,596,.84,.18,.76,.72],
 'artura-2023':[6,840,8200,573,.78,.15,.67,.65],
 cilindri:[12,973,9500,892,.984,.13,0,.82],
 'elva-2021':[8,1020,8480,631,.97,.16,.86,.91],
 'estoque-2008':[10,885,8240,607,.81,.44,0,.61],
 f1lm:[12,990,8470,769,.97,.23,0,.95],
 f430:[8,1170,8520,716,.95,.07,0,.91],
 f488:[8,935,8010,622,.88,.13,.92,.87],
 f812:[12,938,8900,841,.96,.19,0,.93],
 gallardo:[10,960,8390,712,.88,.46,0,.87],
 'gt-2020':[8,811,8030,502,.77,.26,.68,.51],
 huracan:[10,1045,8570,752,.99,.39,0,.96],
 'lanzador-2023':[0,64,8.7,2.37,.64,.16],
 m2:[6,885,7480,497,.78,.27,1.1,.8],
 m3:[6,788,7490,486,.7,.25,.95,.7],
 m5:[8,745,7210,424,.8,.78,.76,.67],
 nine11:[6,875,7460,507,.69,.55,.61,.65],
 revuelto:[12,1080,9500,865,1,.14,0,.89],
 'roma-2020':[8,880,7540,545,.82,.26,.77,.63],
 sf90:[8,982,8240,677,.925,.17,.86,.81],
 temerario:[8,1080,10000,789,.95,.14,.95,.88],
 'urus-2019':[8,731,6730,389,.71,.89,.69,.67],
 'urus-2025':[8,711,6870,366,.74,.83,.71,.52],
 gtr:[6,895,7120,469,.77,.51,1.29,.91],
 trackhawk:[8,730,6490,371,.82,.99,0,.8],
 rx7:[4,980,8800,641,.89,.28,1.25,.92],
 sprinter:[5,690,4350,217,.4,.49,.7,.02],
 camaro:[8,745,6680,359,.79,.98,0,.8],
 sc300:[6,739,6590,364,.54,.25,0,.19],
 cyber:[0,49,5.92,3.06,.48,.32],
 bus:[4,820,4580,236,.52,.84,0,.07],
 db10:[8,912,7580,438,.91,.81,0,.72],
 raptor:[6,736,6210,339,.65,.59,.89,.36],
 defender:[4,710,4900,257,.51,.66,0,.08],
 a8:[8,633,6520,279,.39,.68,.49,.12],
 gemera:[8,990,8450,606,.86,.22,1.16,.93],
 nsx:[6,880,8120,599,.81,.38,0,.58],
 volvo:[4,780,5870,323,.49,.61,0,.12],
 kenmeri:[6,921,7460,571,.87,.33,0,.51],
 integra:[4,900,8750,583,.76,.33,0,.34],
 zproto:[6,794,6990,481,.75,.45,.84,.62],
 bolide:[16,950,7300,618,.88,.3,1.2,.85],
 sclass:[8,628,6320,248,.36,.61,.48,.08],
 micra:[3,815,6320,390,.33,.28,0,.04],
 chaser:[6,828,7380,464,.82,.24,1.29,.87],
 mustang:[8,763,7430,382,.86,.96,0,.82],
 cx5:[4,717,6350,319,.43,.34,0,.06],
 r34:[6,1020,8160,579,.86,.28,1.36,.98],
 sls:[8,805,7360,411,.9,.96,0,.86],
 ftype:[8,785,6610,382,.81,.86,0,.92],
 tucson:[4,751,6420,294,.45,.31,0,.09],
 quattro:[5,851,7390,466,.83,.4,1.23,.81],
 gullwing:[6,865,6500,457,.7,.31,0,.41],
 'm4-club':[6,962,7840,513,.865,.25,1.18,.98],
 '911-rs':[6,1070,8920,672,.95,.61,0,.91],
 'lanzador-r':[0,89,11.45,1.73,.77,.37]
}
function carVoice(c){
 const voice=garageVoices[c.id]??motorProfiles[c.base].slice(1)
 return [c.info.split('  ')[0],...voice]
}


Object.assign(garageVoices,{
 "bronco":[6,735,6100,380,0.58,0.72,0.92,0.23],
 "chiron":[16,880,6900,579,0.86,0.56,1.35,0.72],
 "gls":[8,642,6410,315,0.46,0.68,0.68,0.15],
 "navigator":[6,632,6180,264,0.45,0.74,0.72,0.14],
 "kona":[0,53,9.1,2.8,0.36,0.25],
 "riviera":[8,683,5010,306,0.6,0.99,0,0.29],
 "duster":[4,830,6100,356,0.39,0.59,0,0.05],
 "grsupra":[6,793,7060,450,0.74,0.52,1.07,0.69],
 "expedition":[6,712,6150,340,0.53,0.67,0.86,0.21],
 "gt3":[6,952,8990,619,0.86,0.66,0,0.93],
 "taycan":[0,69,10.28,2.34,0.58,0.37],
 "rrvogue":[8,626,6300,296,0.46,0.75,0,0.12],
 "i8":[3,795,6850,382,0.59,0.55,0.89,0.3],
 "etron":[0,47,7.83,2.56,0.46,0.3],
 "rrsport":[8,726,6650,422,0.78,0.96,0,0.76],
 "x5m":[8,732,7100,430,0.75,0.78,0.96,0.69],
 "rogue":[4,723,6350,329,0.38,0.52,0,0.06],
 "p1":[8,935,8520,628,0.93,0.43,1.07,0.88],
 "c8":[8,770,6780,460,0.8,0.95,0,0.68],
 "ct5":[6,685,6520,366,0.52,0.62,0.78,0.25],
 "venue":[4,798,6610,410,0.39,0.41,0,0.09],
 "hilux":[4,690,4540,247,0.56,0.84,0.68,0.07],
 "model-s":[0,49,9.73,2.11,0.51,0.27],
 "jetta":[4,755,4840,257,0.47,0.66,0.72,0.03],
 "xc90":[5,730,6270,328,0.48,0.53,0.82,0.15],
 "ghost":[12,619,6210,376,0.39,0.57,0.51,0.1],
 "gtblack":[8,901,7300,581,0.94,0.92,1.16,0.87],
 "ke80":[4,890,7250,435,0.62,0.39,0,0.29],
 "fortuner":[4,720,4570,265,0.57,0.78,0.8,0.06],
 "lc500":[8,721,7310,435,0.8,0.79,0,0.56],
 "cobra":[8,899,6120,481,0.88,0.99,0,0.68],
 "stockcar":[8,1350,9240,786,0.99,0.91,0,0.94],
 "e36":[6,837,7530,448,0.74,0.51,0,0.43],
 "one1":[8,962,8220,641,0.91,0.64,1.23,0.94],
 "db11":[12,796,6910,428,0.7,0.56,0.85,0.58],
 "a45":[4,839,7110,422,0.67,0.48,1.15,0.68],
 "shelby":[8,811,6370,449,0.85,0.99,0,0.74],
 "senna":[8,1042,8430,686,0.98,0.57,1.26,0.97],
 "demon":[8,861,6510,468,0.94,0.89,0,0.92],
 "cinque":[2,936,4900,335,0.65,0.82,0,0.06],
 "mx5":[4,861,7350,449,0.65,0.48,0,0.31],
 "s13":[4,871,7190,405,0.69,0.69,0.9,0.57],
 "eg6":[4,908,8210,506,0.76,0.38,0,0.32],
 "ae86":[4,936,7660,468,0.71,0.48,0,0.45]
})

// Field-recorded layers. The oscillator graph stays live while a small
// local sound bank is in transit, including when storage or decoding fails.
const embeddedAudio=/*audio-data*/{}
// Allow large banks to yield between clips. Small cue banks share this
// path with the synchronous data verifier used by the offline tests.
function* soundClips(ac,data){
 const bytes=data instanceof Uint8Array?data:new Uint8Array(data)
 const offset=6+bytes[4]+bytes[5]*256
 if(bytes[0]!==83||bytes[1]!==70||bytes[2]!==88||bytes[3]!==49||offset>8192||offset>=bytes.length)throw Error('Invalid sound bank')
 const spec=JSON.parse(String.fromCharCode(...bytes.subarray(6,offset)))
 const values=new Float32Array(256),bank=Object.create(null)
 for(let i=0;i<256;i++){
  const v=(i-128)/127
  values[i]=Math.sign(v)*(256**Math.abs(v)-1)/255
 }
 let p=offset,nextCheck=65536
 for(const [name,rate,n] of spec){
  if(!Number.isInteger(n)||n<128||p+n>bytes.length||![12000,16000,22050].includes(rate))throw Error('Invalid audio clip')
  const buffer=ac.createBuffer(1,n,rate),pcm=buffer.getChannelData(0)
  for(let i=0;i<n;i++)pcm[i]=values[bytes[p++]]
  bank[name]=buffer
  if(p>=nextCheck&&p<bytes.length){
   nextCheck=p+65536
   yield
  }
 }
 if(p!==bytes.length)throw Error('Audio length mismatch')
 return bank
}
function decodeSoundBank(ac,data){
 const work=soundClips(ac,data)
 let result
 do{result=work.next()}while(!result.done)
 return result.value
}
function yieldSoundTask(){
 return globalThis.scheduler?.yield?.()||new Promise(resolve=>setTimeout(resolve,0))
}
async function expandSoundBank(ac,data){
 if(data.byteLength<=131072)return decodeSoundBank(ac,data)
 const work=soundClips(ac,data)
 let since=performance.now()
 for(;;){
  const result=work.next()
  if(result.done)return result.value
  if(performance.now()-since>2){
   await yieldSoundTask()
   since=performance.now()
  }
 }
}
async function readSoundBank(name){
 const encoded=embeddedAudio[name]
 if(encoded){
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(encoded)
  // Decode older browsers' base64 in aligned chunks, avoiding a second
  // megabyte-scale string when someone boards an airliner on a phone.
  const n=encoded.length/4*3-(encoded.endsWith('==')?2:encoded.endsWith('=')?1:0)
  const bytes=new Uint8Array(n)
  let since=performance.now(),total=0
  for(let i=0;i<encoded.length;i+=131072){
   const chunk=atob(encoded.slice(i,i+131072))
   for(let j=0;j<chunk.length;j++)bytes[total++]=chunk.charCodeAt(j)
   if(performance.now()-since>2){
    await yieldSoundTask()
    since=performance.now()
   }
  }
  return bytes
 }
 const response=await fetch('audio/'+name+'.sfx')
 if(!response.ok)throw Error('Audio bank unavailable')
 return response.arrayBuffer()
}
function createFieldAudio(ac,outputs,enabled=true,load=readSoundBank,status=()=>{}){
 const {sin,cos,min,max,abs,hypot}=Math
 const cache=new Map(),loops=new Map(),shots=new Set(),failed=new Map(),pending=new Map()
 // Each stored PCM byte expands to one float sample. Limit decoded banks
 // by both count and size, especially just after leaving a passenger jet.
 const cacheBudget=2200000
 let residentBytes=0
 const level=(p,value,time=.035)=>p.setTargetAtTime(value,ac.currentTime,time)
 const clamp=(x,a,b)=>max(a,min(b,x))
 const notify=()=>status(enabled?pending.size?'Loading sound layers…':failed.size?'Some recordings unavailable · synthesis active':cache.size?'Recorded layers active':'Recorded layers ready':'Synthesis only')
 let frame=0,lastKey=null,lastPlane=null,lastMotor=false,lastGear=false,lastFlap=0,lastBrake=-1,nextBlink=false,lastWing=0
 let launchUntil=0,lastTurn='',lastUi=-1,lastJoint=null,lastBattery=false
 let poweredAt=0,spinning=false
 const warm=new Set()
 function bank(name){
  if(!enabled)return
  const cached=cache.get(name)
  if(cached){cached.last=frame;return cached.data}
  if(pending.has(name)||failed.get(name)>ac.currentTime)return
  const task=load(name).then(async payload=>{
   if(!enabled)return
   const data=await expandSoundBank(ac,payload)
   if(!enabled)return
   const bytes=payload.byteLength
   cache.set(name,{data,last:frame,bytes});failed.delete(name)
   residentBytes+=bytes
   if(cache.size>7||residentBytes>cacheBudget){
    const ordered=[...cache].sort((a,b)=>a[1].last-b[1].last)
    for(const [key,item] of ordered){
     if(cache.size<=7&&residentBytes<=cacheBudget)break
     if(key!==name){cache.delete(key);residentBytes-=item.bytes}
    }
   }
  }).catch(()=>{if(enabled)failed.set(name,ac.currentTime+25)}).finally(()=>{pending.delete(name);notify()})
  pending.set(name,task);notify()
 }
 function release(v){
  level(v.env.gain,0,.018)
  v.src.stop(ac.currentTime+.11)
 }
 function finish(){
  for(const [id,v] of loops)if(v.frame!==frame){release(v);loops.delete(id)}
 }
 function clear(){
  frame++;finish()
  for(const v of shots)release(v)
  shots.clear()
 }
 function enable(on){
  enabled=!!on
  if(!enabled){clear();cache.clear();failed.clear();residentBytes=0}
  notify()
 }
 function loop(id,group,key,out,gain,rate,pan=0){
  if(!enabled||!(gain>.00055)||!Number.isFinite(rate))return
  const b=bank(group)?.[key]
  if(!b)return
  const pitch=clamp(rate,.44,2.15)
  let v=loops.get(id)
  if(!v||v.b!==b||v.out!==out){
   if(v)release(v)
   const src=ac.createBufferSource(),env=ac.createGain()
   const stereo=(pan!==0&&ac.createStereoPanner)?ac.createStereoPanner():null
   src.buffer=b;src.loop=true;src.playbackRate.value=pitch;env.gain.value=0
   src.connect(env)
   if(stereo){stereo.pan.value=pan;env.connect(stereo);stereo.connect(out)}else env.connect(out)
   src.onended=()=>{src.disconnect();env.disconnect();stereo?.disconnect()}
   src.start(ac.currentTime,Math.random()*b.duration*.6)
   v={b,out,src,env,stereo,pitch,gain:0,pan}
   loops.set(id,v)
  }
  v.frame=frame
  if(abs(v.gain-gain)>.0005){level(v.env.gain,gain,.042);v.gain=gain}
  if(abs(v.pitch-pitch)>.001){level(v.src.playbackRate,pitch,.023);v.pitch=pitch}
  if(v.stereo&&abs(v.pan-pan)>.008){level(v.stereo.pan,pan,.048);v.pan=pan}
 }
 function shot(group,key,out,gain=1,rate=1,delay=0){
  if(!enabled||!(gain>0)||shots.size>=14)return
  const b=bank(group)?.[key]
  if(!b)return
  const src=ac.createBufferSource(),env=ac.createGain()
  src.buffer=b;src.playbackRate.value=rate;src.connect(env);env.gain.value=gain;env.connect(out)
  const event={src,env,group,key}
  shots.add(event)
  src.onended=()=>{shots.delete(event);src.disconnect();env.disconnect()}
  src.start(ac.currentTime+delay)
  return true
 }
 // Keys address individual recordings. Common parts share a bank, not a
 // running source, so each driven engine has independent rate and load.
 function choose(id,p){
  const [label,n,,limit,,brightness,bankAngle]=p
  if(!n){
   if(/roadster|cyber|model3|kona|taycan/.test(id))return ['electric','pedestrian','leaf']
   return ['electric','avas',brightness>.5?'i3':'peugeot']
  }
  if(/diesel/i.test(label)||limit<=4900){
   if(id==='18'||id==='bus')return ['diesel','van','mid','high','transit']
   return ['diesel',n>4?'cargo':'idle','mid','high',id==='16'||id==='17'?'truck':'start']
  }
  if(n<=5){
   const boxer=/flat|boxer/i.test(label)
   const city=!boxer&&limit<6800
   return ['compact',boxer?'wrx':city?(brightness<.49?'budget':'mini'):'lancer',brightness>.7?'sport':'rev','high',city?'volvo':'start']
  }
  if(n===6){
   if(/flat|boxer/i.test(label))return ['six','flat','boxer','high']
   return ['six',/^m[234]|^m4-/.test(id)?'m4':'sedan','supra',/^(gtr|r34|supra|grsupra)/.test(id)?'high':'i6']
  }
  if(n===12){
   const exotic=/aventador|revuelto|miura|countach|f1lm|^13$/.test(id)
   return ['super',exotic?'lp670':'ferrari','v12mid','v12',exotic?'start':'ignition']
  }
  if(n===16)return ['super','trident','v12mid','high']
  if(n===10)return ['super','lp670','f360','v12']
  if(bankAngle<.42)return ['super','trident','sport','high','ignition']
  if(/mustang|fastback|cobra/.test(id))return ['eight','pony','muscle','high','usStart']
  if(/corvette|camaro|cts|escalade|trackhawk|challenger/.test(id))return ['eight','ford','vette','high','usStart']
  const us=/charger|pickup|gto/.test(id)||bankAngle>.965
  return ['eight',us?'ford':/^m5/.test(id)?'m6':'cayenne',us?'muscle':/sclass|sls|amg/.test(id)?'merc':'mid','high']
 }
 let motorChoice=null,tires=0,footBrake=0,throttle=0,lastSkid=-1,lastArrival=-90
 function tiresAt(slip,brake,gas){
  tires=clamp((slip-.107)*2.9,0,1)
  footBrake=brake
  throttle=gas
 }
 function motor(id,profile,rpm,load,velocity,boost,cut){
  if(!enabled)return
  bank('contact')
  const [,n,idle,limit,res,bright,uneven]=profile
  const now=ac.currentTime
  if(lastKey!==id){
   motorChoice=choose(String(id),profile)
   lastKey=id
   launchUntil=n&&velocity<1?now+1.25:0
  }
  const [group,low,mid,high,start='start']=motorChoice
  bank(group)
  if(!n){
   const roll=min(1,velocity/3),alert=roll*clamp((10-velocity)*.23,0,1)
   loop('alert',group,low,outputs.motor,alert*(.077+bright*.047),.8+velocity*.03+uneven*.27,-.08)
   loop('traction',group,mid,outputs.motor,(.058+.123*load)*min(1,velocity/12),.74+min(.63,velocity*.009),.13)
   loop('recovery',group,'peugeot',outputs.motor,footBrake*.107*min(1,velocity/8),.59+min(.72,velocity*.015),-.21)
   return
  }
  if(now<launchUntil&&velocity<2){
   const cold=!warm.has(id)
   if(shot(group,start,outputs.motor,cold?.24:.133,clamp(idle/880,.77,1.24)*(cold?.95:1.18))){
    launchUntil=0
    warm.add(id)
   }
  }
  // Adjacent recorded RPM regions overlap at equal power. Each has a
  // different source and local pitch anchor. Phase-accurate firing comes
  // from the crank model, independent of the recorded mechanical layers.
  const r=clamp((rpm-idle)/(limit-idle),0,1)
  const presence=(.228+.289*load+.049*bright)*(cut?.21:1)
  const tone=clamp(.845+res/3600+uneven*.036,.84,1.16)
  const lowMix=clamp((r-.045)/.315,0,1)*1.57079633
  const highMix=clamp((r-.44)/.415,0,1)*1.57079633
  // Dealer LP670 recordings are centred on 105, 316 and 345 Hz.
  // Match their pitch to the two exhaust banks before mixing the full
  // crank-order series. The coasting layer rolls off with pedal travel.
  const ref=n===12?rpm*.05:0
  const quiet=1-.56*load
  const idleRate=low==='lp670'&&ref?2*ref/105:tone*(.91+1.78*r)
  const revRate=mid==='v12mid'&&ref?2*ref/316:tone*(.51+1.16*r)
  const topRate=high==='v12'&&ref?ref/345:tone*(.26+1.02*r)
  loop('idle',group,low,outputs.exhaust,presence*cos(lowMix),idleRate,-.09)
  loop('rev',group,mid,outputs.motor,presence*sin(lowMix)*cos(highMix),revRate,.11)
  loop('power',group,high,outputs.exhaust,presence*sin(highMix),topRate,-.1)
  loop('overrun',group,low,outputs.exhaust,.108*quiet**3*sin(lowMix)*r,tone*(1.04+.84*r),.187)
  loop('whistle','contact','turbo',outputs.turbo,.109*boost,.76+boost*.4+r*.13,.09)
 }
 function shutdown(){
  if(lastKey===null)return
  const name=motorChoice?.[0]
  if(name&&name!=='electric')shot(name==='diesel'?name:'contact','shutdown',outputs.motor,.24,.94)
  launchUntil=0;lastKey=null
 }
 function weather(strength,storm=false){
  if(strength>0)loop('weather','weather','drops',outputs.weather,(storm?.213:.128)*strength,storm?1.18:1,.018)
 }
 function drive(p){
  if(!enabled)return
  lastPlane=null
  const t=ac.currentTime,a=p.speed
  bank('contact')
  weather(p.rain,p.storm)
  const roll=min(1,a*.067),rush=min(1,a/62)
  loop('road','contact','road',outputs.road,(.018+.126*rush)*roll*(p.rough?.28:1),.55+min(1.22,a*.013))
  if(p.rough)loop('grit','surface',p.sand?'sand':p.grass?'grass':'gravel',outputs.road,.145*roll,.64+min(1.2,a*.029))
  else if(p.wet>.035)loop('spray','surface','spray',outputs.road,.15*roll*p.wet,.65+rush*.6)
  const squeal=tires*min(1,.137*a)
  if(p.rough){
   if((p.brakeCycle||footBrake>.56)&&a>5&&t>lastSkid+.9){
    lastSkid=t
    shot('contact','gravelStop',outputs.road,.061+.121*rush,.89+rush*.32)
   }
  }else if(squeal>0){
   const locks=clamp(footBrake*1.6,0,1),spin=clamp((15-a)/9,0,1)*throttle
   const level=(.231-.124*(p.wet||0))*squeal
   const pitch=.81+.16*tires+.19*rush+.023*sin(t*21)
   loop('drift','contact','slide',outputs.road,level*(1-locks)*(1-spin),pitch,-.18)
   loop('lock','contact','braking',outputs.road,level*locks,pitch+.08,.17)
   loop('spin','contact','burnout',outputs.road,level*(1-locks)*spin,pitch,.21)
  }
  if(p.horn){
   const muscle=motorChoice?.[4]==='usStart'
   loop('horn','contact',muscle?'american':'horn',outputs.effects,.315,muscle?1:1.73)
  }
  if(p.airport>.005){
   const near=p.airport,side=sin(t*.228)
   loop('apron','flyby','kilo',outputs.ambient,.066*near*(.56+.41*sin(t*.32)),.94+.09*cos(t*.32),.69*sin(t*.31)||.001)
   loop('jetPass','flyby','jetPass',outputs.ambient,.129*near*(1-.88*side*side),.93+.09*cos(t*.228),-.79*side||.001)
   if(near>.63&&t>lastArrival+49&&shot('flyby','arrival',outputs.ambient,.119*near,.89+.18*Math.random()))lastArrival=t
  }
  loop('ocean','coast','break',outputs.ambient,.127*p.surf,.93+.028*sin(t*.76),-.34)
  loop('city','city','avenue',outputs.ambient,p.city*.052,.98,.16)
  loop('wild','countryside','birds',outputs.ambient,p.birds*.052,.97+.022*sin(.34*t),.42)
  loop('insects','countryside','crickets',outputs.ambient,.021*p.crickets*(.65+.33*sin(t*.63)),.96,-.32)
  loop('trees','countryside',p.rain?'wind':'canopy',outputs.ambient,.055*p.leaves,.88+.05*sin(t*.34),-.26)
  loop('falls','countryside','falls',outputs.ambient,.242*p.falls,.83,.29)
  loop('ripples','countryside','ripples',outputs.ambient,.106*p.ripples,.96,-.27)
  // Front and rear axles cross Bay Bridge's 15 m sections independently.
  if(p.joint!=null&&lastJoint!=null&&p.joint!==lastJoint&&a>5){
   const level=.022+.086*rush
   shot('contact','switch',outputs.road,level,.66)
   shot('contact','switch',outputs.road,level*.86,.54,p.wheelbase/a)
  }
  lastJoint=p.joint
  if(p.brakeCycle&&t>lastBrake+.108){lastBrake=t;shot('contact','switch',outputs.road,.056,.66)}
  if(p.blink&&!nextBlink)shot('contact','blinker',outputs.ui,p.cabin?.11:.038,p.blink>0?1:.91)
  nextBlink=p.blink
  if(p.bump)shot('contact','metal',outputs.road,.151*p.bump,.62)
  if(p.turn!==lastTurn){
   if(p.turn==='Right'||p.turn==='Left')shot('contact','click',outputs.navigation,.158,p.turn==='Right'?1.59:1.21)
   lastTurn=p.turn
  }
 }
 function traffic(i,v,d,relative,pan,colour){
  if(!enabled||d>32)return
  const falloff=clamp((32-d)/14,0,1)/(1+d*d*.021)
  loop('npc'+i,'contact','traffic',outputs.traffic,.156*falloff,
   (.49+.016*v+.033*(colour%6))*343/(343-clamp(relative,-136,136)),pan||.0001)
 }
 // Fan / exhaust / cabin, then fan pitch, broadband pitch and tail gain.
 // The index is the aircraft ID. Fan pitch follows the low-pressure shaft
 // and diverges from the core, particularly when spooling up.
 const turbines=[
  null,null,null,null,
  ['regional','airbus','shortCabin',1.26,1.18,.181],
  ['regional','wide','shortCabin',1.105,1.075,.223],
  ['airbus','regional','a320Cabin',1.018,1.032,.212],
  ['boeing','airbus','shortCabin',.969,.961,.255],
  ['ge90','departure','wideCabin',1,.922,.359],
  ['wide','ge90','wideCabin',.949,.921,.241],
  ['quad','departure','wideCabin',1.031,.904,.326],
  ['quad','wide','wideCabin',.842,.849,.354],
  ['wide','departure','wideCabin',.925,1.017,.331],
  ['airbus','boeing','a320Cabin',.954,.991,.238],
  ['trifan','tripower','wideCabin',.966,.888,.329]
 ]
 let previousSpool=0,surgeUntil=0,surgeFired=false
 function turbineLayers(p,air,ins,roll,idle,pan){
  const [fan,tail,cabin,rpm,body,tailGain]=turbines[p.id]||turbines[6]
  const t=ac.currentTime,n=clamp(p.spool,0,1),spin=Math.sqrt(n)
  const wing=p.camera===3,front=p.camera===4
  const core=air.doppler*body,shaft=rpm*air.doppler
  const reversing=p.ground&&p.reverse
  const bypass=air.falloff*(ins?p.camera===0?.42:.64:wing?1.06:1)
  const load=clamp((spin-.22)/.78,0,1),cruise=clamp((roll-83)/108,0,1)
  const fanRate=shaft*(.445+.563*spin)
  const torsion=1+.0027*sin(t*3.3+n)+.0011*sin(t*16)
  const gain=idle*bypass*(reversing?.58:1)
  // Each physical zone has its own response. Moving to the wing or nose
  // reveals the intake. The rear camera hears more of the low jet roar.
  const trijet=p.id===14
  const fanLevel=gain*(.063+load*(wing||front?.587:.436))
  if(trijet){
   // Two wing intakes and an independently pitched centreline tail.
   loop('fan','jet',fan,outputs.plane,.72*fanLevel,fanRate*torsion,pan-.30)
   loop('starboard','jet',fan,outputs.plane,.72*fanLevel,fanRate*(1.008-.0021*sin(t*1.77)),pan+.30)
  }else loop('fan','jet',fan,outputs.plane,fanLevel,fanRate*torsion,pan-.18)
  loop('tail','jet',tail,outputs.plane,gain*(front?.43:1)*tailGain*spin,(.56+.415*spin)*core,trijet?pan||.001:pan+.135)
  loop('bladeTone','jet','turbofan',outputs.plane,gain*(.172-.14*n),shaft*(.76+.8*spin),pan+.036)
  loop('bypass','jet','power',outputs.plane,gain*load*(.167+.075*cruise),core*(.52+.494*n),pan-.082)
  loop('starterBed','jet','idle',outputs.plane,gain*(1-load)*.142,(.67+.39*spin)*core,pan+.073)
  if(reversing){
   loop('reverse','jet','reverse',outputs.plane,n*bypass*.259,core*(.677+.485*n),pan+.18)
   loop('deflector','jet','reverser',outputs.plane,spin*bypass*.454,core*(.71+.359*n),pan-.17)
  }
  // On a deliberate throttle advance, play one real transient. Keep the
  // excursion short and cancel the gain when the pilot rejects takeoff.
  if(p.ground&&!reversing&&previousSpool<.21&&n>=.21&&!surgeFired){
   surgeUntil=t+1.1
   surgeFired=true
  }
  if(surgeFired&&(!p.engine||n<.13||reversing)){
   surgeUntil=0
   for(const event of shots)if(event.group==='jet'&&event.key==='spooling'){
    release(event);shots.delete(event)
   }
   surgeFired=false
  }
  if(t<surgeUntil&&n>.16&&!reversing&&shot('jet','spooling',outputs.plane,.158*bypass,.99*body))surgeUntil=0
  previousSpool=n
  if(ins){
   const passenger=p.camera===2
   const hum=idle*(passenger?.226:.141)*(.62+.38*spin)
   loop('cabinWall','jet',cabin,outputs.cockpit,hum,body*(.916+.11*cruise),passenger?-.28:.07)
   loop('cabinThrust','jet','cabinThrust',outputs.cockpit,idle*load*(passenger?.181:.119),body*(.61+.376*spin),.25)
   if(p.ground&&p.battery)loop('groundHum','jet','groundHum',outputs.cockpit,.096*(1-load),body*.996,-.1)
  }
  const flapsMoving=abs(p.flapTravel-p.flaps)>.016
  if(flapsMoving)loop('slats','jet','flaps',outputs.cockpit,ins?.127:.046,body*(p.flaps>p.flapTravel?.94:1.07),-.15)
  if(lastGear&&!p.gear&&!p.ground&&p.id>=6)shot('jet','chime',outputs.cockpit,ins?.133:.024,1,.442)
  if(p.ground&&roll>1)loop('rumble','jet','roll',outputs.road,min(.18,roll*.0025),.59+min(.95,roll*.012),-.07)
  if(p.camera===6||wing||p.gearDown>.35){
   const eddy=clamp((roll-27)/55,0,1)
   loop('wake','jet','wake',outputs.plane,eddy*bypass*(p.camera===6?.147:.069),air.doppler*(.844+cruise*.32),pan+.151)
  }
 }
 function flight(p,m,air,rain){
  if(!enabled)return
  frame++
  lastKey=null
  const jet=!m.prop,turbo=p.id===2||p.id===3,n=p.spool,ins=p.camera===0||p.camera===2
  const roll=hypot(p.vx,p.vz)
  const pan=air.pan||0
  const scale=clamp((jet?1.21:1.11)-m.length*.0054,.79,1.12)
  const power=air.falloff*(ins?.62:1),rate=air.doppler*scale
  const group=jet?'jet':'prop'
  bank('contact');bank(group)
  if(p!==lastPlane){
   lastPlane=p;lastMotor=lastBattery=spinning=false;lastGear=p.gear;lastFlap=p.flaps;lastWing=p.ground
   previousSpool=n;surgeUntil=0;surgeFired=false
  }
  if(p.battery&&!lastBattery)poweredAt=ac.currentTime
  // The sim starts auxiliary power with the battery on the ground.
  if(jet&&p.battery&&p.ground&&n<.4){
   const aux=clamp((ac.currentTime-poweredAt)/2.3,0,1)
   loop('auxiliary',group,'apu',outputs.cockpit,.063*aux*(1-n/.4),.55+.53*aux,.13)
  }
  if(p.engine&&!lastMotor&&jet&&n<.45)spinning=true
  if(spinning&&(!p.engine||n>=.45||shot('jet','spin',outputs.plane,.179,scale)))spinning=false
  if(p.gear!==lastGear||p.flaps!==lastFlap||p.engine!==lastMotor||p.battery!==lastBattery)shot('contact','switch',outputs.cockpit,.117,1.04)
  lastBattery=p.battery
  if(p.ground&&!lastWing)shot('contact','metal',outputs.cockpit,min(.265,.057+.039*abs(p.impact||0)),.57)
  const idle=clamp(n*19,0,1)
  if(jet){
   turbineLayers(p,air,ins,roll,idle,pan)
  }else{
   loop('airIdle',group,p.id===3?'twin':turbo?'kodiak':'idle',outputs.plane,idle*power*(.24-.204*n),(.71+.49*n)*rate,pan-.14)
   loop('airPower',group,turbo?'turbine':'takeoff',outputs.plane,power*n*.352,(.51+.617*n)*rate,pan+.087)
   loop('blade',group,'blade',outputs.plane,power*n*.181,(.46+.53*n)*rate,pan-.12)
   if(ins)loop('cabin',group,'cabin',outputs.cockpit,idle*.062,(.7+.299*n)*scale)
  }
  lastMotor=p.engine;lastWing=p.ground;lastGear=p.gear;lastFlap=p.flaps
  if(p.ground)loop('taxi','contact','road',outputs.road,min(.169,roll*.0023),.63+roll*.012)
  weather(rain);finish()
 }
 function collision(force){
  const pitch=.93+.14*Math.random()
  if(!shot('contact','metal',outputs.collision,.14+.34*force,pitch))return false
  if(force>.23)shot('contact','crush',outputs.collision,.53*force,pitch,.021)
  if(force>.58)shot('contact','glass',outputs.collision,.32*force,pitch,.075)
  return true
 }
 function button(){
  if(ac.currentTime-lastUi<.063)return
  lastUi=ac.currentTime;shot('contact','click',outputs.ui,.102,1.16)
 }
 return {motor,tiresAt,shutdown,drive,flight,traffic,weather,shot,collision,button,enable,clear,
  begin(){frame++;tires=footBrake=throttle=0},finish,ready:()=>Promise.all([...pending.values()]),
  active:()=>loops.size,loaded:()=>[...cache.keys()],preload:bank}
}

// Field-recorded layers. The oscillator graph stays live while a small
// local sound bank is in transit, including when storage or decoding fails.
const embeddedAudio=/*audio-data*/{}
function decodeSoundBank(ac,data){
 const bytes=new Uint8Array(data),offset=6+bytes[4]+bytes[5]*256
 if(bytes[0]!==83||bytes[1]!==70||bytes[2]!==88||bytes[3]!==49||offset>8192||offset>=bytes.length)throw Error('Invalid sound bank')
 const spec=JSON.parse(String.fromCharCode(...bytes.subarray(6,offset)))
 const values=new Float32Array(256),bank=Object.create(null)
 for(let i=0;i<256;i++){
  const v=(i-128)/127
  values[i]=Math.sign(v)*(256**Math.abs(v)-1)/255
 }
 let p=offset
 for(const [name,rate,n] of spec){
  if(!Number.isInteger(n)||n<128||p+n>bytes.length||![12000,16000,22050].includes(rate))throw Error('Invalid audio clip')
  const buffer=ac.createBuffer(1,n,rate),pcm=buffer.getChannelData(0)
  for(let i=0;i<n;i++)pcm[i]=values[bytes[p++]]
  bank[name]=buffer
 }
 if(p!==bytes.length)throw Error('Audio length mismatch')
 return bank
}
async function readSoundBank(name){
 if(embeddedAudio[name]){
  const src=atob(embeddedAudio[name]),bytes=new Uint8Array(src.length)
  for(let i=0;i<src.length;i++)bytes[i]=src.charCodeAt(i)
  return bytes
 }
 const response=await fetch('audio/'+name+'.sfx')
 if(!response.ok)throw Error('Audio bank unavailable')
 return response.arrayBuffer()
}
function createFieldAudio(ac,outputs,enabled=true,load=readSoundBank,status=()=>{}){
 const {sin,cos,min,max,abs,hypot}=Math
 const cache=new Map(),loops=new Map(),shots=new Set(),failed=new Map(),pending=new Map()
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
  const task=load(name).then(payload=>{
   if(!enabled)return
   const data=decodeSoundBank(ac,payload)
   cache.set(name,{data,last:frame});failed.delete(name)
   if(cache.size>7){
    const oldest=[...cache.entries()].sort((a,b)=>a[1].last-b[1].last)[0]
    cache.delete(oldest[0])
   }
  }).catch(()=>failed.set(name,ac.currentTime+25)).finally(()=>{pending.delete(name);notify()})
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
  if(!enabled){clear();cache.clear();failed.clear()}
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
  const event={src,env}
  shots.add(event)
  src.onended=()=>{shots.delete(event);src.disconnect();env.disconnect()}
  src.start(ac.currentTime+delay)
  return true
 }
 function choose(id,p){
  const [label,n,,limit,,brightness,bankAngle]=p
  if(!n)return ['electric','avas','i3']
  if(/diesel/i.test(label)||limit<=4900)return ['diesel',n>4?'van':'idle','mid','high']
  if(n<=5)return ['compact',/flat|boxer/i.test(label)?'wrx':limit<6800?'mini':'lancer',brightness>.7?'sport':'rev','high']
  if(n===6){
   if(/flat|boxer/i.test(label))return ['six','flat','boxer','high']
   return ['six',/^m[234]|^m4-/.test(id)?'m4':'sedan','supra',/^(gtr|r34|supra)/.test(id)?'high':'i6']
  }
  if(n>=10||bankAngle<.42)return ['super',n<10?'trident':'ferrari',n<10?'sport':'f360','high']
  const us=/mustang|camaro|trackhawk|raptor|challenger|charger|corvette|pickup|gto/.test(id)||bankAngle>.965
  return ['eight',us?'ford':/^m5/.test(id)?'m6':'cayenne',us?'muscle':/sclass|sls|amg/.test(id)?'merc':'mid','high']
 }
 let motorChoice=null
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
  const [group,low,mid,high]=motorChoice
  bank(group)
  if(!n){
   const roll=min(1,velocity/3),alert=roll*clamp((10-velocity)*.23,0,1)
   loop('alert',group,low,outputs.motor,alert*(.077+bright*.047),.8+velocity*.03+uneven*.27,-.08)
   loop('traction',group,mid,outputs.motor,(.033+.07*load)*min(1,velocity/12),.7+min(.7,velocity*.009),.13)
   return
  }
  if(now<launchUntil&&velocity<2){
   const cold=!warm.has(id)
   if(shot(group,'start',outputs.motor,cold?.24:.133,clamp(idle/880,.77,1.24)*(cold?.95:1.18))){
    launchUntil=0
    warm.add(id)
   }
  }
  // Adjacent recorded RPM regions overlap at equal power. Each has a
  // different source and local pitch anchor. Phase-accurate firing comes
  // from the crank model, independent of the recorded mechanical layers.
  const r=clamp((rpm-idle)/(limit-idle),0,1)
  const presence=(.187+.191*load+.047*bright)*(cut?.28:1)
  const tone=clamp(.845+res/3600+uneven*.036,.84,1.16)
  const lowMix=clamp((r-.045)/.315,0,1)*1.57079633
  const highMix=clamp((r-.44)/.415,0,1)*1.57079633
  loop('idle',group,low,outputs.exhaust,presence*cos(lowMix),tone*(.91+1.78*r),-.09)
  loop('rev',group,mid,outputs.motor,presence*sin(lowMix)*cos(highMix),tone*(.51+1.16*r),.11)
  loop('power',group,high,outputs.exhaust,presence*sin(highMix),tone*(.26+1.02*r),-.1)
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
  if(p.horn)loop('horn','contact','horn',outputs.effects,.315,1.73)
  if(p.airport>.005)loop('apron','flyby','kilo',outputs.ambient,.104*p.airport*(.56+.41*sin(t*.32)),.94+.09*cos(t*.32),.69*sin(t*.31)||.001)
  loop('ocean','coast','break',outputs.ambient,.127*p.surf,.93+.028*sin(t*.76),-.34)
  loop('city','city','avenue',outputs.ambient,p.city*.052,.98,.16)
  loop('wild','countryside','birds',outputs.ambient,p.birds*.052,.97+.022*sin(.34*t),.42)
  loop('insects','countryside','crickets',outputs.ambient,.021*p.crickets*(.65+.33*sin(t*.63)),.96,-.32)
  loop('trees','countryside','wind',outputs.ambient,.036*p.leaves,.88+.05*sin(t*.34),-.26)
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
  lastMotor=p.engine;lastWing=p.ground;lastGear=p.gear;lastFlap=p.flaps
  const idle=clamp(n*19,0,1)
  loop('airIdle',group,jet?'idle':p.id===3?'twin':turbo?'kodiak':'idle',outputs.plane,idle*power*(.24-.204*n),(.71+.49*n)*rate,pan-.14)
  loop('airPower',group,jet?'power':turbo?'turbine':'takeoff',outputs.plane,power*n*(jet?.545:.352),(.51+.617*n)*rate,pan+.087)
  if(jet&&p.reverse&&p.ground)loop('reverse',group,'reverse',outputs.plane,power*n*.42,(.61+.705*n)*rate)
  if(!jet){
   loop('blade',group,'blade',outputs.plane,power*n*.181,(.46+.53*n)*rate,pan-.12)
   if(ins)loop('cabin',group,'cabin',outputs.cockpit,idle*.062,(.7+.299*n)*scale)
  }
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
 return {motor,shutdown,drive,flight,traffic,weather,shot,collision,button,enable,clear,
  begin(){frame++},finish,ready:()=>Promise.all([...pending.values()]),
  active:()=>loops.size,loaded:()=>[...cache.keys()],preload:bank}
}

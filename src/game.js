const canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:true}),m=$('map').getContext('2d'),g=$('rpm').getContext('2d')
world();
await loadStage('BUILDING THE GARAGE',48)
const trailBase=E.size(),worldEnd=trailBase+SLOTS*STRIDE,carRanges=[]
E.reserveHorizon();E.rewind(worldEnd)
for(let i=0;i<4;i++){
 buildID=i;let first=E.size();if(i===0||i===3)carModel(i===3);else alternative(i===1)
 carRanges.push([first,E.size()])
}
makeTraffic();markets()
await loadStage('LIGHTING THE CITY',61)
buildDistricts();prepareWalls()
await loadStage('PLANTING THE FORESTS',73)
buildForest();undergrowth();shopUnits()
await loadStage('CONNECTING THE ROADS',84)
const garageBase=E.size()
const factoryRanges=carRanges.slice()
let dynamicStart=garageBase
function loadVehicle(i){
 E.rewind(garageBase)
 buildID=i
 if(i>=4||upholstery||alloy){
  if(i>=4)coachwork(i)
  else if(i===0||i===3)carModel(i===3)
  else alternative(i===1)
  carRanges[i]=[garageBase,E.size()]
 }else carRanges[i]=factoryRanges[i]
 dynamicStart=E.size()
}
createMap()
initTrail()
let hardware=null,low=false,ultra=false
await loadStage('STARTING THE ENGINE',94)
await new Promise(ready=>requestAnimationFrame(()=>requestAnimationFrame(ready)))
try{hardware=graphics()}catch(e){console.warn(e);$('gpu').hidden=true}
try{
 let v=localStorage.getItem('sundrive.level')
 low=v?v==='lo':matchMedia('(pointer:coarse)').matches||localStorage.getItem('sundrive.low')==='true'
 superUltra=v==='super';ultra=v==='ultra'||superUltra
}catch{}
$('gpu').addEventListener('webglcontextlost',e=>{e.preventDefault();hardware=null;$('gpu').hidden=true;quality(low,ultra,superUltra)})
let x=2.57,z=31,yaw=0,speed=0,steer=0,angle=0,slide=0,cam=0,orbit=.325,tilt=0,drag,paint=0x1264f5,paused=false,mute=true,keys={},last=0,frame=null,dirty=true,stopped=false
let w,h,f,flashTimer,renderScale=1
function resize(){
 let cap=hardware?superUltra?16600000:ultra?11600000:5500000:low?470000:superUltra?3220000:ultra?2240000:1600000
 let k=min(low?.74:superUltra?max(hardware?2:1.5,min(3,devicePixelRatio)):ultra?max(hardware?1.62:1.25,min(2.5,devicePixelRatio)):max(hardware?1.12:1,min(2,devicePixelRatio)),sqrt(cap/(innerWidth*innerHeight)))
 k*=renderScale
 w=canvas.width=max(1,round(innerWidth*k));h=canvas.height=max(1,round(innerHeight*k));frame=null;dirty=true
}
addEventListener('resize',resize)
function quality(reduced,maxed=false,supreme=false){
 low=reduced;ultra=maxed;superUltra=supreme
 let level=superUltra?'super':low?'lo':ultra?'ultra':'hi'
 try{localStorage.setItem('sundrive.level',level)}catch{}
 for(let id of ['lo','hi','ultra','super']){
  $(id).classList.toggle('active',id===level);$(id).setAttribute('aria-pressed',id===level)
 }
 $('renderLabel').textContent=(hardware?'GPU':'Software')+' • '+(low?'Reduced distance and resolution':superUltra?'Full distance, soft shadows, enhanced materials and '+(hardware?'768':'448')+' px reflections every frame':ultra?'Maximum distance, supersampling and full-rate reflections':'Extended view and live reflections')
 resize()
}
quality(low,ultra,superUltra)
$('lo').onclick=()=>quality(true);$('hi').onclick=()=>quality(false);$('ultra').onclick=()=>quality(false,true)
$('super').onclick=()=>quality(false,true,true)
choice('frameInfo',0,i=>{$('fps').hidden=!i},true)
const conditions=['Sunset','Clear','Fog','Rain','Storm','Dusk','Night','Night rain','City lights']
const driveNotes=['Progressive steering with extra stability. Hold Space to slide.','Fast turn-in at speed. Tap Space while steering to start a drift.','Accelerate and turn to slide. Steer the other way to regain grip.']
function choice(id,start,set,save=false){
 let buttons=Array.from($(id).children)
 if(save)try{let k=localStorage.getItem('sundrive.'+id);if(k!==null&&buttons[+k])start=+k}catch{}
 function choose(i){
  buttons.forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j)})
  if(save)try{localStorage.setItem('sundrive.'+id,i)}catch{}
  set(i);dirty=true
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i))
 choose(start)
 return choose
}
let volume=.72,fovScale=1,km=false,garageAngle=.52,garageTilt=.054,garageCam=0,stage=0,lightMode=0
let padPrev=[]
const headlight=()=>lightMode===1||lightMode===0&&(climate>=2||interiorZone(x,z))
const selectTab=choice('tabs',0,i=>{
 stage=i
 Array.from($('pages').children).forEach((p,j)=>p.hidden=j!==i)
 $('pages').scrollTop=0
})
const selectAngle=choice('angles',0,i=>{
 garageAngle=[.52,1.55,2.62,0][i];garageCam=i===3?2:0;garageTilt=i===3?0:.054
})
const selectView=choice('cameras',0,i=>{cam=i;orbit=tilt=0})
const selectLamp=choice('lamps',0,i=>{lightMode=i},true)
choice('measure',0,i=>{km=!!i;$('mph').textContent=km?'KM/H':'MPH'},true)
choice('hold',0,i=>{
 brakeHold=i===0
 $('holdNote').textContent=brakeHold?'Keep braking to stay stopped. Release and brake again to reverse.':'Hold the brake after stopping for half a second to reverse.'
},true)
choice('brakeData',0,i=>$('trace').hidden=!i,true)
choice('tires',0,i=>{tread=i;$('tiresNote').textContent=['Balanced grip for daily driving.','More grip on dry roads. Less grip in rain and on grass.','Better grip on loose ground. Slower on asphalt.'][i]},true)
choice('shift',0,i=>{
 manual=!!i;selectedGear=gearFor(abs(speed))
 $('shiftNote').textContent=i?'Shift up with X and down with Z. Electric cars use one speed.':'Gears change with speed. Use S or ↓ to brake and reverse.'
},true)
for(let [name,set] of [['steer',v=>steerFactor=v],['brake',v=>pedalFactor=v],['fov',v=>fovScale=v],['volume',v=>volume=v],['scale',v=>{if(renderScale!==v){renderScale=v;resize()}}]]){
 let input=$(name+'Amt')
 try{input.value=localStorage.getItem('sundrive.'+name)??input.value}catch{}
 input.oninput=()=>{set(input.value/100);$(name+'Pct').textContent=input.value+'%';dirty=true
  try{localStorage.setItem('sundrive.'+name,input.value)}catch{}
 };input.oninput()
}
function changeGear(dir){
 if(!manual||models[vehicle].ev)return
 let g=clamp(selectedGear+dir,1,7)
 if(speed<ratios[g-1]*1.16){selectedGear=g;dirty=true}
}
function hideHUD(){
 let clean=document.body.classList.toggle('clean')
 $('clean').textContent=clean?'Show HUD':'Hide HUD'
 if(clean){pause(false);flash(matchMedia('(pointer:coarse)').matches?'Double tap to show HUD':'F or Esc to show HUD')}
}
$('clean').onclick=hideHUD
let lastTap=0
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'||!document.body.classList.contains('clean'))return
 if(e.timeStamp-lastTap<380&&lastTap)hideHUD()
 lastTap=e.timeStamp
})
$('find').onclick=()=>gps(true)
const stick=$('stick'),thumb=stick.querySelector('i'),touchMedia=matchMedia('(pointer:coarse), (max-width:690px)')
let pointerStick=null,stickAxis=0,padOption=0
function centerStick(){
 pointerStick=null;stickAxis=0;stick.classList.remove('pressed');thumb.style.transform=''
}
function moveStick(e){
 if(e.pointerId!==pointerStick)return
 const r=stick.getBoundingClientRect(),radius=r.width*.318
 let a=(e.clientX-r.left-r.width/2)/radius,b=(e.clientY-r.top-r.height/2)/radius
 stickAxis=Math.sign(a)*clamp((abs(a)-.056)/.94,0,1)**1.29
 b=clamp(b,-.44,.44);let f=radius/max(1,hypot(a,b))
 thumb.style.transform='translate('+a*f+'px,'+b*f+'px)'
 dirty=true
}
stick.onpointerdown=e=>{
 if(pointerStick!==null||paused)return
 pointerStick=e.pointerId;stick.setPointerCapture(e.pointerId);stick.classList.add('pressed');moveStick(e)
}
stick.onpointermove=moveStick
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(pointerStick===e.pointerId)centerStick()}
function usePad(i){
 centerStick();padOption=i
 document.body.classList.toggle('manualPad',i===1||i===2)
 document.body.classList.toggle('analog',i===1||!i&&touchMedia.matches)
 document.body.classList.toggle('noPad',i===3)
}
choice('pads',0,usePad,true)
touchMedia.addEventListener('change',()=>usePad(padOption))
function controller(){
 let p
 try{p=navigator.getGamepads?.().find(g=>g&&g.mapping==='standard')}catch{}
 pad.axis=stickAxis;pad.acc=pad.dec=0;pad.hand=pad.jet=false
 if(!p){padPrev=[];return}
 const edge=i=>p.buttons[i]?.pressed&&!padPrev[i]
 if(edge(9)){if(!$('gpsPane').hidden)gps(false);else pause(!paused)}
 if(!paused){
  if(edge(3))cameraView()
  if(edge(2))nearest()
  if(edge(4))changeGear(-1)
  if(edge(5))changeGear(1)
  let v=p.axes[0]
  if(!stickAxis)pad.axis=Math.sign(v)*clamp((abs(v)-.108)/.885,0,1)**1.32
  pad.acc=p.buttons[7]?.value||0;pad.dec=p.buttons[6]?.value||0
  pad.hand=!!p.buttons[0]?.pressed;pad.jet=!!p.buttons[1]?.pressed
 }
 padPrev=p.buttons.map(b=>b.pressed)
}

let drySky=0
const changeSky=choice('skyModes',0,i=>{
 climate=i;rain=i===3||i===4||i===7
 if(i===7&&drySky!==8)drySky=6
 if(!rain)drySky=i
 $('weather').setAttribute('aria-pressed',rain)
 $('weather').title=conditions[i]+' · Toggle rain (V)'
})
const changeDrive=choice('driveMode',1,i=>{handling=i;$('controlNote').textContent=driveNotes[i]},true)
const selectTint=choice('tint',1,i=>glassShade=i,true)
const selectLeather=choice('leather',0,i=>{
 if(upholstery!==i){upholstery=i;loadVehicle(vehicle)}
 if(paused)selectAngle(3)
},true)
const selectAlloy=choice('alloy',0,i=>{
 if(alloy!==i){alloy=i;loadVehicle(vehicle)}
 if(paused)selectAngle(1)
},true)
choice('assist',1,i=>{boostMode=i;$('touchBoost').hidden=i!==2;$('boostNote').textContent=['Standard brakes only.','Compressed gas adds braking force on pavement. The tank recharges when you release the brake.','Hold B while braking above 9 mph to use compressed gas.'][i]},true)
function weather(){
 changeSky(rain?drySky:climate>=6?7:3)
 if(!paused)flash(rain?'Rain • Reduced grip':conditions[climate])
}
$('weather').onclick=weather
function formatRace(t){return floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
function raceMenu(){
 $('races').replaceChildren()
 for(let c of courses){
  let b=document.createElement('button'),tag=document.createElement('small')
  b.textContent=c.name
  let best=0
  try{best=Number(localStorage.getItem('pacifica.best.'+c.name))}catch{}
  tag.textContent=best?'Best '+formatRace(best):(trackFor(c).total/1000).toFixed(2)+' km'
  b.append(tag);b.onclick=()=>beginRace(c);$('races').append(b)
 }
}
function closeRace(finished=false){
 if(!race)return
 let r=race
 race=null;traffic=r.traffic
 $('traffic').disabled=false;$('quitRace').hidden=true
 $('traffic').setAttribute('aria-pressed',traffic);syncPatrol();clearSpawn()
 if(finished){
  let record=false
  try{
   let key='pacifica.best.'+r.c.name,best=Number(localStorage.getItem(key))
   if(!best||r.time<best){localStorage.setItem(key,r.time);record=true}
  }catch{}
  eventNote(['','1st','2nd','3rd','4th'][r.place]+' place  ·  '+formatRace(r.time)+(record?'  ·  Personal best':''))
  raceMenu()
 }else eventNote('Race ended')
}
function beginRace(c){
 closeRace();endChase();clearNav()
 let r=raceGrid(c)
 reset(...racePoint(r,0,c===courses[0]?0:-2.55))
 race=r;r.traffic=traffic;traffic=false;localTraffic=[];noticeEnd=0
 $('quitRace').hidden=false;$('traffic').disabled=true
 $('traffic').setAttribute('aria-pressed','false');syncPatrol()
 $('patrolNote').textContent='Roads closed for racing. Leave the race to restore traffic.'
}
$('startChase').onclick=()=>{
 reset(2.55,-234)
 traffic=police=true;$('traffic').setAttribute('aria-pressed','true')
 syncPatrol()
 const b=movers.find(b=>b.patrol&&!b.path&&!b.axis&&b.base===0)
 b.parkedWarning=false;b.p=-266-b.start;b.v=12;b.stun=b.ox=b.oz=b.oa=b.vx=b.vz=b.spin=0;locate(b)
 clearSpawn();startChase(b)
}
$('quitRace').onclick=()=>{closeRace();pause(false)}
raceMenu()
function eventDisplay(){
 let el=$('eventHUD'),title='',info=''
 if(race){
  let r=race,[X,Z]=racePoint(r,r.gates[r.gate]),d=hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z)-yaw
  let dir=['↑','↗','→','↘','↓','↙','←','↖'][(round(a*4/PI)%8+8)%8]
  let turn=r.path.find(p=>p.s>=r.gates[r.gate]-.1&&p.l<5)
  let ahead=turn?turn.s-r.gates[r.gate]+d:Infinity
  title=r.time<0?'Start in '+ceil(-r.time):r.time<.8?'Go!':ahead<96?(sin(racePoint(r,turn.s+20)[2]-Math.atan2(turn.A,turn.B))>0?'Right':'Left')+' in '+round(ahead)+' m':r.c.name
  info='P'+r.place+'/4   ·   '+formatRace(max(0,r.time))+'   ·   '+(r.gate+1)+'/'+r.gates.length+'   '+dir+' '+round(d)+' m'
 }else if(pursuit){
  let h=pursuit
  title=h.escape?'Losing patrol':h.stop?'Pulling over':'Police pursuit'
  info=round(h.gap)+' m  ·  '+(h.escape?'Escape in '+ceil(4-h.escape)+'s':h.stop?'Warning in '+ceil(3-h.stop)+'s':'Open a 125 m gap or stop')
 }else if(clock<noticeEnd){title=notice;info='Free drive'}
 el.hidden=!title;el.classList.toggle('chasing',!!pursuit)
 $('eventTitle').textContent=title;$('eventInfo').textContent=info
}
function raceMap(){
 const r=race
 m.save();m.lineJoin='round';m.strokeStyle='#ffbe46';m.lineWidth=6
 m.beginPath()
 for(let p of r.path)m.lineTo(p.x,p.z)
 m.lineTo(...r.c.points.at(-1));m.stroke()
 for(let b of r.bots)if(!b.done){m.fillStyle='#e94e55';m.beginPath();m.arc(b.x,b.z,6,0,tau);m.fill()}
 let [a,b]=racePoint(r,r.gates[r.gate]);m.fillStyle='#fff5ba';m.beginPath();m.arc(a,b,9,0,tau);m.fill();m.restore()
}

function syncPatrol(){
 if(!traffic||!police)endChase()
 $('police').disabled=!traffic
 $('police').setAttribute('aria-pressed',traffic&&police)
 $('patrolNote').textContent=!traffic?'Turn on traffic to enable patrols.':police?'Blue dots show patrol cars. Speeding past one starts a pursuit.':'Patrol cars are off.'
 if(!traffic||!police)for(let b of movers)b.alertUntil=0
 dirty=true
}
$('police').onclick=()=>{police=!police;syncPatrol()}
$('traffic').onclick=()=>{traffic=!traffic;syncPatrol();$('traffic').setAttribute('aria-pressed',traffic);dirty=true;clearSpawn()}
$('people').onclick=()=>{walkers=!walkers;$('people').setAttribute('aria-pressed',walkers);dirty=true}
for(let v of models){
 let button=document.createElement('button');button.textContent=v.name;$('garage').append(button)
}
function describeCar(){
 let v=models[vehicle],category=['Grand tourer','Sport utility','Open two-seater','Gas launch concept','Crew pickup','Rally hatch','Muscle coupe','Electric sedan','Track coupe','Off-road utility','Sport wagon','Drift coupe','Electric hypercar · AWD','V12 supercar · AWD','Track supercar · RWD','Electric supercar · AWD'][vehicle]
 $('previewName').textContent=v.name
 $('spec').textContent=category+'   /   '+round(v.power/745.7)+' hp   /   '+v.mass.toLocaleString('en-US')+' kg'
}
describeCar();$('garage').children[0].classList.add('active')
Array.from($('garage').children).forEach((b,i)=>b.onclick=()=>{
 if(race&&vehicle!==i)closeRace()
 vehicle=i;loadVehicle(i);clearDynamics();speed=0;dirty=true
 describeCar()
 $('launchInfo').hidden=i!==3
 if(i>=12){$('colors').children[[9,1,7,4][i-12]].click();selectView(0);orbit=.38}
 if(i===3){$('colors').children[1].click();selectView(0);orbit=.31}
 for(let other of $('garage').children)other.classList.toggle('active',other===b)
})
function flash(msg){$('flash').textContent=msg;$('flash').style.opacity=1;clearTimeout(flashTimer);flashTimer=setTimeout(()=>$('flash').style.opacity=0,1350)}
function instruments(){
 eventDisplay()
 document.body.classList.toggle('driver',cam===2)
 let mph=round(abs(speed)*2.237),gear=mph?speed<0?'R':models[vehicle].ev?'D':manual?selectedGear:gearFor(abs(speed)):manual&&!models[vehicle].ev?selectedGear:'N'
 if(!$('trace').hidden){
  let t=stopTrace
  $('traceFrom').textContent=t?round(t.from*(km?3.6:2.237))+(km?' KM/H':' MPH')+(t.done?' → 0':''):'BRAKE DATA'
  $('traceMode').textContent=t?(t.jet?'GAS ASSIST':'STANDARD'):'READY'
  $('tracePedal').style.width=round(100*brakePressure)+'%'
  $('traceDist').textContent=t?t.dist.toFixed(1)+' m':'—'
  $('traceG').textContent=t?t.time.toFixed(2)+' s  /  '+t.peak.toFixed(2)+' g':'Apply brake'
 }
 $('tank').hidden=!boostMode
 $('tankFill').style.width=round(pressure*100)+'%'
 $('tank').classList.toggle('firing',!!gasBrake)
 $('jet').textContent=gasBrake?'GAS BRAKE':boostLock?'CHARGING':boostMode===2?'GAS  ·  B':'GAS  ·  AUTO'
 $('service').hidden=!atGarage()
 $('status').textContent=drift>.35?'DRIFT':vehicle===3?(launch>0?'GAS BOOST':armed?'LAUNCH READY':'ROADSTER'):''
 $('status').hidden=!$('status').textContent
 $('speed').textContent=km?round(abs(speed)*3.6):mph;$('gear').textContent=gear
 let rpm=models[vehicle].ev?min(1,.088+mph/265+(launch?.68:0)):mph===0?.09:gear==='R'?.15+mph/29:gearRPM(abs(speed))
 g.setTransform(2.7,0,0,2.7,270,270);g.clearRect(-100,-100,200,200)
 let grad=g.createRadialGradient(0,0,1,0,0,99);grad.addColorStop(0,'#100e1c35');grad.addColorStop(.75,'#100e1c55');grad.addColorStop(1,'#100e1c00');g.fillStyle=grad;g.fillRect(-99,-99,198,198)
 let start=PI*.72,range=PI*1.56
 function arc(r,a,b,c,width){g.beginPath();g.arc(0,0,r,start+a*range,start+b*range);g.lineWidth=width;g.strokeStyle=c;g.stroke()}
 arc(83,0,1,'#ffffff4f',1)
 for(let i=0;i<48;i++){
  let r=i/48
  arc(90,r,r+.015,r<rpm?'#ffac35':r>.84?'#ff6546':'#ffffffe3',i%4===0?9:5.5)
 }
 arc(82,0,min(1,rpm),'#ffac35',3)
 m.setTransform(2.4,0,0,2.4,240,240);m.clearRect(-100,-100,200,200)
 m.save();m.beginPath();m.arc(0,0,95,0,tau);m.clip();m.fillStyle='#285672f0';m.fillRect(-100,-100,200,200)
 m.rotate(-yaw);m.scale(.532,-.532);m.translate(-x,-z)
 function area(a,b,c,d,color){m.fillStyle=color;m.fillRect(a,b,c,d)}
 islandMapLayer(m)
 area(-514,-598,1028,776,'#1b202a');area(-343,509,686,518,'#243435')
 for(let [a,b] of parks)area(a-32,b-32,64,64,'#455a49')
 for(let [a,b,q,v] of streets){
  if(abs(x-a)>270||abs(z-b)>270)continue
  let d=v*.78
  area(a-(q?44:d*.5),b-(q?d*.5:44),q?88:d,q?d:88,'#75767e')
  if(!q&&!a)area(-d*.5,b-43,d,86,'#d4c3a8')
 }
 regionMap(m,true)
 area(-9,164,18,353,'#d4c3a8')
 if(traffic)for(let a of movers){
  if(abs(a.x-x)>190||abs(a.z-z)>190)continue
  if(police&&a.patrol){
   m.beginPath();m.arc(a.x,a.z,6.9,0,tau);m.fillStyle=a.alertUntil>clock&&sin(10*clock)<0?'#ff414e':'#277aff';m.fill()
   m.lineWidth=2.4;m.strokeStyle='#f5fbff';m.stroke()
  }else area(a.x-2.3,a.z-2.3,4.6,4.6,'#cdd7e7')
 }
 if(race)raceMap();else{navigation();pathMap(m,.532)}
 m.restore();m.beginPath();m.arc(0,0,95,0,tau);m.lineWidth=2;m.strokeStyle='#ffffffa8';m.stroke()
 m.save();m.rotate(-yaw);m.translate(0,-85);m.rotate(yaw);m.fillStyle='#181a23';m.beginPath();m.arc(0,0,10,0,tau);m.fill();m.fillStyle='white';m.textAlign='center';m.font='bold 13px Arial';m.fillText('N',0,4.5);m.restore()
 m.beginPath();m.moveTo(0,-16);m.lineTo(11,11);m.lineTo(0,6);m.lineTo(-11,11);m.closePath();m.strokeStyle='#191321';m.lineWidth=4;m.stroke();m.fillStyle='#ffb034';m.fill();m.strokeStyle='white';m.lineWidth=1.4;m.stroke()
 $('district').textContent=onHighway(x,z)?district(x,z):z>937?'The Heights':z>509?'Oakwood':z>178?'Bay Bridge':z>148?'Waterfront':z< -421?'South Quay':abs(x)>336?x<0?'Marina West':'Bayside':z<-208?'Southbank':x>150?'East End':x<-150?'West End':'Downtown'
}
let sirenGain,sirenTone,sirenPan
let ac,master,rainGain,roadGain,airGain,echoGain,voices=[],bus,cabinFilter,windGain,rubberGain,rubberTone,engineTone,hornGain,passers=[]
function soundPair(freq,parent,wave){
 let o=ac.createOscillator()
 o.type=wave;o.frequency.value=freq;o.connect(parent);o.start();return o
}
function audio(){
 if(!ac){
  ac=new AudioContext()
  bus=ac.createGain();bus.gain.value=0
  cabinFilter=ac.createBiquadFilter();cabinFilter.type='lowpass'
  let limit=ac.createDynamicsCompressor()
  limit.threshold.value=-15;limit.knee.value=9;limit.ratio.value=5;limit.attack.value=.005;limit.release.value=.15
  bus.connect(cabinFilter);cabinFilter.connect(limit);limit.connect(ac.destination)
  master=ac.createGain();master.gain.value=0;master.connect(bus)
  const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  function ambient(freq,type){
   let source=ac.createBufferSource(),g=ac.createGain(),color=ac.createBiquadFilter()
   source.buffer=noise;source.loop=true;color.type=type;color.frequency.value=freq;g.gain.value=0
   source.connect(color);color.connect(g);g.connect(bus);source.start();return g
  }
  rainGain=ambient(2700,'lowpass');roadGain=ambient(760,'bandpass')
  airGain=ambient(5300,'bandpass');windGain=ambient(190,'lowpass')
  rubberGain=ac.createGain();rubberGain.gain.value=0;rubberGain.connect(bus)
  rubberTone=soundPair(980,rubberGain,'triangle')
  hornGain=ac.createGain();hornGain.gain.value=0;hornGain.connect(bus)
  soundPair(409,hornGain,'triangle');soundPair(512,hornGain,'triangle')
  sirenGain=ac.createGain();sirenGain.gain.value=0
  sirenPan=ac.createStereoPanner?.()
  if(sirenPan){sirenGain.connect(sirenPan);sirenPan.connect(bus)}else sirenGain.connect(bus)
  sirenTone=soundPair(694,sirenGain,'triangle')
  // Keep a stereo source attached to each nearby vehicle until it passes.
  if(ac.createStereoPanner)for(let i=0;i<6;i++){
   let pan=ac.createStereoPanner(),g=ac.createGain()
   g.gain.value=0;g.connect(pan);pan.connect(bus)
   let engine=soundPair(69,g,'triangle')
   passers.push({pan,g,engine,b:null})
  }
  let delay=ac.createDelay(.7),feedback=ac.createGain(),tone=ac.createBiquadFilter()
  delay.delayTime.value=.171;feedback.gain.value=.46;tone.type='lowpass';tone.frequency.value=1370
  echoGain=ac.createGain();echoGain.gain.value=0
  master.connect(delay);roadGain.connect(delay);airGain.connect(delay);delay.connect(tone);tone.connect(feedback);feedback.connect(delay)
  tone.connect(echoGain);echoGain.connect(bus);hornGain.connect(delay);rubberGain.connect(delay)
  let filter=engineTone=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=430;filter.connect(master)
  for(let mult of [1,1.013,2,3.01,4,6.1]){
   let osc=ac.createOscillator(),gain=ac.createGain();osc.type=mult<=2?'triangle':'sine';gain.gain.value=.26/mult
   osc.connect(gain);gain.connect(filter);osc.start();voices.push([osc,mult,gain])
  }
 }
 ac.resume();mute=!mute;$('waves').setAttribute('d',mute?'m16 10 5 5m0-5-5 5':'M16 8q4 4 0 8m3-11q6 7 0 14')
 $('sound').setAttribute('aria-label',mute?'Turn on sound':'Mute sound');sound()
}
function sound(){
 if(!ac)return
 let t=ac.currentTime,a=abs(speed),throttle=keys.w?1:pad.acc,inside=interiorZone(x,z),rev=models[vehicle].ev?53+a*5.42:(models[vehicle].base??(vehicle===1?27:vehicle===2?43:34))+gearRPM(a)*(64+18*throttle)
 rainGain.gain.setTargetAtTime(mute||paused||!rain||inside?0:climate===4?.155:.085,t,.125)
 echoGain.gain.setTargetAtTime(inside&&!mute&&!paused?.83:0,t,.15)
 airGain.gain.setTargetAtTime(mute||paused?0:gasBrake*.23+(launch?.14:0),t,.023)
 roadGain.gain.setTargetAtTime(mute||paused?0:min(.37,a*.0017+min(a*.01,slip*.42)+(launch?.29:0)),t,.065)
 master.gain.setTargetAtTime(mute||paused?0:models[vehicle].ev?.034+.092*throttle:.122+.216*throttle,t,.06)
 let ev=models[vehicle].ev,muscle=vehicle===4||vehicle===6||vehicle===9
 bus.gain.setTargetAtTime(mute||paused?0:volume,t,.023)
 cabinFilter.frequency.setTargetAtTime(cam===2&&vehicle!==2?1510:17100,t,.1)
 engineTone.frequency.setTargetAtTime(ev?1430:265+throttle*450+gearRPM(a)*290,t,.058)
 windGain.gain.setTargetAtTime(min(.29,a*a*.000046),t,.14)
 let howl=clamp((slip-.078)*.181+((pad.hand||keys[' '])?.021:0),0,.066)*min(1,a*.134)
 rubberGain.gain.setTargetAtTime(howl*(rain?.43:1),t,.022)
 rubberTone.frequency.setTargetAtTime(850+167*slip+51*sin(clock*19),t,.037)
 hornGain.gain.setTargetAtTime(keys.n?.077:0,t,.009)
 for(let [o,k,g] of voices){
  o.frequency.setTargetAtTime((rev+throttle*9)*k*(ev?1.38:1),t,.041)
  let overtone=ev?(k===1?.55:k===2?.117:.022):muscle?(k<2?.381:.282/k):.286/k
  g.gain.setTargetAtTime(overtone,t,.05)
 }
 let A=sin(yaw),B=cos(yaw),ear=cam>=2?yaw:angle+orbit
 let closest=82,pan=0
 if(police&&traffic)for(let b of movers)if(b.patrol&&b.alertUntil>clock){
  let u=b.x+b.ox-x,p=b.z+b.oz-z,d=hypot(u,p)
  if(d<closest){closest=d;pan=clamp((u*cos(ear)-p*sin(ear))/max(d,1),-1,1)}
 }
 sirenGain.gain.setTargetAtTime(.069*(1-closest/82)**2,t,.09)
 if(closest<82){
  sirenTone.frequency.setTargetAtTime(820+272*sin(clock*4.7),t,.033)
  if(sirenPan)sirenPan.pan.setTargetAtTime(pan,t,.046)
 }
 let nearby=traffic?localTraffic.filter(b=>b.v>.75):[]
 for(let v of passers)if(!nearby.includes(v.b))v.b=null
 for(let v of passers){
  if(!v.b)v.b=nearby.find(b=>!passers.some(o=>o.b===b))
  if(!v.b){v.g.gain.setTargetAtTime(0,t,.08);continue}
  let b=v.b,u=b.x+b.ox-x,p=b.z+b.oz-z,d=max(.2,hypot(u,p))
  let relative=((A*speed+B*lat-b.v*sin(b.a))*u+(B*speed-A*lat-b.v*cos(b.a))*p)/d
  v.engine.frequency.setTargetAtTime((58+3.1*b.v+6*b.color)*343/(343-clamp(relative,-136,136)),t,.065)
  v.g.gain.setTargetAtTime((.077/(1+d*d*.054))*clamp((29-d)*.1,0,1),t,.04)
  v.pan.pan.setTargetAtTime(clamp((u*cos(ear)-p*sin(ear))/d,-1,1),t,.055)
 }
}
function reset(X,Z,A=0,mode=Z>8000?endless:0,offset=mode?trailOffset:0){
 closeRace();endChase();noticeEnd=0
 x=X;z=Z
 if(endless!==mode||mode&&offset!==trailOffset){clearNav();startTrail(mode,offset)}
 refreshTrail()
 tireMarks.length=wreckage.length=0;probeFlags=-1
 clearSpawn();curb=0;angle=yaw=A;clearDynamics();lastNav=-1;orbit=tilt=steer=speed=slide=0;dirty=true;pause(false)
}
function nearest(){
 if(onHighway(x,z)){
  let {s,u}=closestRoad(x,z,true),dir=s.A*sin(yaw)+s.B*cos(yaw)<0?-1:1
  return reset(s.x+s.A*u+s.B*2.6*dir,s.z+s.B*u-s.A*2.6*dir,Math.atan2(s.A*dir,s.B*dir))
 }
 if(z>178&&z<509)return reset(cos(yaw)<0?-2.5:2.5,z,cos(yaw)<0?PI:0)
 let b=z>509?516:0,p=round(x/84)*84,q=round((z-b)/84)*84+b
 if(abs(x-p)<abs(z-q)){
  let dir=cos(yaw)<0?-1:1
  reset(p+dir*2.53,clamp(z,b?519:-585,b?1017:165),dir<0?PI:0)
 }else{
  let dir=sin(yaw)<0?-1:1
  reset(clamp(x,b?-333:-501,b?333:501),q-dir*2.53,dir*PI/2)
 }
}
function pause(p){
 if(p){document.body.classList.remove('clean');$('clean').textContent='Hide HUD'}
 paused=p;$('pausePane').hidden=!p;resetInput();drag=null;last=performance.now();sound()
 document.body.classList.toggle('inspect',p);dirty=true
 if(p){selectTab(0);selectAngle(0);$('resume').focus({preventScroll:true})}
 else document.activeElement.blur()
}
function cameraView(){selectView((cam+1)%4);dirty=true;flash(['Chase camera','High chase','Driver seat','Hood camera'][cam])}
$('sound').onclick=audio;$('view').onclick=cameraView;$('pause').onclick=()=>pause(true)
$('close').onclick=$('resume').onclick=()=>pause(false);$('town').onclick=()=>reset(2.57,31);$('bay').onclick=()=>reset(2.57,198);$('hills').onclick=()=>reset(2.57,537);$('reset').onclick=nearest
function atGarage(){return abs(speed)<2&&depots.some(p=>abs(x-p.x)<10&&z>p.z-3&&z<p.z+13)}
function service(){repair();pressure=1;boostLock=false;speed=lat=omega=0;stopTrace=null;dirty=true;flash('Repaired  •  Tank full')}
$('service').onclick=()=>{service();pause(true)}
for(let [i,b] of [...$('endless').children].entries())b.onclick=()=>{
 clearNav();reset(2.55,trailOrigin,[0,.18,.65][i],i+1,0)
 flash('Endless · '+b.textContent)
}
for(let [label,X,Z,A] of [['Boardwalk',-2.55,-2576,PI],['Lumen City',2.55,-2011,0],['Ocean Drive',1346.6,-1960,0],['Fox Hollow',2.6,3614,0],['Cape Aurora',2.58,6100,0],['Westhaven',-1050,765.5,PI/2],['Freeway',2.7,1285,0],["Causeway",422.6,257,0],["Marina",413.7,502,PI],["Lighthouse",426.4,351,0],["Quay",-325,170.64,-PI/2],['West tunnel',-602,2142.6,-PI/2],['Willow Park',686,2137.4,PI/2],['Sea Cliffs',422.5,1250,0],['Garage',527,2158,0],['Summit',-2.64,3395,PI],['Cedar',-847.5,2660,0],['Valley',186,2137.2,PI/2],['South Beach',290,-2769.46,-PI/2],['Cape Garage',-73,6328,0],['Beach garage',607,-2755,0]]){
 let b=document.createElement('button');b.textContent=label;b.onclick=()=>reset(X,Z,A);$('starts').append(b)
}
let installPrompt=null
const standalone=matchMedia('(display-mode: standalone)')
function installMessage(msg){$('installNote').hidden=false;$('installNote').textContent=msg}
addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installPrompt=ev})
addEventListener('appinstalled',()=>{$('install').hidden=true;installMessage('Sundrive is installed.')})
if(standalone.matches||navigator.standalone)$('install').hidden=true
if(location.protocol==='file:')$('download').hidden=true
else {
 for(let [rel,href] of [['manifest','./manifest.webmanifest'],['apple-touch-icon','./apple-touch-icon.png']]){
  let link=document.createElement('link');link.rel=rel;link.href=href;document.head.append(link)
 }
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
$('install').onclick=async()=>{
 if(installPrompt){
  let prompt=installPrompt;installPrompt=null
  try{await prompt.prompt();await prompt.userChoice;return}catch{}
 }
 installMessage(location.protocol==='file:'?'Open the hosted game in a browser to add it to your home screen.':/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?'In Safari, open Share and choose Add to Home Screen. Enable Open as Web App if shown, then tap Add.':'Open the browser menu and choose Install app or Add to Home screen. If the option is missing, try opening the game in Chrome or Edge.')
}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'})
for(let [name,c] of Object.entries({Amber:0xff9304,Crimson:0xe4161e,Ocean:0x1264f5,Mint:0x00cca1,Pearl:0xf8f3e9,Graphite:0x333445,Violet:0x713acc,Lime:0xafe929,Blush:0xf15393,Ice:0x78dafa})){
 let b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.style.backgroundColor='#'+c.toString(16).padStart(6,'0');if(c===paint)b.className='active'
 b.onclick=()=>{paint=c;dirty=true;for(let t of $('colors').children)t.className='';b.className='active'}
 $('colors').append(b)
}
const tripID='sundrive.coastal.drive'
let bookmark
try{
 let s=JSON.parse(localStorage.getItem(tripID))
 const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
 if(s&&[s.x,s.z,s.yaw].every(Number.isFinite)&&abs(s.x)<1500&&((!s.mode&&s.z>=-2822&&s.z<=6509)||(s.mode&&valid(s.mode,4)&&Number.isSafeInteger(s.offset)&&s.offset%period===0&&abs(s.z-trailOrigin)<period*.56))&&
  valid(s.vehicle,models.length)&&valid(s.paint,$('colors').children.length)&&valid(s.cam,4)&&valid(s.climate,conditions.length)&&
  valid(s.alloy,4)&&valid(s.upholstery,5)&&valid(s.glassShade,3)&&valid(s.handling,3)&&
  (!s.dest||Array.isArray(s.dest)&&s.dest.length===2&&s.dest.every(Number.isFinite)))bookmark=s
}catch{}
function savedTrip(sessionOnly=false){
 if(!bookmark)return
 $('returnHere').disabled=false
 $('savedWhere').textContent=models[bookmark.vehicle].name+' · '+bookmark.area+' · '+conditions[bookmark.climate]+(sessionOnly?' · This session only':'')
}
savedTrip()
$('parkHere').onclick=()=>{
 bookmark={mode:endless,offset:trailOffset,x,z,yaw,vehicle,paint:[...$('colors').children].findIndex(b=>b.classList.contains('active')),cam,climate,
   alloy,upholstery,glassShade,handling,area:$('district').textContent,dest:destination?[destination[0],destination[1]]:null}
 try{ localStorage.setItem(tripID,JSON.stringify(bookmark));savedTrip();flash('Drive saved') }
 catch{savedTrip(true);flash('Saved for this session')}
}
$('returnHere').onclick=()=>{
 if(!bookmark)return
 let t=bookmark
 $('garage').children[t.vehicle].click();$('colors').children[t.paint].click()
 selectLeather(t.upholstery);selectAlloy(t.alloy);selectTint(t.glassShade)
 changeDrive(t.handling);changeSky(t.climate);selectView(t.cam)
 clearNav();reset(t.x,t.z,t.yaw,t.mode||0,t.offset||0)
 if(t.dest){destination=snap(...t.dest);navigation(true)}
 flash(t.area)
}
// Read the WebGL buffer before the browser presents it. Overlay the same
// weather and lighting as live play, omitting DOM instruments and menus.
function savePhoto(){
 let pic=document.createElement('canvas')
 frameDt=0;dirty=true;draw()
 pic.width=w;pic.height=h
 let c=pic.getContext('2d')
 if(hardware)c.drawImage($('gpu'),0,0,w,h)
 c.drawImage(canvas,0,0)
 let shade=c.createLinearGradient(0,0,0,h)
 shade.addColorStop(0,'#14132650');shade.addColorStop(.18,'#0000');shade.addColorStop(.68,'#0000');shade.addColorStop(1,'#07091773')
 c.fillStyle=shade;c.fillRect(0,0,w,h)
 let name='Sundrive-'+models[vehicle].name.replaceAll(' ','-')+'-'+Date.now()+'.png'
 pic.toBlob(blob=>{
  if(!blob){flash('Could not save photo');return}
  let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),20000)
 },'image/png')
}
$('photo').onclick=savePhoto
// Preserve short taps that begin and end between two rendered frames.
const presses=new Map(),taps=new Map()
function press(k,t){
 if(!keys[k]){presses.set(k,t);taps.delete(k)}
 keys[k]=true;dirty=true
}
function release(k,t){
 if(presses.has(k)){
  taps.set(k,clamp((t-presses.get(k))*.001,.025,.195))
  presses.delete(k)
 }
 keys[k]=false
}
function resetInput(){
 centerStick();pad.axis=0;
 keys={};presses.clear();taps.clear()
 for(let b of document.querySelectorAll('[data-control]'))b.classList.remove('down')
}
const code=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',Space:' '})[e.code]||e.key.toLowerCase()
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.target.tagName==='SELECT'&&e.key!=='Escape')return
 let k=code(e)
 if(k==='g'||!$('gpsPane').hidden&&(k==='escape'||k==='p')){if(!e.repeat)gps($('gpsPane').hidden);return}
 if(k==='j'&&!e.repeat&&$('gpsPane').hidden){if(!paused)pause(true);selectTab(2);return}
 if(k==='h'&&!e.repeat){changeDrive((handling+1)%3);flash(['Street','Sport','Drift'][handling]+' handling');return}
 if(k==='v'&&!e.repeat){weather();return}
 if(k==='escape'||k==='p'){if(!e.repeat)pause(!paused);return}
 if(paused)return
 if('wasdbqn '.includes(k)){e.preventDefault();press(k,e.timeStamp)}
 if(e.repeat)return
 if(k==='t')savePhoto()
 if(k==='n'&&mute)audio()
 if(k==='f')hideHUD()
 if(k==='x'||k==='z')changeGear(k==='x'?1:-1)
 if(k==='l'){selectLamp((lightMode+1)%3);flash(['Auto lights','Lights on','Lights off'][lightMode])}
 if(k==='e'&&atGarage()){service();pause(true)}
 if(k==='c')cameraView();if(k==='m')audio();if(k==='r')nearest()
})
addEventListener('keyup',e=>release(code(e),e.timeStamp))
addEventListener('blur',()=>{resetInput();drag=null;if(!paused&&abs(speed)>.3)pause(true)})
for(let b of document.querySelectorAll('[data-control]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.control,e.timeStamp);b.classList.add('down')}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{release(b.dataset.control,e.timeStamp);b.classList.remove('down')}
}
canvas.onpointerdown=e=>{
 let preview=paused&&stage===0
 if(paused&&(!preview||garageCam===2))return
 canvas.setPointerCapture(e.pointerId)
 drag=[e.clientX,e.clientY,preview?garageAngle:orbit,preview?garageTilt:tilt,preview]
}
canvas.onpointermove=e=>{
 if(!drag)return
 let a=drag[2]+(e.clientX-drag[0])*.008,b=clamp(drag[3]+(e.clientY-drag[1])*.005,-.15,.72)
 if(drag[4]){
  garageAngle=a;garageTilt=b
  for(let btn of $('angles').children){btn.classList.remove('active');btn.setAttribute('aria-pressed','false')}
 }else{orbit=a;tilt=b}
 dirty=true
}
canvas.onlostpointercapture=canvas.onpointerup=()=>{drag=null;dirty=true}
function collision(xx,zz,r,drive=false){
 if(traffic&&drive){
  for(let b of parkedCars)if(abs(xx-b.x)<r+.91&&abs(zz-b.z)<r+2.18)return true
  for(let b of localTraffic){
   let u=xx-b.x,v=zz-b.z
   if(abs(u*cos(b.a)-v*sin(b.a))<r+.88&&abs(u*sin(b.a)+v*cos(b.a))<r+2.16)return true
  }
 }
 if(endless)for(let p of horizon)if(p&&abs(zz-p.base-216)<240)for(let b of p.walls)if(abs(xx-b.x)<b.w+r&&abs(zz-b.z)<b.d+r)return true
 for(let b of cells.get(cellID(floor(xx/24),floor(zz/24)))||[])if(b.w>.5&&abs(xx-b.x)<b.w+r&&abs(zz-b.z)<b.d+r)return true
 return false
}
let curb=0,probeSerial=0,glassEnd=0,probeX=0,probeZ=0,probeTime=0,probeFlags=-1,frameDt=0
function updateProbe(){
 let flags=climate*1024+2*traffic+4*walkers+64*low+128*ultra+256*superUltra+(hardware?512:0),dist=hypot(probeX-x,probeZ-z)
 let all=dist>16||probeFlags!==flags
 if(low&&!all&&dist<.48&&clock-probeTime<.065)return
 probeFlags=flags;probeX=x;probeZ=z;probeTime=clock
 if(!hardware){
  if(!low||all)for(let j=0;j<4;j++)E.capture(j,x,z,dynamicStart,E.size(),+rain)
  else for(let j=0;j<2;j++)E.capture((probeSerial*2+j)%4,x,z,dynamicStart,E.size(),+rain)
 }
 probeSerial++
}
function draw(){
 let saved=[cam,orbit,tilt]
 if(paused&&!$('pausePane').hidden&&stage===0){cam=garageCam;orbit=garageAngle;tilt=garageTilt}
 else if(keys.q){cam=0;orbit=PI;tilt=0}
 paintScene()
 ;[cam,orbit,tilt]=saved
}
function nearSea(){
 return !endless&&!low&&(abs(x)>1370||z< -2690||z>6370||z>70&&z<620)
}
function paintScene(){
 let a=cam>=2?yaw:angle+orbit,d=cam===0?6.18:cam===1?8.8:cam===2?.036:-.23,up=cam===0?1.93:cam===1?4.27:cam===2?1.19:1.18
 let pitch=(cam===0?.104:cam===1?.284:cam===2?.117:.09)+(cam>=2?0:tilt)
 if(vehicle===1||models[vehicle].cab===1){up+=cam>=2?.443:.61;if(cam<2)d+=.98}
 if(vehicle===2&&cam===0)d-=.26
 if(vehicle>=4&&cam<2)d+=.95*(models[vehicle].len-2.34)
 let grade=(E.ground(z+1)-E.ground(z-1))*.5
 up+=hitTimer*.29*sin(clock*92);pitch+=dive*.21-grade*cos(a)
 let A=sin(a),B=cos(a),C=sin(pitch),D=cos(pitch)
 if(paused&&!$('pausePane').hidden&&stage===0&&cam===0){d*=1.19;up+=.13}
 if(cam<2){
  up+=sin(tilt)*d;d*=cos(tilt)
  for(let k=.52;k<d;k+=.25)if(collision(x-A*k,z-B*k,.04)){d=max(.1,k-.24);break}
 }
 f=min(h*.977,w*.86)*(1-.0021*abs(speed))/fovScale
 let isBraking=!!(pad.hand||keys[' ']||brakePressure>.08||shiftHold>0)
 actors(A,B);furnish();glassEnd=E.size();particles(frameDt);vegetation(A,B);E.raiseSurface(dynamicStart,0)
 let mode=cam===3?2:cam===2?0:d<2.85?1:0
 let X=x-A*d,Z=z-B*d
 if(cam===2){X-=B*.39;Z+=A*.39;up+=hop+(vehicle===2?-.045:0)-.39*(roll+shock);f*=.631}
 // Keep tire contact on raised sidewalks and grass strips.
 let block=z>=509,roadGap=min(abs(x-84*round(x/84)),abs(z-(block?516:0)-84*round((z-(block?516:0))/84)))
 let rise=onHighway(x,z)||z>178&&z<509?0:clamp((roadGap-(block?6.6:10))*.7,0,1)*.166
 curb=smooth(curb,rise,18,frameDt);up+=curb+E.ground(Z)
 E.incline(grade,sin(yaw),cos(yaw))
 E.speedo(round(abs(speed)*2.237));E.elevation(hop+curb+E.ground(z));let turn=.81*Math.tanh(steering*4.8);E.helm(sin(turn),cos(turn))
 E.lamps(+headlight());E.atmosphere(renderClimate(),glassShade,cam===2?1:0);E.settings(clock,+rain,superUltra?3:ultra?2:+low,lights(0),lights(1),roll+shock,dive+punch,sin(spin),cos(spin),sin(steering),cos(steering),models[vehicle].wb,models[vehicle].cab??(vehicle>=4?0:vehicle))
 dashUpdate();updateProbe()
 if(hardware){
  ctx.clearRect(0,0,w,h)
  hardware(X,up,Z,A,B,C,D,mode,isBraking)
 }else{
 let sea=nearSea()?min((superUltra?940:ultra?636:420)/w,720/h):0
 E.planar(round(w*sea),round(h*sea),f*sea,X,up,Z,A,B,C,D,dynamicStart,glassEnd)
 let p=E.render(w,h,f,X,up,Z,A,B,C,D,x,z,sin(yaw),cos(yaw),paint,...carRanges[vehicle],dynamicStart,mode,isBraking,glassEnd)
 if(!frame)frame=new ImageData(new Uint8ClampedArray(E.memory.buffer,p,w*h*4),w,h)
 ctx.putImageData(frame,0,0)
 }
 function glow(u,v,r,color){
  let gr=ctx.createRadialGradient(u,v,0,u,v,r);gr.addColorStop(0,color);gr.addColorStop(1,'rgba(255,100,30,0)');ctx.fillStyle=gr;ctx.fillRect(u-r,v-r,2*r,2*r)
 }
 ctx.globalCompositeOperation='screen'
 if(!hardware&&climate<2&&E.visibleSun()){
  let off=.9798*B-.113*A,depth=off*D-.165*C,sx=w/2+f*(-.113*B-.9798*A)/depth,sy=h/2-f*(.165*D+off*C)/depth
  glow(sx,sy,f*.39,'rgba(255,158,52,.63)');glow(sx,sy,f*.13,'rgba(255,193,108,.78)')
 }
 if(cam<2&&d>2.85&&cos(a-yaw)>.42)for(let s of [-1,1]){
  let u=.74*s*cos(yaw-a)-2.39*sin(yaw-a),v=d-2.39*cos(yaw-a)-.74*s*sin(yaw-a),q=f/(v*D+(up-.76)*C)
  glow(w/2+u*q,h/2-((.76-up)*D+v*C)*q,q*(isBraking?.56:.28),isBraking?'#ff180780':'#ff14063c')
 }
 ctx.globalCompositeOperation='source-over'
 if(launch>0&&cam<2&&cos(a-yaw)>.8){
  ctx.globalCompositeOperation='screen'
  for(let s of [-1,1]){
   let u=.705*s*cos(yaw-a)-2.378*sin(yaw-a),v=d-2.378*cos(yaw-a)-.705*s*sin(yaw-a),q=f/(v*D+(up-.34)*C)
   if(q>0)glow(w/2+u*q,h/2-((.34-up)*D+v*C)*q,q*.44,'#abdfff77')
  }
  ctx.globalCompositeOperation='source-over'
 }
 if(climate>=5&&!low){
  const b=bloom.getContext('2d')
  b.filter='brightness(1.24) contrast(2.1)';b.drawImage(hardware?$('gpu'):canvas,0,0,bloom.width,bloom.height)
  ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=climate===5?.127:.26-.036*cityExposure()
  ctx.filter='blur('+max(4,f*.009)+'px)';ctx.drawImage(bloom,0,0,w,h);ctx.restore()
 }
 tireMist();if(rain)showRain()
 instruments();sound()
}
const bloom=document.createElement('canvas');bloom.width=324;bloom.height=190
const droplets=Array.from({length:2600},()=>[rnd(),rnd(),rnd(),rnd(),rnd()])
function sprite(size,draw){
 let c=document.createElement('canvas');c.width=c.height=size
 draw(c.getContext('2d'),size)
 return c
}
const lensDrops=Array.from({length:7},(_,i)=>sprite(64,b=>{
 b.translate(32,32);b.rotate((i-3)*.109)
 b.beginPath();b.moveTo(0,-30)
 b.bezierCurveTo(18,-29,27,-14,26,3)
 b.bezierCurveTo(25,23,10,27,1,28)
 b.bezierCurveTo(-17,29,-27,20,-26,0)
 b.bezierCurveTo(-25,-13,-20,-27,0,-30)
 b.closePath()
 let g=b.createLinearGradient(-8,-28,6,28)
 for(let [q,c] of [[0,'#f8ffffb1'],[.12,'#0a1328a0'],[.41,'#16274070'],[.63,'#8492a548'],[.82,'#c9eeff9c'],[1,'#242731ae']])g.addColorStop(q,c)
 b.fillStyle=g;b.fill();b.lineWidth=1.8;b.strokeStyle='#16222d70';b.stroke();b.clip()
 b.strokeStyle='#ffffffd2';b.lineWidth=4.5;b.beginPath();b.arc(-3,-3,19,3.5,4.29);b.stroke()
 b.fillStyle='#f7faff';b.beginPath();b.arc(11,12,4,0,tau);b.fill()
}))
const mistPuff=sprite(96,b=>{
 let g=b.createRadialGradient(48,48,1,48,48,47)
 g.addColorStop(0,'#e0e6ec70');g.addColorStop(.5,'#e6ecf835');g.addColorStop(1,'#f5faff00')
 b.fillStyle=g;b.fillRect(0,0,96,96)
})
let windTravel=0,travelYaw=0,prevDropTime=0
function tireMist(){
 if(cam>=2||abs(orbit)>.7||abs(speed)<4)return
 let strength=clamp((rain&&!interiorZone(x,z)?.53:0)+drift*.67+(launch?.95:0),0,1)*min(1,abs(speed)/21)
 if(!strength)return
 ctx.save()
 for(let i=0;i<74;i++){
  let [a,b,c,d]=droplets[i],side=i%2?1:-1,age=(c+clock*(.7+d*.6))%1
  let q=f*(cam===1?.175:.233),size=q*(.36+age*(1.62+b))
  let u=w*.5+q*(side*(.87+age*(1.35*a+.65))-lat*.083*age-2.8*sin(angle+orbit-yaw))
  let v=h*(cam===1?.779:.814)+q*age*(d-.49)
  ctx.globalAlpha=.234*(1-age)*strength;ctx.drawImage(mistPuff,u-size*.5,v-size*.5,size,size)
 }
 ctx.restore()
}
function showRain(){
 if(interiorZone(x,z))return
 ctx.save()
 const u=t=>w*.5+f*t,v=t=>h*.5+f*t
 let top=vehicle===2?-.425:vehicle===1?-.438:-.439,base=vehicle===1?.178:.115
 if(cam===2){
  ctx.beginPath()
  ctx.moveTo(u(-.612),v(top+.105));ctx.quadraticCurveTo(u(.05),v(top-.015),u(1.3),v(top+.029))
  ctx.lineTo(u(1.29),v(base));ctx.lineTo(u(-.222),v(base));ctx.closePath();ctx.clip()
 }
 // Small distant streaks and faster, defocused foreground rain.
 const elapsed=clamp(clock-prevDropTime,0,.18);prevDropTime=clock
 windTravel+=elapsed*speed;travelYaw+=elapsed*omega
 for(let k=0;k<4;k++){
  ctx.beginPath()
  ctx.strokeStyle=['#e6f2ff27','#ebf3ff3a','#e0f3ff45','#d2e3ff28'][k]
  ctx.lineWidth=max(.42,(.36+.182*k)*w/1420)
  for(let i=k;i<((low?510:superUltra?1660:ultra?1460:1020)*(climate===4?1.52:1));i+=4){
   let [a,b,c,d,e]=droplets[i],depth=.14+.24*k+.16*c
   let t=clock*(.74+.51*depth+.31*d)+b,l=t%1
   let ux=a*1.57+floor(t)*.768+e*.37+windTravel*.00029-depth*.092*travelYaw
   let px=(ux-floor(ux))*1.27-.143+l*(.05+.044*d+.04*sin(clock*.65))
   let py=l*1.213-.129
   let dx=(px-.5)*speed*.045-omega*1.2+(climate===4?.59:.11),dy=1+(py-.5)*speed*.035
   let len=h*(.003+.011*depth)*(.6+e)
   let X=px*w,Y=py*h
   if(cam!==2&&py>.64&&abs(px-.5)<f/w*.235&&e>.27)continue
   ctx.moveTo(X,Y);ctx.lineTo(X+len*dx,Y+len*dy)
  }
  ctx.stroke()
 }
 if(cam===2){
  const cadence=climate===4?7.3:4.96,phi=clock*cadence,blade=.025+.963*(1-cos(phi))
  function wipe(dx){
   ctx.save();ctx.translate(u(dx),v(base+.069));ctx.rotate(-blade)
   ctx.lineCap='round'
   ctx.strokeStyle='#0b1018';ctx.lineWidth=.009*f;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(f*.271,-.027*f);ctx.lineTo(.353*f,-.019*f);ctx.stroke()
   ctx.lineWidth=.014*f;ctx.strokeStyle='#070912';ctx.beginPath();ctx.moveTo(f*.104,-.023*f);ctx.lineTo(f*.59,-.019*f);ctx.stroke()
   ctx.lineWidth=.002*f;ctx.strokeStyle='#626469';ctx.stroke()
   ctx.strokeStyle='#d5ebff19';ctx.lineWidth=.001*f
   for(let j=0;j<9;j++){ctx.beginPath();ctx.arc(0,0,f*(.143+.052*j),-.13,.13);ctx.stroke()}
   ctx.restore()
  }
  for(let i=0;i<(low?500:1520);i++){
   let [a,b,c,d,e]=droplets[i]
   let cycle=2+d*3,T=clock/cycle+b,age=T%1
   let jitter=(a+floor(T)*.735)%1,X=jitter*1.99-.695
   let onset=max(0,age-.42),move=onset*onset*c*c*c
   let Y=top+((e+.08*floor(T))%1)*.641+move*(.68-.026*abs(speed))
   X+=move*(.051*sin(43*Y+10*d)+.04-.061*omega)
   if(Y>base||Y<top||X<-.67||X>1.23)continue
   let last=100
   for(let dx of [-.219,.312]){
    let dy=base+.069-Y,t=Math.atan2(dy,X-dx),r=hypot(X-dx,dy)
    if(t>1.966||r>.59||r<.10)continue
    let q=Math.acos(clamp(1-(t-.025)/.963,-1,1))
    last=min(last,(phi+tau-q)%tau,(phi+q)%tau)
   }
   if(age*cycle>last/cadence)continue
   let r=max(.92,f*(.0013+.0047*c*c*c)*(.63+age))
   ctx.globalAlpha=.82*min(1,age*49,(1-age)*20)
   if(move>.013){
    ctx.strokeStyle='#b9dcf340';ctx.lineWidth=r*.54;ctx.beginPath();ctx.moveTo(u(X),v(Y))
    ctx.quadraticCurveTo(u(X)+r*.79,v(Y)-r*3,u(X)-r*.23,v(Y)-r*8);ctx.stroke()
   }
   ctx.drawImage(lensDrops[i%7],u(X)-r,v(Y)-r,2*r,2*r*(1+.18*e+move))
  }
  ctx.globalAlpha=1;wipe(-.219);wipe(.312)
 }
 ctx.restore()
}
let lastPaint=0,rateTime=0,rateFrames=0
function tick(t){
 controller()
 let dt=clamp((t-last)*.001,0,.195);last=t
 let motion=!paused&&(!!drag||speed||pad.acc||pad.dec||keys.w||keys.s||abs(angle-yaw)>.0001||abs(steer)>.001)
 if(!paused){
  if(!lastPaint)dt=0
  clock+=dt
  let n=ceil(dt*120)
  if(n)presses.clear()
  for(let i=0;i<n;i++){
   if(taps.size)for(let k of taps.keys())keys[k]=true
   if(i%4===0)animateTraffic(min(4,n-i)*dt/n)
   if(race){advanceRace(race,dt/n);if(race.finished)closeRace(true)}
   if(!race||race.time>=0)step(dt/n)
   if(taps.size)for(let [k,time] of taps){
    keys[k]=false
    if(time<=dt/n)taps.delete(k);else taps.set(k,time-dt/n)
   }
  }
 }
 if(!paused)refreshTrail()
 if(motion||dirty||!paused&&t-lastPaint>(ultra?0:hardware?12:low?38:14)){
  if(!paused&&!$('fps').hidden){
   if(!rateTime||t-rateTime>2600){rateTime=t;rateFrames=0}
   rateFrames++
   if(t-rateTime>680){
    $('fps').textContent=round(1000*rateFrames/(t-rateTime))+' FPS   ·   '+w+' × '+h+'   ·   '+(hardware?'GPU':'CPU')
    rateTime=t;rateFrames=0
   }
  }
  if(abs(speed)>1)$('hint').style.opacity=0
  frameDt=paused?0:dt;draw();if(!lastPaint)$('load').hidden=true;dirty=false;lastPaint=t
 }
 requestAnimationFrame(tick)
}
document.fonts.ready.then(()=>{dirty=true});requestAnimationFrame(tick)

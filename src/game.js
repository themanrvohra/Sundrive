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
buildDistricts();settleForest();prepareWalls()
await loadStage('PLANTING THE FORESTS',73)
buildForest();undergrowth();shopUnits()
if(typeof Lands!=="undefined")Lands.init()
if(typeof landscapeAtlas!=='undefined')landscapeAtlas=null
await loadStage('CONNECTING THE ROADS',84)
makeCrests()
if(typeof Aurelia!=='undefined')Aurelia.init()
const turfAtlas=texture(8,(_b,n)=>makeTurf(n))
const garageBase=E.size()
const factoryRanges=carRanges.slice()
let dynamicStart=garageBase
function parkVehicle(){
 restorePanels()
 editionCabin=false
 Lands.invalidate()
 E.rewind(garageBase);dynamicStart=garageBase
 // A skipped garage build still supplies a valid empty range to the
 // software renderer, even for a car that was never loaded this session.
 carRanges[vehicle]=[garageBase,garageBase]
}
function loadVehicle(i,cabin=false){
 restorePanels()
 editionCabin=cabin
 if(typeof Lands!=="undefined")Lands.invalidate()
 E.rewind(garageBase)
 buildID=i
 if(edition||i>=4||upholstery||alloy){
  if(edition){if(!edition.original)buildEdition(edition)}
  else if(i>=4)coachwork(i)
  else if(i===0||i===3)carModel(i===3)
  else alternative(i===1)
  carRanges[i]=[garageBase,E.size()]
 }else carRanges[i]=factoryRanges[i]
 dynamicStart=E.size()
}
createMap()
if(typeof Dispatch!=="undefined")Dispatch.graph()
initTrail()
let gpuFrameMs=0
// Use complete frame windows, with slower recovery than backoff. A missed
// frame on a 60 Hz display can cost 33 ms even with 18 ms of GPU work.
function tuneWindow(state,ms,gpu){
 const thirty=state.fps===30
 // Two refreshes at 60 Hz are on target for Auto 30. Without a GPU
 // timer that cadence alone doesn't prove there is room for more work.
 const slow=thirty?ms>35.6||gpu>33.5:ms>19.6||gpu>17.3
 const headroom=thirty?ms<34.3&&(gpu?gpu<24.5:ms<29):ms<17.8&&(gpu?gpu<12.5:ms<15.6)
 state.good=headroom?state.good+1:0
 if(slow){
  if(state.extra)state.extra=false
  else if(state.tier>0)state.tier=Math.max(0,state.tier-(ms>(thirty?58:36)?2:1))
  else state.scale=Math.max(.90,state.scale-.05)
  state.cool=5
 }else if(state.cool>0)state.cool--
 else if(state.good>=4){
  if(state.scale<1)state.scale=Math.min(1,state.scale+.05)
  else if(thirty&&state.tier===4)state.extra=true
  else state.tier=Math.min(4,state.tier+1)
  state.good=0
 }
}
let automatic=false,tune={tier:2,scale:1,good:0,cool:0},warmup=3
let hardware=null,low=false,ultra=false,balanced=false,autoRatio=1,budgetTime=0,budgetFrames=0,budgetPeak=0
const presetName={safeMode:'Safe',lite:'Low',lo:'Performance',regular:'Balanced',hi:'High',ultra:'Ultra High',super:'Extra High',cinema:'Cinematic',userQuality:'Custom',balanced:'Auto · 60 FPS',auto30:'Auto · 30 FPS'}
let preset='regular',customDetail='hi'
await loadStage('PREPARING DISPLAY',86)
await new Promise(ready=>requestAnimationFrame(()=>requestAnimationFrame(ready)))

try{
 let v=localStorage.getItem('sundrive.graphics17')
 preset=Object.hasOwn(presetName,v)?v:localStorage.getItem('sundrive.low')==='true'?'lo':'balanced'
 let q=localStorage.getItem('sundrive.customDetail')
 if(['lo','regular','hi','ultra','super'].includes(q))customDetail=q
 let detail=preset==='userQuality'?customDetail:preset
 low=['safeMode','lite','lo'].includes(detail);balanced=detail==='regular'||detail==='balanced'
 superUltra=detail==='super'||detail==='cinema';ultra=detail==='ultra'||superUltra
}catch{}
let gpuContext=null
function releaseGPU(){
 hardware=null;$('gpu').hidden=true
 try{gpuContext?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
 gpuContext=null
}
if(!safeStart){
 try{
  try{sessionStorage.setItem(bootKey,'pending')}catch{}
  const compact=mobileDisplay
  hardware=await graphics(async(label,progress)=>{
   if(safeStart)throw Error('Safe mode requested')
   $('load').style.setProperty('--progress',progress+'%')
   $('phase').textContent=label+'  ·  '+progress+'%'
   await new Promise(resolve=>requestAnimationFrame(resolve))
   if(safeStart||gpuContext?.isContextLost())throw Error('Renderer unavailable')
  },compact,gl=>gpuContext=gl)
 }catch(e){console.warn(e);useSafeMode()}
}
if(!hardware)releaseGPU()
if(typeof reliefAtlas!=='undefined')reliefAtlas=null
if(safeStart){low=true;balanced=ultra=superUltra=false}
for(let i=1;i<images.length;i++)if(i!==panelTex)images[i]=null
$('safeStart').hidden=true
await loadStage('SETTING UP CONTROLS',98)
$('gpu').addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 if(!hardware)return
 Dispatch.persist();releaseGPU();chooseQuality('safeMode',false)
})
let x=2.57,z=31,yaw=0,speed=0,steer=0,angle=0,slide=0,cam=0,orbit=.325,tilt=0,drag,paint=bodyPalette[1],paused=false,mute=true,keys={},last=0,frame=null,dirty=true,stopped=false
let w,h,f,flashTimer,renderScale=1
function resize(){
 // Budget in actual pixels. Avoid multiplying desktop resolution by
 // supersampling and device pixel ratio before the first frame.
 const cap=automatic&&hardware?(tune.tier===4?3600000:2800000):hardware?(low?1550000:balanced?2073600:superUltra?5300000:ultra?3600000:2560000)
                   :(low?410000:balanced?500000:superUltra?860000:ultra?720000:610000)
 const density=automatic&&hardware?(tune.fps===30&&tune.tier>=3?2:1.6):hardware?(low?1.34:balanced?1.6:superUltra?2.5:2):1.25
 const densityGoal=hardware&&!automatic?(devicePixelRatio||1):min(max(1,min(devicePixelRatio||1,density)),sqrt(cap/(innerWidth*innerHeight)))
 const factor=preset==='cinema'?1.25:preset==='lite'?.85:preset==='safeMode'?.6:1
 const requested=densityGoal*renderScale*factor*(automatic?autoRatio:1)
 // Bound physical surface size when HiDPI scaling stacks with supersampling.
 // Manual presets do not consult the frame budget or change while driving.
 const limit=mobileDisplay?(hardware?(low?900000:balanced?1240000:1780000):620000):hardware?(automatic?4500000:low?2800000:balanced?4200000:8294400):3000000
 const k=min(requested,sqrt(limit/max(1,innerWidth*innerHeight)),8192/max(1,innerWidth,innerHeight))
 const label=$('renderLabel')
 if(label&&label.textContent){
  label.textContent=label.textContent.split(' · Output ')[0]+' · Output '+round(innerWidth*k)+' × '+round(innerHeight*k)+(k<requested?' (pixel limit)':'')
 }
 setSurface(max(1,round(innerWidth*k)),max(1,round(innerHeight*k)))
}
function setSurface(width,height){
 // Safari can keep the old backing store until the next frame. A landscape
 // to portrait resize must shrink the old long side before growing the other.
 if(canvas.width>width)canvas.width=width
 if(canvas.height!==height)canvas.height=height
 if(canvas.width!==width)canvas.width=width
 w=width;h=height;frame=null;dirty=true
}
let resizePending=false
addEventListener('resize',()=>{
 if(!mobileDisplay){resize();return}
 if(resizePending)return
 resizePending=true
 requestAnimationFrame(()=>{resizePending=false;resize()})
})
function applyTune(){
 low=tune.tier===0;balanced=tune.tier===1||tune.tier===2
 ultra=tune.tier===4;superUltra=tune.extra;autoRatio=tune.scale
 const detail=tune.extra?'Extra High':['Light','Efficient','Balanced','High','Ultra'][tune.tier]
 $('renderLabel').textContent='WebGL 2 · '+presetName[preset]+' · '+detail+' · '+round(autoRatio*renderScale*100)+'% scale'
 resize()
}
function quality(reduced,maxed=false,supreme=false,adaptive=false,save=true,id=null){
 const level=id||(adaptive?'balanced':supreme?'super':reduced?'lo':maxed?'ultra':'hi')
 preset=level
 const detail=level==='userQuality'?customDetail:level
 automatic=!!hardware&&(level==='balanced'||level==='auto30')
 warmup=3;gpuFrameMs=0;autoRatio=1;budgetFrames=budgetTime=budgetPeak=0
 balanced=detail==='regular'||detail==='balanced'
 low=['safeMode','lite','lo'].includes(detail)
 superUltra=detail==='super'||detail==='cinema'
 ultra=detail==='ultra'||superUltra
 try{if(save)localStorage.setItem('sundrive.graphics17',level)}catch{}
 for(let id of Object.keys(presetName)){
  $(id).classList.toggle('active',id===level);$(id).setAttribute('aria-pressed',id===level)
 }
 $('customPanel').hidden=level!=='userQuality'
 for(let id of ['lo','regular','hi','ultra','super'])$('q_'+id).setAttribute('aria-pressed',id===customDetail)
 $('renderLabel').textContent=hardware?('WebGL 2 · '+presetName[level]+' · '+(detail==='cinema'?'125% sampling, 2K shadows':detail==='lite'?'85% sampling, shorter view':detail==='safeMode'?'60% sampling, lighter effects':balanced?'Reduced reflections, full road detail':ultra?'Extended view, soft shadows and high detail':'Sharp edges and live reflections')):
  'Software rendering · '+presetName[level]+' · Limited resolution. Restart with GPU for full detail.'
 $('retryGPU').hidden=!!hardware
 if(automatic){
  const fps=level==='auto30'?30:60
  tune={fps,tier:fps===30?3:matchMedia('(pointer:coarse)').matches?1:2,extra:false,scale:1,good:0,cool:0}
  applyTune()
 }else resize()
}
function chooseQuality(id,save=true){quality(false,false,false,false,save,id)}
chooseQuality(typeof safeStart!=='undefined'&&safeStart?'safeMode':preset,false)
$('retryGPU').onclick=()=>{
 const url=new URL(location.href);url.searchParams.delete('safe')
 try{sessionStorage.removeItem(bootKey)}catch{}
 if(url.href===location.href)location.reload()
 else location.replace(url.href)
}
for(const id of Object.keys(presetName))$(id).onclick=()=>chooseQuality(id)
for(const id of ['lo','regular','hi','ultra','super'])$('q_'+id).onclick=()=>{
 customDetail=id;try{localStorage.setItem('sundrive.customDetail',id)}catch{}
 chooseQuality('userQuality')
}
choice('frameInfo',0,i=>{$('fps').hidden=!i},true)
const conditions=['Sunset','Clear','Fog','Rain','Storm','Dusk','Night','Night rain','City lights']
const driveNotes=['Tire-limited braking and cornering with gear changes under load. Choose Off for gas assist to use the tires alone.','Fast turn-in at speed. Tap Space while steering to start a drift.','Accelerate and turn to slide. Steer the other way to regain grip.']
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
const headlight=()=>!runningGear.flip&&(runningGear.lamps&3)!==3&&(lightMode===1||lightMode===0&&(climate>=2||interiorZone(x,z)))
const selectTab=choice('tabs',0,i=>{
 if(stage===3&&i!==3)stopDemo()
 stage=i
 if(i===2){
  Peninsula.label()
  const group=RivalModels.match()
  $('carClass').textContent=group.label+' class · Rivals matched to your current car'
 }
 if(i===2&&typeof Aurelia!=='undefined')Aurelia.explore()
 document.body.classList.toggle('showroom',i===0)
 if(i===1)showCondition()
 Array.from($('pages').children).forEach((p,j)=>p.hidden=j!==i)
 $('pages').scrollTop=0
})
const selectTools=choice('bayTabs',0,i=>{
 $('catalog').hidden=i!==0
 $('localSuv').hidden=!(i===1||i===2&&edition?.original)
 $('designerCars').hidden=i!==1
 $('styleTools').hidden=i!==2||!!edition?.original
 $('inspectTools').hidden=i!==3
 $('modelNotes').hidden=i!==0&&i!==1
 $('pages').scrollTop=0
})
const selectBackdrop=choice('backdrop',0,i=>{
 studioEnabled=i!==2
 studioZoom=i===1?1.32:1
 if(garageCam===2&&studioEnabled)selectAngle(4)
 $('testLighting').hidden=!studioEnabled||garageCam===2
})
choice('lightCheck',0,i=>{inspectionLight=i})
const selectAngle=choice('angles',4,i=>{
 $('testLighting').hidden=!studioEnabled||i===3
 garageAngle=[0,PI*.5,PI,0,.69][i];garageCam=i===3?2:0;garageTilt=i===3?0:i===4?.073:.041
})
const selectView=choice('cameras',0,i=>{cam=i;orbit=tilt=0})
let wiperSetting=0,rainDetail=1,bladePhase=0
choice('particleMode',0,i=>{webRain=i===0},true)
choice('wipers',0,i=>{wiperSetting=i},true)
const selectLamp=choice('lamps',0,i=>{lightMode=i},true)
choice('measure',0,i=>{
 km=!!i
 $('mph').textContent=km&&!edition?.original?'KM/H':'MPH'
 if(edition?.performance)syncEdition()
},true)
choice('hold',0,i=>{
 brakeHold=i===0
 $('holdNote').textContent=brakeHold?'Keep braking to stay stopped. Release and brake again to reverse.':'Hold the brake after stopping for half a second to reverse.'
},true)
choice('brakeData',0,i=>$('trace').hidden=!i,true)
choice('powerKit',0,i=>{
 engineTune=i
 $('powerNote').textContent=['Standard power and torque.','Sport tune adds 10.5% to the torque curve.','Track tune adds 21.6% to the torque curve. Use a gentle throttle on wet roads.'][i]
},true)
choice('axleKit',0,i=>{
 differential=i
 $('axleNote').textContent=['Use the car’s original drive layout.','Rear drive sends power to the back wheels.','Front drive pulls through turns. Ease off if you run wide.','All-wheel drive shares torque equally between the axles.'][i]
},true)
choice('absControl',0,i=>{
 antiLock=i===0
 $('absNote').textContent=antiLock?'Releases each brake as its tire starts to lock.':'Brake gently to keep steering. A locked wheel slides straight ahead.'
},true)
choice('traction',0,i=>{
 tractionControl=i
 $('tractionNote').textContent=['Reduces wheelspin under acceleration.','Allows some wheelspin before reducing power.','Full power. Rear-wheel spin can start a drift.'][i]
},true)
choice('tires',0,i=>{tread=i;$('tiresNote').textContent=['Balanced grip for daily driving.','More grip on dry roads. Less grip in rain and on grass.','Better grip on loose ground. Slower on asphalt.'][i]},true)
choice('shift',0,i=>{
 manual=!!i;selectedGear=gearFor(abs(speed))
 $('shiftNote').textContent=i?'Shift up with X and down with Z. Electric cars use one speed.':'Gears change with speed. Use S or ↓ to brake and reverse.'
},true)
for(let [name,set] of [['ride',v=>roadFeel=v],['drops',v=>rainDetail=v],['steer',v=>steerFactor=v],['brake',v=>pedalFactor=v],['fov',v=>fovScale=v],['scale15',v=>{if(renderScale!==v){renderScale=v;automatic?applyTune():resize()}}]]){
 let slot=name==='scale15'?'scale':name,input=$(slot+'Amt')
 try{input.value=localStorage.getItem('sundrive.'+name)??input.value}catch{}
 input.oninput=()=>{set(input.value/100);$(slot+'Pct').textContent=input.value+'%';dirty=true
  try{localStorage.setItem('sundrive.'+name,input.value)}catch{}
 };input.oninput()
}
function changeGear(dir){
 if(!manual||models[vehicle].ev)return
 let g=clamp(selectedGear+dir,1,7)
 if(speed<gearLimit(g)*1.16){selectedGear=g;dirty=true}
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
// Suppress browser gestures on the camera canvas without blocking menus.
function guardDrivingSurface(surface){
 const cancel=e=>{if(e.cancelable)e.preventDefault()}
 for(let type of ['selectstart','contextmenu','dragstart','touchstart']){
  surface.addEventListener(type,cancel,{capture:true,passive:false})
 }
 surface.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse')cancel(e)
 },true)
}
guardDrivingSurface(canvas)
const stick=$('stick'),thumb=stick.querySelector('i'),touchMedia=matchMedia('(pointer:coarse), (max-width:690px)')
let pointerStick=null,stickAxis=0,padOption=0
function centerStick(){
 pointerStick=null;stickAxis=pad.axis=0;stick.classList.remove('pressed');thumb.style.transform=''
}
function moveStick(p){
 if(p.id!==pointerStick)return
 const {cx,cy,radius}=p
 let a=(p.x-cx)/radius,b=clamp((p.y-cy)/radius,-.37,.37)
 // Horizontal input is independent of vertical drift from a resting thumb.
 stickAxis=Math.sign(a)*clamp((abs(a)-.092)/.908,0,1)**1.24
 const f=radius/max(1,hypot(a,b))
 thumb.style.transform='translate('+a*f+'px,'+b*f+'px)'
 dirty=true
}
const cancelControls=contactSurface($('touch'),{
 start(p,live,time){
  if(paused)return false
  if(stick.contains(p.target)){
   const r=stick.getBoundingClientRect()
   if(!r.width)return false
   pointerStick=p.id;p.cx=r.left+r.width/2;p.cy=r.top+r.height/2;p.radius=r.width*.324
   stick.classList.add('pressed');moveStick(p)
   return
  }
  const button=p.target.closest('[data-control]')
  if(!button||button.hidden)return false
  p.button=button
  press(button.dataset.control,time);button.classList.add('down')
 },
 move:moveStick,
 end(p,live,cancelled,time){
  if(pointerStick===p.id)centerStick()
  if(!p.button)return
  for(let other of live.values())if(other.button===p.button)return
  const k=p.button.dataset.control
  if(cancelled){presses.delete(k);taps.delete(k)}
  release(k,time);p.button.classList.remove('down')
 }
})
function usePad(i){
 cancelControls();centerStick();padOption=i
 document.body.classList.toggle('manualPad',i===1||i===2)
 document.body.classList.toggle('analog',i===1||!i&&touchMedia.matches)
 document.body.classList.toggle('noPad',i===3)
}
choice('pads',0,usePad,true)
touchMedia.addEventListener('change',()=>usePad(padOption))
function controller(){
 let devices=[]
 try{devices=Array.from(navigator.getGamepads?.()||[])}catch{}
 const wheel=Wheel.poll(devices,paused)
 pad.axis=stickAxis;pad.acc=pad.dec=0;pad.hand=pad.jet=false
 if(wheel||Wheel.claimed){
  padPrev=[]
  if(!wheel)return
  if(wheel.pause){if(!$('gpsPane').hidden)gps(false);else pause(!paused);return}
  if(!paused){
   if(wheel.view)cameraView()
   if(wheel.reset)nearest()
   if(wheel.up)changeGear(1)
   if(wheel.down)changeGear(-1)
   if(!stickAxis)pad.axis=wheel.axis
   pad.acc=wheel.acc;pad.dec=wheel.dec;pad.hand=wheel.hand;pad.jet=wheel.jet
  }
  return
 }
 const p=devices.find(g=>g&&g.mapping==='standard'&&!/g\s?920|046d.*c262/i.test(g.id))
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

surfaceFilm=0
// Non-real-time island clock. Each segment interpolates the sky and the rain
// amount independently. Selecting a weather preset returns to fixed weather.
let exposureLevel=1,dayMode=0,islandHour=17.38,clockSelect=false,skyNext=0,skyBlend=0
let stormLight=0,thunderAt=-1,lightningAt=0,lastHour=-1,skyShow=0
const presetHours=[17.38,12,6.9,14.28,15.02,18.63,22,1.4,21]
const dayPlan=[[0,6],[1,7],[2,7],[2.7,6],[4.7,6],[5.42,5],[6.16,0],[6.86,2],[7.7,1],[11.5,1],[13.4,1],[14.08,3],[14.68,4],[15.46,3],[16.17,1],[17.44,0],[18.57,5],[19.64,6],[24,6]]
function hourState(h){
 let j=1
 while(dayPlan[j][0]<h&&j<dayPlan.length-1)j++
 let [t,a]=dayPlan[j-1],[end,b]=dayPlan[j]
 let u=clamp((h-t)/(end-t),0,1)
 u=u*u*(3-2*u)
 return [a,b,u]
}
function refreshHour(){
 let minutes=floor(islandHour*60)%1440
 if(minutes===lastHour)return
 lastHour=minutes
 $('hourText').textContent=String(floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
 $('localHour').value=minutes
}
function setClimate(i){
 climate=i;rain=i===3||i===4||i===7
 if(i===7&&drySky!==8)drySky=6
 if(!rain)drySky=i
 $('weather').setAttribute('aria-pressed',rain)
 $('weather').title=conditions[i]+' · Toggle rain (V)'
}
function runWeather(dt){
 if(dayMode){
  islandHour=(islandHour+dt*24/(60*(dayMode===1?12:30)))%24
  let [a,b,u]=hourState(islandHour)
  skyShow=a;skyNext=b;skyBlend=u
  let visible=u<.5?a:b
  if(visible!==climate){
   clockSelect=true;changeSky(visible);clockSelect=false
  }
  let intensity=k=>k===4?1:k===3||k===7?.76:0
  downpour=intensity(a)*(1-u)+intensity(b)*u
  rain=downpour>.045
  $('weather').setAttribute('aria-pressed',rain)
  refreshHour()
 }
 let target=rain?min(1,downpour*1.83):0
 if(dt>0){
  surfaceFilm=clamp(surfaceFilm+clamp(target-surfaceFilm,-dt*(climate===1?.059:.031),dt*(climate===4?.44:.29)),0,1)
  stormLight*=Math.exp(-dt*7.4)
  if(climate!==4){lightningAt=clock+3.6;stormLight=0;thunderAt=-1}
  else if(clock>=lightningAt){
   let dist=.55+.45*sin(clock*6.13)
   stormLight=.15+.09*dist
   thunderAt=clock+1.1+dist*3.4
   lightningAt=clock+10+5*sin(clock*1.14)
  }
  if(thunderAt>=0&&clock>=thunderAt){
   thunderAt=-1
   if(ac&&!mute)noiseHit(87,1.85,.96,.097,'weather')
  }
 }
}
let drySky=0
const changeSky=choice('skyModes',0,i=>{
 setClimate(i)
 if(clockSelect)return
 if(dayMode)selectCycle(0)
 skyShow=skyNext=i;skyBlend=0
 islandHour=presetHours[i];lastHour=-1;refreshHour()
 downpour=rain?1:0
 if(rain)surfaceFilm=max(surfaceFilm,.22)
 if(i===4)lightningAt=clock+2.9
 if(!rain){stormLight=0;thunderAt=-1}
})
const selectCycle=choice('dayModes',0,i=>{
 dayMode=i
 if(!i){setClimate(climate);skyShow=skyNext=climate;skyBlend=0;downpour=rain?1:0}
 else runWeather(0)
})
$('localHour').oninput=()=>{
 islandHour=+$('localHour').value/60
 if(!dayMode)selectCycle(1)
 runWeather(0);dirty=true
}
choice('physicsMode',1,i=>{
 physicsMode=i
 runningGear.initialized=false
 $('physicsNote').textContent=[
  'Quick steering with reduced mechanical damage. The car stays upright.',
  'Assisted steering with tire wear, weight transfer and crash damage.',
  'Four-wheel tire forces with stability assistance. Heat and wear affect grip.',
  'Less steering assistance. Manage grip, weight transfer and drivetrain load. Use Street and turn off gas brake assist for tire-only stops.'
 ][i]
},true)
const changeDrive=choice('driveMode',0,i=>{handling=i;$('controlNote').textContent=driveNotes[i]},true)
const selectTint=choice('tint',1,i=>{glassShade=i;rememberPaint()},true)
const selectLeather=choice('leather',0,i=>{
 if(restyling){upholstery=i;return}
 if(upholstery!==i){upholstery=i;loadVehicle(vehicle)}
 rememberPaint()
 if(paused)selectAngle(3)
},true)
const selectAlloy=choice('alloy',0,i=>{
 if(restyling){alloy=i;return}
 if(alloy!==i){alloy=i;loadVehicle(vehicle)}
 rememberPaint()
 if(paused)selectAngle(1)
},true)
choice('assist',0,i=>{boostMode=i;$('touchBoost').hidden=i!==2;$('boostNote').textContent=['Standard brakes only.','Compressed gas adds braking force on pavement. The tank recharges when you release the brake.','Hold B while braking above 9 mph to use compressed gas.'][i]},true)
function weather(){
 changeSky(rain?drySky:climate>=6?7:3)
 if(!paused)flash(rain?'Rain • Reduced grip':conditions[climate])
}
$('weather').onclick=weather
function formatRace(t){return floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
let challenge=0
function scoreText(n,i){
 return i===2?round(n).toLocaleString('en-US')+' pts':i===3?round(n*(km?3.6:2.237))+(km?' km/h':' mph'):formatRace(n)
}
function raceMenu(){
 $('races').replaceChildren()
 for(let c of courses){
  let b=document.createElement('button'),tag=document.createElement('small')
  b.textContent=c.name
  let best=0
  try{best=Number(localStorage.getItem(eventKey(c,challenge)))}catch{}
  tag.textContent=best?'Best '+scoreText(best,challenge):(trackFor(c).total/1000).toFixed(2)+' km'
  b.append(tag);b.onclick=()=>beginRace(c);$('races').append(b)
 }
}
function closeRace(finished=false){
 if(!race)return
 let r=race
 race=null;traffic=r.traffic
 clearTimeout(r.loadTimer)
 if(r.bots.length)RivalModels.release(r)
 Dispatch.resetLabel();$('hint').hidden=false
 $('traffic').disabled=false;$('raceTraffic').hidden=true;dirty=true;$('quitRace').hidden=true
 $('traffic').setAttribute('aria-pressed',traffic);clearSpawn()
 if(finished){
  Dispatch.raceFinish(r)
  if(r.cup||r.tour)return
  if(r.c.park)return RacePark.results(r)
  if(r.c.meridian)return Peninsula.results(r)
  let record=false
  try{
   let key=eventKey(r.c,r.mode),best=Number(localStorage.getItem(key))
   let result=r.mode===2?r.points:r.mode===3?r.peak:r.time
   if(result>0&&(!best||(r.mode<2?result<best:result>best))){localStorage.setItem(key,result);record=true}
  }catch{}
  let title=r.mode?challengeNames[r.mode]:['','1st','2nd','3rd','4th'][r.place]+' place'
  eventNote(title+' · '+scoreText(r.mode===2?r.points:r.mode===3?r.peak:r.time,r.mode)+(record?' · Best':''))
  raceMenu()
 }else eventNote('Race ended')
}
function beginRace(c){
 if(Dispatch.busy||Dispatch.onIsland||Transit.level(Dispatch.state)<10)return flash('Race on Pacifica from level 10 · finish jobs first')
 closeRace();clearNav()
 let r=raceGrid(c,challenge)
 reset(...racePoint(r,0,challenge?2.55:c===courses[0]?0:-2.55))
 return stageRace(r)
}
const selectRaceSkill=choice('raceSkill',2,i=>{
 raceDifficulty=i
 $('skillHint').textContent=[
  'Gentle starts and early braking. Plenty of space to pass.',
  'Slower turns and longer gaps between cars.',
  'Balanced pace on straights and through corners.',
  'Fast launches and later braking into turns.',
  'Quick reactions, close racing and full throttle on straights.',
  'Ultra Hard · Later braking and quicker exits. Make every corner count.',
  'Impossible · A near-perfect launch and a tightly matched pack. No catch-up boosts.'
 ][i]
 if(Dispatch.state)Peninsula.label()
},true)
$('quitRace').onclick=()=>{closeRace();pause(false)}
choice('challenge',0,i=>{
 challenge=i
 $('eventRule').textContent=['Race three rivals on closed roads. Cross each gold gate in order.','Run solo against the clock. Each car keeps its best time.','Slide through the course. Hold a drift to build a multiplier. Impacts break the chain.','Hit the highest forward speed at any gold gate, then finish the course.'][i]
 raceMenu()
})
function eventDisplay(){
 let el=$('eventHUD'),title='',info=''
 if(race?.c.park){[title,info]=RacePark.display(race)}
 else if(race?.c.meridian){[title,info]=Peninsula.display(race)}
 else if(race){
  let r=race,[X,Z]=racePoint(r,r.gates[r.gate]),d=hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z)-yaw
  let dir=['↑','↗','→','↘','↓','↙','←','↖'][(round(a*4/PI)%8+8)%8]
  let turn=r.path.find(p=>p.s>=r.gates[r.gate]-.1&&p.l<5)
  let ahead=turn?turn.s-r.gates[r.gate]+d:Infinity
  title=r.time<0?'Start in '+ceil(-r.time):r.time<.8?'Go!':ahead<96?(sin(racePoint(r,turn.s+20)[2]-Math.atan2(turn.A,turn.B))>0?'Right':'Left')+' in '+round(ahead)+' m':r.c.name
  let elapsed=formatRace(max(0,r.time))
  let result=r.mode===0?'P'+r.place+'/4  ·  '+elapsed:r.mode===1?elapsed+(r.split?'  ·  +'+r.split.toFixed(2)+' s':''):r.mode===2?scoreText(r.points,2)+'  ×'+(1+r.chain*.5).toFixed(1):'Peak  '+scoreText(r.peak,3)
  info=result+'   ·   '+(r.gate+1)+'/'+r.gates.length+'   '+dir+' '+round(d)+' m'
 }else if(clock<noticeEnd){title=notice;info='Free drive'}
 if(race){
  const difficulty=skillNames[race.difficulty],recovering=RaceRecovery.message(race)
  if(race.waiting){
   title='Loading race cars'
   info=difficulty+'  ·  '+(race.bots.length+1)+' cars'
  }else if(recovering){
   title=recovering
   info='Progress saved  ·  '+formatRace(max(0,race.time))
  }else if(race.bots.length&&race.time<0)info=difficulty+' · '+(race.match?.label||'Open')+' · '+(race.bots.length+1)+' cars'
  else if(race.tour){
   const q=race.tour
   if(race.time<0)info=q.qualify?'Qualifying · Pole '+formatRace(q.pole):'Grid P'+q.slot+' · '+difficulty
   else if(!race.c.meridian&&q.qualify)info='Q · '+info
   else if(race.c.meridian&&!q.qualify)info='P'+race.place+' / 4 · '+info
  }
  else if(race.cup)[title,info]=CoastCup.hud(race,title,info)
  else if(race.bots.length&&race.outUntil>clock){
   title=race.outNote
  }
 }
 el.hidden=!title
 $('eventTitle').textContent=title;$('eventInfo').textContent=info
}
function raceMap(){
 const r=race
 m.save();m.lineJoin='round';m.strokeStyle='#ffbe46';m.lineWidth=6
 m.beginPath()
 for(let p of r.path)m.lineTo(p.x,p.z)
 m.lineTo(...r.c.points.at(-1));m.stroke()
 for(let b of r.bots)if(!b.done){m.fillStyle=b.retired?'#9b9ca4':'#e94e55';m.beginPath();m.arc(b.x,b.z,6,0,tau);m.fill()}
 let [a,b]=racePoint(r,r.gates[r.gate]);m.fillStyle='#fff5ba';m.beginPath();m.arc(a,b,9,0,tau);m.fill();m.restore()
}

$('traffic').onclick=()=>{traffic=!traffic;$('traffic').setAttribute('aria-pressed',traffic);dirty=true;clearSpawn()}
$('people').onclick=()=>{walkers=!walkers;$('people').setAttribute('aria-pressed',walkers);dirty=true}
collection.forEach((c,i)=>{
 const make=c.name.match(/^(Land Rover|Aston Martin|[^ ]+)/)[0]
 c.make=make
 c.sound=carVoice(c)
 c.trim={BMW:0x59332a,Lamborghini:0x39393e,McLaren:0x33373c,Ferrari:0x692628,Porsche:0x795444,Ford:0x49312a,Jeep:0x4d3431,Volvo:0x715039,Volkswagen:0x754135,Jaguar:0x8a4c31,'Mercedes-Benz':0x624536,Audi:0x3c4148,Lexus:0x654639,Tesla:0x414249}[make]||[0x353639,0x252a34,0x642d23,0x3a3532][i%4]
 c.accent={BMW:0x559bed,Lamborghini:0xffc529,McLaren:0xff741d,Ferrari:0xf52925,Porsche:0xe3c398,'Mercedes-Benz':0x87c1ff,Volkswagen:0xffc877,Jeep:0xe2b561,Jaguar:0x44dfb0,Nissan:0xff414b,Mazda:0xe95840,Chevrolet:0xfccb52,Volvo:0x90dfff,Hyundai:0x7dbaff,Koenigsegg:0xe1a157,Ford:0x5cbaff,Audi:0xff585f,Honda:0xff4b44,Tesla:0xc7f7ff}[make]||[0xf2ca77,0x78b6df,0xeb7154,0x78ddcf][i%4]
 c.button=document.createElement('button')
 c.button.style.setProperty('--col',i%9*12.5+'%')
 const sheetRows=Math.ceil(collection.length/9)
 c.button.style.setProperty('--sheetRows',sheetRows*100+'%')
 c.button.style.setProperty('--row',Math.floor(i/9)*100/Math.max(1,sheetRows-1)+'%')
 const modelName=c.id==='m4-club'?'M4 Club':c.name.slice(make.length+1)
 c.button.innerHTML='<span class="carArt" aria-hidden="true"></span><small>'+make.toUpperCase()+(c.wing?' · TUNED':'')+'</small><span class="modelName">'+modelName+'</span>'
 $('editions').append(c.button)
 c.button.onclick=()=>selectEdition(c)
})
const marque=$('marque'),classTabs=[...$('makes').children]
marque.children[0].textContent='All '+new Set(collection.map(c=>c.make)).size+' makes'
for(const make of [...new Set(collection.map(c=>c.make))].sort()){
 const item=document.createElement('option')
 item.textContent=item.value=make
 marque.append(item)
}
function garageFilter(index=0){
 const make=marque.value||''
 let n=0
 for(const [i,b] of classTabs.entries()){
  b.disabled=!!i&&!collection.some(c=>(!make||c.make===make)&&c.group===b.textContent)
  b.setAttribute('aria-pressed',String(index===i))
 }
 for(const c of collection){
  c.button.hidden=!!make&&c.make!==make||!!index&&c.group!==classTabs[index].textContent
  if(!c.button.hidden)n++
 }
 $('matchCount').textContent=n+(n===1?' model':' models')
 $('pages').scrollTop=0
}
for(const [i,b] of classTabs.entries())b.onclick=()=>{if(!i)marque.value='';garageFilter(i)}
marque.onchange=()=>garageFilter()
garageFilter()
for(const id of ['duo','trim','clamps']){
 const picker=$(id+'Picker')
 for(const [name,shade] of Object.entries({Stock:-1,...roadPaints})){
  const item=document.createElement('option')
  item.value=String(shade);item.textContent=name;picker.append(item)
 }
 picker.onchange=()=>{
  const color=bodyPalette.includes(+picker.value)?+picker.value:-1
  if(id==='duo')secondaryPaint=color
  else{
   if(id==='trim')exteriorTrim=color
   else ceramicPaint=color
   loadVehicle(vehicle,editionCabin)
  }
  dirty=true;rememberPaint()
 }
}
showExtras()
for(const [i,b] of [...$('finish').children].entries())b.onclick=()=>chooseFinish(i+1)
for(let v of models){
 let button=document.createElement('button');button.textContent=v.name;$('garage').append(button)
}
function describeCar(){
 localSelection()
 syncEdition()
 let v=models[vehicle],category=['Grand tourer','Sport utility','Open two-seater','Gas launch concept','Crew pickup','Rally hatch','Muscle coupe','Electric sedan','Track coupe','Off-road utility','Sport wagon','Drift coupe','Electric hypercar · AWD','V12 supercar · AWD','Track supercar · RWD','Electric supercar · AWD'][vehicle]
 $('previewType').textContent=edition?'SUNDRIVE   /   '+edition.group.toUpperCase():'SUNDRIVE   /   GARAGE'
 $('previewName').textContent=Dispatch.state.car>=16?Transit.extra[Dispatch.state.car-16]:v.name
 showEngineMix()
 $('spec').textContent=edition?'':category+'   /   '+round(v.power/745.7)+' hp   /   '+v.mass.toLocaleString('en-US')+' kg'
}
const trackNames={
 motor:'Engine',exhaust:'Exhaust & overrun',turbo:'Turbo & supercharger',transmission:'Transmission',
 road:'Tires & suspension',wind:'Wind',traffic:'Passing traffic',aircraft:'Aircraft engines',cockpit:'Cockpit & hydraulics',
 weather:'Rain & thunder',ambient:'Environment',collision:'Collisions & glass',effects:'Horn',navigation:'Navigation & radio',ui:'Interface & signals'
}
const motorStems=['exhaust','turbo','transmission']
let fieldAudio=null,aircraftTrim=null,recordedLayers=savedLevel('recordings',1)>0
const mixLevels={},mixNodes={}
let demo='',demoTimer,demoStart=0
function savedLevel(key,def){
 try{
  const value=localStorage.getItem('sundrive.'+key)
  if(value!==null&&value!==''&&Number.isFinite(+value))return clamp(+value,0,100)
 }catch{}
 return def
}
function rememberMix(key,value){
 try{localStorage.setItem('sundrive.'+key,String(value))}catch{}
}
function attachFader(name,key,def){
 const input=$(name+'Amt'),readout=$(name+'Pct')
 function apply(){
  const amount=Number(input.value)
  if(name==='volume')volume=amount/100
  else mixLevels[name]=amount/100
  readout.textContent=amount+'%'
 }
 input.value=String(savedLevel(key,def));apply()
 input.oninput=()=>{apply();rememberMix(key,input.value);updateMixer();sound()}
}
function showEngineMix(){
 const unit=Dispatch.state.car,extra=unit>=16
 const label=extra?Transit.extra[unit-16]:models[vehicle].name
 const profile=extra?motorProfiles[unit]:edition?.sound||motorProfiles[vehicle]
 $('motorLabel').textContent=label+' · '+profile[0]
 attachFader('motor','mix.car.'+(extra?unit:edition?.id??vehicle),100)
 if(mixNodes.motor)updateMixer()
}
for(const [name,title] of Object.entries(trackNames)){
 const label=document.createElement('label'),output=document.createElement('output'),span=document.createElement('span'),input=document.createElement('input')
 label.className='setting';span.id=name+'Label';span.textContent=title;output.id=name+'Pct'
 input.id=name+'Amt';input.type='range';input.min='0';input.max='100';input.step='1'
 label.setAttribute('for',input.id)
 const strip=document.createElement('div')
 strip.className='mixStrip';label.append(span,output);strip.append(label,input);$('mixTracks').append(strip)
 if(name!=='motor')attachFader(name,'mix.'+name,name==='wind'?savedLevel('mix.road',100):name==='collision'?savedLevel('mix.effects',100):100)
}
function setLayers(on){
 recordedLayers=on
 $('sampleMode').setAttribute('aria-pressed',String(on))
 $('sampleMode').textContent=on?'Recorded + synth':'Synth only'
 $('bankState').textContent=on?'Loads on demand':'No recordings loaded'
 fieldAudio?.enable(on)
}
setLayers(recordedLayers)
$('sampleMode').onclick=()=>{setLayers(!recordedLayers);rememberMix('recordings',+recordedLayers);sound()}
attachFader('volume','volume',72)
mute=savedLevel('muted',0)===1
/*local-controls*/
describeCar();$('garage').children[0].classList.add('active')
Array.from($('garage').children).forEach((b,i)=>b.onclick=()=>{
 if(!Dispatch.choose(i))return flash('Select an owned car in Fleet')
 if(race&&vehicle!==i)closeRace()
 dirty=true
 $('launchInfo').hidden=!models[i].coldGas
 if(i>=12){selectView(0);orbit=.38}
 if(i===3){selectView(0);orbit=.31}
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
  $('traceMode').textContent=t?(t.jet?'GAS ASSIST':brakeCycle?'ABS ACTIVE':antiLock?'STANDARD':'ABS OFF'):'READY'
  $('tracePedal').style.width=round(100*brakePressure)+'%'
  $('traceDist').textContent=t?t.dist.toFixed(1)+' m':'—'
  $('traceG').textContent=t?t.time.toFixed(2)+' s  /  '+t.peak.toFixed(2)+' g':'Apply brake'
 }
 $('tank').hidden=!boostMode&&!models[vehicle].coldGas
 $('tankFill').style.width=round(pressure*100)+'%'
 $('tank').classList.toggle('firing',!!gasBrake)
 $('jet').textContent=launch>0?'GAS LAUNCH':!boostMode?'LAUNCH TANK':gasBrake?'GAS BRAKE':boostLock?'CHARGING':boostMode===2?'GAS  ·  B':'GAS  ·  AUTO'
 $('service').hidden=!atGarage()
 $('status').textContent=damageReadout()||(drift>.35?'DRIFT':models[vehicle].coldGas?(launch>0?'GAS BOOST':models[vehicle].coldGas&&pressure<.3?'REFILLING':armed?'LAUNCH READY':'LAUNCH'):'')
 $('status').hidden=!$('status').textContent
 $('speed').textContent=km&&!edition?.original?round(abs(speed)*3.6):mph;$('gear').textContent=gear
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
  if(a.offShift||abs(a.x-x)>190||abs(a.z-z)>190)continue
  area(a.x-2.3,a.z-2.3,4.6,4.6,'#cdd7e7')
 }
 Dispatch.map(m,.532,false);if(race)raceMap();else{navigation();pathMap(m,.532)}
 m.restore();m.beginPath();m.arc(0,0,95,0,tau);m.lineWidth=2;m.strokeStyle='#ffffffa8';m.stroke()
 m.save();m.rotate(-yaw);m.translate(0,-85);m.rotate(yaw);m.fillStyle='#181a23';m.beginPath();m.arc(0,0,10,0,tau);m.fill();m.fillStyle='white';m.textAlign='center';m.font='bold 13px Arial';m.fillText('N',0,4.5);m.restore()
 m.beginPath();m.moveTo(0,-16);m.lineTo(11,11);m.lineTo(0,6);m.lineTo(-11,11);m.closePath();m.strokeStyle='#191321';m.lineWidth=4;m.stroke();m.fillStyle='#ffb034';m.fill();m.strokeStyle='white';m.lineWidth=1.4;m.stroke()
 $('district').textContent=Dispatch.onIsland?Aurelia.district()||(x<Transit.U+2320?'Aurelia Intl':z<Transit.Z-2520&&x>Transit.U+4800?'Solstice Coast':x<Transit.U+3520?'Hudson Heights':x>Transit.U+4910?'Billionaire’s Row':'Willow Hills'):x>1520&&!endless?'Pacifica Intl':onHighway(x,z)?district(x,z):z>937?'The Heights':z>509?'Oakwood':z>178?'Bay Bridge':z>148?'Waterfront':z< -421?'South Quay':abs(x)>336?x<0?'Marina West':'Bayside':z<-208?'Southbank':x>150?'East End':x<-150?'West End':'Downtown'
}
let ac,motorSound,rainGain,roadGain,airGain,echoGain,bus,cabinFilter,windGain,rubberGain,rubberTone,hornGain,passers=[]
let hitBuffer,shoreGain,gritGain,cityBed,acBump=0,acLast=-1
// Short band-limited noise transients, sharing a buffer with the wind bed.
function noiseHit(freq,duration,vol,attack=.017,channel='motor'){
 if(!ac||!hitBuffer||mute||paused)return
 if(channel==='weather'&&fieldAudio?.shot('weather','rumble',mixNodes.weather,.41,.84+.21*Math.random()))vol*=.39
 let n=ac.createBufferSource(),g=ac.createGain(),r=ac.createBiquadFilter(),now=ac.currentTime
 n.buffer=hitBuffer;r.type='lowpass';r.frequency.setValueAtTime(freq*1.9,now)
 r.frequency.exponentialRampToValueAtTime(freq*.51,now+duration);r.Q.value=1.38
 g.gain.setValueAtTime(.0001,now)
 g.gain.exponentialRampToValueAtTime(vol,now+attack)
 g.gain.exponentialRampToValueAtTime(.0001,now+duration)
 n.connect(r);r.connect(g);g.connect(mixNodes[channel]);n.start(now);n.stop(now+duration+.04)
}
RivalFX.audio=(b,kind,strength)=>{
 if(!ac||mute||paused||!volume)return
 const d=hypot(b.x-x,b.z-z)
 if(d>150)return
 const gain=clamp(strength,.2,1)/(1+(d/23)**2)
 if(kind==='burst'){
  noiseHit(1680,.38,.73*gain,.006,'collision')
  noiseHit(123,1.24,1.55*gain,.026,'collision')
  noiseHit(382,.75,.62*gain,.036,'collision')
 }else noiseHit(620,.76,.21*gain,.064,'effects')
}
function drivelineSound(t,a,inside){
 const island=Dispatch.onIsland,regionX=island?x-Transit.U:x
 let proximity=island?min(abs(regionX-9250),abs(abs(z-Transit.Z)-3200)):min(abs(abs(x)-1500),abs(z-178),abs(z-509),abs(z+2927),abs(z-6509))
 let surf=endless||inside?0:clamp((128-proximity)/105,0,1)
 shoreGain.gain.setTargetAtTime(.195*clamp(1-hypot(x-934,z-1953)/213,0,1)**2+surf*(.057+.018*sin(clock*1.23)+.012*sin(clock*1.78)),t,.31)
 cityBed.gain.setTargetAtTime(inside?0:((!endless&&z<178)||endless===1)?.025:.002,t,.32)
 gritGain.gain.setTargetAtTime(roughTires?min(.28,a*.012)*(.87+.13*sin(clock*27)):0,t,.063)
 if(!paused&&!mute){
  const city=endless?endless===1:island?regionX>2340&&regionX<3620:z<178&&z> -600&&abs(x)<520
  const airport=!endless&&abs(z-Transit.Z)<2180?clamp((2460-abs(x-Transit.field(+island)))/780,0,1):0
  const sand=!endless&&!island&&z< -2852&&z> -2920
  const wet=inside?0:clamp(surfaceFilm,0,1)
  const open=!inside&&!airport&&!city
  const wild=open&&!rain?clamp(1-a/23,0,1):0
  const preserve=!endless&&!island&&open
  const joint=preserve&&abs(x)<10&&z>=178&&z<508?Math.floor((z-178)/15):null
  const dir=destination&&a>1?$('direction').textContent:''
  fieldAudio?.drive({
   speed:a,rough:roughTires,sand,wet,brakeCycle,bump:bumpLoad>.38&&acBump<.32?bumpLoad:0,
   rain:rain&&!inside?downpour:0,storm:climate===4,surf,city:!inside&&city?1:0,airport,
   birds:climate<6?wild:0,crickets:climate>=5?wild:0,leaves:open?clamp(1-a/27,0,1):0,
   falls:preserve?clamp(1-hypot(x-934,z-1953)/202,0,1)**2:0,
   ripples:preserve?clamp(1-hypot(x-940,z-2017)/161,0,1):0,
   grass:open&&!sand&&(island||endless>1||z>509),joint,wheelbase:models[vehicle].wb,
   horn:keys.n,cabin:cam===2,
   blink:clock%.72<.36?turnSwitch:0,turn:/ in ([0-9]|[1-3][0-9]) m$/.test(dir)?dir.split(' ')[0]:''
  })
 }
 if(!paused&&!mute&&acLast>=0&&t-acLast<.48){
  if(bumpLoad>.38&&acBump<.32)noiseHit(165,.16,.26*bumpLoad,.017,'road')
 }
 acLast=paused||mute?-1:t;acBump=bumpLoad
}
function soundPair(freq,parent,wave){
 let o=ac.createOscillator()
 o.type=wave;o.frequency.value=freq;o.connect(parent);o.start();return o
}
function initAudio(){
 if(!ac){
  const Context=window.AudioContext||window.webkitAudioContext
  ac=new Context()
  bus=ac.createGain();bus.gain.value=0
  cabinFilter=ac.createBiquadFilter();cabinFilter.type='lowpass'
  let limit=ac.createDynamicsCompressor()
  limit.threshold.value=-15;limit.knee.value=9;limit.ratio.value=5;limit.attack.value=.005;limit.release.value=.15
  bus.connect(cabinFilter);cabinFilter.connect(limit);limit.connect(ac.destination)
  for(const name in trackNames){
   const node=mixNodes[name]=ac.createGain()
   node.gain.value=mixLevels[name]
   // The engine slider is the master trim for this particular car. Trim
   // changes leave each stem's relative level and saved value untouched.
   node.connect(motorStems.includes(name)?mixNodes.motor:bus)
  }
  aircraftTrim=ac.createGain();aircraftTrim.connect(mixNodes.aircraft)
  fieldAudio=createFieldAudio(ac,{...mixNodes,plane:aircraftTrim},recordedLayers,readSoundBank,
   text=>{$('bankState').textContent=text})
  const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  function ambient(freq,type,channel='road'){
   let source=ac.createBufferSource(),g=ac.createGain(),color=ac.createBiquadFilter()
   source.buffer=noise;source.loop=true;color.type=type;color.frequency.value=freq;g.gain.value=0
   source.connect(color);color.connect(g);g.connect(mixNodes[channel]);source.start();return g
  }
  hitBuffer=noise
  shoreGain=ambient(990,'lowpass','ambient');gritGain=ambient(1730,'bandpass');cityBed=ambient(375,'lowpass','ambient')
  motorSound=createPowertrain(ac,mixNodes.motor,noise,mixNodes,fieldAudio)
  rainGain=ambient(3450,'lowpass','weather');roadGain=ambient(760,'bandpass')
  airGain=ambient(5300,'bandpass');windGain=ambient(190,'lowpass','wind')
  rubberGain=ac.createGain();rubberGain.gain.value=0;rubberGain.connect(mixNodes.road)
  rubberTone=soundPair(980,rubberGain,'triangle')
  hornGain=ac.createGain();hornGain.gain.value=0;hornGain.connect(mixNodes.effects)
  soundPair(409,hornGain,'triangle');soundPair(512,hornGain,'triangle')
  // Keep a stereo source attached to each nearby vehicle until it passes.
  if(ac.createStereoPanner)for(let i=0;i<6;i++){
   let pan=ac.createStereoPanner(),g=ac.createGain()
   g.gain.value=0;g.connect(pan);pan.connect(mixNodes.traffic)
   let engine=soundPair(69,g,'triangle')
   passers.push({pan,g,engine,b:null})
  }
  let delay=ac.createDelay(.7),feedback=ac.createGain(),tone=ac.createBiquadFilter()
  delay.delayTime.value=.171;feedback.gain.value=.46;tone.type='lowpass';tone.frequency.value=1370
  echoGain=ac.createGain();echoGain.gain.value=0
  for(const name of ['motor','road','effects','collision','traffic'])mixNodes[name].connect(delay)
  // First returns in a parking structure arrive much sooner than the
  // diffuse tail of a long tunnel. Dissimilar delays reduce comb filtering.
  for(const [seconds,mix] of [[.031,.26],[.058,.174]]){
   const wall=ac.createDelay(.1),send=ac.createGain()
   wall.delayTime.value=seconds;send.gain.value=mix
   mixNodes.motor.connect(wall);mixNodes.traffic.connect(wall)
   wall.connect(send);send.connect(echoGain)
  }
  delay.connect(tone);tone.connect(feedback);feedback.connect(delay)
  tone.connect(echoGain);echoGain.connect(bus)

 }
}
function updateMixer(){
 const off=mute||!volume
 const silent=off||!ac
 $('waves').setAttribute('d',silent?'m16 10 5 5m0-5-5 5':'M16 8q4 4 0 8m3-11q6 7 0 14')
 $('sound').setAttribute('aria-label',silent?'Turn on sound':'Mute sound')
 $('muteMix').textContent=off?'Unmute':'Mute'
 $('mixStatus').textContent=off?'Muted':round(volume*100)+'%'
 $('testMotor').setAttribute('aria-pressed',demo==='motor')
 $('testRain').setAttribute('aria-pressed',demo==='weather')
 if(!ac)return
 if(aircraftTrim)aircraftTrim.gain.setTargetAtTime(Dispatch.plane?mixLevels.motor:1,ac.currentTime,.012)
 for(const name in mixNodes){
  const level=demo&&demo!==name&&!(demo==='motor'&&motorStems.includes(name))?0:mixLevels[name]
  mixNodes[name].gain.setTargetAtTime(level,ac.currentTime,.012)
 }
}
function unlockAudio(){
 if(mute||!volume||ac?.state==='running')return
 try{
  initAudio()
  updateMixer()
  ac.resume().catch(audioUnavailable)
  sound()
 }catch{audioUnavailable()}
}
function audioUnavailable(){
 mute=true;updateMixer();flash('Sound unavailable. Tap the speaker to retry.')
}
function stopDemo(){
 clearTimeout(demoTimer)
 if(!demo)return
 demo='';updateMixer();sound()
}
function setSound(on){
 mute=!on
 if(on&&!volume){$('volumeAmt').value='72';$('volumeAmt').oninput()}
 rememberMix('muted',+mute)
 if(!on)stopDemo()
 updateMixer()
 if(on)unlockAudio()
 sound()
}
function audio(){setSound(!ac||mute||!volume)}
function audition(name){
 if(demo===name){stopDemo();return}
 clearTimeout(demoTimer);demo=name;demoStart=ac?.currentTime||0;setSound(true)
 demoTimer=setTimeout(stopDemo,name==='motor'?4100:2300)
}
document.addEventListener('click',e=>{
 if(!ac||mute||!volume||demo||paused||!e.target?.closest?.('button'))return
 fieldAudio?.button()
},{capture:true,passive:true})
$('testMotor').onclick=()=>audition('motor')
$('testRain').onclick=()=>audition('weather')
$('muteMix').onclick=()=>setSound(mute||!volume)
$('mixer').addEventListener('toggle',()=>{if(!$('mixer').open)stopDemo()})
updateMixer()
// Touch release is a user activation even on browsers that block autoplay.
for(const event of ['pointerdown','pointerup','touchend','keydown','click']){
 document.addEventListener(event,e=>{
  if(mute||ac?.state==='running'||paused&&e.target!==$('resume'))return
  if(e.type==='keydown'?!['w','s','a','d','n','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key):
     !(e.target===canvas||$('touch').contains(e.target)||e.target===$('resume')))return
  unlockAudio()
 },{capture:true,passive:true})
}
function sound(){
 if(!ac)return
 if(Dispatch.plane&&!paused)return
 const t=ac.currentTime,inside=!demo&&interiorZone(x,z)
 fieldAudio?.begin()
 if(!mute&&demo==='weather')fieldAudio?.weather(1)
 if(paused&&!demo||mute)fieldAudio?.clear()
 let a=demo?0:abs(speed),throttle=keys.w?1:pad.acc||roadPilot.gas,brake=keys.s?1:pad.dec||roadPilot.brake
 const sample=demo==='motor'
 if(sample){
  const sec=t-demoStart
  a=min(1,sec/2.85)*31-max(0,sec-2.85)*7
  throttle=sec<2.85?.94:0;brake=sec>3?.5:0
 }else if(speed<-.15){[throttle,brake]=[brake,throttle]}
 const ratio=manual&&!sample?selectedGear:gearFor(a)
 const unit=Dispatch.state.car,s=Dispatch.state
 const outOfFuel=!sample&&s.expenses&&s.fuel[unit]===0
 if(!mute&&!paused&&outOfFuel)fieldAudio?.shutdown()
 motorSound(unit>=16?unit:vehicle,a,throttle,brake,ratio,clamp(a/(typeof gearLimit==='function'?gearLimit(ratio):ratios[ratio-1]),.09,1),
  sample?0:min(1,abs(slip)),sample?0:min(1,torqueCut*19+.28*tractionCut),!mute&&!outOfFuel&&(!paused||sample),Dispatch.state.upgrades[unit]?.includes('Exhaust'))
 rainGain.gain.setTargetAtTime(demo==='weather'?.085:mute||paused||!rain||inside?0:(climate===4?.126:.061)*downpour*(1+.055*sin(clock*1.67)+.13*sin(clock*.69)),t,.18)
 const enclosed=!demo&&!mute&&!paused&&!endless&&depots.some(p=>abs(x-p.x)<10&&abs(z-p.z-5)<9)
 echoGain.gain.setTargetAtTime(mute||paused?0:inside?.64:enclosed?.31:0,t,.15)
 airGain.gain.setTargetAtTime(mute||paused?0:gasBrake*.23+(launch?.14:0),t,.023)
 roadGain.gain.setTargetAtTime(mute||paused?0:min(.37,(rain&&!inside?.065*min(1,a/26):0)+a*.0017+min(a*.01,slip*.42)+(launch?.29:0)),t,.065)
 drivelineSound(t,a,inside)
 bus.gain.setTargetAtTime(mute||paused&&!demo?0:volume,t,.023)
 cabinFilter.frequency.setTargetAtTime(cam===2&&vehicle!==2?1510:min(17100,ac.sampleRate*.44),t,.1)
 windGain.gain.setTargetAtTime(min(.29,a*a*.000046),t,.14)
 let howl=clamp((slip-.078)*.181+((pad.hand||keys[' '])?.021:0),0,.066)*min(1,a*.134)
 rubberGain.gain.setTargetAtTime(howl*(rain?.43:1),t,.022)
 rubberTone.frequency.setTargetAtTime(850+167*slip+51*sin(clock*19),t,.037)
 hornGain.gain.setTargetAtTime(keys.n?.077:0,t,.009)
 let A=sin(yaw),B=cos(yaw),ear=cam>=2?yaw:angle+orbit
 let nearby=[]
 if(!mute&&!paused){
  if(race?.bots.length&&!race.waiting){
   // Reserve the six sound channels for the closest moving opponents.
   nearby=race.bots.filter(b=>!b.done&&!b.retired&&b.v>.75&&abs(b.x-x)<36&&abs(b.z-z)<36)
    .sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2).slice(0,passers.length)
  }else if(traffic)nearby=localTraffic.filter(b=>b.v>.75)
 }
 for(let v of passers)if(!nearby.includes(v.b))v.b=null
 let audioCar=0
 for(let v of passers){
  if(!v.b)v.b=nearby.find(b=>!passers.some(o=>o.b===b))
  if(!v.b){v.g.gain.setTargetAtTime(0,t,.08);continue}
  let b=v.b,u=b.x+b.ox-x,p=b.z+b.oz-z,d=max(.2,hypot(u,p))
  let relative=((A*speed+B*lat-b.v*sin(b.a))*u+(B*speed-A*lat-b.v*cos(b.a))*p)/d
  v.engine.frequency.setTargetAtTime((58+3.1*b.v+6*b.color)*343/(343-clamp(relative,-136,136)),t,.065)
  v.g.gain.setTargetAtTime((.077/(1+d*d*.054))*clamp((29-d)*.1,0,1),t,.04)
  const pan=clamp((u*cos(ear)-p*sin(ear))/d,-1,1)
  v.pan.pan.setTargetAtTime(pan,t,.055)
  fieldAudio?.traffic(audioCar++,b.v,d,relative,pan,b.color)
 }
 fieldAudio?.finish()
}
function reset(X,Z,A=0,mode=Z>8000?endless:0,offset=mode?trailOffset:0,restore=false){
 roadPilot.stop()
 if(Dispatch.plane||Dispatch.onIsland!==(X>(Transit.P+Transit.U)/2)||Dispatch.state.job&&!restore)return flash('Finish your trip first')
 closeRace();noticeEnd=0
 x=X;z=Z
 if(endless!==mode||mode&&offset!==trailOffset){clearNav();startTrail(mode,offset)}
 refreshTrail()
 tireMarks.length=wreckage.length=0;probeFlags=-1
 clearSpawn();curb=0;angle=yaw=A;clearDynamics();Dispatch.restoreDamage();lastNav=-1;orbit=tilt=steer=speed=slide=0;dirty=true;pause(false)
}
function nearest(){
 if(race?.c?.park&&race.mode&&!race.started)return RacePark.restart()
 if(race){
  if(RaceRecovery.restore(race)&&paused)pause(false)
  return
 }
 // A trip cannot teleport during a job. Right the car in place instead,
 // preserving the destination, panel damage and service estimate.
 if(Dispatch.state.job&&runningGear.flip){
  runningGear.flip=runningGear.rate=runningGear.rest=0
  speed=lat=omega=roll=dive=0
  pause(false);dirty=true;flash('Back on wheels · Damage retained');return
 }
 if(Dispatch.onIsland||x>1500){const p=snap(x,z);return reset(p[0],p[1],yaw)}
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
function pause(p,showMap=false){
 if(p)roadPilot.stop()
 stopDemo()
 if(p){document.body.classList.remove('clean');$('clean').textContent='Hide HUD'}
 paused=p;$('pausePane').hidden=!p||showMap;resetInput();drag=null;last=performance.now();sound()
 document.body.classList.toggle('inspect',p&&!showMap);dirty=true
 if(showMap)return
 if(p){raceMenu();selectTab(0);selectTools(edition?.original?1:0);selectAngle(4);$('resume').focus({preventScroll:true})}
 else document.activeElement.blur()
}
function cameraView(){selectView((cam+1)%5);dirty=true;flash(['Chase camera','High chase','Driver seat','Hood camera','Tracking camera'][cam])}
$('sound').onclick=audio;$('view').onclick=cameraView;$('pause').onclick=()=>pause(true)
$('close').onclick=$('resume').onclick=()=>pause(false);$('town').onclick=()=>reset(...Transit.downtown);$('bay').onclick=()=>reset(2.57,198);$('hills').onclick=()=>reset(2.57,537);$('reset').onclick=nearest
function atGarage(){return abs(speed)<2&&depots.some(p=>abs(x-p.x)<10&&z>p.z-3&&z<p.z+13)}
$('service').onclick=()=>Dispatch.open('Fleet')
for(let [i,b] of [...$('endless').children].entries())b.onclick=()=>{
 clearNav();reset(2.55,trailOrigin,[0,.18,.65][i],i+1,0)
 flash('Endless · '+b.textContent)
}
for(let [label,X,Z,A] of [['Crown Estates',942,765.5,PI/2],['Golf Club',-1010,933.5,PI/2],['Ferry Pier',1468.5,-1596,PI/2],['Boardwalk',-2.55,-2576,PI],['Lumen City',2.55,-2011,0],['Ocean Drive',1346.6,-1960,0],['Pacifica Intl',2090,4216,0],['Legacy Airfield',719.35,3858,0],['Runway',450,3966,PI/2],['Fox Hollow',2.6,3614,0],['Cape Aurora',2.58,6100,0],['Westhaven',-1050,765.5,PI/2],['Freeway',2.7,1285,0],["Causeway",422.6,257,0],["Marina",413.7,502,PI],["Lighthouse",426.4,351,0],["Quay",-325,170.64,-PI/2],['Heron Falls',940,2094,PI],['West tunnel',-602,2142.6,-PI/2],['Willow Park',686,2137.4,PI/2],['Sea Cliffs',422.5,1250,0],['Garage',527,2158,0],['Summit',-2.64,3395,PI],['Cedar',-847.5,2660,0],['Valley',186,2137.2,PI/2],['Cycleway',143,-2788.55,PI/2],['Sandbar',168,-2852,PI],['Coastal run',-706,-2893,PI/2],['South Beach',290,-2769.46,-PI/2],['Cape Garage',-73,6328,0],['Beach garage',607,-2755,0]]){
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
for(const [name,c] of Object.entries(roadPaints)){
 const b=document.createElement('button')
 b.title=name;b.setAttribute('aria-label',name)
 b.style.backgroundColor=rgbLabel(c)
 b.rgb=c;b.onclick=()=>paintChoice(c)
 $('colors').append(b)
}
paintChoice(paint)
const tripID='sundrive.coastal.drive'
let bookmark
try{
 let s=JSON.parse(localStorage.getItem(tripID))
 if(s&&s.shades!==30&&Number.isInteger(s.paint))s.paint=oldSwatch[s.paint]??3
 const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
 if(s&&[s.x,s.z,s.yaw].every(Number.isFinite)&&(abs(s.x)<1500||!s.mode&&typeof Peninsula!=="undefined"&&Peninsula.bounds(s.x,s.z)||!s.mode&&abs(s.x)<1597&&pierStops.some(p=>abs(s.z-p)<7))&&((!s.mode&&s.z>=-2934&&s.z<=6509)||(s.mode&&valid(s.mode,4)&&Number.isSafeInteger(s.offset)&&s.offset%period===0&&abs(s.z-trailOrigin)<period*.56))&&
  valid(s.vehicle,models.length)&&valid(s.paint,$('colors').children.length)&&valid(s.cam,5)&&valid(s.climate,conditions.length)&&
  valid(s.alloy,4)&&valid(s.upholstery,5)&&valid(s.glassShade,3)&&valid(s.handling,3)&&
  (!s.dest||Array.isArray(s.dest)&&s.dest.length===2&&s.dest.every(Number.isFinite)))bookmark=s
}catch{}
function savedTrip(sessionOnly=false){
 if(!bookmark)return
 $('returnHere').disabled=false
 $('savedWhere').textContent=(collection.find(c=>c.id===bookmark.edition)||defaults[bookmark.vehicle]).name+' · '+bookmark.area+' · '+conditions[bookmark.climate]+(sessionOnly?' · This session only':'')
}
savedTrip()
$('parkHere').onclick=()=>{
 bookmark={shades:30,mode:endless,offset:trailOffset,x,z,yaw,vehicle,edition:edition?.id,finish:finishMode,paint:[...$('colors').children].findIndex(b=>b.classList.contains('active')),cam,climate,
   alloy,upholstery,glassShade,handling,area:$('district').textContent,dest:destination?[destination[0],destination[1]]:null}
 try{ localStorage.setItem(tripID,JSON.stringify(bookmark));savedTrip();flash('Drive saved') }
 catch{savedTrip(true);flash('Saved for this session')}
}
$('returnHere').onclick=async()=>{
 if(!bookmark||Dispatch.onIsland||Dispatch.busy||!Dispatch.state.free)return flash('Available in Pacifica Free Roam')
 let t=bookmark
 const savedCar=collection.find(c=>c.id===t.edition&&c.base===t.vehicle)||defaults[t.vehicle]
 await selectEdition(savedCar)
 if(edition!==savedCar)return
 $('colors').children[t.paint].click()
 chooseFinish([0,1,2,3,4,5,6,7,8].includes(t.finish)?t.finish:0)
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
 Wheel.stop()
 cancelControls();centerStick();pad.acc=pad.dec=0;pad.hand=pad.jet=false
 keys={};presses.clear();taps.clear()
 for(let b of document.querySelectorAll('[data-control]'))b.classList.remove('down')
}
const code=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',Space:' '})[e.code]||e.key.toLowerCase()
addEventListener('keydown',e=>{
 if(Dispatch.keyDown(e))return
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.target.tagName==='SELECT'&&e.key!=='Escape')return
 let k=code(e)
 if(k==='y'&&!e.repeat&&(!paused||!$('gpsPane').hidden)){roadPilot.toggle();return}
 if(k==='g'||!$('gpsPane').hidden&&(k==='escape'||k==='p')){if(!e.repeat)gps($('gpsPane').hidden);return}
 if(k==='j'&&!e.repeat&&$('gpsPane').hidden){if(!paused)pause(true);selectTab(2);return}
 if(k==='h'&&!e.repeat){changeDrive((handling+1)%3);flash(['Street','Sport','Drift'][handling]+' handling');return}
 if(k==='v'&&!e.repeat){weather();return}
 if(k==='escape'||k==='p'){if(!e.repeat)pause(!paused);return}
 if(paused)return
 if('wasdbqn '.includes(k)){e.preventDefault();press(k,e.timeStamp)}
 if(e.repeat)return
 if(k===','||k==='.'){
  let t=k===','?-1:1
  turnSwitch=turnSwitch===t?0:t;turnStarted=false
  flash(turnSwitch===1?'Right indicator':turnSwitch?'Left indicator':'Indicators off')
 }
 if(k==='t')savePhoto()
 if(k==='f')hideHUD()
 if(k==='x'||k==='z')changeGear(k==='x'?1:-1)
 if(k==='l'){selectLamp((lightMode+1)%3);flash(['Auto lights','Lights on','Lights off'][lightMode])}
 if(k==='e'&&atGarage())Dispatch.open('Fleet')
 if(k==='c')cameraView();if(k==='m')audio();if(k==='r'&&!e.repeat)nearest()
})
addEventListener('keyup',e=>{Dispatch.keyUp(e);release(code(e),e.timeStamp)})
function suspendDrive(){
 roadPilot.stop()
 stopDemo()
 resetInput();drag=null
 if(!paused&&Dispatch.plane)Dispatch.open("Flight")
 else if(!paused&&abs(speed)>.3)pause(true)
}
addEventListener('blur',suspendDrive)
addEventListener('pagehide',()=>{clearLoadGuard();suspendDrive();Dispatch.persist()})
document.addEventListener('visibilitychange',()=>{
 last=performance.now();accumulator=0
 if(document.hidden){
  clearLoadGuard();suspendDrive();Dispatch.persist()
  if(mobileDisplay&&Dispatch.started&&!paused)pause(true)
 }else{dirty=true;warmup=3}
})
addEventListener('orientationchange',()=>{resetInput();drag=null})
canvas.onpointerdown=e=>{
 if(Dispatch.plane||Dispatch.page)return
 let preview=paused&&stage===0
 if(drag||paused&&(!preview||garageCam===2&&!edition?.original))return
 try{canvas.setPointerCapture(e.pointerId)}catch{return}
 drag=[e.clientX,e.clientY,preview?garageAngle:orbit,preview?garageTilt:tilt,preview,e.pointerId]
}
canvas.onpointermove=e=>{
 if(!drag||drag[5]!==e.pointerId)return
 let a=drag[2]+(e.clientX-drag[0])*.008,b=clamp(drag[3]+(e.clientY-drag[1])*.005,-.15,.72)
 if(edition?.original&&(drag[4]?garageCam:cam)===2)b=clamp(drag[3]+(e.clientY-drag[1])*.005,-1.39,1.19)
 if(drag[4]){
  garageAngle=a;garageTilt=b
  for(let btn of $('angles').children){btn.classList.remove('active');btn.setAttribute('aria-pressed','false')}
 }else{orbit=a;tilt=b}
 dirty=true
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{if(drag&&drag[5]===e.pointerId){drag=null;dirty=true}}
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
let probeSerial=0,glassEnd=0,probeX=0,probeZ=0,probeTime=0,probeFlags=-1,frameDt=0
function updateProbe(){
 let flags=climate*1024+2*traffic+4*walkers+64*low+128*ultra+256*superUltra+(hardware?512:0),dist=hypot(probeX-x,probeZ-z)
 let all=dist>16||probeFlags!==flags
 if(hardware&&typeof automatic!=="undefined"&&automatic&&tune.tier<=1&&!all&&dist<1.5&&clock-probeTime<.036)return
 if(!all&&dist<.12&&clock-probeTime<(hardware?.065:.18))return
 if(low&&!all&&dist<.48&&clock-probeTime<.065)return
 probeFlags=flags;probeX=x;probeZ=z;probeTime=clock
 if(!hardware){
  // Refresh all faces after a teleport. Reuse the other directions
  // between frames while driving instead of redrawing four city views.
  if(all)for(let j=0;j<4;j++)E.capture(j,x,z,dynamicStart,glassEnd,+rain)
  else E.capture(probeSerial%4,x,z,dynamicStart,glassEnd,+rain)
 }
 probeSerial++
}
// A static preview can afford a sharper render than real-time driving.
// While dragging, keep the live frame budget. Restore it exactly on exit.
let garagePixels=false
function studioSize(enabled){
 if(!enabled){
  if(garagePixels){garagePixels=false;resize()}
  return
 }
 const area=innerWidth*innerHeight
 const multiplier=min(max(1,devicePixelRatio||1),sqrt((mobileDisplay?(hardware?1580000:620000):hardware?3450000:2230000)/area))
 const width=round(innerWidth*multiplier),height=round(innerHeight*multiplier)
 if(width<=w||height<=h)return
 setSurface(width,height);garagePixels=true
}
function cancelOpeningCar(){
 if(openingCar)$('load').hidden=true
 openingCar=null
}
function finishOpeningCar(){
 if(!openingCar)return
 cancelOpeningCar()
 if(!edition&&!Dispatch.plane)loadVehicle(vehicle)
 dirty=true
}
function draw(){
 // Photo mode and explicit previews may render outside the animation loop.
 finishOpeningCar()
 let saved=[cam,orbit,tilt]
 if(paused&&!$('pausePane').hidden&&stage===0){cam=garageCam;orbit=garageAngle;tilt=garageTilt}
 else if(keys.q){if(!edition?.original||cam!==2)cam=0;orbit=PI;tilt=0}
 cabButtons(!paused&&!!edition?.original&&cam===2&&!Dispatch.plane)
 studioSize(edition&&!edition.original&&cam===0&&paused&&stage===0&&studioEnabled&&!drag&&!$('pausePane').hidden&&!Dispatch.plane&&$('pausePane').clientWidth)
 if(runningGear.flip&&(cam===2||cam===3))cam=0
 if(!Dispatch.plane&&edition&&!edition.original&&editionCabin!==(cam===2))loadVehicle(vehicle,cam===2)
 if(!Dispatch.plane&&!edition?.original)damagedPose()
 paintScene()
 ;[cam,orbit,tilt]=saved
}
function nearSea(A,B){
 if(typeof Dispatch!=="undefined"&&Dispatch.plane)return false
 if(x>1600&&!endless&&typeof Transit!=="undefined"){
  const u=x-Transit.U,v=abs(z-Transit.Z)
  return !low&&(u>9010||u>2300&&v>3000||u<2300&&v>1980)
 }
 if(endless||low)return false
 // A landward view cannot see an ocean reflection behind the camera.
 // Pad the horizontal frustum to cover wide-angle and orbit views.
 const k=min(2.3,w*.57/f),side=k*abs(B)+.14,ahead=k*abs(A)+.14
 if(abs(x)>1370&&Math.sign(x)*A> -side)return true
 if(z< -2690&&B<ahead||z>6370&&B> -ahead)return true
 if(z<70||z>620)return false
 if(z<165)return B> -ahead
 if(z>523)return B<ahead
 return true
}
function lampScale(focal,forward,cosPitch,vertical,sinPitch){
 const depth=forward*cosPitch+vertical*sinPitch
 return depth>.125?focal/depth:0
}
function onUpperRoad(){
 return !endless&&typeof Lands!=='undefined'&&x>1750&&x<Transit.U+2400&&abs(z-Transit.Z-436)<=10&&Lands.height(x,z)>Transit.H+.001
}
function paintScene(){
 const extra=typeof Dispatch!=="undefined"&&Dispatch.started
 if(extra&&Dispatch.plane)return Dispatch.flightDraw()
 if(edition&&!edition.original&&studioEnabled&&cam===0&&paused&&stage===0&&!$('pausePane').hidden)return inspectionFrame()
 const roadBase=(V,X=x)=>extra&&X>1250&&!endless?Lands.height(X,V):E.ground(V)
 let a=cam>=2?yaw:angle+orbit,d=cam===0?6.18:cam===1?8.8:cam===2?.036:-.23,up=cam===0?1.93:cam===1?4.27:cam===2?1.19:1.18
 let pitch=(cam===0?.104:cam===1?.284:cam===2?(edition?.original?.184:.117):.09)+(cam>=2?0:tilt)
 if(edition?.original&&cam===2){
  a=yaw+orbit
  pitch=clamp((localDriver.rig.gaze+tilt)*(.86+.14*cos(orbit)),-1.385,1.405)
 }
 if(edition?.key==='scania'&&cam!==2&&cam!==3){d+=4.3;up+=2.09;pitch+=.06}
 if(cam===4){
  a=angle+.5*sin(clock*.197)+.12*sin(clock*.39)+orbit
  d=7.3+1.26*sin(clock*.328);up=1.74+.6*sin(clock*.328)+.016*abs(speed)
  pitch=Math.atan2(up-.92,d+1.6)+tilt
 }
 if(vehicle===1||models[vehicle].cab===1){up+=cam===2&&edition?0:cam===2||cam===3?.443:.61;if(cam<2||cam===4)d+=.98}
 if(vehicle===2&&cam===0)d-=.26
 if((vehicle>=4||edition)&&cam<2)d+=.95*(models[vehicle].len-2.34)
 const rigType=extra?Dispatch.state.car:-1
 if(rigType>=16){
  const trailer=rigType===17&&Dispatch.trailer
  if(cam===2||cam===3){
   up=Lands.cabEye(rigType);d=cam===2?1.05-models[vehicle].len:-models[vehicle].len-.14
  }else if(trailer){d+=13;up+=4.65;pitch+=.085}
  else if(rigType!==19){d+=rigType===18?4:2.85;up+=1.53;pitch+=.106}
  else {d+=.8;up+=.4}
 }
 let grade=onUpperRoad()?0:(roadBase(z+1)-roadBase(z-1))*.5,gradeX=extra&&x>1250?(roadBase(z,x+1)-roadBase(z,x-1))*.5:0
 up+=hitTimer*.29*sin(clock*92);pitch-=grade*cos(a)+gradeX*sin(a)+roadFeel*(cam>=2?.56:.135)*(dive+curbPitch+punch*.32)
 let A=sin(a),B=cos(a),C=sin(pitch),D=cos(pitch)
 if(paused&&!$('pausePane').hidden&&stage===0&&cam===0){d*=1.19;up+=.13;if(edition){pitch+=.084;C=sin(pitch);D=cos(pitch)}}
 if(cam<2||cam===4){
  up+=sin(tilt)*d;d*=cos(tilt)
  if(extra&&Dispatch.onIsland)up=max(1.25,up)
  for(let k=.52;k<d;k+=.25)if(collision(x-A*k,z-B*k,.04)){
   if(edition&&paused&&stage===0&&cam===0){up+=1.4;pitch+=.179;C=sin(pitch);D=cos(pitch)}
   else d=max(.1,k-.24)
   break
  }
 }
 f=min(h*.977,w*.86)*(1-.0021*abs(speed))/fovScale
 if(edition&&paused&&!$('pausePane').hidden&&stage===0&&cam===0)f*=w/h<.83?1.58:min(1.82,.69*w/h+.21)
 const liftCab=edition?cabinOffset(edition):vehicle===1||models[vehicle].cab===1?.427:vehicle===2?-.05:0
 E.vehicleFrame(+onUpperRoad(),.882+liftCab,.945+liftCab,edition?.beam??.81)
 let isBraking=!!(pad.hand||keys[' ']||brakePressure>.08||shiftHold>0)
 if(extra&&!endless&&x>1540&&Lands.extension(x,z)){
  E.rewind(dynamicStart)
  E.clearBeams(x,z)
  prepareLighting()
  carShade(climate>=2)
  E.beam(x,z,sin(yaw),cos(yaw),2,+isBraking,+(climate>=2),models[vehicle].len||2.32)
  if(race&&!race.c.park){raceObjects();E.pose(dynamicStart,0,Transit.H,0,0,1)}glassEnd=dynamicStart}
 else{actors(A,B);if(typeof Peninsula!=="undefined"&&x< -1130)Peninsula.motion();coastalLife();marinaScene(A,B);furnish();glassEnd=E.size();particles(frameDt);vegetation(A,B);E.raiseSurface(dynamicStart,0)}
 if(extra){
  Lands.scene(Dispatch.state,null)
  if(Lands.cache)glassEnd=E.size()
  // Keep transient skid marks and fragments outside the cached terrain.
  if(!endless&&x>1540&&Lands.extension(x,z))particles(frameDt,true)
 }
 if(race?.bots.length&&!race.waiting){
  RivalModels.draw(race,A,B,C,D)
  RivalFX.draw(race,A,B,C,D)
 }
 let mode=edition?.original||extra&&Dispatch.state.car>=16?1:cam===3?2:cam===2?0:d<2.85?1:0
 let X=x-A*d,Z=z-B*d
 if(edition?.original&&cam===2){
  const eye=localDriver.rig.eye,delta=localDriver.adjust
  // Rotate the camera in place. The car and the world share the same
  // head position, including the move toward the centre when looking back.
  const look=(1-cos(orbit))*.5,ex=(eye.x+delta.x)*(1-look*look),ez=eye.z+delta.z-.099*look
  X=x+cos(yaw)*ex-sin(yaw)*ez
  Z=z-sin(yaw)*ex-cos(yaw)*ez
  up=eye.y+delta.y+hop+(eye.x+delta.x)*(roll+shock)-(eye.z+delta.z)*(dive+punch)
  // Cap the vertical angle in portrait so the roof cannot fill the upper half.
  f*=localDriver.rig.focal*max(1,.80*h/(.86*w))
 }else if(edition?.original&&cam===3){X=x+1.37*A;Z=z+1.37*B;up=1.46+hop}
 else if(cam===2){X-=B*.39;Z+=A*.39;up+=hop+(rigType>=16?0:edition?liftCab:(vehicle===2?-.045:0)+seatDrop[vehicle]*.61)-.39*(roll+shock);f*=rigType>=16?.81:.598}
 // Keep tire contact on raised sidewalks and grass strips.
 up+=curb+roadBase(Z,X)+clamp(heave-curb,-.075,.075)*roadFeel*(cam===2?.82:.47)
 if(cam===2)up-=.39*curbRoll
 E.incline(1,grade*sin(yaw)-gradeX*cos(yaw)-curbRoll,grade*cos(yaw)+gradeX*sin(yaw)+curbPitch)
 const carModelInfo=models[vehicle],liftAt=wheelRise,axle=carModelInfo.cab===1||vehicle===1
 for(let i=0;i<4;i++)E.tireRoll(i,sin(wheelRoll[i]),cos(wheelRoll[i]))
 E.suspensionPose(liftAt[0]-curb,liftAt[1]-curb,liftAt[2]-curb,liftAt[3]-curb,carModelInfo.hub??((carModelInfo.width||1.04)-.13),carModelInfo.radius??(axle?.414:.363),curbRoll,curbPitch)
 let sunAngle=(islandHour-6)*PI/12
 E.conditionsNow(+!hardware,surfaceFilm,skyShow,skyNext,dayMode?skyBlend:-1,sin(sunAngle),cos(sunAngle),+(speed<-.16),clock%.72<.36?turnSwitch:0)
 E.speedo(round(abs(speed)*2.237));E.elevation(hop+curb+roadBase(z));let turn=.81*Math.tanh(steering*4.8);E.helm(sin(turn),cos(turn))
 setCoat();E.lamps(+headlight());E.atmosphere(renderClimate(),glassShade,cam===2?1:0);E.settings(clock,+(surfaceFilm>.18),superUltra?3:ultra?2:+low,lights(0),lights(1),roll+shock,dive+punch,sin(spin),cos(spin),sin(steering),cos(steering),models[vehicle].wb,models[vehicle].cab??(vehicle>=4?0:vehicle))
 if(!edition?.original)dashUpdate()
 if(!edition?.original||hardware)updateProbe()
 if(hardware){
  ctx.clearRect(0,0,w,h)
  hardware(X,up,Z,A,B,C,D,mode,isBraking)
 }else{
 let sea=nearSea(A,B)?min((superUltra?428:ultra?380:314)/w,320/h):0
 E.planar(round(w*sea),round(h*sea),f*sea,X,up,Z,A,B,C,D,dynamicStart,glassEnd)
 E.localCamera(X-x,Z-z,E.size())
 let p=E.render(w,h,f,X,up,Z,A,B,C,D,x,z,sin(yaw),cos(yaw),paint,...carRanges[vehicle],dynamicStart,mode,isBraking,glassEnd)
 E.localCamera(0,0,-1)
 if(!frame)frame=new ImageData(new Uint8ClampedArray(E.memory.buffer,p,w*h*4),w,h)
 if(surfaceFilm>.015)dampPixels(X,Z)
 ctx.putImageData(frame,0,0)
 }
 if(edition?.original&&cam!==2)renderLocal(X,up-roadBase(z)-curb-hop,Z,a,pitch,grade,gradeX,sunAngle)
 function glow(u,v,r,color){
  if(!(r>0)||!Number.isFinite(r+u+v)||u+r<0||v+r<0||u-r>w||v-r>h)return
  let gr=ctx.createRadialGradient(u,v,0,u,v,r);gr.addColorStop(0,color);gr.addColorStop(1,'rgba(255,100,30,0)');ctx.fillStyle=gr;ctx.fillRect(u-r,v-r,2*r,2*r)
 }
 ctx.globalCompositeOperation='screen'
 if(!hardware&&climate<2&&E.visibleSun()){
  let dx=dayMode?-.187:-.113,dy=dayMode?.964*sin(sunAngle):.165,dz=dayMode?-.964*cos(sunAngle):.9798
  let off=dz*B+dx*A,depth=off*D-dy*C,sx=w/2+f*(dx*B-dz*A)/depth,sy=h/2-f*(dy*D+off*C)/depth
  glow(sx,sy,f*.39,'rgba(255,158,52,.63)');glow(sx,sy,f*.13,'rgba(255,193,108,.78)')
 }
 // Both the tail lamps and camera must be in the same elevation frame.
 const relativeHeight=up-(roadBase(z)+curb+hop)
 if(!edition&&(!extra||Dispatch.state.car<16)&&cam<2&&d>2.85&&cos(a-yaw)>.42)for(let s of [-1,1]){
  let u=.74*s*cos(yaw-a)-2.39*sin(yaw-a),v=d-2.39*cos(yaw-a)-.74*s*sin(yaw-a),q=lampScale(f,v,D,relativeHeight-.76,C)
  glow(w/2+u*q,h/2-((.76-relativeHeight)*D+v*C)*q,q*(isBraking?.56:.28),isBraking?'#ff180780':'#ff14063c')
 }
 ctx.globalCompositeOperation='source-over'
 if(launch>0&&cam<2&&cos(a-yaw)>.8){
  ctx.globalCompositeOperation='screen'
  for(let s of [-1,1]){
   let u=.705*s*cos(yaw-a)-2.378*sin(yaw-a),v=d-2.378*cos(yaw-a)-.705*s*sin(yaw-a),q=lampScale(f,v,D,relativeHeight-.34,C)
   if(q>0)glow(w/2+u*q,h/2-((.34-relativeHeight)*D+v*C)*q,q*.44,'#abdfff77')
  }
  ctx.globalCompositeOperation='source-over'
 }
 if(climate>=5&&!low&&hardware){
  const b=bloom.getContext('2d')
  b.filter='brightness(1.24) contrast(2.1)';b.drawImage(hardware?$('gpu'):canvas,0,0,bloom.width,bloom.height)
  ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=climate===5?.127:.26-.036*cityExposure()
  ctx.filter='blur('+max(4,f*.009)+'px)';ctx.drawImage(bloom,0,0,w,h);ctx.restore()
 }
 if(stormLight>.003&&!interiorZone(x,z)){
  ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=stormLight*(cam===2?.63:1)
  ctx.fillStyle='#dceaff';ctx.fillRect(0,0,w,h);ctx.restore()
 }
 tireMist(X,up,Z,A,B,C,D);if(rain&&rainDetail)showRain(X,up,Z,A,B,C,D)
 if(cam===2){
  if(runningGear.glass)windshieldCrack()
  // Composite the solid dashboard, A-pillars and seats over the weather layer.
  if(edition?.original)renderLocal(X,up-roadBase(z)-curb-hop,Z,a,pitch,grade,gradeX,sunAngle)
 }
 instruments();sound()
}
const bloom=document.createElement('canvas');bloom.width=324;bloom.height=190
const droplets=Array.from({length:2600},()=>[rnd(),rnd(),rnd(),rnd(),rnd()])
function sprite(size,draw){
 let c=document.createElement('canvas');c.width=c.height=size
 draw(c.getContext('2d'),size)
 return c
}
const dustPuff=sprite(96,b=>{
 let g=b.createRadialGradient(48,48,1,48,48,47)
 g.addColorStop(0,'#e4bd81af');g.addColorStop(.42,'#eddac863');g.addColorStop(1,'#f9e1bf00')
 b.fillStyle=g;b.fillRect(0,0,96,96)
})
const mistPuff=sprite(96,b=>{
 let g=b.createRadialGradient(48,48,1,48,48,47)
 g.addColorStop(0,'#e0e6ec70');g.addColorStop(.5,'#e6ecf835');g.addColorStop(1,'#f5faff00')
 b.fillStyle=g;b.fillRect(0,0,96,96)
})

// The rain layer reuses the material and depth data from the last CPU view.
let filmReady=false
function dampPixels(X,Z){
 if(interiorZone(X,Z)||low)return
 if(!filmReady){
  new Uint8Array(E.memory.buffer,E.drainage(),filmTile.length).set(filmTile)
  filmReady=true
 }
 const hasTracks=wakeSamples.length>1
 if(hasTracks){
  buildWake()
  new Uint8Array(E.memory.buffer,E.trackFilm(),wakePixels.length).set(wakePixels)
 }
 E.dampRoad(paving|256,+hasTracks,surfaceFilm,+(climate===4))
}
// Wheel spray follows each wheel's contact patch, even when the camera
// orbits the car. The droplets trail along the velocity before dispersing.
function tireMist(X,Y,Z,A,B,C,D){
 let ford=z< -2926||typeof shallows!=="undefined"&&shallows(x,z),wet=ford||surfaceFilm>.1&&!interiorZone(x,z)
 const dirt=typeof Aurelia!=='undefined'&&!endless&&x>Transit.U+6090&&Aurelia.onRoad(x,z)===2
 let dust=roughTires&&!wet&&climate<6&&(dirt||z< -2852&&z> -2910)
 if(!wet&&!dust&&drift<.05&&!launch)return
 ctx.save()
 function emit(cx,cz,heading,velocity,slipSpeed,axle,halfWidth,player){
  let a=abs(velocity)
  if(a<4)return
  let h0=!endless&&cx>1250?Lands.height(cx,cz):E.ground(cz),dir=velocity<0?-1:1,U=sin(heading),V=cos(heading)
  let film=wet?filmAt(cx,cz):0
  let strength=clamp((ford&&player?1:wet?surfaceFilm*((climate===4?.55:.31)+film*.39):0)+(player?drift*.64+(launch?.9:0)+(dust?.47:0):0),0,1)*min(1,(a-4)/19)
  if(!strength)return
  let count=player?(low?24:56):low?6:14
  for(let i=0;i<count;i++){
   let [ra,rb,rc,rd]=droplets[i+82],s=i%2?1:-1,t=(clock*(1.62+ra*.89)+rc)%1
   let linger=t*.46,trail=min(13,a*.22)*t*(.35+.64*rb)
   let side=s*(halfWidth+t*(.48+.94*ra))-slipSpeed*linger*.52
   let back=dir*(axle+trail)
   let dx=cx-X+side*V-back*U,dz=cz-Z-side*U-back*V
   let dy=h0-Y+.083+t*(wet?.17+.64*rd:.75+rd)
   let d=A*dx+B*dz,q=D*d-C*dy
   if(q<.85||q>46)continue
   let k=f/q,u=w*.5+k*(dx*B-dz*A),v=h*.5-k*(D*dy+C*d)
   if(u<0||u>w||v<0||v>h)continue
   let r=min(f*.16,k*(.076+(.6+rb*.52)*t))
   ctx.globalAlpha=strength*(player?.29:.49)*(1-t)**1.6*min(1,(q-.85)/1.55)
   ctx.drawImage(dust?dustPuff:mistPuff,u-r,v-r*.63,r*2,r*1.26)
  }
 }
 if(cam<2)emit(x,z,yaw,speed,lat,models[vehicle].wb*.5,models[vehicle].width*.86||.86,true)
 if(wet&&traffic){
  for(let b of localTraffic){
   let s=(b.x-X)*A+(b.z-Z)*B
   if(s<5||s>31||abs((b.x-X)*B-(b.z-Z)*A)>s*.55*w/f)continue
   if(abs((b.x-x)*B-(b.z-z)*A)<1.5&&cam<2&&s<11)continue
   emit(b.x+b.ox,b.z+b.oz,b.a+b.oa,b.v,0,1.44,.86,false)
  }
 }
 ctx.restore()
}
// Precipitation lives in a repeating volume in metres, independent of frame
// rate. Project both endpoints with the camera, including lateral velocity.
function drawShower(X,Y,Z,A,B,C,D){
 const storm=climate===4,night=climate===7,roadY=E.ground(Z)
 const near=cam===2?1.24:cam===3?1.86:1.75
 const ux=sin(yaw)*speed+cos(yaw)*lat,uz=cos(yaw)*speed-sin(yaw)*lat
 const windX=(storm?3.7:1.05)*clock+.62*sin(clock*.81),windZ=.52*clock+.37*sin(clock*.47)
 const vx=(storm?3.7:1.05)+.502*cos(clock*.81)-ux,vz=.52+.174*cos(clock*.47)-uz
 const across=vx*B-vz*A,forward=vx*A+vz*B
 const area=clamp(w*h/1200000,.66,1.44)
 const amount=min(droplets.length,floor((.27+.73*downpour)*(low?1140:storm?2480:2020)*area*rainDetail))
 if(hardware&&!low&&webRain){
  if(!rainStarted)prepareShower()
  if(rainBackend){
   try{rainBackend(X,Y,Z,A,B,C,D,windX,windZ,vx,vz,amount);return}
   catch{rainBackend=null;rainStatus='Canvas'}
  }
 }
 const cameraHeight=Y-roadY
 const carDepth=(x-X)*A+(z-Z)*B,carRight=(x-X)*B-(z-Z)*A
 const rel=cos(yaw)*B+sin(yaw)*A,turn=sin(yaw)*B-cos(yaw)*A
 const len=models[vehicle].len||2.32,width=models[vehicle].width||1.03
 let roof=vehicle===1||models[vehicle].cab===1?1.96:1.39
 let wrap=(u,n)=>u-n*floor(u/n)
 ctx.lineCap='round'
 for(let k=0;k<5;k++){
  ctx.beginPath()
  ctx.strokeStyle=night?'#c4daf3':'#e0edfa'
  ctx.globalAlpha=(storm?1.23:1)*[.077,.102,.127,.158,.185][k]
  ctx.lineWidth=clamp((.55+k*.112)*sqrt(h/900),.58,1.35)
  for(let i=k;i<amount;i+=5){
   let [a,b,c,e,j]=droplets[i]
   let fall=5.3+2.6*e+k*.41
   let dx=wrap(32*a+windX-X+16,32)-16,dz=wrap(32*b+windZ-Z+16,32)-16
   let depth=dx*A+dz*B,side=dx*B-dz*A
   if(depth<near||abs(side)>depth*w/f*.68)continue
   let height=wrap(10*c-clock*fall,10)-cameraHeight
   let q=depth*D-height*C
   if(q<near)continue
   let px=side*f/q,py=-(height*D+depth*C)*f/q
   if(abs(px)>w*.5||abs(py)>h*.5)continue
   // Respect the body silhouette in rear, overhead and orbit views.
   if((cam<2||cam===4)&&carDepth>2.3){
    let t=clamp(carDepth/depth,0,1),u=side*t-carRight,v=depth*t-carDepth
    let lateral=abs(u*rel-v*turn),along=abs(u*turn+v*rel)
    if(lateral<width*1.12&&along<len&&cameraHeight+height*t<roof-.45*(along/len)**2)continue
   }
   let sx=px+w*.5,sy=py+h*.5
   if(!hardware){
    let m=E.materialAt(floor(sx),floor(sy))
    if(m>=0&&(m&4096||m&8192||m&65536))continue
   }
   let expo=(.005+.004*j)/(1+.014*abs(speed))
   let dq=forward*D+fall*C
   let rx=(across*f-px*dq)*expo/q,ry=((fall*D-forward*C)*f-py*dq)*expo/q
   let l=rx*rx+ry*ry
   if(l<.54)continue
   let cap=(storm?.013:.009)*h
   if(l>cap*cap){let scale=cap/sqrt(l);rx*=scale;ry*=scale}
   ctx.moveTo(sx,sy);ctx.lineTo(sx+rx,sy+ry)
  }
  ctx.stroke()
 }
}
// Project windscreen coordinates from the same pivots for water and rubber.
const beads=Array.from({length:8},(_,j)=>sprite(48,b=>{
 b.translate(24,24);b.rotate(.19*(j-3))
 b.scale(.81+j*.018,1)
 let g=b.createRadialGradient(1,3,2,0,0,22)
 g.addColorStop(0,'rgba(165,190,205,.04)');g.addColorStop(.72,'rgba(65,87,99,.13)')
 g.addColorStop(.92,'rgba(15,28,34,.44)');g.addColorStop(1,'rgba(88,133,158,0)')
 b.fillStyle=g;b.beginPath();b.arc(0,0,22,0,tau);b.fill()
 for(let [r,a,e,w,c] of [[16,.88,2.11,3,'#ddf1ff75'],[17,3.71,4.85,2,'#ffffffcd'],[12,3.93,4.29,3,'#fbffffce']]){
  b.strokeStyle=c;b.lineWidth=w;b.lineCap='round';b.beginPath();b.arc(0,0,r,a,e);b.stroke()
 }
}))
const paneSample=document.createElement('canvas')
paneSample.width=448;paneSample.height=256
const paneCtx=paneSample.getContext('2d')
// Project a point on the glass into the driver's moving view. The original
// cockpit rotates independently of the car. Keep all glass effects on one
// plane and reject it altogether when the driver is looking out the back.
function windshield(){
 const designer=typeof edition!=='undefined'&&edition?.original
 const turn=designer?orbit:0,nod=designer?tilt:0
 const a=sin(turn),b=cos(turn),c=sin(nod),d=cos(nod)
 if(b<.095||d<.4)return null
 const seat=designer?localDriver.adjust:null
 const dx=seat?.x||0,dy=seat?.y||0,dz=1+(seat?.z||0)
 const top=-.434,base=(vehicle===1||models[vehicle].cab===1)?.161:.139
 function project(u,v,out=[]){
  const side=u-dx,down=v+dy,z=side*a+dz*b,depth=max(.09,z*d+down*c)
  out[0]=w*.5+f*(side*b-dz*a)/depth
  out[1]=h*.5+f*(down*d-z*c)/depth
  return out
 }
 // Slightly tapered windshield and the cutout for the mirror.
 ctx.beginPath()
 ctx.moveTo(...project(-.60,top+.104))
 ctx.quadraticCurveTo(...project(.18,top-.029),...project(1.25,top+.06))
 ctx.lineTo(...project(1.24,base-.03))
 ctx.quadraticCurveTo(...project(.44,base+.037),...project(-.39,base-.019))
 ctx.closePath();ctx.clip()
 ctx.beginPath();ctx.rect(0,0,w,h)
 ctx.moveTo(...project(.285,-.524))
 for(const uv of [[.996,-.524],[.996,-.32],[.285,-.32]])ctx.lineTo(...project(...uv))
 ctx.closePath();ctx.clip('evenodd')
 return {project,base,top}
}
function windshieldCrack(){
 ctx.save()
 const pane=windshield()
 if(pane)crackedGlass(pane.project)
 ctx.restore()
}
function glassRain(base,top,storm,project=(x,y,out=[])=>{out[0]=w*.5+f*x;out[1]=h*.5+f*y;return out}){
 let cadence=wiperRate(),cycle=bladePhase
 let phase=cycle%tau,sweep=1.706,park=.026
 let blade=park+sweep*(1-cos(phase))*.5,hinge=base-.007
 let pivot=[-.264,.277],point=[],outer=.532,inner=.104
 const refraction=!low&&!(typeof mobileDisplay!=='undefined'&&mobileDisplay)
 if(refraction)paneCtx.drawImage(hardware?$('gpu'):canvas,0,0,448,256)
 for(let i=0,count=min(2550,(low?700:storm?1690:1270)*rainDetail*(.24+.76*downpour));i<count;i++){
  let [a,b,c,d,e]=droplets[i],life=.88+2.22*e,t=clock/life+d,age=t%1
  let px=(a+floor(t)*.618)%1*1.94-.68,py=top+((b+.457*floor(t))%1)*(base-top)
  let mass=c**4,travel=mass*max(0,age-.29)**2
  py+=travel*(.54-.021*abs(speed));px+=travel*(.027*sin(64*py+e*21)-omega*.036)
  if(py>=base||py<=top)continue
  let dry=Infinity
  for(let p of pivot){
   let x=px-p,y=hinge-py,r=x*x+y*y
   if(r<inner*inner||r>outer*outer)continue
   let a=Math.atan2(y,x)-park
   if(a<0||a>sweep)continue
   let cross=Math.acos(1-2*a/sweep)
   dry=min(dry,(phase+tau-cross)%tau,(phase+cross)%tau)
  }
  if(age*life*cadence>dry)continue
  let r=clamp(f*(.00165+.0044*mass)*(.81+age*.44),.84,4.4)
  const [X,Y]=project(px,py,point)
  if(X< -6||X>w+6||Y< -6||Y>h+6)continue
  ctx.globalAlpha=.82*min(1,age*21,(1-age)*12)
  if(r>1.3&&refraction){
   // Each large bead samples a small displaced patch of the actual street.
   ctx.save();ctx.beginPath();ctx.ellipse(X,Y,.83*r,r,0,0,tau);ctx.clip()
   ctx.translate(X,Y);ctx.scale(-1,-1)
   ctx.drawImage(paneSample,448*X/w-3,256*Y/h-3,6,6,-r,-r,2*r,2*r)
   ctx.restore()
  }
  ctx.drawImage(beads[i%8],X-r,Y-r,2*r,2*r*(1+.18*travel))
 }
 ctx.globalAlpha=1
 if(!cadence)return
 const dx=cos(blade),dy=sin(blade)
 ctx.lineCap='round';ctx.lineJoin='round'
 for(const p of pivot){
  const joint=(length,offset=0)=>project(p+length*dx+offset*dy,hinge-length*dy+offset*dx)
  const stroke=(ink,width,...joints)=>{
   ctx.beginPath();ctx.strokeStyle=ink;ctx.lineWidth=max(.65,width*f)
   ctx.moveTo(...joints[0])
   for(let j=1;j<joints.length;j++)ctx.lineTo(...joints[j])
   ctx.stroke()
  }
  stroke('#121a21',.012,joint(0),joint(.21,.009),joint(.319))
  stroke('#50606b',.002,joint(.009,-.003),joint(.21,.006),joint(.319,-.002))
  stroke('#10151a',.008,joint(inner),joint(outer))
  stroke('#6c7881',.0015,joint(inner,-.002),joint(outer,-.002))
  stroke('#22272b',.016,joint(.293),joint(.341))
 }
}
function wiperRate(){
 return wiperSetting===3?0:wiperSetting===2?7.26:wiperSetting===1?3.53:climate===4?6.56:4.48
}
function showRain(X,Y,Z,A,B,C,D){
 if(interiorZone(x,z))return
 ctx.save()
 const cabin=cam===2&&!(typeof Dispatch!=='undefined'&&Dispatch.plane)
 if(cabin){
  const pane=windshield()
  if(pane){
   drawShower(X,Y,Z,A,B,C,D)
   glassRain(pane.base,pane.top,climate===4,pane.project)
  }
 }else drawShower(X,Y,Z,A,B,C,D)
 ctx.restore()
}
let lastPaint=0,rateTime=0,rateFrames=0,accumulator=0,trafficStep=0
const tickLength=1/120
// An interrupted GPU upload can kill a mobile tab without a JS error.
// Leave the existing Safe Mode marker armed until the new scene has
// survived several frames. Clean exits and backgrounding disarm it.
let loadingFrames=0,openingCar=null
function guardLoad(){
 if(!mobileDisplay||!hardware)return
 loadingFrames=6
 try{sessionStorage.setItem(bootKey,'pending')}catch{}
}
function clearLoadGuard(){
 if(!loadingFrames)return
 loadingFrames=0
 try{sessionStorage.removeItem(bootKey)}catch{}
}
function tick(t){
 try{driveFrame(t)}catch(err){
  console.error(err)
  if(hardware){
   Dispatch.persist();releaseGPU();chooseQuality("safeMode",false);dirty=true
   requestAnimationFrame(tick);return
  }
  $('load').hidden=false;$('phase').textContent='Display error • '+err.message
  $('safeStart').hidden=false;$('safeStart').disabled=false;$('safeStart').textContent='Restart in safe mode'
  $('safeStart').onclick=()=>{const url=new URL(location.href);url.searchParams.set('safe','1');location.replace(url.href)}
 }
}
function driveFrame(t){
 if(document.hidden){
  last=t;accumulator=0;requestAnimationFrame(tick);return
 }
 // The full-screen start menu has its own image. Leave the 3D buffers
 // untouched until entering the world, including while importing a career.
 if(!lastPaint&&!Dispatch.started){
  if(!$('load').hidden){
   $('load').hidden=true
   try{sessionStorage.removeItem(bootKey)}catch{}
  }
  last=t;requestAnimationFrame(tick);return
 }
 if(openingCar){
  if(!edition&&openingCar.model.pending&&t<openingCar.until){
   $('load').hidden=false;$('phase').textContent='LOADING '+openingCar.model.name.toUpperCase()
   last=t;accumulator=0;requestAnimationFrame(tick);return
  }
  // Offline, failed or slow downloads can still enter with the local model.
  finishOpeningCar()
 }
 if(!lastPaint&&hardware&&!loadingFrames)try{sessionStorage.setItem(bootKey,'pending')}catch{}
 if(Dispatch.plane)Dispatch.poll()
 else if(!Dispatch.page)controller()
 if(demo&&!dirty)sound()
 // Let the atlas own painting and the frame budget while driving is paused.
 if(!$('gpsPane').hidden){last=t;requestAnimationFrame(tick);return}
 let dt=clamp((t-last)*.001,0,.195);last=t
 Dispatch.tick(dt)
 if(!paused&&dt>0&&!document.hidden&&lastPaint){
  if(hardware&&warmup>0)warmup--
  else {budgetFrames++;budgetTime+=dt;budgetPeak=max(budgetPeak,dt)}
  // Only Auto may change detail tiers. Never persist a frame-time decision.
  // Ignore single long frames caused by a tab switch or shader warm-up.
  const thirty=automatic&&tune.fps===30
  const avg=thirty?(budgetTime-budgetPeak)/max(1,budgetFrames-1):budgetTime/max(1,budgetFrames)
  const stalled=hardware&&budgetFrames>=5&&avg>(thirty?.064:.045)
  if(stalled||budgetTime>.88&&budgetFrames>=5){
   if(automatic&&hardware){
    const before=tune.tier,extra=tune.extra
    tuneWindow(tune,avg*1000,gpuFrameMs)
    if(before!==tune.tier||extra!==tune.extra||autoRatio!==tune.scale){applyTune();warmup=2;gpuFrameMs=0}
   }
   budgetFrames=budgetTime=budgetPeak=0
  }
 }
 let motion=!paused&&(typeof Dispatch!=='undefined'&&!!Dispatch.plane||!!drag||speed||pad.acc||pad.dec||keys.w||keys.s||abs(angle-yaw)>.0001||abs(steer)>.001)
 if(!paused){
  if(!lastPaint)dt=0
  runWeather(dt)
  let exposureTarget=interiorZone(x,z)?1.34:climate>=6?1.086:climate===4?1.04:.991
  exposureLevel=smooth(exposureLevel,exposureTarget,exposureTarget>exposureLevel?1.8:3.66,dt)
  accumulator+=dt
  if(rain&&rainDetail&&!interiorZone(x,z))bladePhase=(bladePhase+dt*wiperRate())%tau
  else bladePhase=0
  let n=floor(accumulator/tickLength)
  accumulator-=n*tickLength
  if(n)presses.clear()
  for(let i=0;i<n;i++){
   if(taps.size)for(let k of taps.keys())keys[k]=true
   clock+=tickLength
   if(Dispatch.plane){Dispatch.simulate(tickLength);if(paused)break;continue}
   if(x<1700||endless){
    if(trafficStep===0)animateTraffic(4*tickLength,tickLength)
    else substepTraffic(tickLength)
   }
   trafficStep=(trafficStep+1)%4
   if(race){advanceRace(race,tickLength);if(race.finished){closeRace(true);if(paused)break}}
   if(!race||race.time>=0){step(tickLength);Dispatch.roadStep(tickLength)}
   if(taps.size)for(let [k,time] of taps){
    keys[k]=false
    if(time<=tickLength)taps.delete(k);else taps.set(k,time-tickLength)
   }
  }
 }
 if(!paused)refreshTrail()
 if(motion||dirty||!paused&&t-lastPaint>(ultra?0:hardware?12:low?38:14)){
  if(!paused&&!$('fps').hidden){
   if(!rateTime||t-rateTime>2600){rateTime=t;rateFrames=0}
   rateFrames++
   if(t-rateTime>680){
    const profile=automatic?'Auto '+tune.fps+' · '+(tune.extra?6:tune.tier+1):presetName[preset]
    $('fps').textContent=round(1000*rateFrames/(t-rateTime))+' FPS · '+((t-rateTime)/rateFrames).toFixed(1)+' ms · '+w+' × '+h+' · '+(hardware?'WebGL 2':'CPU')+(hardware?' · '+profile+' · v34.2':'')+(hardware&&gpuFrameMs>0&&innerWidth>755?' · GPU '+gpuFrameMs.toFixed(1)+' ms':'')+(rain?' · '+(webRain&&!low&&hardware?rainStatus:'Canvas')+' rain':'')
    rateTime=t;rateFrames=0
   }
  }
  if(abs(speed)>1)$('hint').style.opacity=0
  frameDt=paused?0:dt;draw()
  if(!lastPaint){
   $('load').hidden=true
   if(!loadingFrames)try{sessionStorage.removeItem(bootKey)}catch{}
  }
  dirty=false;lastPaint=t
 }
 if(loadingFrames&&(!Dispatch.plane||AirModels.detail(Dispatch.plane.id)!=='loading')){
  if(loadingFrames===1)clearLoadGuard()
  else loadingFrames--
 }
 requestAnimationFrame(tick)
}
await loadStage('DRAWING FIRST VIEW',99)
if(typeof Peninsula!=="undefined")Peninsula.bind()
Dispatch.init()
document.fonts?.ready.then(()=>{dirty=true});requestAnimationFrame(tick)

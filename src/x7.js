const designerBases=models.map(m=>({...m}))
// Designer collection. Base indices select physics and audio buses only.
// Dimensions and wheelbase come from the four (or six) real wheel hubs.
const designerList=[
 ['x7','BMW','X7 M60i',1,2570,390,69.4,.40,['Twin-turbo V8',8,650,6800,342,.63,.73,1,.39]],
 ['tesla','Tesla','Roadster',3,1950,1060,112,.42,['Cold-gas EV',0,76,11.8,2.55,.71,.22]],
 ['lucid','Lucid','Air Sapphire',7,2420,920,92,.38,['Tri-motor EV',0,49,8.6,1.85,.37,.305]],
 ['u9','Yangwang','U9',12,2475,960,86,.5,['Quad-motor EV',0,91,13.1,2.98,.65,.47]],
 ['jesko','Koenigsegg','Jesko Absolut',14,1390,1195,143,0,['Flat-plane V8',8,1110,8500,761,.99,.11,1.37,.87]],
 ['p1','McLaren','P1',8,1490,674,97,0,['V8 hybrid',8,978,8500,648,.83,.29,1.19,.73]],
 ['cent','Lamborghini','Centenario',13,1595,566,97.3,.26,['Naturally aspirated V12',12,965,8600,749,.94,.18,0,.89]],
 ['chiron','Bugatti','Chiron',13,1995,1103,116.6,.37,['Quad-turbo W16',16,825,6900,547,.91,.54,1.46,.64]],
 ['rtr','Ford','Mustang RTR Spec 3',6,1770,529,82,0,['Supercharged V8',8,793,7480,413,.87,.98,.91,.85]],
 ['audi','Audi','Nuvolari',10,1890,441,69.5,.46,['Biturbo V10',10,808,7310,535,.72,.34,.85,.38]],
 ['may','Mercedes-Maybach','S-Class',10,2360,463,69.4,.4,['Biturbo V12',12,607,5800,293,.38,.39,.57,.07]],
 ['ghost','Rolls-Royce','Ghost',10,2550,420,69.4,.43,['Twin-turbo V12',12,567,6100,225,.21,.24,.43,.03]],
 ['lin','Lincoln','Navigator',1,2715,328,55,.45,['Twin-turbo V6',6,623,6150,282,.41,.74,.67,.08]],
 ['urus','Lamborghini','Urus Performante',1,2150,490,85,.4,['Twin-turbo V8',8,852,7100,488,.79,.61,1.16,.79]],
 ['raptor','Ford','F-150 Raptor',4,2620,336,51,.43,['EcoBoost V6',6,712,6250,358,.71,.84,1.04,.46]],
 ['scania','Scania','Touring',4,16120,368,31,.0,['Coach diesel I6',6,548,2180,139,.33,.72,1.34,.0]]
].map(([key,make,name,base,mass,kw,limit,awd,sound])=>({key,make,name,base,mass,kw,limit,awd,sound}))
// Eye offset in metres, downward gaze in radians and focal multiplier.
// Each export supplies the driving position relative to the steering column.
// Adjust the rig only on first load. The seat controls stay relative to it.
function calibrateCockpit(rig){
 const [dy,dz,angle=.134,focal=.76]=({
  u9:[.011,-.003,.106,.806],cent:[-.065,-.129,.115,.872],
  jesko:[-.058,-.103,.125,.837],chiron:[-.034,-.055],
  rtr:[-.032,-.081],lin:[-.063,-.084],lucid:[-.026,-.049],
  urus:[-.024,-.056],raptor:[-.028,-.045],p1:[-.035,-.05],
  tesla:[0,0,.158],audi:[0,0,.158],scania:[-.126,-.016,.165,.678],
  x7:[0,0,.144,.738],ghost:[0,0,.151,.73]
 })[rig.key]||[0,0]
 rig.eye.y+=dy;rig.eye.z+=dz
 rig.gaze=angle;rig.focal=focal
 // The Nuvolari's rear tread sits 4.5 mm above the model datum.
 // Use the actual diameter of each tire and keep the brake calipers on
 // the steering knuckle. Only the disc, tread, spokes and rim spin.
 if(rig.key==='audi'&&rig.wheels)for(const w of rig.wheels){
  for(const part of [...w.roll.children]){
   if(part.material.name==='metal_red')w.yaw.add(part)
   if(part.material.name==='tire'){
    const g=part.geometry
    g.computeBoundingBox()
    w.radius=(g.boundingBox.max.y-g.boundingBox.min.y)/2
   }
  }
 }
}
const localDriver={rig:null,renderer:null,car:null,adjust:{x:0,y:0,z:0},idle:null,request:0}
const seatFields=['seatX','seatY','seatZ']
const originalStatus=$('originalStatus')
function releaseCabin(){
 clearTimeout(localDriver.idle)
 localDriver.renderer?.dispose()
 Object.assign(localDriver,{rig:null,renderer:null,car:null})
}
function localSelection(){
 const active=!!edition?.original
 clearTimeout(localDriver.idle)
 if(!active&&localDriver.renderer){
  localDriver.idle=setTimeout(()=>{
   if(edition?.original||!localDriver.renderer)return
   releaseCabin()
  },typeof mobileDisplay!=='undefined'&&mobileDisplay?350:20000)
 }
 document.body.classList.toggle('localModel',active)
 $('originalTools').hidden=!active
 $('originalOpen').hidden=!active
 $('designTitle').textContent=active?edition.name:'Designer'
 originalStatus.textContent=active?(edition.coldGas?'Hold accelerate from rest for gas launch. Recharge by coasting.':'Drag in driver view to look around. Hold Q to look back.'):'Free Roam · Choose a model to preview it.'
 $('mph').textContent=active||!km?'MPH':'KM/H'
 for(const b of $('designerCars').children)b.setAttribute('aria-pressed',String(active&&edition.key===b.dataset.model))
 if(!active)cabButtons(false)
}
function cabButtons(show){
 $('cabControls').hidden=!show
}
function adjustSeat(preview=true){
 const v=localDriver.adjust
 v.x=+$('seatX').value*.01;v.y=+$('seatY').value*.01;v.z=+$('seatZ').value*.01
 if(preview&&edition?.original){selectAngle(3);selectView(2);dirty=true}
}
for(const field of seatFields)$(field).oninput=()=>adjustSeat()
$('seatReset').onclick=()=>{for(const field of seatFields)$(field).value=0;adjustSeat()}
function allowLocal(){
 const state=Dispatch.state
 if(!state?.free||Dispatch.plane||state.job||state.rental||race){
  originalStatus.textContent='Open Free Roam and finish any active trip, race or rental first.'
  return false
 }
 return true
}
function driveLocal(cabin){
 if(!edition?.original||!allowLocal())return
 selectView(cabin?2:0);selectAngle(cabin?3:4)
 pause(false);dirty=true
 flash(cabin?'Drag to look around · Q to look back':edition.name+'  ·  C for driver view')
}
$('originalDrive').onclick=()=>driveLocal(false)
$('originalOpen').onclick=()=>driveLocal(true)
$('faceRear').onclick=()=>{orbit=Math.cos(orbit)<-.95?0:PI;tilt=0;dirty=true}
$('faceFront').onclick=()=>{orbit=tilt=0;dirty=true}
function originalCar(rig,m){
 const wheels=rig.wheels,bus=m.key==='scania',coldGas=m.key==='tesla'
 const wb=(wheels[2].center.z+wheels[3].center.z-wheels[0].center.z-wheels[1].center.z)*.5
 const radius=wheels.reduce((r,w)=>r+w.radius,0)/wheels.length
 const hub=(wheels[1].center.x-wheels[0].center.x)/2
 const baseSpec=designerBases[m.base]
 const tall=m.base===1||m.base===4
 const car={original:true,key:m.key,base:m.base,id:'designer-'+m.key,name:m.make+' '+m.name,make:m.make,group:'Designer',info:m.sound[0]+(m.awd?' · AWD':' · RWD'),beam:hub,coldGas,
  sound:m.sound,spec:{...baseSpec,wb,radius,...(m.key==='audi'?{wheelRadii:wheels.map(w=>w.radius)}:null),hub,len:rig.length*.5,width:bus?1.23:hub+.15,mass:m.mass,power:m.kw*1000,limit:m.limit,
   drive:bus?46800:coldGas?27600:clamp(m.kw*22+7130,9800,m.mass*14),awd:m.awd,ev:!m.sound[1],coldGas,
   mu:bus?.84:m.key==='urus'?1.13:m.key==='lucid'?1.19:baseSpec.mu,
   height:bus?1.04:tall?Math.min(.85,rig.height*.385):Math.max(.34,rig.height*.32),
   ...(bus?{front:.39,rate:15,lock:.65,drag:2.74}:null)},bounds:{roof:rig.height}}
 return typeof fitPerformance==='function'?fitPerformance(car):car
}
function paintDesigner(color,matte,save=true){
 const rig=localDriver.rig
 if(!rig)return
 window.OriginalDriver.paint(rig,color,matte)
 localDriver.color=color;localDriver.matte=matte
 $('designMatte').setAttribute('aria-pressed',String(matte))
 $('designSatin').setAttribute('aria-pressed',String(!matte))
 for(const b of $('designSwatches').children)b.setAttribute('aria-pressed',String(color===b.dataset.shade))
 if(save)try{localStorage.setItem('sundrive.finish.'+rig.key,JSON.stringify([color,matte]))}catch{}
 dirty=true
}
const designerPaint={x7:2,tesla:4,lucid:1,u9:3,jesko:2,p1:3,cent:0,chiron:1,rtr:4,audi:3,may:0,ghost:2,lin:1,urus:0,raptor:3,scania:2}
for(const [name,shade] of Object.entries(roadPaints)){
 const b=document.createElement('button'),val=rgbLabel(shade)
 b.title=name;b.setAttribute('aria-label',name);b.dataset.shade=val;b.style.setProperty('--shade',val)
 b.onclick=()=>paintDesigner(val,localDriver.matte)
 $('designSwatches').append(b)
}
$('designSatin').onclick=()=>paintDesigner(localDriver.color,false)
$('designMatte').onclick=()=>paintDesigner(localDriver.color,true)
for(const [i,m] of designerList.entries()){
 const b=document.createElement('button')
 b.dataset.model=m.key
 b.setAttribute('aria-label',m.make+' '+m.name)
 b.innerHTML='<span class="designImage"></span><small>'+m.make+'</small><b>'+m.name+'</b>'
 b.style.setProperty('--col',i%4*100/3+'%');b.style.setProperty('--row',Math.floor(i/4)*100/3+'%')
 b.onclick=()=>loadCabin(m,b)
 $('designerCars').append(b)
}
const cabinBytes=/*sdc-data*/{}
const cabinScript=/*sdc-driver*/''
let cabinImport=null
function importCabinRenderer(){
 if(cabinImport)return cabinImport
 cabinImport=new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  tag.src=cabinScript?'data:text/javascript;base64,'+cabinScript:'coach/driver.js?v=34.1'
  tag.onload=()=>resolve(window.OriginalDriver)
  tag.onerror=()=>{cabinImport=null;reject(Error('Cannot load the cabin renderer. Please reconnect.'))}
  document.head.appendChild(tag)
 })
 return cabinImport
}
async function cabinData(key,signal){
 if(cabinBytes[key]){
  return Uint8Array.from(atob(cabinBytes[key]),c=>c.charCodeAt(0))
 }
 const r=await fetch('coach/'+key+'.sdc'+(key==='audi'?'?v=32':''),{signal})
 if(!r.ok)throw Error('Model unavailable. Check your connection and try again.')
 return new Uint8Array(await r.arrayBuffer())
}
// Rapid taps should cancel superseded requests. Serialized decoding on
// phones keeps two uncompressed Designer models from competing for memory.
let cabinFetch=null,cabinQueue=Promise.resolve()
async function loadCabin(m,b){
 if(!allowLocal())return
 if(mobileDisplay){abortEdition();guardLoad()}
 cabinFetch?.abort()
 const controller=cabinFetch=new AbortController()
 const generation=++localDriver.request,request=++editionRequest
 const live=()=>request===editionRequest&&generation===localDriver.request&&paused&&!$('pausePane').hidden
 originalStatus.textContent='Loading '+m.make+' '+m.name+'…'
 $('editionStatus').textContent=originalStatus.textContent
 b.setAttribute('aria-busy','true')
 let rig,api
 try{
  if(localDriver.car?.key!==m.key){
   const load=async()=>{
    if(!live())return
    const data=await Promise.all([importCabinRenderer(),cabinData(m.key,controller.signal)])
    if(!live())return
    api=data[0];rig=await api.load(data[1],mobileDisplay?controller.signal:undefined)
   }
   if(typeof mobileDisplay!=='undefined'&&mobileDisplay){
    const task=cabinQueue.then(load)
    cabinQueue=task.catch(()=>{})
    await task
   }else await load()
   if(!live()||!rig)return
   calibrateCockpit(rig)
   if(!live()||!allowLocal())return
   if(!localDriver.renderer){
    try{localDriver.renderer=api.create()}catch{throw Error('Designer cars need WebGL 2 and graphics acceleration.')}
   }
  }
  const car=rig?originalCar(rig,m):localDriver.car
  if(!Dispatch.choose(car.base,false,car))throw Error('Complete your trip before changing cars.')
  if(rig){
   localDriver.renderer.set(rig)
   localDriver.rig=rig;localDriver.car=car;rig=null
   for(const field of seatFields)$(field).value=0
   adjustSeat(false)
   let finish
   try{finish=JSON.parse(localStorage.getItem('sundrive.finish.'+m.key))}catch{}
   const shade=/^#[0-9a-f]{6}$/i.test(finish?.[0])?legalShade(parseInt(finish[0].slice(1),16)):bodyPalette[designerPaint[m.key]]
   paintDesigner(rgbLabel(shade),!!finish?.[1],false)
  }
  localSelection();selectView(0);selectAngle(4)
  garageAngle=2.44;garageTilt=.084
  $('pages').scrollTop=0;dirty=true
  Dispatch.persist()
 }catch(error){
  if(generation===localDriver.request&&!controller.signal.aborted){
   originalStatus.textContent=$('editionStatus').textContent=error.message||'Could not open this model.'
  }
 }finally{
  if(cabinFetch===controller)cabinFetch=null
  if(rig)api?.release(rig.root)
  if(generation===localDriver.request||b!==localDriver.pending)b.removeAttribute('aria-busy')
 }
}
function renderLocal(X,Y,Z,a,pitch,grade,gradeX,sunAngle){
 const gearState=runningGear
 try{
  localDriver.renderer.render(ctx,{w,h,f,dx:X-x,dy:Y,dz:Z-z,a,pitch,cam,yaw,grade,gradeX,
    dive:dive+punch,roll:roll+shock,steering,wheelRise,wheelRoll,dents,tires:tireState,curb,curbPitch,curbRoll,
    flip:gearState.flip,flipHeight:gearState.flip?abs(sin(gearState.flip))*gearState.foot+max(0,-gearState.roof*cos(gearState.flip)):0,
    adjust:localDriver.adjust,mph:round(abs(speed)*2.237),gear:speed<-.1?'R':abs(speed)<.1?'N':'D',pressure,launch:launch>0,wb:models[vehicle].wb,night:climate>=6,hazy:climate>=2&&climate<6,
    sunHeight:dayMode?sin(sunAngle):climate===0?.165:.83,sunZ:dayMode?cos(sunAngle):-.98})
 }catch(e){
  console.warn('Local model renderer',e.message,e.stack)
  Dispatch.choose(1,true,defaults[1].parts?defaults[1]:null)
  selectView(0);pause(true)
  originalStatus.textContent='The model could not be displayed. Check graphics acceleration and reload.'
 }
}

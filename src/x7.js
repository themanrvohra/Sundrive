// User-supplied model. No reconstructed cabin, paint substitutions or badge overlays.
// Public distributions accept a player-owned file. The private build
// has a separately streamed runtime payload for the same rig.
const ownedCabin=/*local-file*/false
const initialCabinLabel=ownedCabin?'Import once on this browser. Your BMW ZIP stays on this device.':'Free Roam · 523 hp · V8 · AWD · 8.8 MB'
const initialCabinButton=ownedCabin?'Load ZIP':'Drive'
const localDriver={source:null,rig:null,renderer:null,car:null,adjust:{x:0,y:0,z:0},busy:false,idle:null}
const seatFields=['seatX','seatY','seatZ']
const originalStatus=$('originalStatus')
originalStatus.textContent=initialCabinLabel
// Use browser storage only for the player-supplied edition.
async function cabinStore(action,file){
 const db=await new Promise((resolve,reject)=>{
  const request=indexedDB.open('sundrive.garage',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('vehicles')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('vehicles',action==='get'?'readonly':'readwrite')
   const store=tx.objectStore('vehicles')
   const req=action==='save'?store.put(file,'x7'):action==='forget'?store.delete('x7'):store.get('x7')
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error)
  })
 }finally{db.close()}
}
let cabinGeneration=0
if(ownedCabin&&typeof indexedDB!=='undefined'){
 const forget=document.createElement('button')
 forget.textContent='Forget saved BMW'
 forget.hidden=true
 forget.style.cssText='font-size:12px;margin-top:6px;height:32px'
 originalStatus.after(forget)
 forget.onclick=async()=>{
  cabinGeneration++
  try{
   await cabinStore('forget')
   localDriver.source=null;forget.hidden=true
   if(!localDriver.car)$('originalOpen').textContent=initialCabinButton
   originalStatus.textContent='Saved copy removed. Reload to clear the current session.'
  }catch{originalStatus.textContent='Could not remove saved copy. Clear site storage to remove it.'}
 }
 cabinStore('get').then(file=>{
  if(!file||cabinGeneration||localDriver.busy||localDriver.source)return
  localDriver.source=file
  $('originalOpen').textContent='Drive'
  originalStatus.textContent='Saved on this browser · Original interior · MPH'
  forget.hidden=false
 }).catch(()=>{})
 localDriver.remember=file=>{
  const generation=++cabinGeneration
  cabinStore('save',file).then(()=>{
   if(generation===cabinGeneration)forget.hidden=false
  }).catch(()=>{originalStatus.textContent='Session only · Browser storage unavailable.'})
 }
}
function localSelection(){
 const active=!!edition?.original
 clearTimeout(localDriver.idle)
 if(!active&&localDriver.renderer){
  localDriver.idle=setTimeout(()=>{
   if(edition?.original||localDriver.busy||!localDriver.renderer)return
   localDriver.renderer.dispose()
   Object.assign(localDriver,{rig:null,renderer:null,car:null})
   $('originalTools').hidden=true
   $('originalOpen').textContent=localDriver.source?'Drive':initialCabinButton
   originalStatus.textContent=localDriver.source?'Original ZIP loaded on this device.':initialCabinLabel
  },20000)
 }
 document.body.classList.toggle('localModel',active)
 $('bayTabs').children[1].disabled=active
 $('originalTools').hidden=!localDriver.car
 $('originalDrive').textContent='Chase view'
 $('originalOpen').textContent=localDriver.car?'Driver view':localDriver.source?'Drive':initialCabinButton
 $('mph').textContent=active||!km?'MPH':'KM/H'
}
function localMessage(){
 originalStatus.textContent='Original interior · Four-wheel animation · MPH'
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
  originalStatus.textContent='Use Free Roam and finish any active trip, race or rental first.'
  return false
 }
 return true
}
function driveLocal(cabin){
 if(!localDriver.car||!allowLocal())return
 if(edition!==localDriver.car&&!Dispatch.choose(1,false,localDriver.car)){
  originalStatus.textContent='Unable to switch vehicles during this activity.'
  return
 }
 localSelection();localMessage()
 selectView(cabin?2:0);selectAngle(cabin?3:4)
 pause(false);dirty=true
 flash(cabin?'BMW X7 M60i  ·  Driver view':'BMW X7 M60i  ·  C to switch camera')
}
$('originalDrive').onclick=()=>driveLocal(false)

function originalCar(rig){
 const wheels=rig.wheels
 const baseSpec=collection.find(c=>c.id==='gls').spec
 const wb=clamp((wheels[2].center.z+wheels[3].center.z-wheels[0].center.z-wheels[1].center.z)*.5,3,3.2)
 const radius=wheels.reduce((r,w)=>r+w.radius,0)*.25
 return {original:true,base:1,id:'x7-m60i',name:'BMW X7 M60i',make:'BMW',group:'Utility',info:'4.4 L twin-turbo V8 · AWD',beam:.85,
  sound:['Twin-turbo V8',8,650,6800,342,.63,.73,1,.39],
  spec:{...baseSpec,wb,radius,hub:.824,len:2.5905,width:1.0,mass:2570,power:390000,limit:69.4,drive:14450,awd:.4},bounds:{roof:1.835}}
}

const cabinBytes=/*sdc-data*/''
const cabinScript=/*sdc-driver*/''
let cabinImport=null
function importCabinRenderer(){
 if(cabinImport)return cabinImport
 cabinImport=new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  tag.src=cabinScript?'data:text/javascript;base64,'+cabinScript:'coach/driver.js'
  tag.onload=()=>resolve(window.OriginalDriver)
  tag.onerror=()=>{cabinImport=null;reject(Error('Cannot load the cabin renderer. Please reconnect.'))}
  document.head.appendChild(tag)
 })
 return cabinImport
}
async function cabinData(file){
 if(ownedCabin){
  if(!file||file.size>33554432)throw Error('Choose the original X7 ZIP with its five textures.')
  return new Uint8Array(await file.arrayBuffer())
 }
 if(cabinBytes){
  const str=atob(cabinBytes),data=new Uint8Array(str.length)
  for(let i=0;i<data.length;i++)data[i]=str.charCodeAt(i)
  return data
 }
 const r=await fetch('coach/x7.sdc')
 if(!r.ok)throw Error('Cannot load the X7. Please reconnect.')
 return new Uint8Array(await r.arrayBuffer())
}
$('originalOpen').onclick=()=>{
 if(localDriver.busy||!allowLocal())return
 if(localDriver.car)return driveLocal(true)
 if(ownedCabin&&!localDriver.source){$('cabinFile').click();return}
 loadCabin(localDriver.source)
}
$('cabinFile').onchange=()=>{
 const file=$('cabinFile').files[0];$('cabinFile').value=''
 if(file)loadCabin(file)
}
async function loadCabin(file){
 if(localDriver.busy||!allowLocal())return
 localDriver.busy=true
 $('originalOpen').disabled=true
 originalStatus.textContent='Loading the original cabin…'
 const request=editionRequest
 let rig=null,api
 try{
  const [driver,data]=await Promise.all([importCabinRenderer(),cabinData(file)])
  api=driver
  if(request!==editionRequest||!paused||$('pausePane').hidden)return
  originalStatus.textContent='Preparing textures and wheels…'
  rig=await api.load(data)
  if(request!==editionRequest||!paused||$('pausePane').hidden||!allowLocal())return
  let renderer
  try{renderer=api.create()}catch{throw Error('The X7 needs WebGL 2. Enable graphics acceleration to view its original interior.')}
  renderer.set(rig)
  if(ownedCabin&&file&&file!==localDriver.source)localDriver.remember?.(file)
  Object.assign(localDriver,{rig,renderer,car:originalCar(rig),source:file})
  rig=null
  driveLocal(true)
 }catch(error){originalStatus.textContent=error.message||'Could not load this car.'}
 finally{
  if(rig)api?.release(rig.root)
  if(!localDriver.car&&originalStatus.textContent.endsWith('…'))originalStatus.textContent=initialCabinLabel
  localDriver.busy=false
  $('originalOpen').disabled=false
 }
}
function renderLocal(X,Y,Z,a,pitch,grade,gradeX,sunAngle){
 const gearState=runningGear
 try{
  localDriver.renderer.render(ctx,{w,h,f,dx:X-x,dy:Y,dz:Z-z,a,pitch,cam,yaw,grade,gradeX,
    dive:dive+punch,roll:roll+shock,steering,wheelRise,wheelRoll,curb,curbPitch,curbRoll,
    flip:gearState.flip,flipHeight:gearState.flip?abs(sin(gearState.flip))*gearState.foot+max(0,-gearState.roof*cos(gearState.flip)):0,
    adjust:localDriver.adjust,wb:models[vehicle].wb,night:climate>=6,hazy:climate>=2&&climate<6,
    sunHeight:dayMode?sin(sunAngle):climate===0?.165:.83,sunZ:dayMode?cos(sunAngle):-.98})
 }catch(e){
  console.warn('Local model renderer',e.message,e.stack)
  Dispatch.choose(1,true,defaults[1].parts?defaults[1]:null)
  selectView(0);pause(true)
  originalStatus.textContent='The model could not be displayed. Check graphics acceleration and reload.'
 }
}

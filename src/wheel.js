// Browser controllers and local SDL wheels use the same calibration and edges.
// There is deliberately no automatic connection to a local service.
const Wheel=(()=>{
 const actions=['down','up','hand','view','reset','pause','jet']
 const labels=['Downshift','Upshift','Handbrake','Camera','Reset','Pause','Boost']
 const instructions=['Center the wheel and release every pedal.','Turn fully right. Keep the pedals released.',
  'Turn fully left. Keep the pedals released.','Center the wheel and press only the accelerator fully.',
  'Release the accelerator and press only the brake fully.']
 const desk=$('wheelDesk'),status=$('wheelStatus'),meter=$('wheelMeter'),map=$('wheelMapping')
 const limit=(n,low=-1,high=1)=>Math.max(low,Math.min(high,n))
 const key=id=>'sundrive.wheel.1.'+id
 let profile=null,device='',current=null,samples=null,prev=[],listen='',msg='',neutral=false
 let ws=null,native=null,stamp=0,lastPacket=0,armed=false,activeForce=false
 let lastAxis=0,lastTime=0,caption='',readout='',socketNote=''
 function snapshot(p){
  const axes=Array.from(p.axes||[]),buttons=Array.from(p.buttons||[],b=>typeof b==='number'?b:b?.value)
  if(!axes.length||axes.concat(buttons).some(v=>!Number.isFinite(v)||Math.abs(v)>1.001))return null
  return {axes,buttons}
 }
 function moved(base,sample,onlyAxes=false){
  let best=null
  for(const k of onlyAxes?['axes']:['axes','buttons'])for(let i=0;i<base[k].length;i++){
   const zero=base[k][i],span=sample[k][i]-zero
   if(Math.abs(span)>(best?Math.abs(best.span):.31))best={k,i,zero,span}
  }
  return best
 }
 function calibrate([rest,r,l,gas,brake]){
  const right=moved(rest,r,true),left=moved(rest,l,true),acc=moved(rest,gas),dec=moved(rest,brake)
  if(!right||!left||left.i!==right.i||left.span*right.span>=0)throw Error('Turn to both stops on the same wheel axis.')
  if(!acc||!dec||[acc,dec].some(p=>p.k==='axes'&&p.i===right.i)||
    (acc.k===dec.k&&acc.i===dec.i&&acc.span*dec.span>=0))throw Error('Check each pedal separately, with the wheel centered.')
  return {right,left,acc,dec,bindings:{}}
 }
 function controls(p,s){
  if(!p||!s)return null
  const read=(a,d)=>{
   if(!a||!['axes','buttons'].includes(a.k)||!Number.isSafeInteger(a.i)||!Number.isFinite(a.span)||
     !Number.isFinite(a.zero)||Math.abs(a.span)<.31)return NaN
   return limit(((s[a.k][a.i]-a.zero)/a.span-d)/(1-d),0,1)
  }
  const axis=read(p.right,.014)-read(p.left,.014),acc=read(p.acc,.04),dec=read(p.dec,.04)
  return Number.isFinite(axis+acc+dec)?{axis,acc,dec}:null
 }
 function save(){
  try{localStorage.setItem(key(device),JSON.stringify(profile))}catch{msg='Profile active until you close this tab.'}
 }
 function bindings(){
  map.innerHTML=''
  if(!profile)return
  actions.forEach((name,i)=>{
   const b=document.createElement('button'),n=profile.bindings[name]
   b.type='button';b.textContent=labels[i]+' · '+(listen===name?'Press…':n==null?'Set':n+1)
   b.onclick=()=>{listen=listen===name?'':name;msg='';bindings()}
   map.appendChild(b)
  })
 }
 function setDevice(id){
  device=id;profile=samples=null;listen=msg='';prev=[];neutral=false;armed=false
  stop()
  if(id)try{
   const saved=JSON.parse(localStorage.getItem(key(id)))
   if(saved&&saved.bindings&&typeof saved.bindings==='object'&&controls(saved,current))profile=saved
  }catch{}
  bindings()
 }
 function ui(c){
  if(!desk.open)return
  const ready=!!(neutral&&native?.ffb&&profile&&current&&!samples)
  const notice=(device?device+' · ':'')+(msg||(
   samples?instructions[samples.length]:listen?'Press the wheel button to assign '+labels[actions.indexOf(listen)]+'.':
   !device?'Connect the G920 and press a button. Press and release each pedal before calibration.':
   !profile?'Press and release each pedal once, then calibrate.':!neutral?'Center the wheel and release both pedals.':'Ready to drive.'))
  const note=notice+(socketNote?' '+socketNote:'')
  if(caption!==note)status.textContent=caption=note
  const display=c?'Steer '+Math.round(c.axis*100)+'%   ·   Gas '+Math.round(c.acc*100)+'%   ·   Brake '+Math.round(c.dec*100)+'%':''
  if(display!==readout)meter.textContent=readout=display
  $('wheelCapture').disabled=!device
  $('wheelCapture').textContent=samples?'Record '+(samples.length+1)+' / 5':profile?'Recalibrate':'Calibrate'
  $('wheelCancel').hidden=!samples&&!listen
  $('wheelForget').hidden=!profile||!!samples
  $('wheelBridge').textContent=ws?'Disconnect helper':'Connect helper'
  $('wheelArm').disabled=!ready&&!armed
  $('wheelArm').textContent=armed?'Disable force feedback':'Enable force feedback'
  $('wheelArm').setAttribute('aria-pressed',String(armed))
  map.hidden=!profile||!!samples
 }
 $('wheelCapture').onclick=()=>{
  if(!current)return
  if(!samples){stop();samples=[];listen=msg='';armed=false;neutral=false}
  else{
   samples.push(current);msg=''
   if(samples.length===5){
    try{profile=calibrate(samples);save();bindings()}catch(e){msg=e.message+' Try again.'}
    samples=null
   }
  }
  ui(controls(profile,current))
 }
 $('wheelCancel').onclick=()=>{samples=null;listen=msg='';bindings();ui(controls(profile,current))}
 $('wheelForget').onclick=()=>{
  try{localStorage.removeItem(key(device))}catch{}
  profile=null;neutral=armed=false;stop();listen=msg='';bindings();ui(null)
 }
 // Normalized torque. The helper enforces its own lower hard limit and lease.
 function torque(axis,velocity,v,sliding,surface,bump,clock){
  const load=limit(Math.abs(v)/16,0,1),grip=1-limit(Math.abs(sliding)*1.25,0,.76)
  const texture=(surface?.09:0)+limit(bump,0,1)*.22
  return limit(axis*(.1+load*.84)*grip+limit(velocity*.065,-.3,.3)+load*texture*Math.sin(clock*.067))
 }
 function packet(value,now,force=false){
  if(!ws||ws.readyState!==1||(!force&&now-lastPacket<22)||ws.bufferedAmount>1024)return
  lastPacket=now;activeForce=value!==0
  try{ws.send(JSON.stringify({seq:native?.seq??0,force:value}))}catch{ws.close()}
 }
 function stop(){
  if(activeForce)packet(0,performance.now(),true)
  activeForce=false;lastTime=0
 }
 function connect(){
  if(ws){stop();ws.close();return}
  socketNote='Connecting to the local wheel helper…'
  let link
  try{link=ws=new WebSocket('ws://127.0.0.1:18492/wheel')}catch{socketNote='Browser blocked the local helper.';return}
  link.onopen=()=>packet(0,performance.now(),true)
  link.onmessage=e=>{
   if(ws!==link)return
   try{
    const p=JSON.parse(e.data)
    if(!Number.isSafeInteger(p.seq)||typeof p.name!=='string'||!Array.isArray(p.axes)||!Array.isArray(p.buttons)||
     p.axes.length>64||p.buttons.length>256||!snapshot(p))throw Error()
    stamp=performance.now();native=p
    socketNote=p.ffb?(armed?'Force feedback enabled while driving.':'Force feedback available after calibration.'):'Helper connected. Steering only.'
   }catch{link.close()}
  }
  link.onclose=e=>{
   if(ws!==link)return
   ws=native=null;armed=false;stop()
   socketNote=e.wasClean?'Helper disconnected.':'Helper unavailable. Check the setup guide and local network access.'
  }
 }
 $('wheelBridge').onclick=connect
 $('wheelArm').onclick=()=>{
  armed=!armed&&!!(neutral&&native?.ffb&&profile&&!samples)
  if(!armed)stop()
  ui(controls(profile,current))
 }
 $('wheelForce').oninput=()=>{$('wheelPower').textContent=$('wheelForce').value+'%'}
 addEventListener('blur',()=>{neutral=false;stop()})
 addEventListener('pagehide',()=>{armed=false;stop();ws?.close()})
 function poll(pads,paused){
  const now=performance.now(),focused=!document.hidden&&document.hasFocus?.()!==false
  const local=ws&&native&&now-stamp<160?native:null
  const raw=ws?local:pads.find(p=>p&&p.connected!==false&&(/g\s?920|046d.*c262/i.test(p.id)||$('wheelOther').checked&&p.axes.length))
  current=raw?snapshot(raw):null
  const id=current?(local?'SDL · '+local.name:raw.id):''
  if(device!==id)setDevice(id)
  const c=controls(profile,current)
  if(c&&focused&&!samples&&!neutral&&Math.abs(c.axis)<.15&&c.acc<.02&&c.dec<.02)neutral=true
  if(!focused)neutral=false
  if(!paused&&(listen||samples)){listen=msg='';samples=null;bindings()}
  const usable=c&&neutral&&focused&&!samples,output=usable?c:null
  if(current){
   const buttons=current.buttons
   if(paused&&desk.open&&listen&&profile){
    const i=buttons.findIndex((v,i)=>v>.6&&prev[i]<=.6)
    if(i>=0){
     for(const name of actions)if(profile.bindings[name]===i)delete profile.bindings[name]
     profile.bindings[listen]=i;save();listen='';bindings()
    }
   }else if(usable){
    for(const name of actions){
     const i=profile.bindings[name]
     output[name]=buttons[i]>.5&&(name==='hand'||name==='jet'||prev[i]<=.5)
    }
   }
   prev=buttons
  }
  if(ws){
   let f=0
   if(armed&&local?.ffb&&usable&&!paused&&!roadPilot.active&&!runningGear.flip&&!demo){
    const rate=lastTime&&now-lastTime<120?(c.axis-lastAxis)*1000/Math.max(5,now-lastTime):0
    lastTime=now;lastAxis=c.axis
    f=torque(c.axis,rate,speed,slip,roughTires,bumpLoad,now)*limit(+$('wheelForce').value/100,0,.2)*($('wheelInvert').checked?-1:1)
   }else stop()
   packet(f,now)
  }
  if(paused)ui(c)
  return output
 }
 return {poll,stop,calibrate,controls,torque,get claimed(){return !!device&&!!profile}}
})()

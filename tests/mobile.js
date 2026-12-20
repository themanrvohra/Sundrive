// Offline integration test. Install linkedom and @napi-rs/canvas in Node,
// then run node tests/mobile.js [dist/index.html]. No browser required.
const fs=require('node:fs'),assert=require('node:assert/strict'),{parseHTML}=require('linkedom')
const {createCanvas,ImageData}=require('@napi-rs/canvas')
const {document,window}=parseHTML(fs.readFileSync(process.argv.slice(2).find(a=>!a.startsWith('--'))||'dist/index.html','utf8'))
const $=id=>document.getElementById(id)
const code=document.querySelector('script').textContent
const listeners=new Map()
function listen(name,cb){
 if(!listeners.has(name))listeners.set(name,[])
 listeners.get(name).push(cb)
}
function notify(name){for(let cb of listeners.get(name)||[])cb()}
Object.assign(global,{window,document,ImageData,innerWidth:844,innerHeight:390,devicePixelRatio:3,
 matchMedia:q=>({matches:q.includes('coarse'),addEventListener(){}}),location:{protocol:'file:'},
 localStorage:{getItem(){return null},setItem(){}},addEventListener:listen})
const recovery=process.argv.includes('--recover'),safe=process.argv.includes('--safe')
let marker=recovery?'pending':null
global.sessionStorage={getItem:()=>marker,setItem:(k,v)=>marker=v,removeItem:()=>marker=null}
if(safe)location.search='?safe=1'
const pointers=process.argv.includes('--pointers')
if(!pointers){
 window.ontouchstart=null
 global.TouchEvent=window.Event
}
let lastTick=null,t=0
global.requestAnimationFrame=cb=>{
 if(cb.name==='tick')lastTick=cb
 else setImmediate(()=>cb(t+=16))
}
const create=document.createElement.bind(document)
function sheet(c){
 const tile=createCanvas(c.width||300,c.height||150)
 for(const k of ['width','height'])Object.defineProperty(c,k,{get(){return tile[k]},set(v){tile[k]=v}})
 c.getContext=k=>k==='2d'?tile.getContext(k):null
 c.tile=tile
 const g=tile.getContext('2d'),draw=g.drawImage.bind(g)
 g.drawImage=(item,...rest)=>draw(item.tile||item,...rest)
 return c
}
for(let c of document.querySelectorAll('canvas'))sheet(c)
if(safe||recovery){
 const get=$('gpu').getContext
 $('gpu').getContext=kind=>{assert.notEqual(kind,'webgl2');return get(kind)}
}
document.createElement=n=>n==='canvas'?sheet(create('canvas')):create(n)
document.fonts={ready:Promise.resolve()}
global.Option=function(text,id){let o=create('option');o.value=String(id);o.textContent=text;return o}
for(let item of document.querySelectorAll('select')){
 item.add=v=>item.append(v)
 Object.defineProperty(item,'value',{value:'',writable:true})
}
document.activeElement={blur(){}}
const stick=$('stick'),gas=$('gas'),atlas=$('atlas'),pane=$('gpsPane'),slide=$('slide')
const box=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height})
let rect=box(288,10,535,364)
atlas.getBoundingClientRect=()=>rect
stick.getBoundingClientRect=()=>box(34,248,120,120)
$('mapButton').getBoundingClientRect=()=>box(24,120,110,110)
const fingers=new Map()
function dispatch(target,name,data){
 let e=new window.Event(name,{bubbles:true,cancelable:true})
 Object.assign(e,data)
 target.dispatchEvent(e)
 return e.defaultPrevented
}
function finger(name,identifier,x,y,element){
 const target=element||fingers.get(identifier).target
 const pt={identifier,clientX:x,clientY:y,target}
 if(name==='end'||name==='cancel')fingers.delete(identifier)
 else fingers.set(identifier,pt)
 if(pointers){
  const kind={start:'down',move:'move',end:'up',cancel:'cancel'}[name]
  return dispatch(target,'pointer'+kind,{pointerType:'touch',pointerId:identifier,button:0,buttons:fingers.has(identifier)?1:0,clientX:x,clientY:y})
 }
 return dispatch(target,'touch'+name,{touches:[...fingers.values()],changedTouches:[pt]})
}
const held=b=>b.classList.contains('down'),turning=()=>stick.classList.contains('pressed')
const frame=()=>lastTick(t+=110)
const next=()=>new Promise(resolve=>setImmediate(resolve))
function checkMarkers(){
 const g=atlas.tile.getContext('2d'),m=g.getTransform()
 assert(m.e>10&&m.e<atlas.width-10&&m.f>10&&m.f<atlas.height-10,'car offscreen')
 const pixels=g.getImageData(0,0,atlas.width,atlas.height).data
 let pin=0
 for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===138&&pixels[i+2]===50)pin++
 assert(pin>150,'route pin offscreen')
}
const show=name=>{if(process.env.CAPTURE_MAP)fs.writeFileSync(process.env.CAPTURE_MAP+'/'+name+'.png',atlas.tile.toBuffer('image/png'))}
// Optional offline signal test. Requires web-audio-engine.
async function checkAudio(){
 let context
 window.AudioContext=class extends require('web-audio-engine').RenderingAudioContext{
  constructor(){super({sampleRate:+process.env.AUDIO_RATE||44100});context=this}
 }
 const stored=new Map()
 localStorage.getItem=k=>stored.get(k)??null
 localStorage.setItem=(k,v)=>stored.set(k,v)
 function level(){
  context.processTo(context.currentTime+.84)
  const samples=context.exportAsAudioData().channelData[0].slice(-Math.floor(context.sampleRate*.35))
  return Math.sqrt(samples.reduce((a,n)=>a+n*n,0)/samples.length)
 }
 const set=(name,v)=>{let e=$(name+'Amt');e.value=String(v);e.oninput()}
 dispatch(gas,'pointerup',{pointerType:'touch',pointerId:123})
 assert(context,'first drive touch did not unlock audio')
 await next()
 frame()
 const idle=level()
 console.log('Idle RMS',idle)
 assert(idle>.0001)
 $('pause').click()
 $('tabs').children[3].click()
 $('mixer').open=true
 $('testMotor').click()
 let motor=level()
 set('motor',25)
 let quiet=level()
 console.log('Engine RMS full, quarter',motor,quiet)
 assert(motor>.001&&quiet<motor*.49&&quiet>motor*.04)
 $('testRain').click()
 const rain=level()
 set('weather',0)
 const dry=level()
 console.log('Rain RMS full, off',rain,dry)
 assert(rain>.001&&dry<.00001)
 $('testRain').click()
 $('garage').children[1].click()
 assert.equal($('motorAmt').value,'100')
 set('motor',36)
 $('garage').children[0].click()
 assert.equal($('motorAmt').value,'25')
 assert.equal($('weatherAmt').value,'0')
 $('resume').click();frame()
 $('sound').click()
 assert.equal(stored.get('sundrive.muted'),'1')
 assert(level()<.00001)
 $('sound').click()
 assert.equal(stored.get('sundrive.muted'),'0')
 assert(level()>.0001)
 console.log('Master mute, car recall, previews and independent levels passed')
}
;(async()=>{
 if(process.argv.includes('--flight')){
  // A saved car outside the four startup meshes must not be required by
  // the software renderer on a direct departure after a GPU interruption.
  const cache=new Map(),requested=[]
  localStorage.getItem=k=>cache.get(k)??null
  localStorage.setItem=(k,v)=>cache.set(k,v)
  global.fetch=async name=>{requested.push(name);return new Response(fs.readFileSync('dist/'+name))}
  global.confirm=()=>true
  await eval(code.replace('Dispatch.init()',`
   globalThis.sessionTest=Dispatch
   localStorage.setItem('sundrive.free.1',JSON.stringify({...Transit.fresh(true),car:12}))
   Dispatch.init()`))
  assert(lastTick,$('load').textContent);frame()
  $('dispatch').querySelector('.flightQuick').click()
  $('dispatch').querySelector('.menu button').click()
  frame()
  assert.equal(sessionTest.state.car,12)
  assert.equal(sessionTest.plane.id,5)
  assert($('load').hidden,$('phase').textContent)
  assert(!requested.some(p=>p.startsWith('vehicles/')))
  sessionTest.open('Flight')
  ;[...$('dispatch').querySelectorAll('button')].find(b=>b.textContent.includes('Abort to origin')).click()
  frame()
  assert(!sessionTest.plane&&$('load').hidden)
  assert.equal(sessionTest.state.car,12)
  assert(requested.some(p=>p.startsWith('vehicles/')))
  console.log('Software flight from a saved garage slot, abort and car restoration passed')
  return
 }
 await eval(code)
 if(safe||recovery){
  assert($('safeStart').disabled)
  assert.equal($('safeMode').getAttribute('aria-pressed'),'true')
 }
 assert(lastTick,$('load').textContent)
 frame()
 assert($('load').hidden)
 assert.equal(marker,null)
 const startButton=$('dispatch').querySelector('button');if(startButton){startButton.click();assert($('dispatch').hidden);frame()}
 if(process.argv.includes('--audio'))return await checkAudio()
 assert(finger('start',1,133,310,stick))
 assert(finger('start',2,778,310,gas))
 frame();frame()
 assert(turning()&&held(gas)&&+$('speed').textContent>0)
 finger('move',1,10,355)
 assert(stick.querySelector('i').style.transform.includes('translate(-'))
 finger('end',1,11,355)
 assert(!turning()&&held(gas))
 finger('start',3,120,310,stick)
 finger('cancel',3)
 assert(!turning()&&held(gas))
 finger('start',4,60,300,stick)
 fingers.delete(4) // missing end, later touches must recover
 if(pointers)dispatch(document,'pointermove',{pointerType:'touch',pointerId:4,buttons:0})
 finger('move',2,766,305)
 assert(!turning())
 finger('start',5,65,300,stick)
 dispatch($('mapButton'),'pointerup',{pointerType:'touch',isPrimary:false,clientX:55,clientY:143})
 assert(!pane.hidden&&!turning()&&!held(gas))
 finger('end',2);finger('end',5)
 assert(atlas.width>400&&atlas.height>210)
 show('car')
 finger('start',6,624,202,atlas)
 finger('move',6,630,207)
 finger('end',6,631,208)
 assert(!$('cancelRoute').disabled&&$('drive').textContent.includes('m'))
 console.log('Short tap route', $('drive').textContent)
 const prior=$('drive').textContent,scale=$('mapScale').style.width
 finger('start',7,530,145,atlas)
 finger('start',8,580,185,atlas)
 finger('move',8,768,346)
 finger('end',8,768,346);finger('end',7,530,145)
 await next()
 assert.notEqual($('mapScale').style.width,scale)
 assert.equal($('drive').textContent,prior)
 $('cancelRoute').click()
 finger('start',9,460,150,atlas);finger('move',9,645,152);finger('move',9,460,150);finger('end',9,460,150)
 assert($('cancelRoute').disabled)
 finger('start',10,545,150,atlas);finger('cancel',10)
 assert($('cancelRoute').disabled)
 $('allMap').click();show('island')
 $('landmark').value='4';$('landmark').onchange()
 checkMarkers()
 rect=box(12,160,295,596);innerWidth=320;innerHeight=866;notify('resize')
 await next();checkMarkers()
 rect=box(275,9,549,310);innerWidth=844;innerHeight=328;notify('resize')
 await next();checkMarkers()
 $('landmark').value='18';$('landmark').onchange()
 assert($('drive').textContent.includes('km'))
 const dist=$('remaining').textContent
 rect=box(12,201,366,482);innerWidth=390;innerHeight=844;notify('resize')
 await next();checkMarkers();show('route')
 assert.equal($('remaining').textContent,dist)
 assert(atlas.height>atlas.width)
 $('drive').click();assert(pane.hidden)
 frame()
 assert(!$('directions').hidden)
 assert(!held(gas)&&!turning())
 const coast=+$('speed').textContent
 frame();frame()
 assert(+$('speed').textContent<=coast,'throttle held after closing GPS')
 $('directions').click();assert(!pane.hidden)
 $('repairGPS').click();assert(!$('cancelRoute').disabled)
 $('exitGPS').click()
 finger('start',11,127,310,stick);finger('start',12,747,317,gas)
 notify('orientationchange')
 assert(!turning()&&!held(gas))
 finger('end',11);finger('end',12)
 finger('start',21,86,296,stick)
 finger('start',22,767,310,gas)
 finger('end',22,748,325)
 assert(turning()&&!held(gas))
 finger('move',21,135,325)
 finger('end',21,135,325)
 assert(!turning()&&!held(gas))
 finger('start',13,84,300,stick);finger('start',14,674,315,slide)
 assert(turning()&&held(slide))
 document.hidden=true;dispatch(document,'visibilitychange',{})
 assert(!turning()&&!held(slide))
 document.hidden=false
 if(!$('pausePane').hidden)$('resume').click()
 $('openGPS').click();assert(!pane.hidden)
 $('exitGPS').click()
 // Let the platform deny capture. Global release still centers the stick.
 $('touch').setPointerCapture=()=>{throw Error('Capture failed')}
 const pointer={pointerType:'pen',pointerId:205,button:0,buttons:1,clientX:62,clientY:304}
 dispatch(stick,'pointerdown',pointer);assert(turning())
 dispatch(document,'pointerup',pointer);assert(!turning())
 dispatch(gas,'pointerdown',pointer);assert(held(gas))
 dispatch(document,'lostpointercapture',pointer);assert(!held(gas))
 console.log('Multi-touch drive, separate releases, missed ends, pause, lost capture, rotation, map entry, pan, pinch and route selection passed')
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})

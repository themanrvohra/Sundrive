// node tests/sound-drive.js [dist/index.html | standalone.html] --recover
// Needs linkedom, @napi-rs/canvas and web-audio-engine. Same DOM as mobile.js.
// All network requests are served from dist/ or must be embedded.
const dom=require('node:fs').readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
async function check(){
 const requests=[],prefs=new Map()
 const bundled=!code.includes('/*audio-data*/{}')
 const fetch=async path=>{
  assert(!bundled,'unexpected request from standalone')
  assert(/^(vehicles|audio)\/[a-z0-9_-]+\.(bin|sfx)$/i.test(path),path)
  requests.push(path)
  return new Response(fs.readFileSync('dist/'+path))
 }
 localStorage.getItem=name=>prefs.get(name)??null
 localStorage.setItem=(name,v)=>prefs.set(name,String(v))
 window.AudioContext=class extends require('web-audio-engine').RenderingAudioContext{
  constructor(){super({sampleRate:44100})}
 }
 // Keep the compiled game intact apart from a test-only handle, inside the
 // async script closure so the sliders use the exact production graph.
 let testAudioHandle
 await eval(code.replace('Dispatch.init()',
  'testAudioHandle={get ctx(){return ac},get field(){return fieldAudio},mixNodes,sound,Dispatch};Dispatch.init()'))
 const audio=testAudioHandle
 const frame=()=>lastTick(t+=100)
 const next=()=>new Promise(resolve=>setImmediate(resolve))
 frame()
 if(!$('dispatch').hidden){$('dispatch').querySelector('button').click();frame()}
 await next()
 assert(!audio.ctx&&requests.every(p=>!p.startsWith('audio/')),'eager sound startup')
 $('sound').click()
 await next()
 const {ctx,field,mixNodes}=audio
 assert(ctx&&field)
 async function step(n=1){
  while(n--){
   audio.sound()
   await field.ready()
   ctx.processTo(ctx.currentTime+.07)
  }
 }
 await step(6)
 const own=field.loaded()
 console.log(bundled?'Embedded':'Network','car banks',own)
 assert(own.includes('contact')&&own.length>=2&&field.active()>0&&own.length<=7)
 const set=(name,value)=>{
  const f=$(name+'Amt')
  f.value=String(value);f.oninput()
 }
 // A change must update the graph as well as the visible slider. The
 // commercial truck cannot alias its donor vehicle's saved trim.
 set('motor',13)
 for(const k of ['exhaust','turbo','transmission','road','wind','aircraft','cockpit','collision','navigation','ui']){
  set(k,38)
  assert.equal(prefs.get('sundrive.mix.'+k),'38')
 }
 assert(audio.Dispatch.choose(17));await step(3)
 assert.equal($('motorAmt').value,'100')
 set('motor',31);await step(5)
 assert.equal(prefs.get('sundrive.mix.car.17'),'31')
 assert(Math.abs(mixNodes.motor.gain.value-.31)<.02)
 assert(field.loaded().includes('diesel'))
 assert(audio.Dispatch.choose(0));await next();await step(5)
 assert.equal($('motorAmt').value,'13')
 assert(Math.abs(mixNodes.motor.gain.value-.13)<.02)
 $('sampleMode').click()
 assert.equal(field.loaded().length,0)
 const before=requests.length
 await step(4)
 assert.equal(field.active(),0)
 assert.equal(requests.length,before)
 assert.equal(prefs.get('sundrive.recordings'),'0')
 $('sampleMode').click();await step(3)
 assert(field.active()>0)
 assert.equal(prefs.get('sundrive.recordings'),'1')
 $('sound').click()
 await step(4)
 assert.equal(field.active(),0)
 console.log('Gesture loading, mixer recall, commercial trims, layer switch and mute OK')
}
new Function('require','process',dom+'\nreturn ('+check.toString()+')()')(require,process)
 .catch(e=>{console.error(e);process.exitCode=1})

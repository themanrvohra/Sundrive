// Exercise the packaged settings and timing loop with persistent browser storage.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=process.argv.includes('--source')
const src=fs.readFileSync(source?'src/game.js':'dist/index.html','utf8')
const html=source?fs.readFileSync('src/index.html','utf8'):src
assert.match(html,/id="balanced">Auto · 60 FPS<\/button>\s*<button id="auto30">Auto · 30 FPS/)
function part(start,end){
 const a=src.indexOf(start),b=src.indexOf(end,a)
 assert(a>=0&&b>a,start)
 return src.slice(a,b)
}
const storage=new Map(),localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
const boot=new Function('localStorage','touch','software',`
 const nodes={},$=id=>nodes[id]??={classList:{toggle(){}},setAttribute(k,v){this[k]=v}}
 const matchMedia=()=>({matches:touch}),{max,min,round,sqrt}=Math
 ${fs.readFileSync('src/world.js','utf8').match(/^const mobileDisplay=.*$/m)[0].replace('globalThis.matchMedia','matchMedia')}
 const innerWidth=390,innerHeight=844,devicePixelRatio=3,canvas={},addEventListener=()=>{}
 let superUltra=false,gpuFrameMs=0,frame=null,dirty=false
 ${part('function tuneWindow','await loadStage(\'PREPARING DISPLAY\'')}
 hardware=!software
 ${part("try{\n let v=localStorage.getItem('sundrive.graphics17')","let gpuContext=")}
 ${part('let w,h,f,flashTimer,renderScale=', "choice('frameInfo'")}
 return {nodes,canvas,tier:()=>tune.tier,scale:()=>autoRatio,extra:()=>superUltra,frame(dt,gpu=dt*800){
  gpuFrameMs=gpu
  ${part('  if(hardware&&warmup>0)',' let motion=!paused')}
 }
`)
let app=boot(localStorage)
assert(app.nodes.balanced['aria-pressed'])
for(const id of ['userQuality','cinema','regular','lite','safeMode','super','ultra','hi','lo']){
 app.nodes[id].onclick()
 for(const dt of [.1049,.028,.016])for(let i=0;i<180;i++){
  app.frame(dt)
  assert(app.scale()>=.9)
  assert(app.nodes[id]['aria-pressed'])
  assert(!app.nodes.balanced['aria-pressed'])
  assert.equal(storage.get('sundrive.graphics17'),id)
 }
 app=boot(localStorage)
 assert(app.nodes[id]['aria-pressed'])
}
app.nodes.balanced.onclick()
app=boot(localStorage)
const initial=app.tier()
for(let i=0;i<20;i++)app.frame(.1049)
assert(app.tier()<initial&&app.nodes.balanced['aria-pressed'])
// A 30 Hz cadence is too slow for the default mode but exactly on target
// for the alternate one. Test with and without a hardware timer query.
const auto60=boot(localStorage,true)
assert.equal(auto60.tier(),1)
for(let i=0;i<60;i++)auto60.frame(1/30,0)
assert.equal(auto60.tier(),0)
auto60.nodes.auto30.onclick()
assert.equal(storage.get('sundrive.graphics17'),'auto30')
const auto30=boot(localStorage,true)
assert(auto30.nodes.auto30['aria-pressed']&&!auto30.nodes.balanced['aria-pressed'])
assert.equal(auto30.tier(),3)
assert.equal(auto30.canvas.width,780)
assert.match(auto30.nodes.renderLabel.textContent,/30 FPS · High/)
for(let i=0;i<170;i++)auto30.frame(i===6?.18:1/30,0)
assert.equal(auto30.tier(),3,'one hitch should not demote a stable 30 FPS run')
for(let i=0;i<275;i++)auto30.frame(1/30,20)
assert(auto30.extra()&&auto30.tier()===4)
assert.match(auto30.nodes.renderLabel.textContent,/30 FPS · Extra High/)
for(let i=0;i<180;i++)auto30.frame(1/20,42)
assert(!auto30.extra()&&auto30.tier()===0)
assert.equal(auto30.scale(),.9)
assert.equal(storage.get('sundrive.graphics17'),'auto30')
assert.equal(boot(localStorage,true).tier(),3,'persist the mode, never a temporary quality decision')
const cpu=boot(localStorage,true,true)
const width=cpu.canvas.width
for(let i=0;i<80;i++)cpu.frame(.09)
assert.equal(cpu.canvas.width,width)
assert.match(cpu.nodes.renderLabel.textContent,/Software rendering/)
auto30.nodes.balanced.onclick()
assert(boot(localStorage).nodes.balanced['aria-pressed'])
assert.equal(auto30.canvas.width,624)
console.log('Nine manual presets, Auto 60 and Auto 30 passed timing, resolution and persistence checks.')

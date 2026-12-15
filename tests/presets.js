// Exercise the packaged settings and timing loop with persistent browser storage.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('dist/index.html','utf8')
function part(start,end){
 const a=src.indexOf(start),b=src.indexOf(end,a)
 assert(a>=0&&b>a,start)
 return src.slice(a,b)
}
const storage=new Map(),localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
const boot=new Function('localStorage',`
 const nodes={},$=id=>nodes[id]??={classList:{toggle(){}},setAttribute(k,v){this[k]=v}}
 const matchMedia=()=>({matches:false}),{max,min,round}=Math,resize=()=>{}
 let superUltra=false,renderScale=1,gpuFrameMs=0
 ${part('function tuneWindow','await loadStage(\'PREPARING DISPLAY\'')}
 hardware=true
 ${part("try{\n let v=localStorage.getItem('sundrive.graphics17')","let gpuContext=")}
 ${part('function applyTune()', "choice('frameInfo'")}
 return {nodes,tier:()=>tune.tier,scale:()=>autoRatio,frame(dt){
  gpuFrameMs=dt*800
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
console.log('Nine manual presets persisted through slow frames, recovery and reload. Auto still adapts.')

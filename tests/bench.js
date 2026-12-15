// Render actual frames with the WebAssembly fallback, including the same
// local WebP atlas as a browser. This times the renderer, not network, HTML
// parsing, presentation or a graphics card. Run after build.sh.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+bench.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1550));process.exitCode=1})
async function bench(){
 const {Image}=require('@napi-rs/canvas')
 const fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 const getCanvas=Object.getPrototypeOf(create('canvas'))
 getCanvas.getContext=function(k){
  this.width=+this.getAttribute('width')||300;this.height=+this.getAttribute('height')||150
  return sheet(this).getContext(k)
 }
 let run
 const src=code.replace('Dispatch.init()',`run={E,collection,pause,chooseQuality,
   city(){cam=0;clearDynamics();x=2.57;z=31;angle=yaw=orbit=0;traffic=walkers=true;changeSky(0)},
   render(){clock+=1/60;z+=.13;draw()},
   get dims(){return [w,h]},get atlas(){return typeof botanicalFile==='string'}
  };Dispatch.init()`)
 const start=performance.now()
 await eval(src)
 assert(lastTick,$('load').textContent)
 lastTick(t+=100)
 const opened=performance.now()
 $('dispatch').querySelector('button').click()
 lastTick(t+=100)
 const first=performance.now()
 run.pause(true)
 await run.collection.find(c=>c.id==='m2').button.onclick()
 run.pause(false);run.city()
 console.log('Boot to menu',Math.round(opened-start),'ms. First driving frame in',Math.round(first-start),'ms. BMW M2 selection',Math.round(performance.now()-first),'ms.')
 const n=+process.env.FRAMES||32
 for(let id of (process.env.PRESETS||'lite regular hi ultra').split(' ')){
  run.chooseQuality(id)
  for(let i=0;i<4;i++)run.render()
  const a=performance.now(),ms=[]
  for(let i=0;i<n;i++){
   const b=performance.now();run.render();ms.push(performance.now()-b)
  }
  const elapsed=performance.now()-a
  ms.sort((a,b)=>a-b)
  console.log(id,run.dims.join('x'),n+' frames',(1000*n/elapsed).toFixed(2)+' FPS','p95 '+ms[Math.floor(n*.95)].toFixed(1)+' ms',Math.round(run.E.memory.buffer.byteLength/1048576)+' MiB WASM address space',Math.round(process.memoryUsage().rss/1048576)+' MiB process RSS')
 }
}

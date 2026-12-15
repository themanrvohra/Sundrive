// NODE_PATH=... SCENES=/tmp node tests/collection.js [standalone.html]
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 const cache=new Map()
 localStorage.getItem=k=>cache.get(k)??null
 localStorage.setItem=(k,v)=>cache.set(k,v)
 const getCanvas=Object.getPrototypeOf(create('canvas'))
 getCanvas.getContext=function(k){
  this.width=+this.getAttribute('width')||300;this.height=+this.getAttribute('height')||150
  return sheet(this).getContext(k)
 }
 const useGL=process.argv.includes('--record')
 if(useGL){
  const recorder=fs.readFileSync('tests/batches.js','utf8')
  const gl=new Function('assert','process',recorder.slice(recorder.indexOf('const buffers='),recorder.indexOf('surface.getContext='))+';return gl')(assert,process)
  $('gpu').getContext=()=>gl
 }
 let sim
 await eval(code.replace('Dispatch.init()',`sim={D:Dispatch,E,collection,pause,selectAngle,get gpu(){return !!hardware},get steering(){return steering},setSteer(v){steering=v},selectEdition,get current(){return edition},get cfg(){return models[vehicle]},get range(){return carRanges[vehicle]},get rolls(){return [...wheelRoll]},drive(){keys.w=true;keys.d=true;for(let i=0;i<100;i++)step(1/120);keys.w=keys.d=false},show(a,c=0){cam=c;orbit=a;traffic=false;frame=null;draw()}};Dispatch.init()`))
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 $('dispatch').querySelector('button').click()
 const capture=(id,a,c=0)=>{
  sim.show(a,c)
  if(process.env.SCENES)fs.writeFileSync(process.env.SCENES+'/'+id+'.png',$('screen').tile.toBuffer('image/png'))
 }
 assert.equal(sim.collection.length,30)
 assert.equal(new Set(sim.collection.map(c=>c.id)).size,30)
 $('makes').children[1].click()
 assert(sim.collection.every(c=>c.button.hidden===(c.make!=='BMW')))
 $('makes').children[0].click()
 if(process.env.FINISHES){
  sim.pause(true)
  const car=sim.collection[0]
  await car.button.onclick()
  $('colors').children[16].click()
  const screens=new Set()
  for(let i=0;i<5;i++){
   $('finish').children[i].click()
   capture('finish'+i,0)
   screens.add(require('crypto').createHash('sha256').update($('screen').tile.toBuffer('image/png')).digest('hex'))
  }
  assert.equal(screens.size,5)
  await sim.collection[1].button.onclick()
  await car.button.onclick()
  assert.equal($('finish').children[4].getAttribute('aria-pressed'),'true')
  assert.equal($('colors').children[16].className,'active')
  console.log('Five distinct finishes and paint restoration passed')
  return
 }
 for(const car of sim.collection){
  sim.pause(true)
  await car.button.onclick()
  if(useGL)assert(sim.gpu)
  capture(car.id+'garage',0)
  sim.selectAngle(1);capture(car.id+'alloy',0)
  sim.pause(false)
  assert.equal(sim.current,car,$('editionStatus').textContent)
  console.log(car.id,sim.range,sim.cfg.wb)
  for(let [tag,angle] of [['rear',.48],['side',1.53],['front',2.64],['chase',0]])capture(car.id+tag,angle)
  const pack=()=>{
   const p=sim.E.pack(...sim.range,1,0)
   return new Float32Array(sim.E.memory.buffer,p,sim.E.batchSize()*30).slice()
  }
  const before=pack()
  sim.setSteer(.38)
  sim.show(0)
  const steerOnly=pack()
  let front=0,rear=0
  for(let i=0;i<before.length;i+=10)if(before[i+9]&4194304&&Math.abs(before[i]-steerOnly[i])>.01){
   if(before[i+2]>0)front++
   else rear++
  }
  assert(front>100&&rear===0,'Only the front wheels should steer')
  sim.setSteer(0)
  sim.drive()
  capture(car.id+'turn',1.35)
  const after=pack()
  const moved=[0,0,0,0]
  for(let i=0;i<before.length;i+=10)if(before[i+9]&4194304){
   if(Math.hypot(after[i+1]-before[i+1],after[i+2]-before[i+2])>.02)moved[+(before[i]>0)+2*(before[i+2]>0)]++
  }
  console.log('Moving vertices',moved)
  assert(moved.every(n=>n>200))
  assert(sim.rolls.every(v=>Math.abs(v)>.01))
  capture(car.id+'cockpit',0,2)
  capture(car.id+'back',0)
  assert.equal(sim.cfg.name,car.name)
  assert(JSON.parse(cache.get('sundrive.free.1')).edition===car.id)
  if(useGL)assert(sim.gpu)
  $('garage').children[car.base].click()
  assert(sim.current?.base===car.base||!sim.current)
 }
 await sim.collection[0].button.onclick()
 sim.D.open('Career')
 const main=[...$('dispatch').querySelectorAll('button')].find(b=>b.textContent.includes('Main menu'))
 main.click()
 $('dispatch').querySelector('button').click()
 assert.equal(sim.current,sim.collection[0])
 console.log('Garage selection restored')

 const load=sim.collection[0].button.onclick()
 $('garage').children[0].click()
 await load
 assert(sim.current!==sim.collection[0],'Stale load must not override newer selection')
 assert.equal(sim.cfg.name,'Porsche 911 Carrera 4S')
 console.log('Collection passed')
}

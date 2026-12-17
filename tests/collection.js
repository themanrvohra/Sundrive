// NODE_PATH=... SCENES=/tmp node tests/collection.js [standalone.html]
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const ids=[...document.querySelectorAll('[id]')].map(el=>el.id)
 assert.equal(new Set(ids).size,ids.length,'Two controls share the same ID')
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
 await eval(code.replace('Dispatch.init()',`sim={D:Dispatch,E,collection,pause,selectAngle,
  catalogPose(){
   w=canvas.width=800;h=canvas.height=400;frame=null
   garageAngle=2.28;garageTilt=.1
  },
  contactAt(X,Z){
  const old=[x,z];x=X;z=Z
  try{E.clearBeams(x,z);carShade(false);return onUpperRoad()}
  finally{[x,z]=old}
 },get gpu(){return !!hardware},get steering(){return steering},setSteer(v){steering=v},selectEdition,get current(){return edition},get cfg(){return models[vehicle]},get range(){return carRanges[vehicle]},get rolls(){return [...wheelRoll]},drive(n=100){keys.w=true;keys.d=true;for(let i=0;i<n;i++)step(1/120);keys.w=keys.d=false},show(a,c=0){cam=c;orbit=a;traffic=false;frame=null;draw()}};Dispatch.init()`))
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 $('dispatch').querySelector('button').click()
 const capture=(id,a,c=0)=>{
  sim.show(a,c)
  if(process.env.SCENES)fs.writeFileSync(process.env.SCENES+'/'+id+'.png',$('screen').tile.toBuffer('image/png'))
 }
 assert.equal(sim.collection.length,152)
 assert.equal(new Set(sim.collection.map(c=>c.id)).size,sim.collection.length)
 assert.equal(new Set(sim.collection.map(c=>c.make)).size,35)
 $('marque').value='BMW'
 $('marque').onchange()
 assert(sim.collection.every(c=>c.button.hidden===(c.make!=='BMW')))
 $('makes').children[0].click()
 assert(sim.collection.every(c=>!c.button.hidden))
 for(const [i,button] of [...$('makes').children].entries()){
  button.click()
  assert(sim.collection.some(c=>!c.button.hidden))
  assert(sim.collection.every(c=>c.button.hidden===(!!i&&c.group!==button.textContent)))
 }
 $('makes').children[0].click()
 const plane=384*384
 for(const [type,level] of [[2,1],[2,0],[1,0],[3,1]]){
  sim.E.clearBeams(4100,4400)
  sim.E.vehicleFrame(level,.882,.945,.78)
  sim.E.beam(4100,4400,0,1,type,1,1,2.3)
  const cells=new Uint32Array(sim.E.memory.buffer,sim.E.beams(),plane*2)
  for(let j=0;j<2;j++)assert.equal(cells.subarray(j*plane,(j+1)*plane).some(Boolean),level===j)
 }
 // Check the player's actual shadow path on both islands, each ramp,
 // the lower arrivals road and a single-level span over water.
 for(const [X,Z,upper] of [[4100,4400,true],[4100,4414,false],[2550,4400,true],[2380,4400,false],[4100+5*1609.344,4400,true],[0,343,false]]){
  assert.equal(sim.contactAt(X,Z),upper)
  const cells=new Uint32Array(sim.E.memory.buffer,sim.E.beams(),plane*2)
  const center=192*384+192
  assert.equal(cells[center]>>>24>0,!upper)
  if(X>1750)assert.equal(cells[plane+center]>>>24>0,upper)
 }
 console.log('Separate upper and lower road lights and car shadows passed')
 // Generate all preview tiles with the same camera, material and lighting
 // code the player uses in Garage. Only the chosen mesh is loaded in game.
 if(process.env.GALLERY){
  const atlas=createCanvas(2160,120*Math.ceil(sim.collection.length/9)),b=atlas.getContext('2d')
  b.imageSmoothingQuality='high'
  sim.pause(true)
  for(const [i,car] of sim.collection.entries()){
   if(i<Number(process.env.FROM??0)||i>=Number(process.env.TO??sim.collection.length))continue
   if(i%3===0)global.gc?.()
   await car.button.onclick()
   assert.equal(sim.current,car)
   sim.catalogPose();sim.show(0)
   b.drawImage($('screen').tile,i%9*240,Math.floor(i/9)*120,240,120)
  }
  fs.writeFileSync(process.env.GALLERY,process.env.GALLERY.endsWith('.png')?atlas.toBuffer('image/png'):atlas.toBuffer('image/webp',88))
  return
 }
 if(process.env.FINISHES){
  sim.pause(true)
  const car=sim.collection[0]
  await car.button.onclick()
  for(const [angle,modes] of [[0,[0,2,3,4]],[2,[0,1,3]]]){
   sim.selectAngle(angle)
   const lights=new Set()
   for(const i of modes){
    $('lightCheck').children[i].click()
    capture('testLight'+angle+'-'+i,0)
    lights.add(require('crypto').createHash('sha256').update($('screen').tile.toBuffer('image/png')).digest('hex'))
   }
   assert.equal(lights.size,modes.length)
  }
  sim.selectAngle(3);assert($('testLighting').hidden)
  $('backdrop').children[0].click();assert(!$('testLighting').hidden)
  $('lightCheck').children[0].click()
  console.log('Front and rear lamp previews passed')
  const screens=new Set()
  assert.equal($('colors').children.length,5)
  assert.equal($('finish').children.length,2)
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
   $('colors').children[i].click();$('finish').children[j].click()
   capture('finish'+i+'-'+j,0)
   screens.add(require('crypto').createHash('sha256').update($('screen').tile.toBuffer('image/png')).digest('hex'))
  }
  assert.equal(screens.size,10)
  for(const id of ['duo','trim','clamps']){
   $(id+'Picker').value=String(0x999fa7);$(id+'Picker').onchange()
  }
  await sim.collection[1].button.onclick()
  await car.button.onclick()
  assert.equal($('finish').children[1].getAttribute('aria-pressed'),'true')
  assert.equal($('colors').children[4].className,'active')
  for(const id of ['duo','trim','clamps'])assert.equal($(id+'Picker').value,String(0x999fa7))
  console.log('Five colours, two finishes and individual trim settings passed')
  return
 }
 for(const car of sim.collection.slice(Number(process.env.FROM??0),Number(process.env.TO??sim.collection.length))){
  global.gc?.()
  // Changing vehicles keeps the last car's position and heading. Start
  // each turn on the same paved lane so earlier tests can't leave a
  // low-powered car struggling on the verge or against a curb.
  $('town').click()
  sim.pause(true)
  await car.button.onclick()
  assert(!$('pausePane').hidden,'The garage must stay open after changing cars')
  if(useGL)assert(sim.gpu)
  capture(car.id+'garage',0)
  sim.selectAngle(1);capture(car.id+'alloy',0)
  sim.pause(false)
  assert.equal(sim.current,car,$('editionStatus').textContent)
  console.log(car.id,sim.range,sim.cfg.wb)
  // Check both sides, including both directions of the turn signals.
  const fitted=new Set()
  for(const {v,flags} of car.parts)if((flags&98304)===98304){
   for(let j=0;j<v.length;j+=6)if(Math.abs(v[j])>.035){
    fitted.add([flags&255,Math.sign(v[j]),Math.sign(v[j+2])].join('/'))
   }
  }
  for(const side of [-1,1])for(const type of [1,2,3,4,5,6]){
   for(const end of type===3?[-1,1]:[type<5?-1:1]){
    const name=[type,side,end].join('/')
    assert(fitted.has(name),car.id+' missing lamp '+name)
   }
  }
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
  // Sample twice. A fast wheel can roll through a whole revolution and
  // land almost exactly at its starting angle on a single test frame.
  sim.drive(56);sim.show(1.35)
  const midway=pack(),initialRoll=sim.rolls
  sim.drive(44)
  capture(car.id+'turn',1.35)
  const after=pack()
  const moved=[0,0,0,0]
  for(let i=0;i<before.length;i+=10)if(before[i+9]&4194304){
   if([midway,after].some(v=>Math.hypot(v[i+1]-before[i+1],v[i+2]-before[i+2])>.02))moved[+(before[i]>0)+2*(before[i+2]>0)]++
  }
  console.log('Moving vertices',moved)
  assert(moved.every(n=>n>200),car.id+' wheel vertices moved (RL, RR, FL, FR): '+moved)
  assert(sim.rolls.every((v,i)=>Math.max(Math.abs(v),Math.abs(initialRoll[i]))>.01))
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

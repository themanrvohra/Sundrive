// Use the same mobile harness as tests/collection.js and exercise live mesh data in WASM.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 const cache=new Map()
 localStorage.getItem=k=>cache.get(k)??null
 localStorage.setItem=(k,v)=>cache.set(k,v)
 const getCanvas=Object.getPrototypeOf(create('canvas'))
 getCanvas.getContext=function(k){ this.width=+this.getAttribute('width')||300; this.height=+this.getAttribute('height')||150; return sheet(this).getContext(k)}
 let sim
 await eval(code.replace('Dispatch.init()',`sim={E,collection,pause,selectAngle,repair,damagedPose,render(){w=canvas.width=1280;h=canvas.height=720;frame=null;draw()},
 street(a,c=0){cam=c;angle=yaw;orbit=a},
 door(){onImpact(-models[vehicle].width,.52,cos(yaw),-sin(yaw),19,195000,.25,0)},
 hit(strength){onImpact(0,models[vehicle].len,-sin(yaw),-cos(yaw),strength,.5*models[vehicle].mass*strength**2,models[vehicle].width,0)},
 get body(){const [first,last]=carRanges[vehicle];return new Uint8Array(E.memory.buffer,E.carStorage(first,last),88*(last-first)).slice()},
 get gear(){return runningGear},prepare(){clearDynamics();speed=0;vehicle=edition.base;traffic=false},setPose(a){garageAngle=a;garageTilt=.092;garageCam=0},
 roll(){runningGear.flip=Math.PI*.5;runningGear.foot=models[vehicle].width-.15},get current(){return edition},get mode(){return physicsMode}
 };Dispatch.init()`))
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 $('dispatch').querySelector('button').click()
 sim.pause(true); $('tabs').children[1].click()
 for(let j=0;j<4;j++){$('physicsMode').children[j].click();assert.equal(sim.mode,j);assert.equal(+cache.get('sundrive.physicsMode'),j)}
 $('tabs').children[0].click()
 const examples=process.env.CRASH_ALL?sim.collection:sim.collection.filter(c=>['m2','f40','urus-2019','m4'].includes(c.id))
 assert(examples.length>0)
 for(const car of examples){
  await car.button.onclick();assert.equal(sim.current,car);sim.prepare();sim.setPose(2.47)
  const capture=name=>{if(!process.env.CRASH_DIR)return sim.damagedPose();sim.render();fs.writeFileSync(process.env.CRASH_DIR+'/'+car.id+'-'+name+'.webp',$('screen').tile.toBuffer('image/webp',92))}
  capture('a');const original=sim.body;sim.hit(2.6);capture('b'); const minor=sim.body
  assert.equal(sim.gear.lamps,0)
  sim.repair();sim.hit(30);capture('c');const major=sim.body
  assert.equal(sim.gear.lamps&3,3)
  const f=new Float32Array(original.buffer),g=new Float32Array(minor.buffer),h=new Float32Array(major.buffer)
  let maxSmall=0,maxLarge=0,deepest=0,total=0,rear=0,bulge=0
  for(let i=0;i<f.length;i+=22)for(let j=i;j<i+18;j+=6){
   const k=j+2
   assert(Number.isFinite(h[k]))
   maxSmall=Math.max(maxSmall,Math.abs(f[k]-g[k]))
   maxLarge=Math.max(maxLarge,Math.abs(f[k]-h[k]))
   bulge=Math.max(bulge,Math.abs(f[j+1]-h[j+1]))
   if(Math.abs(f[k]-h[k])>.066)total++
   if(f[k]<0&&f[k]!==h[k])rear++
   deepest=Math.min(deepest,h[j+1]-f[j+1])
  }
  console.log(car.id,'minor',maxSmall.toFixed(3),'major',maxLarge.toFixed(3),'m, folded',total,'vertical',deepest.toFixed(3),bulge.toFixed(3))
  assert(maxSmall>.001&&maxSmall<.056&&maxLarge>.19&&maxLarge<.43&&total>300&&rear===0&&bulge<.16)
  sim.setPose(1.5);capture('d');sim.roll();capture('e');sim.repair();capture('f')
  if(process.env.CRASH_DIR){
   sim.pause(false);sim.street(2.73);capture('street')
   sim.hit(30);capture('impact')
   sim.street(0,2);capture('cabin')
   sim.street(1.86);sim.repair();capture('side')
  }
  sim.door();capture('strike')
  if(['m2','m4','urus-2019'].includes(car.id))assert(sim.gear.detached&1,'loose mirror '+car.id)
  sim.repair();capture('fixed')
  if(process.env.CRASH_DIR)sim.pause(true)
  assert(!sim.gear.lamps&&!sim.gear.flip&&!sim.gear.glass)
  assert.equal(Buffer.compare(original,sim.body),0,'repair must restore the original mesh byte for byte')
 }
 console.log('Physics presets, dent depth, damage mask, unhit panels, lamps, rollover and repair passed')
}

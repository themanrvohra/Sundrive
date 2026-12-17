// Run node tests/air-shadows.js from the game directory after rebuilding
// vendor/engine.wasm. The cockpit path casts without drawing an exterior.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=id=>fs.readFileSync('src/'+id+'.js','utf8')
const E=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('vendor/engine.wasm'))).exports
const fields=read('actors')
const game=[`let x=2450,z=3964,climate=0,dayMode=false,islandHour=12,low=false,rain=false,hardware=false,clock=1`,read('world').split('let seed=')[0],read('transit'),read('aero'),
 fields.slice(fields.indexOf('function projectedSun'),fields.indexOf('function carShade')),
 read('aircraft').replace('@src/air-lod.pack',fs.readFileSync('src/air-lod.pack').toString('base64'))]
new Function('assert','E','fetch',game.join('\n')+';('+run.toString()+')()')(assert,E,async()=>({ok:false,status:404}))

function run(){
 let count,patches,uploads=[]
 const texture={},gl={
  uniform1i(_,n){count=n},
  uniform4fv(_,v){patches=v.slice()},
  activeTexture(){},
  texSubImage2D(_,level,u,v,w,h,fmt,type,data){
   assert(!level&&u+w<=512&&v+h<=896&&data.length===w*h)
   uploads.push([u,v,w,h])
  }
 }
 function capture(){
  uploads=[]
  AirModels.shade.upload(gl,{},texture)
  return uploads
 }
 function frame(p){
  const before=E.size()
  AirModels.begin();AirModels.draw({...p,x:0,z:0},false,true)
  capture()
  assert.equal(E.size(),before,'No floating geometry in cockpit')
  if(!count)return null
  const [cx,cz,scale,gain]=patches
  const mask=new Uint8Array(E.memory.buffer,E.airMask(0),512*512)
  const at=(u,v)=>mask[512*floor(((v+z-cz)*scale+.5)*512)+floor(((u+x-cx)*scale+.5)*512)]||0
  let total=0,mx=0,mz=0,peak=0
  for(let j=0,k=0;j<512;j++)for(let i=0;i<512;i++,k++){
   const c=mask[k]
   if(i===0||j===0||i===511||j===511)assert.equal(c,0,'Mask clipped')
   peak=max(peak,c);total+=c;mx+=i*c;mz+=j*c
  }
  const pixels=512*scale
  return {at,peak,area:total*gain/(255*pixels*pixels),
   x:cx-x+(mx/total-255.5)/pixels,z:cz-z+(mz/total-255.5)/pixels,scale,gain}
 }
 const models=Aviation.types
 for(const model of models){
  const p=Aviation.start(model.id,0)
  p.pitch=p.roll=p.yaw=0
  const day=frame(p)
  assert.equal(count,1)
  assert.equal(uploads.length,1)
  assert(day.peak>130&&day.area>model.length*model.span*.04,model.name)
  const offset=day.x
  x+=128;z+=8
  const duplicate=frame(p)
  assert(!uploads.length,'Taxi translation reuses the same mask')
  assert(abs(duplicate.x-offset)<.002&&abs(duplicate.z-day.z)<.002)
  p.roll=.13;p.pitch=.08;p.yaw=.32
  frame(p);assert(uploads.length)
  p.y=Transit.H+31;p.gearDown=0
  const pass=frame(p)
  assert(pass.peak<day.peak&&pass.z<day.z-28)
  p.y=Transit.H+400
  assert.equal(frame(p),null)
 }
 const p=Aviation.start(5,0)
 p.yaw=p.pitch=p.roll=0
 climate=0
 const sun=frame(p)
 const tire=sun.at(5.07,-.09)
 assert(tire>173,'Main gear contact')
 climate=6
 const night=frame(p)
 assert(night.area<sun.area*.55&&night.at(5.07,-.09)>158)
 p.y=Transit.H+65
 assert(!frame(p))
 climate=1;dayMode=true;islandHour=8
 const morning=frame(p)
 islandHour=16
 const afternoon=frame(p)
 assert(morning.z>60&&afternoon.z< -60,'Sun angle changes shadow direction')
 p.y=Transit.H
 AirModels.begin()
 for(let i=0;i<18;i++)AirModels.draw({...p,x:x+i*40,z:z-20},true,true)
 capture()
 assert.equal(count,13)
 assert.equal(uploads.length,12)
 assert.equal(patches[3],0)
 AirModels.begin();capture();assert.equal(count,0)
 console.log('Aircraft mask, translation, gear, sun, altitude, night and traffic passed for',models.length,'models')
}

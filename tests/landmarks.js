// Check the city's reserved lots, placement and rotating geometry against the
// native renderer's real triangle buffer without starting a browser.
const fs=require('node:fs'),assert=require('node:assert/strict')
const wasm=new WebAssembly.Module(fs.readFileSync('vendor/engine.wasm'))
const E=new WebAssembly.Instance(wasm,{}).exports
const modules=['transit','landmarks','aurelia'].map(n=>fs.readFileSync('src/'+n+'.js','utf8'))
const {T,A,city,go}=new Function('E',`
 const {PI,abs,sin,cos,hypot,sqrt,min,max}=Math,tau=PI*2
 const solid=512,cut=1024,paving=1,lawn=2,hedging=3,bark=4,sprays=[5,6],
  glass=[7,8,9,10,11,12,13,14,15],stone=16,lagoon=17,cedar=18
 let x=0,z=0,clock=0
 ${modules.join('\n')}
 return {T:Transit,A:AureliaSights,city:Aurelia,go(X,Z,time=0){x=X;z=Z;clock=time}}
`)(E)
const stride=22,head=17,base=E.appendDistrict(head)
function buffer(start){
 return new Float32Array(E.memory.buffer,base+start*stride*4,(E.size()-start)*stride)
}
const guard=buffer(0)
guard.fill(109)
const centers=A.lots.map(l=>[l.x+80,l.z])
function inspect(start){
 const mesh=buffer(start),peaks=centers.map(()=>0)
 assert(mesh.every(Number.isFinite))
 for(let i=0;i<mesh.length;i+=stride){
  for(let j=i;j<i+18;j+=6){
   const h=mesh[j+1]-T.H
   const site=centers.findIndex(([u,v])=>Math.abs(u-mesh[j])<70.002&&Math.abs(v-mesh[j+2])<70.002)
   assert(site>=0&&h>=0&&h<175,'Vertex protrudes outside the civic square')
   peaks[site]=Math.max(peaks[site],h)
  }
 }
 assert(guard.every(v=>v===109))
 return peaks
}
function scene(x,z,cap,plane=null,time=0){
 E.rewind(head)
 go(x,z,time)
 const blocks=[]
 A.build(plane,head+cap,(...b)=>blocks.push(b))
 assert(E.size()>=head&&E.size()<=head+cap)
 return {blocks,peaks:inspect(head),size:E.size()-head}
}
assert.equal(new Set(A.lots.map(l=>l.name)).size,4)
const heights=[38,87,29,173]
for(const [id,lot] of A.lots.entries()){
 const {x,z,i,j,name}=lot
 assert.equal(x,T.U+2400+i*160)
 assert.equal(z,T.Z+80+j*160)
 assert.equal(city.reserved[i*40+j+20],1,name+' overlaps residential tile')
 const pin=city.poi.find(p=>p.name===name)
 assert(pin&&pin.x===x&&Math.abs(pin.z-z)<70,name+' needs a pin on the adjacent street')
 if(pin.wide)assert(pin.wide.x===x&&Math.abs(pin.wide.z-z)<220,name+' wide view left the approach road')
 for(const cap of [9500,16800]){
  const {blocks,peaks,size}=scene(x,z,cap)
  assert(peaks[id]>heights[id]&&peaks[id]<heights[id]+2,name+' has wrong height')
  assert(size>5000&&blocks.length>=4,name+' fell back to distant geometry')
  for(const [u,v,w,d] of blocks){
   assert(w>0&&d>0)
   assert(Math.abs(u-x-80)+w/2<=56&&Math.abs(v-z)+d/2<=56,name+' blocks the footway')
   const obstruction=T.locations.find(p=>Math.abs(u-p.x)<w/2+2&&Math.abs(v-p.z)<d/2+2)
   assert(!obstruction,name+' blocks '+obstruction?.name)
  }
 }
 const approach=scene(x-400,z,9500)
 assert(approach.peaks[id]>heights[id]&&approach.size<5000)
 assert.equal(approach.blocks.length,0)
 for(const cap of [0,150,900,2100,4600])scene(x,z,cap)
}
const air=scene(T.U-500,T.Z,3000,{alt:900})
assert.equal(air.blocks.length,0)
assert(air.peaks.every((p,k)=>p>heights[k]-.1))

const wheel=A.lots[1]
scene(wheel.x,wheel.z,9500)
const start=E.size()
function motion(time,cap=1850){
 E.rewind(start)
 go(wheel.x,wheel.z,time)
 A.motion(null,start+cap)
 assert(E.size()<=start+cap)
 inspect(start)
 return buffer(start).slice()
}
// Locate one horizontal floor panel in each passenger cabin. Every hinge
// travels along a circle, while each floor keeps its original orientation.
function floors(mesh){
 const result=[]
 for(let i=0;i<mesh.length;i+=stride){
  const [x,y,z]=mesh.subarray(i,i+3)
  if(mesh[i+8]!==z||Math.abs(mesh[i+6]-x-4.55)>.01||Math.abs(mesh[i+14]-z+3.23)>.01)continue
  if(mesh[i+18]!==48||mesh[i+19]!==60||mesh[i+20]!==69)continue
  assert.equal(mesh[i+7],y)
  assert.equal(mesh[i+13],y)
  result.push([y-T.H-46.2+2.95,z-wheel.z-3.23/2])
 }
 assert.equal(result.length,24)
 return result
}
const first=motion(0),a=floors(first),b=floors(motion(93))
for(let k=0;k<a.length;k++){
 const [y,z]=a[k]
 assert(Math.abs(Math.hypot(y,z)-40)<.001)
 assert(Math.abs(b[k][0]+z)<.001&&Math.abs(b[k][1]-y)<.001)
}
assert.deepEqual(motion(372),first)
for(const cap of [0,120,200,900])motion(75,cap)
scene(A.lots[0].x,A.lots[0].z,9500)
const stop=E.size()
A.motion(null,stop+1850)
assert.equal(E.size(),stop,'Wheel survived a scenery change')

// At 375 m the rotor joins the static lot. The same simulation time must
// produce the same suspension points on either side of that transition.
scene(wheel.x-280,wheel.z,9500,null,48)
const from=E.size()
A.motion(null,from+1850)
const rotating=buffer(from).slice()
assert(rotating.length>0)
scene(wheel.x-310,wheel.z,9500,null,48)
const still=buffer(head)
let matches=false
for(let i=0;i<=still.length-rotating.length;i+=stride){
 if(still[i]===rotating[0]&&rotating.every((value,k)=>still[i+k]===value)){
  matches=true
  break
 }
}
assert(matches,'Cabin angle changed on the distance transition')
console.log('Aurelia landmarks passed — four reserved blocks, clear addresses, 24 level cabins and '+air.size+' skyline triangles')

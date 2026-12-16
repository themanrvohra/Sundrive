// Verify sight lines through the shipped 3D models. Run from the
// project root with node tests/designer-cockpit.js (no browser required).
const {readFileSync,readdirSync}=require('node:fs')
const {gunzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
const source=readFileSync('src/x7.js','utf8')
const calibrate=new Function(source.slice(source.indexOf('function calibrateCockpit('),source.indexOf('const localDriver='))+';return calibrateCockpit')()
const dir='dist/coach/'
const names=readdirSync(dir).filter(file=>file.endsWith('.sdc'))
assert.equal(names.length,16)

// Intersect the vertical plane through the driver's eye with each opaque
// triangle. Each intersection blocks an interval of the forward field of
// view. Measure the open angle directly above and below the horizon.
for(const file of names){
 const bytes=gunzipSync(readFileSync(dir+file))
 const compact=bytes.toString('ascii',0,4)==='SDC2',at=8+bytes.readUInt32LE(4)
 const meta=JSON.parse(bytes.toString('utf8',8,at))
 const key=meta.key||'x7'
 const [x,y,z]=meta.eye,rig={key,eye:{x,y,z}}
 calibrate(rig)
 const eye=rig.eye
 assert(Math.abs(eye.x-meta.pivot[0])<.01,key+' steering alignment')
 assert(eye.y>meta.pivot[1]&&eye.z>meta.pivot[2],key+' seat direction')
 assert(rig.focal>0&&rig.gaze>0)
 let offset=at+meta.mesh,above=1,below=1,wheel=0
 const hub=[]
 function read(Type,count){
  const view=new Type(bytes.buffer,bytes.byteOffset+offset,count)
  offset+=(view.byteLength+3)&~3
  return view
 }
 for(const [part,material,uv,colors,vertices,indices] of meta.parts){
  const p=read(compact?Int16Array:Float32Array,3*vertices)
  read(compact?Int8Array:Float32Array,3*vertices)
  read(Float32Array,uv*vertices)
  read(compact?Uint8Array:Float32Array,colors*vertices)
  const faces=read(compact&&vertices<65536?Uint16Array:Uint32Array,indices)
  const mat=meta.materials[material],unit=compact?meta.unit:1
  if(part===meta.centers.length+1){
   wheel+=indices/3
   if(key==='u9'){
    const [,s,c]=meta.axis
    for(let i=0;i<p.length;i+=3){
     const x=p[i]/unit,y=p[i+1]/unit,z=p[i+2]/unit
     if(y*s+z*c>.025)hub.push([x,y*c-z*s])
    }
   }
  }
  if(part||mat.alphaMode==='BLEND')continue
  const x0=eye.x*unit,y0=eye.y*unit,z0=eye.z*unit
  for(let t=0;t<indices;t+=3){
   let a=3*faces[t],b=3*faces[t+1],c=3*faces[t+2]
   if((p[a]<x0)===(p[b]<x0)&&(p[b]<x0)===(p[c]<x0))continue
   if((p[a]<x0)===(p[b]<x0)){const prev=a;a=c;c=prev}
   else if((p[a]<x0)===(p[c]<x0)){const prev=a;a=b;b=prev}
   const u=(x0-p[a])/(p[b]-p[a]),v=(x0-p[a])/(p[c]-p[a])
   const z1=z0-p[a+2]-u*(p[b+2]-p[a+2]),z2=z0-p[a+2]-v*(p[c+2]-p[a+2])
   if(Math.min(z1,z2)<.021*unit)continue
   const h1=(p[a+1]-y0+u*(p[b+1]-p[a+1]))/z1,h2=(p[a+1]-y0+v*(p[c+1]-p[a+1]))/z2
   if(h1*h2<=0)above=below=0
   else if(h1>0)above=Math.min(above,h1,h2)
   else below=Math.min(below,-h1,-h2)
  }
 }
 assert.equal(offset,bytes.length,key+' model size')
 if(key==='u9'){
  assert.equal(wheel,2478,'U9 complete rim, hub, paddles and controls')
  assert(hub.length>=12)
  for(const axis of [0,1]){
   const points=hub.map(p=>p[axis])
   assert(Math.abs(Math.min(...points)+Math.max(...points))<.001,'U9 shaft aligned to hub within 0.5 mm')
  }
 }
 const open=Math.atan(above)+Math.atan(below)
 console.log(key,'clear forward angle',Math.round(open*1800/Math.PI)/10,'degrees')
 assert(above>.02&&below>.02&&open>.18,key+' blocked driver view')
}

// Offline conversion of https://tevy.dev/models/golf-cart/v1/lod1.glb (CC0 1.0)
// Run 'node tools/links-cart.mjs cart1.glb /path/to/basisu' from project root.
// Requires npm meshoptimizer and @napi-rs/canvas. No runtime dependencies.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {MeshoptDecoder} from 'meshoptimizer'
import {createCanvas,loadImage} from '@napi-rs/canvas'
await MeshoptDecoder.ready
const f=readFileSync(process.argv[2]),size=f.readUInt32LE(12),j=JSON.parse(f.subarray(20,size+20)),bin=f.subarray(size+28)
const views=j.bufferViews.map(v=>{
 const p=v.extensions?.EXT_meshopt_compression
 if(!p)return bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)
 const dst=Buffer.alloc(v.byteLength)
 MeshoptDecoder.decodeGltfBuffer(dst,p.count,p.byteStride,bin.subarray(p.byteOffset,p.byteOffset+p.byteLength),p.mode,p.filter)
 return dst
})
const dir=mkdtempSync('./cart-atlas-')
writeFileSync(dir+'/sheet.ktx2',views[j.images[1].bufferView])
execFileSync(resolve(process.argv[3]),['-unpack','-no_ktx','sheet.ktx2'],{cwd:dir})
const sheet=await loadImage(dir+'/sheet_unpacked_rgb_BC1_RGB_0_0_0000.png')
const sz=sheet.width,c=createCanvas(sz,sz).getContext('2d')
c.drawImage(sheet,0,0)
const tex=c.getImageData(0,0,sz,sz).data
rmSync(dir,{recursive:true})
function read(a,i,k=0){
 const {bufferView:v,byteOffset:b=0,componentType:t,type,normalized:n}=j.accessors[a]
 const stride=j.bufferViews[v].byteStride??(type==='SCALAR'?2:4),d=views[v],z=b+stride*i+2*k
 return t===5122?d.readInt16LE(z)/32767:d.readUInt16LE(z)/(n?65535:1)
}
const result=[]
for(const [slot,node] of [0,1,3,5].entries()){
 const {mesh:m,scale:s,translation:o=[0,0,0]}=j.nodes[node]
 let points=[],faces=[]
 for(const p of j.meshes[m].primitives){
  const {POSITION:P,TEXCOORD_0:T,NORMAL:N}=p.attributes
  if(!T)continue // the clear windshield uses simple glazing in the game
  const verts=[]
  for(let i=0;i<j.accessors[P].count;i++){
   let [x,y,z]=o.map((a,k)=>a+s[k]*read(P,i,k))
   if(slot===1)[x,y,z]=[x+.27,1+y*.8+z*.6,.3+z*.8-y*.6]
   verts.push([points.length,read(T,i,0),read(T,i,1)])
   points.push([-x,y,z])
  }
  for(let a=0;a<j.accessors[p.indices].count;a+=3){
   const tri=[0,1,2].map(k=>verts[read(p.indices,a+k)])
   const mean=k=>Math.min(sz-1,Math.round(tri.reduce((n,r)=>n+r[k],0)*sz/3))
   const ix=(mean(2)*sz+mean(1))*4
   const positions=tri.map(t=>points[t[0]]),v=positions[0]
   const [u,w]=[1,2].map(t=>positions[t].map((a,i)=>a-v[i]))
   const nx=u[1]*w[2]-u[2]*w[1],ny=u[2]*w[0]-u[0]*w[2],nz=u[0]*w[1]-u[1]*w[0]
   const light=.87+(.13*nx-.21*ny-.06*nz)/(Math.hypot(nx,ny,nz)||1)
   faces.push([...tri.map(t=>t[0]),...[0,1,2].map(k=>Math.min(255,Math.round((7+tex[ix+k])*light)))])
  }
 }
 const data=Buffer.alloc(points.length*6+faces.length*9)
 let pos=0
 for(const p of points)for(let v of p){data.writeInt16LE(Math.round(v*10000),pos);pos+=2}
 for(const f of faces){
  for(let i=0;i<3;i++){data.writeUInt16LE(f[i],pos);pos+=2}
  for(let i=3;i<6;i++)data[pos++]=f[i]
 }
 console.log(slot,points.length,faces.length)
 result.push([points.length,data.toString('base64')])
}
writeFileSync('src/links-cart.js','// Electric golf cart by tevy.dev • CC0 1.0 • https://tevy.dev/models/golf-cart • see tools/links-cart.mjs\nconst linksMesh='+JSON.stringify(result)+'\n')

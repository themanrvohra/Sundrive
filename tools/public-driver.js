// Local ZIP reader for the authorized BMW X7 M60i from KOElkast1007.
// Only the named parts in this particular Sketchfab export can move.
// No URLs from the model are dereferenced. The archive stays on this device.
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {unzipSync} from 'fflate'

const invalid='Choose the original BMW X7 M60i glTF ZIP with all five textures.'
function check(condition){
 if(!condition)throw Error(invalid)
}
async function unpack(zip){
 check(zip?.byteLength<32*1024*1024&&zip[0]===80&&zip[1]===75)
 const keys=new Set()
 let count=0,size=0,files
 try{
  files=unzipSync(zip,{filter:e=>{
   check(++count<=128&&(size+=e.originalSize)<=32*1024*1024)
   if(!/^(license\.txt|scene\.(?:gltf|bin)|textures\/inmx7m60i_[\w]+\.png)$/.test(e.name))return false
   check(!keys.has(e.name));keys.add(e.name)
   return true
  }})
 }catch{throw Error(invalid)}
 const bin=files['scene.bin'],json=files['scene.gltf']
 const decoder=new TextDecoder()
 check(bin?.length===18182344&&json?.length===383567&&files['license.txt']&&
  decoder.decode(files['license.txt']).includes('5664218111d345c6b79c64ae48c6dd8b'))
 // Ignore archive timestamp, compression and license text formatting.
 if(globalThis.crypto?.subtle){
  const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('')
  check(await digest(json)==='32dbac939fe5242642361fc2031f3403d6534317af8c7d808feb5bed06e20476')
  check(await digest(bin)==='3f97dbec6a054838d950a2b26c5aa07384f14334932dc756c9efc07029c38fcd')
 }
 const asset=JSON.parse(decoder.decode(json))
 check(asset.images.length===5&&asset.nodes.length===279&&asset.meshes.length===185)
 const images=asset.images.map(({uri})=>{
  const image=files[uri]
  check(image&&image[0]===137&&image.length>32)
  const header=new DataView(image.buffer,image.byteOffset)
  check(header.getUint32(16)<=4096&&header.getUint32(20)<=4096)
  return image
 })
 return {asset,bin,images}
}
function collect(asset,bin){
 const {Vector3:V,Matrix4:M,Box3:Box}=T
 const pieces=[],tires=[],visited=new Set(),bounds=new Box(),tmp=new V()
 let steer,rim,verts=0,indices=0
 function read(id,n=3){
  const a=asset.accessors[id],view=asset.bufferViews[a.bufferView]
  const Type=n===1?Uint32Array:Float32Array
  check(a.componentType===(n===1?5125:5126)&&(!view.byteStride||view.byteStride===4*n))
  return new Type(bin.buffer,bin.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),a.count*n)
 }
 function visit(index,parent){
  check(!visited.has(index));visited.add(index)
  const node=asset.nodes[index]
  const matrix=node.matrix?new M().fromArray(node.matrix):
   new M().compose(new V().fromArray(node.translation||[0,0,0]),new T.Quaternion().fromArray(node.rotation||[0,0,0,1]),new V().fromArray(node.scale||[1,1,1]))
  matrix.premultiply(parent)
  if(node.name==='inmx7m60i_steeringwheel')steer=matrix
  if(node.mesh!==undefined)for(const prim of asset.meshes[node.mesh].primitives){
   const a=prim.attributes,material=prim.material,name=node.name
   const p=read(a.POSITION),n=read(a.NORMAL),f=read(prim.indices,1)
   check((verts+=p.length/3)<=360000&&(indices+=f.length)<=1313550)
   const tex=asset.materials[material].pbrMetallicRoughness.baseColorTexture
   const uv=tex?read(a.TEXCOORD_0,2):null,color=a.COLOR_0!==undefined?read(a.COLOR_0,4):null
   const box=new Box(),mean=new V()
   for(let i=0;i<p.length;i+=3){
    tmp.fromArray(p,i).applyMatrix4(matrix)
    box.expandByPoint(tmp);mean.add(tmp)
   }
   mean.multiplyScalar(3/p.length);bounds.union(box)
   if(name.includes('tire_protector'))tires.push(box.getCenter(new V()))
   if(name.includes('steeringwheel')&&name.includes('leather'))rim=box.getCenter(new V())
   pieces.push({name,material,matrix,mean,p,n,uv,color,f})
  }
  for(const child of node.children||[])visit(child,matrix)
 }
 const turn=new M().makeScale(-1,1,-1)
 for(const index of asset.scenes[0].nodes)visit(index,turn)
 check(tires.length===4&&steer&&rim&&indices===1313550)
 const scale=5.181/(bounds.max.z-bounds.min.z)
 const origin=bounds.getCenter(new V())
 origin.y=bounds.min.y
 origin.z=tires.reduce((sum,p)=>sum+p.z,0)/4
 const local=p=>p.sub(origin).multiplyScalar(scale)
 const centers=tires.map(local).sort((a,b)=>a.z-b.z+.1*(a.x-b.x))
 const pivot=local(new V().setFromMatrixPosition(steer))
 const axis=new V().setFromMatrixColumn(steer,2).normalize()
 if(axis.z<0)axis.negate()
 const eye=local(rim).add(new V(0,.323,.57))
 const groups=new Map(),counts=[0,0,0,0,0,0]
 for(const piece of pieces){
  const {name,material,mean,uv,color,p,f}=piece
  let part=0
  if(name.startsWith('m_m_tire_f')||name.startsWith('inmx7m60i_wheel')){
   local(mean)
   const d=centers.map(c=>mean.distanceToSquared(c))
   part=d.indexOf(Math.min(...d))+1
  }else if(name.startsWith('inmx7m60i_steeringwheel_'))part=5
  counts[part]+=f.length/3
  const key=[part,material,!!uv,!!color].join(':')
  if(!groups.has(key))groups.set(key,{part,material,bits:[],nv:0,nf:0})
  const group=groups.get(key)
  group.bits.push(piece);group.nv+=p.length/3;group.nf+=f.length
 }
 check(counts.join(',')==='398017,8014,8014,8014,8014,7777')
 const pivots=[new V(),...centers,pivot]
 // Merge by rigid part, material and vertex layout. Keep original seams,
 // paint, material factors, indexed triangles, colors and texture UVs.
 for(const g of groups.values()){
  const geom=new T.BufferGeometry()
  const positions=new Float32Array(3*g.nv),normals=new Float32Array(3*g.nv),faces=new Uint32Array(g.nf)
  const uv=g.bits[0].uv?new Float32Array(2*g.nv):null
  const rgba=g.bits[0].color?new Float32Array(4*g.nv):null
  let at=0,ix=0
  for(const b of g.bits){
   const nm=new T.Matrix3().getNormalMatrix(b.matrix),reverse=b.matrix.determinant()<0
   for(let i=0;i<b.p.length;i+=3){
    local(tmp.fromArray(b.p,i).applyMatrix4(b.matrix)).sub(pivots[g.part]).toArray(positions,3*at+i)
    tmp.fromArray(b.n,i).applyNormalMatrix(nm).toArray(normals,3*at+i)
   }
   if(uv)uv.set(b.uv,2*at)
   if(rgba)rgba.set(b.color,4*at)
   for(let i=0;i<b.f.length;i+=3){
    faces[ix++]=at+b.f[reverse?i+2:i];faces[ix++]=at+b.f[i+1];faces[ix++]=at+b.f[reverse?i:i+2]
   }
   at+=b.p.length/3
  }
  geom.setAttribute('position',new T.BufferAttribute(positions,3))
  geom.setAttribute('normal',new T.BufferAttribute(normals,3))
  if(uv)geom.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(rgba)geom.setAttribute('color',new T.BufferAttribute(rgba,4))
  geom.setIndex(new T.BufferAttribute(faces,1))
  g.geometry=geom;g.bits=null
 }
 return {centers,pivot,axis,eye,groups}
}
export async function load(bytes){
 const {asset,bin,images}=await unpack(bytes)
 const {centers,pivot,axis,eye,groups}=collect(asset,bin)
 const textures=await Promise.all(images.map(async png=>{
  const image=new Image(),url=URL.createObjectURL(new Blob([png],{type:'image/png'}))
  try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
  const t=new T.Texture(image)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
  return t
 }))
 const root=new T.Group()
 const wheels=centers.map(center=>{
  const yaw=new T.Group(),roll=new T.Group()
  yaw.position.copy(center);root.add(yaw);yaw.add(roll)
  return {yaw,roll,center,radius:center.y}
 })
 const helm={axis,group:new T.Group()}
 helm.group.position.copy(pivot);root.add(helm.group)
 const parents=[root,...wheels.map(w=>w.roll),helm.group]
 for(const {part,geometry:geom,material} of groups.values()){
  const def=asset.materials[material],pbr=def.pbrMetallicRoughness,col=pbr.baseColorFactor||[1,1,1,1]
  const colors=!!geom.attributes.color
  const mat=new T.MeshStandardMaterial({
   name:def.name,side:def.doubleSided?T.DoubleSide:T.FrontSide,vertexColors:!!colors,
   color:new T.Color().fromArray(col),opacity:col[3],transparent:def.alphaMode==='BLEND',
   depthWrite:def.alphaMode!=='BLEND',alphaTest:def.alphaMode==='MASK'?(def.alphaCutoff??.5):0,
   metalness:pbr.metallicFactor??1,roughness:pbr.roughnessFactor??1,
   emissive:new T.Color().fromArray(def.emissiveFactor||[0,0,0]),
   emissiveIntensity:def.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1,
   map:pbr.baseColorTexture?textures[pbr.baseColorTexture.index]:null
  })
  parents[part].add(new T.Mesh(geom,mat))
 }
 return {root,wheels,helm,eye}
}
export function release(node){
 const maps=new Set()
 node?.traverse(m=>{
  m.geometry?.dispose()
  if(m.material?.map)maps.add(m.material.map)
  m.material?.dispose()
 })
 for(const t of maps)t.dispose()
}
export function pose(rig,v){
 const {root,wheels,helm}=rig
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
 const pitch=v.dive+v.grade*c+v.gradeX*s+v.curbPitch
 const lean=v.roll-v.grade*s+v.gradeX*c+v.curbRoll
 root.position.y=v.flipHeight
 root.rotation.set(pitch,-v.yaw,lean+v.flip,'YXZ')
 for(let i=0;i<4;i++){
  const {yaw,center,roll}=wheels[i]
  yaw.position.y=center.y+v.wheelRise[i]-v.curb-(v.curbRoll+v.roll)*center.x+(v.curbPitch+v.dive)*center.z
  yaw.rotation.y=i<2?-Math.atan2(Math.sin(v.steering),Math.cos(v.steering)-center.x*Math.sin(v.steering)/v.wb):0
  roll.rotation.x=-v.wheelRoll[i]
 }
 if(helm)helm.group.quaternion.setFromAxisAngle(helm.axis,-v.steering*13.5)
}
export function create(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setClearColor(0x000000,0)
 const camera=new T.PerspectiveCamera(70,1,.021,64)
 const sun=new T.DirectionalLight(0xfff3dc,1.8)
 const hemi=new T.HemisphereLight(0xe5f1ff,0x72685f,1.1)
 const scene=new T.Scene()
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 const env=pmrem.fromScene(room,.026)
 room.dispose();pmrem.dispose()
 scene.environment=env.texture
 scene.add(hemi,sun)
 let current=null
 return {
  set(rig){
   if(current){scene.remove(current.root);release(current.root,false)}
   current=rig
   scene.add(rig.root)
  },
  render(ctx,v){
   const {w,h,f,dx,dy,dz,a,pitch,cam,night,hazy,sunHeight}=v
   if(!current)return
   pose(current,v)
   if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
   camera.fov=Math.atan(h/(2*f))*360/Math.PI
   camera.aspect=w/h;camera.updateProjectionMatrix()
   camera.position.set(dx,dy,-dz)
   if(cam===2){
    camera.position.copy(current.eye).add(v.adjust).applyEuler(current.root.rotation)
    camera.position.y+=current.root.position.y
   }
   camera.rotation.set(-pitch,-a,0,'YXZ')
   const light=night?.13:hazy?.56:1
   sun.position.set(-.19,Math.max(.15,sunHeight),v.sunZ)
   sun.color.set(sunHeight<.35?0xffd2a6:0xfff8ec)
   sun.intensity=night?.05:hazy?.36:1.87
   scene.environmentIntensity=(.94*light+.085)*(cam===2?1.2:1)
   hemi.intensity=.35+light*.83
   renderer.render(scene,camera)
   ctx.drawImage(renderer.domElement,0,0,w,h)
  },
  dispose(){
   if(current)release(current.root,false)
   env.dispose();renderer.dispose();renderer.forceContextLoss()
  }
 }
}

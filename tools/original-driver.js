// X7 renderer. The source materials and all of the original triangles survive.
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {gunzipSync} from 'fflate'

export async function load(compressed){
 const raw=gunzipSync(compressed)
 if(String.fromCharCode(...raw.subarray(0,4))!=='SDC1')throw Error('Invalid model. Please reload SunDrive.')
 const offset=new DataView(raw.buffer).getUint32(4,true)+8
 const meta=JSON.parse(new TextDecoder().decode(raw.subarray(8,offset)))
 const textures=await Promise.all(meta.textures.map(async([off,size])=>{
  const image=new Image(),url=URL.createObjectURL(new Blob([raw.subarray(offset+off,offset+off+size)],{type:'image/png'}))
  try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
  const t=new T.Texture(image)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
  return t
 }))
 const vec=p=>new T.Vector3(...p),root=new T.Group()
 const wheels=meta.centers.map(p=>{
  const yaw=new T.Group(),roll=new T.Group(),center=vec(p)
  yaw.position.copy(center);root.add(yaw);yaw.add(roll)
  return {yaw,roll,center,radius:center.y}
 })
 const helm={axis:vec(meta.axis),group:new T.Group()}
 helm.group.position.copy(vec(meta.pivot));root.add(helm.group)
 const parents=[root,...wheels.map(w=>w.roll),helm.group]
 let cursor=offset+meta.mesh
 const read=(Type,count)=>{const a=new Type(raw.buffer,cursor,count);cursor+=4*count;return a}
 for(const [part,m,uv,colors,vertices,indices] of meta.parts){
  const def=meta.materials[m],pbr=def.pbrMetallicRoughness,col=pbr.baseColorFactor||[1,1,1,1]
  const geom=new T.BufferGeometry()
  for(const [name,size] of [['position',3],['normal',3],['uv',uv],['color',colors]]){
   if(size)geom.setAttribute(name,new T.BufferAttribute(read(Float32Array,vertices*size),size))
  }
  geom.setIndex(new T.BufferAttribute(read(Uint32Array,indices),1))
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
 if(cursor!==raw.byteLength)throw Error('Incomplete cabin data.')
 return {root,wheels,helm,eye:vec(meta.eye)}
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

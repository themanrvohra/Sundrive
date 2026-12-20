// Designer series. Keep a single vehicle in GPU memory and animate rigid assemblies.
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {gunzipSync} from 'fflate'

// Local collision patches are evaluated against the factory vertex each
// time. Coincident vertices on paint, glass, trim and badges stay together.
// No CPU reskinning or vertex-buffer uploads during a crash.
const folds=`
uniform int hitCount;
uniform vec4 hitSite[12];
uniform vec4 hitLoad[12];
vec3 pressedBody(vec3 p, inout vec3 n){
 vec3 result=vec3(0.);
 for(int i=0;i<12;i++){
  if(i>=hitCount)break;
  vec4 site=hitSite[i],load=hitLoad[i];
  vec2 axis=site.zw,along=vec2(axis.y,-axis.x);
  vec2 delta=p.xz-site.xy;
  float slide=dot(delta,along);
  vec2 rad=delta-along*clamp(slide,-load.z,load.z);
  float rr=load.y*load.y;
  float w=1.-dot(rad,rad)/rr;
  if(w<=0.)continue;
  float pressure=load.x,depth=dot(axis,delta);
  // Spare the safety cell. Buckle a broad fold into the higher part
  // of the bonnet, never random displacements on individual triangles.
  float cell=1.-smoothstep(load.w*.48,load.w*.93,p.y);
  float h=cell*pressure;
  float fold=depth*10.5+slide*.66;
  float ripple=sin(fold);
  vec3 push=vec3(axis.x,.09+.15*ripple,axis.y);
  float force=h*w*w*(.217+.175*abs(axis.y));
  result+=force*push;
  vec2 slope=-4.*rad*(force/(rr*w));
  vec2 crease=force*.15*cos(fold)*(axis*10.5+along*.66);
  n.xz-=slope*dot(n,push)+crease*n.y;
 }
 n=normalize(n);
 return p+result*inversesqrt(1.+dot(result,result)*2.45);
}
`
function dentShader(shader,hits){
 Object.assign(shader.uniforms,hits)
 shader.vertexShader=folds+shader.vertexShader
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    vec3 shellPosition=position;
    if(hitCount>0)shellPosition=pressedBody(position,objectNormal);`)
  .replace('#include <begin_vertex>','vec3 transformed=shellPosition;')
}
function syncCrush(rig,patches){
 const {hitCount,hitSite,hitLoad}=rig.hits
 hitCount.value=Math.min(12,patches?.length||0)
 for(let j=0;j<hitCount.value;j++){
  const [x,z,dx,dz,power,radius,span]=patches[j]
  hitSite.value[j].set(x,-z,dx,-dz)
  hitLoad.value[j].set(power,radius,span,Math.min(2.15,rig.height))
 }
}

// One small, tileable linear-data map per active vehicle. Shared by all
// finishes and released with the body. No extra mesh pass or image fetch.
function finishMap(){
 const n=128,data=new Uint8Array(n*n*4)
 let state=19352
 function noise(){return (state=Math.imul(state,1664525)+1013904223>>>0)>>>24}
 for(let i=0;i<data.length;i+=4)data[i]=noise()
 const at=(x,y)=>data[4*((x&127)+128*(y&127))]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+n*y)
  // Sharp pigment, low ridges, brushed grooves and irregular leather pores.
  data[i+1]=(3*at(x,y)+at(x-1,y)+at(x+1,y)+at(x,y-1)+at(x,y+1))/7
  data[i+2]=(at(x,y)+at(x+1,y)+at(x+2,y)+at(x+3,y)+at(x+4,y))/5
  const p=at(x>>2,y>>2)/255
  data[i+3]=Math.min(255,at(x,y)*.32+data[i+1]*.52+58*p)
 }
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
// Repeat per metre, pigment contrast, relief in metres and pattern index.
function finishRecipe(mat,paint){
 const name=mat.name.toLowerCase()
 if(mat.transparent||mat.alphaTest||mat.emissiveMap||mat.emissive.getHex()||
    /glass|mirror|lens|lamp|light|logo|badge|decal|screen|plate|dial|gauge|chrome/.test(name))return null
 if(paint)return [2.7,.038,.000069,0]
 if(/carbon|crbn|cfk|fiber/.test(name))return [2.8,.49,.00014,3]
 if(/tread|thread|rubber|sidewall|pneu|tyre|goma|tire(?!_hub|_disk|_brake)/.test(name))return [2.1,.24,.00029,1]
 if(/leather|seat|interior|alcantara|fabric|carpet|cloth|trim|vinyl/.test(name))return [2.9,.36,.00036,1]
 if(/rim|rotor|disc|disk|wheel|metal|brushed|alloy|brake/.test(name))return [1.8,.14,.000092,2]
 if(/plastic|matte|grille/.test(name)||mat.roughness>.58&&mat.metalness<.25)return [3.4,.14,.000145,1]
 return null
}
function surfaceShader(shader,texture,recipe){
 shader.uniforms.finishGrain={value:texture}
 shader.uniforms.finishData={value:new T.Vector4(...recipe)}
 shader.vertexShader='varying vec3 stockPoint;\n'+shader.vertexShader
  .replace('#include <uv_vertex>','#include <uv_vertex>\nstockPoint=position;')
 shader.fragmentShader='varying vec3 stockPoint;\nuniform sampler2D finishGrain;\nuniform vec4 finishData;\n'+shader.fragmentShader
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   // Use the factory position before deformation so grain cannot swim
   // during a crash. Screen derivatives keep the weave stable in motion.
   vec2 grainUV=vec2(stockPoint.x+.727*stockPoint.z,stockPoint.y+.686*stockPoint.z);
   vec2 grainWidth=fwidth(grainUV);
   float clarity=1.-smoothstep(.003,.017,max(grainWidth.x,grainWidth.y));
   vec4 fibres=texture2D(finishGrain,grainUV*finishData.x)-.5;
   float ridge=finishData.w<.5?fibres.g:finishData.w<1.5?fibres.a:fibres.b;
   if(finishData.w>2.5){
    vec2 twill=vec2(grainUV.x-grainUV.y,grainUV.x+grainUV.y)*172.;
    vec2 strand=abs(fract(twill)-.5);
    float warp=mod(floor(twill.x)+floor(twill.y),2.);
    float weave=.5-2.*mix(strand.x,strand.y,warp);
    ridge=mix(fibres.b,weave,1.-smoothstep(.001,.004,max(grainWidth.x,grainWidth.y)));
   }
   float threadHeight=ridge*finishData.z;
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec3 a=cross(dy,normal),b=cross(normal,dx);
   float jac=dot(dx,a);
   vec3 gradient=dFdx(threadHeight)*a+dFdy(threadHeight)*b;
   vec3 tilt=clamp(sign(jac)*gradient/max(1.e-12,abs(jac)),vec3(-.20),vec3(.20));
   normal=normalize(normal-tilt*clarity);
   diffuseColor.rgb*=1.+ridge*clarity*finishData.y;
   roughnessFactor=clamp(roughnessFactor+clarity*(.138*ridge+.058*fibres.r),.045,1.);
  `)
}

export async function load(compressed,signal){
 let grain=null
 const field=()=>({value:Array.from({length:12},()=>new T.Vector4())})
 const hits={hitCount:{value:0},hitSite:field(),hitLoad:field()}
 const raw=gunzipSync(compressed)
 const format=String.fromCharCode(...raw.subarray(0,4)),compact=format==='SDC2'
 if(!compact&&format!=='SDC1')throw Error('Invalid model. Please reload SunDrive.')
 const offset=new DataView(raw.buffer).getUint32(4,true)+8
 const meta=JSON.parse(new TextDecoder().decode(raw.subarray(8,offset)))
 const decode=async([off,size])=>{
  if(signal?.aborted)throw Error('Vehicle changed')
  const image=new Image(),url=URL.createObjectURL(new Blob([raw.subarray(offset+off,offset+off+size)],{type:compact?'image/webp':'image/png'}))
  try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
  if(signal?.aborted){image.removeAttribute('src');throw Error('Vehicle changed')}
  const t=new T.Texture(image)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=4;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true
  return t
 }
 // A single cabin may carry 55 maps. Avoid allocating that many decoder
 // workspaces at the same time on phones. Leave desktop loads parallel.
 const textures=[]
 if(signal){
  try{
   for(const part of meta.textures)textures.push(await decode(part))
  }catch(e){
   for(const t of textures){t.dispose();t.image.removeAttribute('src')}
   throw e
  }
 }else textures.push(...await Promise.all(meta.textures.map(decode)))
 const vec=p=>new T.Vector3(...p),root=new T.Group()
 const wheels=meta.centers.map(p=>{
  const yaw=new T.Group(),roll=new T.Group(),center=vec(p)
  yaw.position.copy(center);root.add(yaw);yaw.add(roll)
  return {yaw,roll,center,radius:center.y}
 })
 const helm={axis:vec(meta.axis),group:new T.Group()}
 helm.group.position.copy(vec(meta.pivot));root.add(helm.group)
 const finish=[],parents=[root,...wheels.map(w=>w.roll),helm.group]
 let cursor=offset+meta.mesh
 const read=(Type,count)=>{const a=new Type(raw.buffer,cursor,count);cursor+=(Type.BYTES_PER_ELEMENT*count+3)&~3;return a}
 for(const [part,m,uv,colors,vertices,indices] of meta.parts){
  const def=meta.materials[m],pbr=def.pbrMetallicRoughness,col=pbr.baseColorFactor||[1,1,1,1]
  const geom=new T.BufferGeometry()
  for(const [name,size] of [['position',3],['normal',3],['uv',uv],['color',colors]]){
   if(!size)continue
   const type=compact?({position:Int16Array,normal:Int8Array,color:Uint8Array}[name]||Float32Array):Float32Array
   let a=read(type,vertices*size)
   if(type===Int16Array)a=Float32Array.from(a,x=>x/meta.unit)
   geom.setAttribute(name,new T.BufferAttribute(a,size,type===Int8Array||type===Uint8Array))
  }
  geom.setIndex(new T.BufferAttribute(read(compact&&vertices<65536?Uint16Array:Uint32Array,indices),1))
  const mat=new T.MeshStandardMaterial({
   name:def.name,side:def.doubleSided?T.DoubleSide:T.FrontSide,vertexColors:!!colors,
   color:new T.Color().fromArray(col),opacity:col[3],transparent:def.alphaMode==='BLEND',
   depthWrite:def.alphaMode!=='BLEND',alphaTest:def.alphaMode==='MASK'?(def.alphaCutoff??.5):0,
   metalness:pbr.metallicFactor??1,roughness:pbr.roughnessFactor??1,
   emissive:new T.Color().fromArray(def.emissiveFactor||[0,0,0]),
   emissiveMap:uv&&def.glowMap!=null?textures[def.glowMap]:null,
   emissiveIntensity:def.emissiveTexture&&(!uv||def.glowMap==null)?0:
    Math.min(def.glowMap!=null?1.3:10,def.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1),
   map:pbr.baseColorTexture?textures[pbr.baseColorTexture.index]:null
  })
  const paintable=part===0&&(meta.paint||[12]).includes(m)
  if(paintable){
   finish.push({mat,col:mat.color.clone(),map:mat.map,rough:mat.roughness,metal:mat.metalness,vc:mat.vertexColors})
  }
  const recipe=finishRecipe(mat,paintable)
  if(recipe)grain??=finishMap()
  if(part===0||recipe){
   mat.customProgramCacheKey=()=>('body'+Number(part===0)+'grain'+Number(!!recipe))
   mat.onBeforeCompile=shader=>{
    if(part===0)dentShader(shader,hits)
    if(recipe)surfaceShader(shader,grain,recipe)
   }
  }
  const piece=new T.Mesh(geom,mat)
  piece.userData.factory=mat.map
  if(recipe)piece.userData.finishGrain=grain
  parents[part].add(piece)
 }
 if(cursor!==raw.byteLength)throw Error('Incomplete cabin data.')
 const key=meta.key||'x7'
 const rig={key,root,wheels,helm,hits,eye:vec(meta.eye),height:meta.height||1.835,length:meta.length||5.181,finish}
 if(['tesla','audi'].includes(key))dashboard(rig)
 return rig
}
// The Roadster export has seats but only a blank dash. The live screen,
// fixed fascia and turning yoke have independent transforms.
function dashboard(rig){
 const tesla=rig.key==='tesla',hub=rig.helm.group,carrier=new T.Group()
 carrier.position.copy(hub.position);carrier.rotation.x=-.246
 rig.root.add(carrier)
 const steering=new T.Group();steering.rotation.x=-.245;hub.add(steering)
 const dark=new T.MeshStandardMaterial({color:0x191a1e,roughness:.54,metalness:.12})
 const grip=new T.MeshStandardMaterial({color:0x222226,roughness:.72})
 const brushed=new T.MeshStandardMaterial({color:0xa2abb1,roughness:.24,metalness:.81})
 const black=new T.MeshStandardMaterial({color:0x0b0c12,roughness:.18,metalness:.45})
 const white=new T.MeshBasicMaterial({color:0xf1f5f6})
 function mesh(parent,geometry,mat,x=0,y=0,z=0){
  const obj=new T.Mesh(geometry,mat);obj.position.set(x,y,z);parent.add(obj);return obj
 }
 function pad(parent,x,y,z,w,h,d,r,material){
  const s=new T.Shape(),a=-w/2,b=-h/2,A=-a,B=-b
  s.moveTo(a+r,b);s.lineTo(A-r,b);s.quadraticCurveTo(A,b,A,b+r);s.lineTo(A,B-r);s.quadraticCurveTo(A,B,A-r,B)
  s.lineTo(a+r,B);s.quadraticCurveTo(a,B,a,B-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b)
  return mesh(parent,new T.ExtrudeGeometry(s,{depth:d,bevelSegments:3,curveSegments:8,bevelThickness:.0014,bevelSize:.0014}),material,x,y,z-d)
 }
 function strand(parent,points,r,m){
  const spline=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  mesh(parent,new T.TubeGeometry(spline,Math.max(points.length*6,14),r,10,false),m)
 }
 pad(carrier,0,-.01,-.027,.094,.072,.255,.031,dark)
 if(tesla){
  strand(steering,[[-.156,-.05,.015],[-.131,-.094,.013],[-.079,-.113,.007],[0,-.118,0],[.079,-.113,.007],[.131,-.094,.013],[.156,-.05,.015]],.014,dark)
  for(const sign of [-1,1]){
   const mirrored=a=>a.map(([x,y,z])=>[x*sign,y,z])
   strand(steering,mirrored([[.112,-.095,.013],[.154,-.059,.023],[.16,.014,.028],[.154,.078,.021],[.13,.086,.018]]),.019,grip)
   strand(steering,mirrored([[.114,-.075,.031],[.133,-.048,.041],[.14,.018,.041],[.138,.067,.032]]),.0014,brushed)
   pad(steering,.089*sign,-.009,.014,.13,.043,.023,.014,black).rotation.z=sign*.077
   strand(steering,mirrored([[.043,-.026,.019],[.087,-.027,.019],[.136,-.021,.02]]),.0026,brushed)
   const knob=mesh(steering,new T.CylinderGeometry(.007,.007,.019,28),brushed,sign*.096,-.005,.015);knob.rotation.z=1.57
   for(let j of [-1,1])pad(steering,sign*.115,-.005+j*.008,.016,.005,.001,.001,.0005,white)
  }
 }else{
  mesh(steering,new T.TorusGeometry(.17,.018,16,72),grip)
  pad(steering,0,-.005,0,.32,.055,.024,.016,brushed)
  pad(steering,0,-.078,.009,.032,.164,.028,.013,black)
 }
 pad(steering,0,-.012,.031,.155,.089,.059,.037,dark)
 pad(steering,0,-.009,.032,.144,.079,.003,.031,grip)
 if(tesla){
  strand(steering,[[-.017,.006,.035],[0,.009,.035],[.017,.006,.035]],.0016,brushed)
  strand(steering,[[-.014,.002,.035],[0,.003,.035],[.014,.002,.035]],.002,white)
  strand(steering,[[0,.003,.035],[0,-.019,.035]],.002,white)
 }else for(let i=0;i<4;i++)mesh(steering,new T.TorusGeometry(.01,.0014,8,30),brushed,(i-1.5)*.014,0,.035)
 const z=tesla?-.109:-.206
 pad(carrier,.35,.011,z,1.404,.176,.182,.052,dark)
 pad(carrier,.35,.035,z+.005,1.338,.033,.004,.016,black)
 pad(carrier,.35,.018,z+.008,1.327,.003,.003,.001,brushed)
 for(let i=0;i<2;i++)pad(carrier,.35,.032+i*.009,z+.009,1.328,.001,.004,.0005,dark)
 const lcd=document.createElement('canvas')
 lcd.width=448;lcd.height=600
 const b=lcd.getContext('2d'),map=new T.CanvasTexture(lcd)
 map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false
 const tablet=new T.Group()
 tablet.position.set(tesla?.321:.352,tesla?.031:.073,z+(tesla?.151:.112))
 tablet.rotation.y=-.188
 tablet.scale.setScalar(tesla?.81:.56);carrier.add(tablet)
 pad(tablet,0,0,0,.244,.316,.011,.017,brushed)
 pad(tablet,0,0,.003,.241,.313,.011,.016,black)
 mesh(tablet,new T.PlaneGeometry(.229,.301),new T.MeshBasicMaterial({map}),0,0,.006)
 let last=''
 rig.telemetry=v=>{
  const mph=v.mph|0,gas=Math.round((v.pressure??1)*100),tag=mph+' '+gas+' '+v.gear+' '+v.launch
  if(last===tag)return
  last=tag
  b.fillStyle='#11161e';b.fillRect(0,0,448,600)
  b.textAlign='left';b.fillStyle='#f4f5f5';b.font='bold 23px Arial'
  b.fillText(tesla?'T  E  S  L  A':'A U D I',24,44);b.fillStyle='#94ecd8';b.fillText(v.gear||'D',389,44)
  b.font='600 116px Arial';b.fillStyle='#fff';b.fillText(mph,19,163)
  b.font='bold 24px Arial';b.fillText('MPH',278,160)
  b.fillStyle='#263342';b.fillRect(23,203,402,222)
  b.strokeStyle='#789ab7';b.lineWidth=5
  for(let k=-2;k<=2;k++){
   b.beginPath();b.moveTo(223+k*91,422);b.lineTo(235+k*49,268);b.lineTo(268+k*37,205);b.stroke()
  }
  b.fillStyle='#eaedea';b.beginPath();b.roundRect(198,325,49,78,14);b.fill()
  b.fillStyle='#1b2533';b.fillRect(205,342,35,38)
  b.fillStyle='#b5c0ca';b.font='bold 22px Arial'
  b.fillText(tesla?(v.launch?'LAUNCH ACTIVE':'COMPRESSED GAS'):'POWER',24,470)
  b.fillText((tesla?gas:Math.min(100,Math.round(mph*.6)))+'%',350,470)
  b.fillStyle='#323d4f';b.fillRect(24,486,400,11);b.fillStyle='#71e5ca';b.fillRect(24,486,4*(tesla?gas:Math.min(100,mph*.6)),11)
  b.fillStyle='#c7d3e3';b.font='bold 23px Arial';b.fillText('20°     AUTO          A/C           20°',30,563)
  map.needsUpdate=true
 }
}


export function release(node){
 const maps=new Set()
 node?.traverse(m=>{
  m.geometry?.dispose()
  if(m.userData.factory)maps.add(m.userData.factory)
  if(m.userData.finishGrain)maps.add(m.userData.finishGrain)
  if(m.material?.map)maps.add(m.material.map)
  if(m.material?.emissiveMap)maps.add(m.material.emissiveMap)
  m.material?.dispose()
 })
 for(const t of maps){
  t.dispose()
  if(t.image instanceof HTMLImageElement)t.image.removeAttribute('src')
 }
}
export function paint(rig,color,matte=false){
 for(const {mat,col,map,rough,metal,vc} of rig.finish){
  if(color){
   mat.color.set(color);mat.map=null;mat.roughness=matte?.76:.43;mat.metalness=matte?.12:.31;mat.vertexColors=false
  }else{
   mat.color.copy(col);mat.map=map;mat.roughness=rough;mat.metalness=metal;mat.vertexColors=vc
  }
  mat.needsUpdate=true
 }
}
export function pose(rig,v){
 const {root,wheels,helm}=rig
 syncCrush(rig,v.dents)
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
 const pitch=v.dive+v.grade*c+v.gradeX*s+v.curbPitch
 const lean=v.roll-v.grade*s+v.gradeX*c+v.curbRoll
 root.position.y=v.flipHeight
 root.rotation.set(pitch,-v.yaw,lean+v.flip,'YXZ')
 for(let i=0;i<wheels.length;i++){
  const {yaw,center,roll}=wheels[i]
  const index=i>3?i-2:i,tire=v.tires?.[index],bent=tire?.bent||0,flat=tire?.flat||0
  const side=Math.sign(center.x)
  yaw.position.x=center.x-side*.038*bent
  yaw.rotation.z=side*.174*bent
  yaw.scale.y=1-flat*.145
  yaw.position.y=center.y*yaw.scale.y+v.wheelRise[index]-v.curb-(v.curbRoll+v.roll)*center.x+(v.curbPitch+v.dive)*center.z
  yaw.rotation.y=i<2?-Math.atan2(Math.sin(v.steering),Math.cos(v.steering)-center.x*Math.sin(v.steering)/v.wb):0
  yaw.rotation.y-=side*.067*bent
  roll.rotation.x=-v.wheelRoll[index]
 }
 if(helm)helm.group.quaternion.setFromAxisAngle(helm.axis,-v.steering*(rig.key==='tesla'?2.9:13.5))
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
   pose(current,v);current.telemetry?.(v)
   if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
   camera.fov=Math.atan(h/(2*f))*360/Math.PI
   camera.aspect=w/h;camera.updateProjectionMatrix()
   camera.position.set(dx,dy,-dz)
   if(cam===2){
    camera.position.copy(current.eye).add(v.adjust)
    const look=(1-Math.cos(a-v.yaw))*.5
    camera.position.x*=1-look*look
    camera.position.z-=.099*look
    camera.position.applyEuler(current.root.rotation)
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

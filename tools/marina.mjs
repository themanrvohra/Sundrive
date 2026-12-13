// Original harbor models, authored in metres. The game needs no network,
// package manager, or Three.js installation. To regenerate from the project root:
// npm install --prefix /tmp/sundrive-art three@0.180.0
// THREE_MODULE=/tmp/sundrive-art/node_modules/three/build/three.module.js node tools/marina.mjs
import {writeFileSync} from 'node:fs'
const T=await import(process.env.THREE_MODULE||'three')
const {Vector3:V,BufferGeometry,Float32BufferAttribute,BoxGeometry,CylinderGeometry,CatmullRomCurve3}=T
const cargo={}
const colors=[]
function material(rgb,lit=false){
 const code=rgb+(lit?0x1000000:0)
 if(!colors.includes(code))colors.push(code)
 if(colors.length>255)throw Error('Palette exhausted')
 return colors.indexOf(code)
}
let pts,faces,ids
const vec=arr=>new V(...arr)
function component(name,build){
 pts=[];faces=[];ids=new Map()
 build()
 let header=Buffer.alloc(2)
 header.writeUInt16LE(pts.length/3)
 let coords=Buffer.alloc(pts.length*2)
 pts.forEach((v,i)=>coords.writeInt16LE(v,i*2))
 const tris=Buffer.alloc(faces.length*7)
 faces.forEach(([a,b,c,k],i)=>{
  tris.writeUInt16LE(a,7*i)
  tris.writeUInt16LE(b,7*i+2)
  tris.writeUInt16LE(c,7*i+4)
  tris[7*i+6]=k
 })
 cargo[name]=Buffer.concat([header,coords,tris]).toString('base64')
 console.log(name,faces.length,'triangles',cargo[name].length,'bytes')
}
function mesh(geo,rgb,lit=false){
 let pos=geo.getAttribute('position')
 let point=i=>new V().fromBufferAttribute(pos,geo.index?geo.index.getX(i):i)
 function index(p){
  let q=p.toArray().map(k=>Math.round(k*64))
  let key=q.join()
  if(!ids.has(key)){
   ids.set(key,pts.length/3)
   pts.push(...q)
  }
  return ids.get(key)
 }
 for(let i=0;i<(geo.index?.count??pos.count);i+=3){
  let a=point(i),b=point(i+1),c=point(i+2)
  let n=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
  let lum=lit?1:Math.round((.87+.15*n.y-.08*n.x+.035*n.z)*12)/12
  let shade=[16,8,0].reduce((v,k)=>v|(Math.min(255,Math.round(((rgb>>k)&255)*lum))<<k),0)
  const corners=[index(a),index(b),index(c)]
  if(new Set(corners).size===3)faces.push([...corners,material(shade,lit)])
 }
 geo.dispose()
}
function block(x,y,z,w,h,d,c,lit=false){
 mesh(new BoxGeometry(w,h,d).translate(x,y,z),c,lit)
}
function beam(a,b,w,d,c){
 let A=vec(a),B=vec(b),dir=B.clone().sub(A)
 const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.clone().normalize())
 const m=new BoxGeometry(w,dir.length(),d).applyQuaternion(q)
 mesh(m.translate(...A.lerp(B,.5).toArray()),c)
}
function cable(a,b,r,c){
 let A=vec(a),B=vec(b),dir=B.clone().sub(A)
 const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.clone().normalize())
 let g=new CylinderGeometry(r,r,dir.length(),4,1,true).applyQuaternion(q)
 mesh(g.translate(...A.lerp(B,.5).toArray()),c)
}
const orange=0xd86638,wall=0xe4dfc9,navy=0x213342,blue=0x275168,grey=0x576068,gold=0xfbbc59,window=0x233844
// Twin tapered side frames, diagonal wind braces, trussed cantilever and
// suspended upper stays. Local X is measured from the dock centerline.
component('frame',()=>{
 for(let s of [-1,1]){
  let a=16*s
  block(a,1.27,0,4,1.8,2.8,navy)
  block(a,2.7,0,3.7,1.14,2.53,orange)
  beam([a,3,0],[a*.83,30,0],2.17,1.94,orange)
  beam([a,3,-1.01],[a*.83,30,-1.01],.31,.135,wall)
  beam([a*.925,14.6,0],[a*.43,30,0],.76,.93,orange)
  beam([a*.83,30,0],[13,51,0],1.25,1.24,orange)
  cable([13,51,0],[s<0?-21:55,33.2,0],.155,grey)
  cable([13,51,0],[s<0?-10:39,33.2,0],.119,grey)
 }
 block(13.1,51.19,0,2.2,1.42,1.96,orange)
 block(13.1,52.08,0,.31,.41,.31,0xff5831,true)
 block(17,30,0,78,1.32,1.57,orange)
 block(17,33.3,0,78,.67,1.31,orange)
 for(let i=0;i<16;i++){
  let y=i%2?30.42:33.24,x=-22+i*4.875
  beam([x,y,0],[x+4.875,63.66-y,0],.32,.45,wall)
 }
 block(17,33.95,0,78,.12,1.78,grey)
 block(17,34.91,-.64,78,.076,.088,gold)
 for(let i=0;i<14;i++)block(-22+6*i,34.4,-.64,.088,1.02,.088,gold)
 block(55.69,34.28,0,.34,.66,.34,0xffd695,true)
})
component('cross',()=>{
 for(let s of [-1,1]){
  let a=s*16
  block(a,1.65,0,2.13,1.46,19,orange)
  beam([a*.975,6,-8.5],[a*.838,30,8.5],.68,.81,orange)
  beam([a*.975,6,8.5],[a*.838,30,-8.5],.68,.81,orange)
 }
 for(let x of [-21,-8,11,29,43,55])block(x,33.14,0,.84,.83,17,wall)
 block(13.1,51.19,0,1.74,1.47,17,orange)
 block(-15.7,33.63,0,11.2,.55,17.5,grey)
 block(-15.7,36.5,0,10.5,5.4,12.65,wall)
 block(-15.7,39.36,0,10.84,.43,13.03,blue)
 block(-15.7,37.3,0,10.6,.94,12.8,window)
 block(-15.7,29.26,0,7.8,2.54,15.76,grey)
 block(-15.7,27.89,0,8,.34,16,gold)
 block(-17.6,39.97,3,2.44,1,3.86,grey)
 block(-13.4,39.97,3,2.44,1,3.86,grey)
})
component('trolley',()=>{
 block(0,28.79,0,5.36,1.04,18.45,grey)
 block(0,28.16,0,4.95,.31,15.62,gold)
 block(-2,27.72,-6.69,2.4,.4,2.4,wall)
 block(-2,26.62,-6.69,2.25,1.91,2.25,window)
 block(-2,25.49,-6.69,2.41,.4,2.41,wall)
 block(-2,25.16,-6.69,.78,.22,.36,0xffdfa7,true)
})
// The bow flares outward above the waterline. A narrow sheer curve keeps a
// raised foredeck but allows the full-width parallel body across the hatches.
component('hull',()=>{
 let stations=[[-61,0,2.54],[-57,4.1,2.08],[-52,8.2,1.32],[-44,10.42,.83],[-38,10.55,.79],[39,10.55,.79],[50,10.45,.81],[57,9.8,1],[60,8.34,1]]
 let curve=new CatmullRomCurve3(stations.map(([z,r,y])=>new V(r,y,z)),false,'centripetal')
 let rows=curve.getPoints(32)
 // Limit longitudinal overshoot near the long straight cargo hold.
 for(let p of rows){p.x=Math.min(p.x,10.55);p.y=Math.max(.79,p.y)}
 let pt=(p,r,t,s)=>[p.x*s*r,(p.y+8.9)*t-8.9,p.z+Math.max(0,(-p.z-44)*.09)*(1-t)]
 function patch(a,b,c,d,col){
  let g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute([...a,...b,...c,...d],3))
  g.setIndex([0,1,2,0,2,3]);mesh(g,col)
 }
 for(let i=1;i<rows.length;i++){
  let a=rows[i-1],b=rows[i]
  for(let s of [-1,1]){
   let levels=[[.73,0],[.93,.245],[.945,.296],[1,.935],[1,1]]
   for(let q=1;q<levels.length;q++){
    let l=levels[q-1],h=levels[q]
    let A=pt(a,...l,s),B=pt(b,...l,s),C=pt(b,...h,s),D=pt(a,...h,s)
    if(s<0)patch(B,A,D,C,[0,0x954737,0xb15841,blue,wall][q])
    else patch(A,B,C,D,[0,0x954737,0xb15841,blue,wall][q])
   }
  }
  patch(pt(a,1,1,-1),pt(b,1,1,-1),pt(b,1,1,1),pt(a,1,1,1),0x606b6d)
 }
 block(0,-3.51,59.94,16.68,8.99,.21,blue)
})
component('bridge',()=>{
 block(0,7.65,0,15.1,13.7,12,wall)
 for(let i=0;i<4;i++){
  let y=3.12+i*3.14
  block(0,y,0,15.24,1.03,12.24,window)
  block(0,y-.68,0,15.47,.21,12.57,wall)
 }
 block(0,14.28,0,20.19,.87,13,wall)
 block(0,15.7,-2.1,18.55,2.14,8.8,window)
 block(0,16.97,-2.1,19.26,.51,9.2,wall)
 for(let j=-6;j<=6;j++)block(j*1.43,15.75,-6.57,.108,2.02,.12,wall)
 for(let s of [-1,1]){
  block(s*4,10.18,9,5,18.8,4.52,orange)
  block(s*4,19.76,9,5.17,2.76,4.69,navy)
  block(s*4,16.33,9,5.14,1.75,4.67,wall)
  block(s*9.41,15,-2,.29,.5,.29,s===1?0xff5140:0x8bc997,true)
 }
 block(0,20.44,-4,.33,7.4,.33,wall)
 block(0,19.57,-4,6.01,.24,.22,wall)
 block(0,21.68,-4,2.48,.49,.69,grey)
 block(0,24.25,-4,.22,.38,.22,0xffdfae,true)
})
const runtime=`// East Ferry Pier. Rebuild the inline Three.js meshes with tools/marina.mjs.
// Each part stores shared signed positions at 1/64 m, indexed triangles,
// and a baked palette for faceted steel shading. Decode only once.
const marinaParts=(()=>{
 const palette=__PALETTE__,parts=__PARTS__
 for(let id in parts){
  const raw=Uint8Array.from(atob(parts[id]),c=>c.charCodeAt(0))
  const dv=new DataView(raw.buffer),n=dv.getUint16(0,true),start=2+6*n
  const points=new Float32Array(n*3),faces=new Uint32Array((raw.length-start)/7*4)
  for(let i=0;i<points.length;i++)points[i]=dv.getInt16(2+i*2,true)/64
  for(let j=start,i=0;j<raw.length;j+=7,i+=4){
   faces[i]=3*dv.getUint16(j,true);faces[i+1]=3*dv.getUint16(j+2,true)
   faces[i+2]=3*dv.getUint16(j+4,true);faces[i+3]=palette[raw[j+6]]
  }
  parts[id]={points,faces}
 }
 return parts
})()
const freightFinish=texture(8,(b,n)=>{
 const R=randomStream(17501)
 b.fillStyle='#d4cfca';b.fillRect(0,0,n,n)
 for(let i=3;i<252;i+=8){
  b.fillStyle='#847b71';b.fillRect(i,10,3,236)
  b.fillStyle='#f7f5ee';b.fillRect(i+3,9,2,238)
 }
 for(let j=0;j<130;j++){
  b.fillStyle=R()>.4?'#69433940':'#332e282b'
  b.fillRect(256*R(),8+224*R(),.74+R()*2.2,R()*49)
 }
 for(let i of [0,247]){
  b.fillStyle='#50483d';b.fillRect(0,i,n,9)
  b.fillStyle='#e9e6df';b.fillRect(0,i+1,n,5)
 }
 for(let i of [0,252]){
  b.fillStyle='#4e4b45';b.fillRect(i,0,4,n)
  b.fillStyle='#f7f3ea';b.fillRect(i,2,2,n-5)
 }
 b.fillStyle='#433e38';b.fillRect(19,30,34,34);b.fillRect(210,176,29,53)
 b.fillStyle='#faf6e8';b.font='bold 10px Arial';b.fillText('PFC',24,46)
 for(let i=0;i<5;i++)b.fillRect(214,181+i*8,8+R()*12,2)
})
function marinaScene(A=sin(yaw),B=cos(yaw)){
 if(endless||abs(z+1520)>1420||abs(x-1544)>1420||E.size()>1734000)return
 let dx=1544-x,dz=-1520-z,dist=hypot(dx,dz)
 if(dist>(low?860:1370)||dist>240&&dx*A+dz*B< -104)return
 const detail=dist<(low?208:443),close=dist<(low?150:310)
 function put(part,X,Y,Z){
  let {points:p,faces:t}=marinaParts[part]
  for(let i=0;i<t.length;i+=4){
   let a=t[i],b=t[i+1],c=t[i+2],k=t[i+3]
   E.tri(X+p[a],Y+p[a+1],Z+p[a+2],0,0,X+p[b],Y+p[b+1],Z+p[b+2],1,0,
         X+p[c],Y+p[c+1],Z+p[c+2],1,1,k&16777215,k>16777215?solid:0,0,0,0)
  }
 }
 // Hundreds of container faces share the same extrusion. Write them
 // straight to the engine to avoid building thousands of vertex arrays.
 function wallFace(a,b,c,d,y,t,col,m,u,v){
  E.tri(a,t,b,0,0,c,t,d,u,0,c,y,d,u,v,col,m,0,0,0)
  E.tri(a,t,b,0,0,c,y,d,u,v,a,y,b,0,v,col,m,0,0,0)
 }
 function box(X,Y,Z,w,h,d,col,m=0,u=1,v=1){
  const l=X-w*.5,r=X+w*.5,b=Z-d*.5,f=Z+d*.5,t=Y+h
  wallFace(l,b,r,b,Y,t,dark(col,.82),m,u,v)
  wallFace(l,f,r,f,Y,t,col,m,u,v)
  wallFace(l,b,l,f,Y,t,dark(col,.95),m,u,v)
  wallFace(r,b,r,f,Y,t,dark(col,.72),m,u,v)
  E.tri(l,t,f,0,0,r,t,f,1,0,r,t,b,1,1,col,m&512,0,0,0)
  E.tri(l,t,f,0,0,r,t,b,1,1,l,t,b,0,1,col,m&512,0,0,0)
 }
 const colors=[0xa94937,0x37668a,0x617765,0xc7bbb1,0x40576f,0xaf6637,0x44686b,0x933f39]
 function freight(X,Y,Z,k,height=1){
  const c=colors[k&7]
  box(X,Y,Z,2.446,height*2.606,12.04,c,freightFinish,1,height)
 }
 const deck=.135,ship=sin(clock*.49)*.074,hatch=1.172+ship,X=1530,Z=-1553
 box(1526,-6.82,-1520,52,6.94,130,0x776c5d,stone,9,3)
 rect(1526,-1520,52,130,deck,0x847f79,paving|256,14,29)
 for(let side of [-1,1]){
  let u=X+16*side
  box(u,deck,-1520,.58,.28,129,0x474346)
  rect(u,-1520,.16,129,.42,0xc5c3bc)
  rect(u+side,-1520,.26,129,.15,0xeabd6c)
  put('frame',X,0,Z+side*8.5)
 }
 put('cross',X,0,Z)
 // A moored coastal feeder. Hull, hatches, cargo and bridge move together.
 put('hull',1565,ship,-1520);put('bridge',1565,ship,-1478)
 for(let i=0;i<6;i++){
  let u=Z+12.84*i
  box(1565,.811+ship,u,20.49,.36,12.39,0x5b5f61)
  for(let j=-3;j<=3;j++){
   if(!i&&!j)continue
   let level=1+((i*5+j+13)%3),k=i*i+j*3+4
   if(detail)for(let l=0;l<level;l++)freight(1565+j*2.587,hatch+l*2.61,u,k+l*3)
   else freight(1565+j*2.587,hatch,u,k,level)
  }
 }
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
  let level=1+((i*2+j*7)%3),k=i+j*4
  let a=1504+j*2.67+(i%2?17:0),b=-1532+i*13.14
  if(detail)for(let l=0;l<level;l++)freight(a,deck+l*2.61,b,k+l*5)
  else freight(a,deck,b,k,level)
 }
 // The winch remains attached throughout the cycle. Wait for the load to
 // clear the next stack before traversing, then lower it into the open bay.
 let phase=(clock/39)%1,t=1-abs(phase*2-1)
 function lift(a,b){let q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q)}
 let pick=lift(.055,.348),slide=lift(.353,.652),land=lift(.657,.95)
 let u=1531+34*slide,v=deck+(17-deck)*pick+(hatch-17)*land
 put('trolley',u,0,Z)
 freight(u,v,Z,5)
 box(u,v+2.61,Z,2.54,.47,12.1,0xffb743)
 for(let s of [-1,1])for(let q of [-1,1]){
  let a=u+s*1.09,b=Z+q*5.4
  line([a,v+3.08,b],[u+s*1.75,28.21,b],.051,0x292b2d)
  if(detail)line([a,v+3.08,b],[u+s*1.75,28.21,b-q*1.34],.042,0x393837)
 }
 if(!detail)return
 // Rubber fenders, ropes and bollards run parallel to the ship.
 for(let j=0;j<15;j++){
  let b=-1581+j*8.57
  box(1552.25,-5.83,b,.56,5.76,1.45,0x302f31)
  box(1550.68,deck,b,.83,.47,.83,0x4f5357)
  box(1550.68,.6,b,1,.26,1,0xd59b47)
  if(j===0||j===2)line([1550.68,.57,b],[1560.59,2+ship,-1573],.067,0xa59277)
  if(j===12||j===14)line([1550.68,.57,b],[1558,1.47+ship,-1465],.067,0xa59277)
 }
 box(1558,.79+ship,-1465,.67,.96,.64,0x414749)
 if(!close)return
 for(let j=0;j<16;j++){
  rect(1519.4,-1581+j*8,.2,3.44,.157,0xdedbc7)
  rect(1541.8,-1581+j*8,.2,3.44,.157,0xdedbc7)
 }
 for(let j=0;j<6;j++){
  let u=1502.19,b=-1578+23*j
  rod([u,deck,b],[u,12,b],.22,.1,0x586062,6)
  box(u+.95,11.79,b,2.1,.25,.54,0x535458)
  box(u+1.58,11.67,b,.78,.13,.52,0xffdda7,solid)
 }
 for(let s of [-1,1]){
  box(1565+s*4.41,1.52+ship,-1573,.58,1.19,.56,0x30363a)
  line([1565+s*4.41,2+ship,-1573],[1565,8.2+ship,-1573],.051,0x515652)
 }
 rod([1565,1.4+ship,-1573],[1565,9.44+ship,-1573],.182,.1,0xf3eee1,7)
 box(1565,9.4+ship,-1573,.39,.24,.39,0xffdfa7,solid)
}
`
const result=runtime.replace('__PALETTE__',JSON.stringify(colors)).replace('__PARTS__',JSON.stringify(cargo))
if(result.length>40000)throw Error('Marina asset budget '+result.length)
writeFileSync(new URL('../src/marina.js',import.meta.url),result)
console.log('Generated marina.js',result.length,'bytes')

// Rounded and tapered scene geometry. All detail levels have depth.
function shadeColor(c,k){
 return (min(255,(c>>16)*k)<<16)|(min(255,((c>>8)&255)*k)<<8)|min(255,(c&255)*k)
}
function rod(a,b,r,R,col,n=6,mat=0){
 let d=unit(sub(b,a)),p=cross(d,abs(d[1])<.9?[0,1,0]:[0,0,1]),q=cross(d,p)
 function pt(v,r,s,t){return [v[0]+(p[0]*s+q[0]*t)*r,v[1]+(p[1]*s+q[1]*t)*r,v[2]+(p[2]*s+q[2]*t)*r]}
 let x=pt(a,r,1,0),y=pt(b,R,1,0)
 for(let i=1;i<=n;i++){
  let s=cos(i*tau/n),t=sin(i*tau/n),u=pt(a,r,s,t),v=pt(b,R,s,t)
  quad(x,y,v,u,shadeColor(col,.8+.21*(s*p[1]+t*q[1])-.18*(s*p[0]+t*q[0])),mat)
  x=u;y=v
 }
}
function shell(rings,col,n=8,mat=0){
 let rows=rings.map(([y,w,d,x=0,z=0])=>Array.from({length:n+1},(_,i)=>[x+w*cos(tau*i/n),y,z+d*sin(tau*i/n)]))
 for(let k=1;k<rows.length;k++){
  let a=rows[k-1],b=rows[k]
  for(let i=0;i<n;i++)quad(a[i],a[i+1],b[i+1],b[i],shadeColor(col,.71+.31*k/rows.length-.18*cos((i+.5)*tau/n)),mat)
 }
}
function oval(x,y,z,w,h,d,col,n=7,l=4,mat=0){
 let rings=[]
 for(let i=0;i<=l;i++){let a=i*PI/l;rings.push([y-h*cos(a),w*sin(a),d*sin(a),x,z])}
 shell(rings,col,n,mat)
}
const forest=[],specimens=[],windows=[],units=[],treeTex=[0,1,2,3]
function tree(x,z,h,a){if(x>1244&&abs(z-4080)<16)return;forest.push({x,z,h,a,turn:(x*178.2+z*20.71)%tau})}
// All routes have been laid by the time the collision grid is indexed.
// Test every nearby spline, including the wider road at an intersection.
function plantingClear(X,Z,pad){
 if(abs(Z-4080)<16&&X>1244)return false
 for(const a of lanes.get(cellLane(X,Z))||[]){
  const u=X-a.x,v=Z-a.z,t=clamp(u*a.A+v*a.B,0,a.len)
  if((u-t*a.A)**2+(v-t*a.B)**2<(a.half+pad)**2)return false
 }
 if(Z>=509&&Z<1027&&abs(X)<345){
  if(abs(X-round(X/84)*84)<6.35+pad||abs(Z-516-round((Z-516)/84)*84)<6.35+pad)return false
 }else if(Z>=-598&&Z<178&&abs(X)<514){
  if(abs(X-round(X/84)*84)<9.4+pad||abs(Z-round(Z/84)*84)<9.4+pad)return false
 }
 return !(X<-1500&&Peninsula.surface(X,Z))
}
function settleForest(){
 const retain=(list,test)=>{
  let count=0
  for(const o of list)if(test(o))list[count++]=o
  list.length=count
 }
 retain(forest,o=>plantingClear(o.x,o.z,clamp(o.h*.095,.75,2.6)))
 retain(vergeBeds,([X,Z,a,k])=>plantingClear(X,Z,1.48*k))
 retain(meadow,([X,Z,a,k])=>plantingClear(X,Z,1.22*k))
 for(const {x,z,h} of forest){
  const diameter=clamp(h*.044,.46,1.12)
  wallContact(x,z,diameter,diameter)
 }
}
function palm(x,z,h){rnd();tree(x,z,h,4)}
// Props stay in prototype space. Every view uses the same branch layout.
const catalog=[],assets=[]
function prototypeMesh(make,height,radius,range=1600){
 const start=E.size()
 make()
 let item={start,end:E.size(),height,radius,range,transforms:[]}
 catalog.push(item)
 return item
}
function place(item,x,z,turn=0,scale=1){
 let s=sin(turn)*scale,c=cos(turn)*scale
 item.transforms.push(x,z,s,c)
 E.place(item.start,item.end,x,z,s,c,item.height*scale,item.radius*scale,item.range,item.farStart||0,item.farEnd||0)
}
function randomStream(key){
 return ()=>((key=Math.imul(key,1664525)+1013904223>>>0)/4294967296)
}
// Bark and foliage are baked once. Keep the same texture slots for the
// software rasterizer, instance batches and precomputed canopy shadows.
function trunkSurface(palm){
 return texture(8,(b,n)=>{
  if(surfaceScan(b,n,palm?9:8))return
  let R=randomStream(palm?34:821),image=b.createImageData(n,n),data=image.data
  // The trunk UVs wrap around the girth and repeat along the branch.
  function field(w,h){
   let a=Float32Array.from({length:w*h},()=>R()-.5)
   return (u,v)=>{
    let x=u*w,y=v*h,i=floor(x),j=floor(y),s=x-i,t=y-j
    let l=i&(w-1),r=(i+1)&(w-1),p=(j&(h-1))*w,q=((j+1)&(h-1))*w
    s=s*s*(3-2*s);t=t*t*(3-2*t)
    return (1-t)*(a[p+l]*(1-s)+a[p+r]*s)+t*(a[q+l]*(1-s)+a[q+r]*s)
   }
  }
  let wash=field(8,4),knot=field(32,8),fissure=field(64,16),fiber=field(256,32)
  for(let j=0,m=0;j<n;j++){
   let prev=0
   for(let i=0;i<n;i++,m+=4){
    let x=i/n,y=j/n,a=wash(x,y),d=knot(x,y)
    let u=x+.042*a+.007*d,v=y+.008*d+.003*fiber(x,y)
    let f=fissure(u,y),g=fiber(u,y),base=156+37*a+31*d+24*g+22*(R()-.5)
    if(palm){
     let t=13*(v+.028*a+.011*d)+sin(y*tau*3)*.19,r=t-floor(t)
     base+=39*f+21*g+35*r-89*max(0,1-8*r)+46*max(0,1-12*abs(r-.15))
    }else{
     let crevice=clamp((f+.42*g-.03)*3.9,0,1)
     base+=5*f+18*g-44*crevice+(i?50*(crevice-prev):0)
     prev=crevice
    }
    data[m]=base+17;data[m+1]=base+3;data[m+2]=base*.89+12*a;data[m+3]=255
   }
  }
  b.putImageData(image,0,0)
 })
}
const bark=trunkSurface(false),ringBark=trunkSurface(true)

// Fine lobed leaves, evergreen needles, serrated leaves and palm pinnae.
// All four share a tapered, curved blade rasterizer with folded halves.
function foliageSurface(kind){
 return texture(9,(b,n)=>{
  let R=randomStream(287+kind*439),data=new Uint8ClampedArray(n*n*4)
  // A faint colored gutter stays below every alpha cutoff. It prevents
  // opaque leaves from picking up black fringes in lower-resolution mips.
  for(let i=0;i<data.length;i+=4){
   data[i]=159;data[i+1]=159;data[i+2]=128;data[i+3]=8
  }
  function blade(x,y,X,Y,w,light,curve,style){
   let length=hypot(X-x,Y-y)
   if(length<.4)return
   let u=(X-x)/length,v=(Y-y)/length
   let fold=R()<.5?-1:1,green=.81+.13*R(),warm=.9+.14*R()
   let steps=ceil(length)
   for(let j=0;j<=steps;j++){
    let t=j/steps,k=4*t*(1-t),bend=curve*k
    let cx=x+(X-x)*t-v*bend,cy=y+(Y-y)*t+u*bend
    let width=w,lum=light
    if(style<0)width*=1-.64*t
    else{
     lum*=.78+.29*t+.058*sin(t*7+fold)
     if(style===1)width*=1-.91*t*t*t
     else if(style===3)width*=(.43+.69*k)*(1-t*t*t)
     else{
      width*=sqrt(k)*(style===0?(.75+.19*sin(25*t)+.29*t):1-.29*t)
      if(style===2&&j%3===0)width*=.89
     }
    }
    if(width<=0)continue
    let h=ceil(width)
    for(let p=-h;p<=h;p++){
     let r=p*width/h,ix=(cx-v*r+.5)|0,iy=(cy+u*r+.5)|0
     if(ix<1||ix>=n-1||iy<1||iy>=n)continue
     let idx=(iy*n+ix)*4
     let q=lum*(p*fold>0?.83:1.05)
     if(p===0&&w>2.6)q*=1.21
     else if(style===3)q*=1+.11*sin(r*3.2)
     else if((style===0||style===2)&&(j-floor(abs(r)*.61))%6===0)q*=1.12
     data[idx]=q*warm;data[idx+1]=q;data[idx+2]=q*green;data[idx+3]=255
    }
   }
  }
  if(kind===3){
   // One side of a palm frond. Old and new blades fold at different angles.
   for(let j=0;j<68;j++){
    let t=(j+R()*.5)/68,y=486-t*455,span=(.47+.51*sin(PI*t))*(1-.38*t)
    let x=(394+R()*108)*span,tip=max(2,y-(69+t*142)*span*(.61+R()*.46))
    let curl=(.054+.056*R())*x
    blade(2,y,x,tip,4.6+R()*3.1,118+R()*123,curl,3)
    if(j%4===0)blade(2,y,x*.93,tip+13,2.9,120+R()*85,curl,3)
   }
   blade(6,511,2,4,6,190,1,-1)
  }else{
   let tips=[],pine=kind===1,count=pine?22:16
   let px=256,py=511
   for(let j=0;j<count;j++){
    let t=(j+.2*R())/count,s=j%2?-1:1
    let x=256+17*sin(t*5+kind)*t,y=497-414*t
    blade(px,py,x,y,4.9-3.5*t,121+53*t,0,-1)
    px=x;py=y
    let reach=(110+85*R())*(.68+.44*sin(t*PI))*(1-.58*t*t)
    let X=x+s*reach,Y=max(93,y-47-R()*69),curve=s*(R()-.46)*34
    let lum=142+32*t+51*R(),L=hypot(X-x,Y-y)
    blade(x,y,X,Y,2.46,124,curve,-1)
    for(let k=1;k<=9;k++){
     let a=(k+R()*.36)/9.4,bend=curve*4*a*(1-a)
     let U=x+(X-x)*a-(Y-y)*bend/L,V=y+(Y-y)*a+(X-x)*bend/L
     let angle=s*(.91+(k%2?-.79:.81)+R()*.36)
     let len=22+27*R(),dx=len*sin(angle),dy=-len*cos(angle)
     blade(U,V,U+dx,V+dy,1.2,139,0,-1)
     let m=pine?13:4
     for(let g=0;g<m;g++){
      let t=g/m,theta=angle+(g%2?1:-1)*(.47+.79*R())
      let l=pine?14+R()*16:20+R()*22,w=pine?.66+R()*.81:l*(.162+R()*.14)
      let u=U+dx*t,v=V+dy*t
      let brightness=lum*(.77+.18*a+.1*t+.18*R())
      tips.push([u,v,u+l*sin(theta),v-l*cos(theta),w,brightness,(R()-.5)*w,kind])
     }
    }
   }
   // Draw shadowed innermost shoots first. The open perimeter catches light.
   tips.sort((a,b)=>a[5]-b[5])
   for(let p of tips)blade(...p)
  }
  // Close isolated subpixel cracks at oblique blade angles before baking
  // the mip chain. Keep the open gaps between separate shoots.
  let stride=4*n
  for(let i=stride+4;i<data.length-stride-4;i+=4){
   if(data[i+3]>8||data[i-1]<255||data[i+7]<255||data[i+3-stride]<255||data[i+3+stride]<255)continue
   for(let j=i;j<i+3;j++)data[j]=(data[j-4]+data[j+4])*.5
   data[i+3]=255
  }
  return data
 })
}
// Read the versioned woodland atlas alongside the measured glTF prototypes.
// One 8-bit layer stores 128 colors and a separate coverage bit. The resulting
// 512px layer occupies the old second broadleaf slot in both renderers.
const specimenData=(()=>{
 if(typeof botanicalFile!=='string'||!botanicalFile.length)return null
 let bytes
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(botanicalFile)
 else{
  const file=atob(botanicalFile)
  bytes=new Uint8Array(file.length)
  for(let i=0;i<file.length;i++)bytes[i]=file.charCodeAt(i)
 }
 const view=new DataView(bytes.buffer),library=[]
 const expanded=bytes.length>=12&&view.getUint32(bytes.length-4,true)===0x38325246
 const end=expanded?view.getUint32(bytes.length-8,true):bytes.length
 let offset=0
 function u16(){offset+=2;return view.getUint16(offset-2,true)}
 function metres(){offset+=2;return view.getInt16(offset-2,true)/8192}
 const pos=()=>[metres(),metres(),metres()]
 while(offset<end){
  const n=u16(),m=u16(),uv=u16(),k=u16()
  let xyz=Array.from({length:n},pos)
  if(uv)for(let p of xyz)p.push(u16()/65535,u16()/65535)
  const faces=Array.from({length:m},()=>[u16(),u16(),u16()])
  const crown=Array.from({length:k},()=>[pos(),pos()])
  library.push({xyz,faces,crown})
 }
 if(expanded&&library.length>=49&&bytes.length-end===1024+512*512+12){
  const colors=new Uint32Array(bytes.slice(end,end+1024).buffer)
  const pixels=new Uint32Array(512*512)
  for(let i=0;i<pixels.length;i++)pixels[i]=colors[bytes[end+1024+i]]
  library.pixels=new Uint8ClampedArray(pixels.buffer)
 }
 return library
})()
const sprays=[0,1].map(foliageSurface)
const woodland=specimenData?.pixels?texture(9,()=>specimenData.pixels):0
if(woodland)delete specimenData.pixels
sprays.push(woodland?sprays[0]:foliageSurface(2))
const plume=foliageSurface(3)
// Alpha-tested fern, shrub, flower and native grass subtiles.
const planting=texture(9,(b,n)=>surfaceScan(b,n,14))
// Compact layers shared by soil, asphalt, dunes, waves and nearshore foam.
// They use the existing texture array, with no additional sampler units.
const materialLayers=typeof landscapeAtlas!=='undefined'&&landscapeAtlas?.height>=3072
 ?[16,17,18,19,20].map(tile=>texture(9,(b,n)=>surfaceScan(b,n,tile))):[0,0,0,0,0]
function polar(p,a,r,h){
 return [p[0]+r*sin(a),p[1]+h,p[2]+r*cos(a)]
}
function trunk(curve,n,mat,light){
 for(let i=1;i<curve.length;i++){
  let a=curve[i-1],b=curve[i]
  for(let j=0;j<n;j++){
   let u=tau*j/n,v=tau*(j+1)/n,lum=.67+.26*cos(u-1.1)+.115*sin(j*11)
   let col=shadeColor(light,lum),A=polar(a,u,a[3],0),B=polar(a,v,a[3],0),C=polar(b,v,b[3],0),D=polar(b,u,b[3],0)
   tri(D,C,B,col,mat,j/n,b[1]*6,(j+1)/n,b[1]*6,(j+1)/n,a[1]*6)
   tri(D,B,A,col,mat,j/n,b[1]*6,(j+1)/n,a[1]*6,j/n,a[1]*6)
  }
 }
}
function fan(kind,distant=false){
 // The three streetside palms have different habits. Curving coastal
 // coconut, shorter date palm, and upright folded fan palm.
 const R=randomStream(731+kind*159),h=[.84,.718,.884][kind]
 const lean=[.138,.031,-.035][kind],girth=[.013,.021,.0114][kind]
 const curve=[ [0,-.032,0,.031],[0,.043,0,.022],[lean*.25,.277,0,girth*1.15],
  [lean*.81,h*.76,.009,girth],[lean,h,.016,girth*.92],[lean,h+.047,.016,girth*1.29] ]
 trunk(curve,distant?5:10,ringBark,[0xe2c6ac,0xd0ab83,0xf1d8c1][kind])
 const top=curve.at(-1)
 if(kind===2&&woodland){
  for(let j=0;j<29;j++){
   const a=j*2.399+R()*.38,el=-1.13+j*.095+.18*R()
   const length=.065+R()*.046,radius=.169+R()*.055
   const origin=polar(top,a,length*cos(el),length*sin(el))
   const green=j<4?0xa1794a:j%2?0x93a054:0x849969
   const tint=.91+.16*cos(a)+.19*R()
   const col=shadeColor(green,tint)
   if(distant){
    if(j%4===3)continue
    tri(polar(top,a+1.57,.004,0),origin,polar(top,a-1.57,.004,0),col)
   }else line(top,origin,.003,shadeColor(col,1.11))
   // Radial folds on a bent blade. UVs retain the same pleats at range.
   const n=distant?3:5,l=distant?1:2
   function blade(k,t){
    const side=2*k-1
    const r=radius*(t*(1-.23*side*side))
    const bow=t*t*(.065+.025*side*side)
    const mid=polar(origin,a,r*cos(el)+.018*t,r*sin(el)-bow)
    return polar(mid,a+PI/2,radius*side*(.45+.45*t),-.018*side*side)
   }
   for(let k=0;k<n;k++)for(let m=0;m<l;m++){
    const A=blade(k/n,(m+1)/l),B=blade((k+1)/n,(m+1)/l)
    const C=blade((k+1)/n,m/l),D=blade(k/n,m/l)
    const u=.502+.245*k/n,v=.502+.245*(1-m/l),U=u+.245/n,V=v-.245/l
    const tint=shadeColor(col,1.01+.18*(m+1)/l+.097*cos(k*3.47+j))
    tri(A,B,C,tint,woodland|cut,u,V,U,V,U,v);tri(A,C,D,tint,woodland|cut,u,V,U,v,u,v)
   }
  }
  return
 }
 const n=kind?33:24
 for(let j=0;j<n;j++){
  const a=j*2.399+R()*.34,f=j/n
  const reach=(kind?.252:.343)*(.94+R()*.27)*(.96-.49*f*f)
  const rise=.063+f*(kind?.47:.433),fall=(.394-.242*f+.12*R())*(kind?.87:1)
  const curl=R()*.37-.175,fold=.038+.023*R()
  function point(t,d){
   const width=(kind?.046:.068)*d*(.54+.65*sin(PI*t))
   const r=reach*(t+.064*d*t)
   const x=polar(top,a+curl*t,r,rise*t-fall*t*t-fold*abs(d)*t)
   return polar(x,a+PI/2,width,-.015*d*t)
  }
  const c=j<3?0x816338:j<10?0x536638:j%2?0x708d3e:0x4d7345
  for(let i=0,m=distant?2:5;i<m;i++){
   let u=i/m,v=(i+1)/m
   for(let dir of [-1,1]){
    let A=point(v,0),B=point(v,dir),C=point(u,dir),D=point(u,0)
    let tint=shadeColor(c,1.23+.23*cos(a)+dir*.084+.123*v)
    // Keep a transparent gutter so the central stem cannot wrap onto
    // the other edge of the frond when sampled from a coarse mip.
    const t=.981-.969*v,b=.981-.969*u
    tri(A,B,C,tint,plume|cut,.009,t,.901,t,.901,b)
    tri(A,C,D,tint,plume|cut,.009,t,.901,b,.009,b)
   }
  }
 }
 if(!distant&&!kind)for(let j=0;j<5;j++){
  const p=polar(top,j*2.4,.022,-.026+R()*.023)
  oval(...p,.012,.015,.012,j%2?0x888640:0x646536,5,3)
 }
}
const urbanKit=!!(specimenData&&specimenData.length>=28&&typeof landscapeAtlas!=='undefined'&&landscapeAtlas)
const frontage=urbanKit?texture(9,(b,n)=>surfaceScan(b,n,13)):0
function botanicalMesh(index,mat,col,scale=1,y=0){
 const item=specimenData[index]
 const trunk=mat===bark&&(index<4||index>=28&&index<=34)
 // Slip the root flare below the grass, including the -.112 m field mesh.
 const points=item.xyz.map(v=>[v[0]*scale,(trunk&&v[1]<.024?min(v[1],-.028):v[1])*scale+y,v[2]*scale])
 for(let [i,j,k] of item.faces){
  const a=points[i],b=points[j],c=points[k]
  const normal=unit(cross(sub(b,a),sub(c,a)))
  const intensity=.815+.18*normal[1]+.105*normal[2]-.1*normal[0]
  let u=[],v=item.xyz
  if(index===35||index===36){
   const log=index===36
   for(let p of [a,b,c])
    u.push(log?(abs(normal[1])>.69?p[2]:p[1])*1.63:(abs(normal[2])>.69?p[0]:p[2])*1.73,
     log?p[0]*.83:(abs(normal[1])>.69?p[2]:p[1])*1.34)
  }else if(v[i].length>3){
   // glTF coordinates use the top-left origin of the atlas.
   for(let p of [v[i],v[j],v[k]])u.push(p[3],p[4])
  }else{
   let horizontal=abs(normal[1])>.78,side=abs(normal[2])<abs(normal[0])
   for(let p of [a,b,c])u.push((horizontal||!side?p[0]:p[2])*(trunk?8:1.2),(horizontal?p[2]:p[1])*(trunk?5:1.2))
  }
  tri(a,b,c,shadeColor(col,index<4||index>7?intensity:.84+.16*intensity),mat,...u)
 }
}
function scannedTree(kind,v,far){
 const R=randomStream(901+v*438+kind*613)
 const jacaranda=v===2&&kind%2===0,island=v===2&&!jacaranda
 const id=(jacaranda?28:island?30:v*2)+Number(far),{crown}=specimenData[id]
 const color=(v===0?[0x87a255,0x508054,0xb69959,0x9a5d3d]:
              v===1?[0x76974c,0x57763e,0xab8741,0xb56839]:
              [0x6e9547,0x6d8848,0x7c9356,0x718547])[kind]
 botanicalMesh(id,bark,v===1?0xcfa789:0xd6b397)
 for(let j=0;j<crown.length;j++){
  const [p,q]=crown[j]
  const a=R()*tau,span=[.135,.149,.161][v]*(.81+.29*R())
  const t=clamp(p[1],.244,1)
  if((!far&&(j%2===1||v===2))||(far&&v===2&&j%4===0)){
   const mid=[q[0]*.55+p[0]*.45,(q[1]+t)*.5-.049,q[2]*.55+p[2]*.45]
   if(!far&&j%5===0){
    line(q,mid,v===2?.007:.0052,0x574232)
    line(mid,[p[0],t,p[2]],.0034,0x624834)
   }else line(q,[p[0],t,p[2]],v===2?.0056:.0042,0x624834)
  }
  for(let i=0;i<4;i++){
   const angle=a+i*2.4,s=sin(angle),c=cos(angle),rise=1.34*R()-.48,tilt=.91*(R()-.5)
   const light=.61+.59*t+.24*R()+.13*c
   if(far&&i%2)continue
   const radius=span*(far?1.35:1)
   function point(u,d){
    const reach=u*radius,width=d*radius*.87
    return [p[0]+s*reach+c*width,t+rise*reach+tilt*width-.033*u*u,p[2]+c*reach-s*width]
   }
   const A=point(1,-1),B=point(1,1),C=point(-.44,1),D=point(-.44,-1)
   if(woodland&&v===2&&i===2&&j%2===0){
    const col=shadeColor(jacaranda?0xb5c485:0xb9c779,light)
    const y=(jacaranda?3:131)/512
    // The photographed shoot occupies a half tile, with the stem on
    // the left. Keep the attachment at the inside of the crown.
    tri(A,B,C,col,woodland|cut,.994,y,.994,y+.238,.506,y+.238)
    tri(A,C,D,col,woodland|cut,.994,y,.506,y+.238,.506,y)
   }else{
    const flowering=jacaranda&&kind===2&&t>.46&&(i===0||i===1||j%3===0)
    const tint=flowering?(j%3?0xbe8ad6:0xd5b4ee):color
    quad(A,B,C,D,shadeColor(tint,light),sprays[(i+j)%2?0:2]|cut)
   }
  }
 }
}

function oak(kind,model,distant=false){
 if(specimenData&&(model<2||woodland))return scannedTree(kind,model,distant)
 let R=randomStream(5134+kind*114+model*2221),green=[0x809e39,0x497f3a,0xbb9739,0xb85b24][kind]
 let ext=model===0?1:model===1?.76:1.13
 let x=R()*.064-.032,z=R()*.05-.025
 const base=[[0,0,0,.039],[0,.033,0,.028],[x*.4,.154,z*.49,.021],[x,.321,z,.016],[x+.008,.493,z-.024,.012],[x-.028,.715,z,.007],[x-.016,.876,z,.003]]
 trunk(base,distant?4:8,bark,0xc9a681)
 for(let j=0;j<15;j++){
  let t=j/15,a=j*2.399+R()*.27
  let X=base[j<6?3:j<11?4:5],length=(.221+.09*R())*(1-t*t*.77)*ext
  let b=polar(X,a-.25,length*.52,.107+R()*.026),tip=polar(b,a,length*.46,.037+.119*R())
  if(!distant){
   rod(X,b,.012-t*.007,.008-t*.005,0x624934,4)
   rod(b,tip,.008-t*.005,.003,0x685035,4)
  }else if(j<7)line(X,tip,.012,0x624934)
  // Curved fans follow branch tips. Their orientation never depends on the viewer.
  for(let k=0;k<13;k++){
   let az=k*2.399+a+R()*.35,el=-.74+1.96*k/12+.25*R()
   let origin=polar(tip,az,.034*R(),.014*R()),reach=.125+R()*.117
   let tilt=.8*(R()-.5)
   function v(q,d){
    let r=q*reach,p=polar(origin,az,r*cos(el),r*sin(el)+.198*r-.039*q*q)
    let width=reach*(distant?.78:.56)*d
    return polar(p,az+PI/2,width*cos(tilt),width*sin(tilt))
   }
   let col=shadeColor(green,(.82+.49*t+.32*R()+.13*cos(a)+.26*sin(el)))
   if(!distant||k%3===0)quad(v(1,-1),v(1,1),v(0,1),v(0,-1),col,sprays[k%3]|cut)
  }
 }
}
// Low bromeliads and a slatted crown ring occupy the tree pit, not the
// walking lane. All main-avenue specimens sit on the 16.3 cm sidewalk.
function gardenCrown(x,y,z,size,seed,far=false){
 const P=[x,y,z]
 for(let i=0;i<(far?7:14);i++){
  const a=i*2.399+seed,angle=.11*sin(i+seed),d=size*(.53+.19*cos(3*i+seed)),h=size*(1-.038*i)
  const mid=polar(P,a,d*.55,h*.62),tip=polar(P,a+angle,d,h*(.9+.31*cos(i)))
  const bright=shadeColor(i%2?0x7b9640:0x5d844b,.84+.27*sin(a*.9))
  const edge=s=>polar(mid,a+PI/2,s*d*.169,-.032*size)
  tri(P,edge(1),edge(-1),shadeColor(bright,.58))
  tri(edge(-1),edge(1),tip,bright)
 }
 if(far)return
 const heart=[x,y+size*.7,z]
 for(let j=0;j<8;j++){
  const a=j*2.399+seed
  tri(heart,polar(heart,a+.31,size*.112,size*.29),polar(heart,a-.36,size*.163,size*.39),
    j%2===0?0xffab32:0xe45734)
 }
}
function promenadeBeds(){
 const treePit=far=>{
  const n=far?10:22
  for(let i=0;i<n;i++){
   const v=(j,r,h)=>[r*cos(j*tau/n),h,r*sin(j*tau/n)]
   quad(v(i,.81,.152),v(i+1,.81,.152),v(i+1,.81,.222),v(i,.81,.222),0x4c4f4a)
   quad(v(i,.81,.222),v(i+1,.81,.222),v(i+1,.731,.216),v(i,.731,.216),0x79796b)
   tri(v(i,.731,.212),v(i+1,.731,.212),[0,.175,0],0x725542,bark)
  }
  const nPlants=far?4:7
  for(let i=0;i<nPlants;i++){
   const a=i*tau/nPlants
   gardenCrown(.522*sin(a),.187,.522*cos(a),.32+.089*sin(i),a,far)
  }
 }
 const pit=prototypeMesh(()=>treePit(false),.4,1.14,-99)
 pit.farStart=E.size();treePit(true);pit.farEnd=E.size()
 const sandbed=prototypeMesh(()=>{
  for(let s of [-1,1]){
   for(let k of [-1,1])gardenCrown(s*1.36,.603,k*.48,.8,1.1+k)
   const from=E.size()
   botanicalMesh(39,woodland|cut,W)
   E.pose(from,s*.743,.637,0,0,s*1.17)
  }
 },.97,2.85,-94)
 for(let {x,z,a,turn} of forest){
  if(a!==4)continue
  if(z===-2786)place(sandbed,x,z)
  else if(z>=-588&&z<166&&abs(abs(x)-12.04)<.002)place(pit,x,z,turn)
 }
}
function buildForest(){
 for(let kind=0;kind<6;kind++){
  specimens[kind]=[]
  for(let v=0;v<3;v++){
   // Both meshes reuse the same seeds, trunk curve and leaf origins.
   // Only subpixel twigs and overlapping leaves are thinned in the distance.
   let draw=far=>kind===5?conifer(v,far):kind===4?fan(v,far):oak(kind,v,far)
   let item=prototypeMesh(()=>draw(false),.61,.94)
   item.farStart=E.size();draw(true);item.farEnd=E.size()
   specimens[kind].push(item)
  }
 }
 for(let i=0;i<18;i++){
  let item=specimens[floor(i/3)][i%3]
  for(let k=0;k<12;k++)E.leafMap(i*12+k,item.start,item.end,sin(k*tau/12),cos(k*tau/12))
 }
 let j=0
 for(let o of forest){
  let v=(j++*17+floor(abs(o.x*o.z)))%3,item=specimens[o.a][v]
  let angle=(round(o.turn*12/tau)+12)%12
  place(item,o.x,o.z,angle*tau/12,o.h)
  E.treeShadow((o.a*3+v)*12+angle,o.x,o.z,o.h)
 }
 if(woodland)promenadeBeds()
}
function vegetation(A,B){}
function pane(a,b,c,d,n){
 let p=[...a,...n],q=[...b,...n],r=[...c,...n],s=[...d,...n]
 function glassFace(a,b,c){E.tri(...a.slice(0,5),...b.slice(0,5),...c.slice(0,5),W,tintMat|512,a[5],b[5],c[5])}
 glassFace(p,q,r);glassFace(p,r,s)
}
// Keep the large building meshes intact through the distance. Small,
// repeated street elements have their own culling radii and shared buffers.
const streetAnchors=[],hydrantSites=[],houseSites=[]
function streetFittings(){
 if(!urbanKit)return
 const R=randomStream(28218),stoneTrim=0xbfae96
 const model=(id,h=0,scale=1,color=W)=>botanicalMesh(id,frontage,color,scale,h)
 const hydrant=prototypeMesh(()=>{
  model(10,.16,1.32,0xffaa89);model(11,.16,1.32)
  for(let s of [-1,1])rod([s*.1,.89,.063],[s*.183,.89,.063],.073,.062,0xbd2919,8)
 },.64,1,-92)
 for(let [x,z,t] of hydrantSites){place(hydrant,x,z,t);wallContact(x,z,.38,.38)}
 const cooler=prototypeMesh(()=>{
  model(12,6.42,1.29)
  box(0,6.23,-.13,1.097,.054,.34,0x675f57)
  for(let s of [-1,1])line([s*.358,6.172,0],[s*.358,5.89,-.232],.027,metal)
 },6.47,1.5,-122)
 const planter=prototypeMesh(()=>{
  model(13,.164,1.18)
  for(let i=0;i<12;i++){
   let v=(i-5.5)*.115,r=.85+.14*R()
   front(v,.63,(R()-.5)*.4,.51,r-.431,0x91a556,sprays[i%2]|cut)
   side(v,.63,0,.57,r-.363,0x7f9d54,sprays[i%2]|cut)
  }
 },.66,1.25,-104)
 const lantern=prototypeMesh(()=>{
  model(14,.175)
  shell([[3.33,.088,.088],[3.63,.147,.147],[3.67,.134,.134]],0xffddb1,8,solid)
 },2.06,2.45,-180)
 const cabinet=prototypeMesh(()=>model(15,.157),.79,1.31,-89)
 const cafe=prototypeMesh(()=>{
  for(let i of [16,17,18])model(i,.177,1.22)
  shell([[1.05,.047,.047],[1.19,.055,.055],[1.19,0,0]],0xe4d4b9,7)
 },.69,1.4,-93)
 const picnic=prototypeMesh(()=>{model(19,.202);model(20,.202)},.61,2.13,-139)
 const ingress=prototypeMesh(()=>{
  model(21,.202)
  box(0,.167,.13,2.32,.053,.74,stoneTrim)
  front(0,2.393,-.115,1.461,.144,0x7b5e40)
  box(0,3.011,.121,2.336,.117,.728,0x262527)
  for(let s of [-1,1])box(s*1.219,2.12,.182,.088,.46,.083,bulb,solid)
 },1.69,2.16,-101)
 const bay=prototypeMesh(()=>{
  model(22,4.812)
  box(0,5.03,.02,2.357,.108,.371,stoneTrim)
  for(let s of [-1,1])box(s*.728,4.84,.031,.174,.217,.153,stoneTrim)
 },6.31,2.34,-122)
 const canopy=[0x753928,0x255048,0x172432].map((cloth,i)=>prototypeMesh(()=>{
  for(let j=0;j<12;j++){
   const x=-2.16+j*.36,c=i!==2&&j%2?0xe1d6be:cloth
   quad([x,3.327,0],[x+.36,3.327,0],[x+.36,2.861,1.36],[x,2.861,1.36],c)
   front(x+.18,2.727,1.356,.36,.134,shadeColor(c,.89))
  }
  for(let s of [-1,1]){
   line([2.15*s,2.371,.022],[2.15*s,2.83,1.28],.026,0x352b27)
   tri([2.16*s,3.33,0],[2.16*s,2.85,0],[2.16*s,2.86,1.36],cloth)
  }
 },3.17,2.94,-165))
 const escape=prototypeMesh(()=>{
  const iron=0x322c2b
  for(let k=0;k<=2;k++){
   const y=5.284+k*3.21
   box(0,y,.704,4.35,.134,1.474,iron)
   for(let s of [-1,1]){
    line([s*2.14,y+1.09,0],[s*2.14,y+1.09,1.42],.037,iron)
    line([s*2.14,y+.12,0],[s*2.14,y+1.09,0],.037,iron)
    line([s*1.72,y-.372,0],[s*1.72,y,1.36],.041,iron)
   }
   for(let i=0;i<=18;i++)line([-2.14+i*.238,y,1.42],[-2.14+i*.238,y+1.09,1.42],.019,iron)
   for(let v of [.22,1.09])line([-2.14,y+v,1.42],[2.14,y+v,1.42],.037,iron)
   if(k===2)break
   for(let z of [.29,.92]){
    for(let h of [.119,1.026])line([-1.53,y+h,z],[1.53,y+h+3.21,z],.032,iron)
    for(let i=0;i<14;i++){
     const x=-1.53+i*.218,d=y+.15+.229*i
     if(z<.4)rect(x,.6,.225,.68,d,iron)
     if(i%3===0)line([x,d,z],[x,d+.88,z],.022,iron)
    }
   }
  }
 },8.9,5.58,-184)
 const cornice=prototypeMesh(()=>model(23,4.884,1,stoneTrim),5.31,1.89,-147)
 for(let {X,Z,s,t,h,w,d,id} of streetAnchors){
  const style=glass.indexOf(id),turn=t>0?0:PI,side=s*PI/2
  if(style%3!==0)place(ingress,X,Z+t*13.789,turn)
  else place(ingress,X+s*13.789,Z,side)
  if(R()<.52){
   const shade=canopy[floor(R()*3)]
   for(let a of [-1,1])place(shade,X+s*13.631,Z+a*7.046,side)
   if(R()<.43)place(cafe,X+s*14.56,Z-6.82,0)
  }
  if(R()<.76)place(planter,X+s*6.79,Z+t*14.098,turn)
  if(R()<.29)place(cabinet,X+s*13.98,Z-t*11.42,side)
  if(style===7)continue
  if(h>10&&(style===4||style===3||style===8))place(escape,X+s*w/2,Z,side)
  if(style%3===1){
   place(bay,X+s*w*.25,Z+t*(d*.5+.214),turn)
   place(cornice,X-s*w*.25,Z+t*(d*.5+.103),turn)
  }else if(R()<.57)place(cooler,X-s*w*.32,Z+t*(d*.5+.23),turn)
 }
 const hoop=prototypeMesh(()=>{
  box(0,.173,0,.118,3.45,.12,0x302e2e)
  box(0,3.423,.33,1.816,.982,.087,0xe0ddd2)
  front(0,3.458,.382,1.692,.874,0x384548)
  front(0,3.495,.392,.693,.496,0xf97028)
  front(0,3.542,.4,.61,.409,0x333f41)
  for(let j=0;j<14;j++){
   let point=(i,y,r)=>[sin(i*tau/14)*r,y,.648+cos(i*tau/14)*r]
   line(point(j,3.532,.242),point(j+1,3.532,.242),.021,0xdd531f)
   for(let k of [-1,1])line(point(j,3.534,.237),point(j+k,3.117,.172),.006,0xe8dfd2)
  }
 },2.22,2.67,-106)
 const porchLawn=prototypeMesh(()=>{
  for(let j=0;j<15;j++){
   let x=(R()-.5)*5.5,z=R()*.74,h=R()*.322+.42
   for(let i=0;i<3;i++){
    let t=tau*i/3,base=[x,.197,z],u=polar(base,t,.46,h)
    const c=shadeColor(0x91a258,.83+.34*R())
    quad(polar(u,t-1.5,.274,-.17),polar(u,t+1.5,.274,-.15),polar(base,t+1.5,.335,0),polar(base,t-1.5,.335,0),c,sprays[i%2]|cut)
   }
   let y=.235+h
   line([x,.15,z],[x,y,z],.009,0x485927)
   for(let i=0;i<5;i++){
    const p=t=>[x+.094*sin(t),y+.068,z+.094*cos(t)]
    tri([x,y,z],p(tau*i/5),p(tau*(i+1)/5),j%4===0?0xe66836:0xeaa488)
   }
  }
 },.51,3.63,-81)
 for(let [x,z,s] of houseSites){
  const a=s>0?0:PI
  if(R()<.42)place(hoop,x+3.4,z+s*8.798,a)
  if(R()<.63)place(porchLawn,x-5.75,z+s*8.51,a)
  if(R()<.47)place(picnic,x-2,z-s*9.51,PI/2)
 }
 for(let [x,z] of parks)for(let s of [-1,1]){
  for(let t of [-1,1]){
   let u=x+s*2.48,v=z+t*20.65
   place(lantern,u,v,0);wallContact(u,v,.232,.232)
  }
  if(abs(x)!==378){
   place(picnic,x+14*s,z+13*s,0);wallContact(x+14*s,z+13*s,2.22,3)
  }
 }
}
function store(X,Z,s,t,style){
 // Actual recessed floor space inside the two street-facing sides of each corner.
 rect(X,Z,27,27,.21,0x937866,paving|solid,3,3)
 rect(X,Z,27,27,3.985,0xbca692,solid)
 box(X-s*2.7,.21,Z-t*2.7,21.48,3.71,21.48,0x775f4d,shop|solid,1.8)
 for(let j of [-1,1]){
  let a=j<0?s*PI/2:(t>0?0:PI),x=X+(j<0?13.5*s:0),z=Z+(j<0?0:13.5*t)
  windows.push({x,z,a,style})
  orient(x,z,a,()=>{
   front(0,.2,0,27,.21,0x34303a)
   front(0,3.38,0,27,.66,0x302b35)
   front(0,3.31,0,26.9,.06,0xffc273,solid)
   for(let u=-13.5;u<=13.51;u+=2.7)front(u,.25,.027,.106,3.48,0x222330)
   front(0,2.92,.016,27,.079,0x25212b)
  })
 }
}
const customers=[]
function guest(style){
 let standing=style>=4
 const first=E.size(),shirt=[0x313c5a,0xe4b494,0x9c5b48,0x336e6b,0xe6dace,0x4f4473][style]
 const skin=[0xc68757,0xf6cc94,0x885036,0xbb7756,0xc08a69,0xe7c184][style],y=standing?1.04:.82
 const hair=[0x703719,0x352022,0x1b1c1d,0xad743e,0x1f191c,0x522b1e][style]
 shell([[y-.06,.18,.123],[y+.2,.137,.119,0,.013],[y+.442,.202,.142,0,.045],[y+.54,.179,.096,0,.052],[y+.57,.066,.062,0,.057]],shirt,9,solid)
 rod([0,y+.545,.05],[0,y+.691,.064],.058,.066,skin,8,solid)
 oval(0,y+.715,.083,.098,.131,.106,skin,9,6,solid)
 oval(0,y+.783,.048,.11,.091,.121,hair,8,5,solid)
 oval(0,y+.709,.001,.112,.093,.074,hair,8,4,solid)
 oval(0,y+.698,.186,.013,.018,.02,skin,6,3,solid)
 if(style%2)oval(0,y+.614,-.018,.121,.194,.073,hair,8,5,solid)
 for(let s of [-1,1]){
  oval(s*.042,y+.735,.176,.012,.006,.009,ink,4,2,solid)
  let hand=[s*.108,y+.343,.406],elbow=[s*.26,y+.204,.118]
  rod([s*.169,y+.473,.053],elbow,.073,.049,shirt,7,solid)
  rod(elbow,hand,.052,.031,skin,7,solid)
  oval(...hand,.039,.027,.054,skin,6,3,solid)
  let knee=[s*.123,standing?.682:y-.024,standing?.071:.401],ankle=[s*.122,.302,standing?0:.376]
  rod([s*.095,y,.01],knee,.088,.062,0x303341,7,solid)
  rod(knee,ankle,.068,.044,0x303341,7,solid)
  oval(ankle[0],.267,ankle[2]+.045,.064,.048,.123,0x26252a,7,3,solid)
 }
 return [first,E.size()]
}
function shopUnits(){
 for(let i=0;i<6;i++)customers.push(guest(i))
 for(let variant=0;variant<3;variant++){
  let first=E.size()
  pane([-13.5,.395,0],[13.5,.395,0],[13.5,3.4,0],[-13.5,3.4,0],[0,0,1])
  for(let p=-4;p<=4;p++){
   let x=p*2.7
   if(!p){
    box(0,.23,.02,.062,2.68,.12,metal);for(let k of [-1,1])box(k*.16,1.02,.1,.042,.63,.044,0xbaa387)
    continue
   }
   if(abs(p)>3)continue
   rod([x,3.92,-1.62],[x,2.71,-1.62],.017,.017,0x2a1f20,4,solid)
   rod([x,2.71,-1.62],[x,2.43,-1.62],.069,.292,0xc68b44,8,solid)
   oval(x,2.42,-1.62,.14,.112,.14,0xffedbb,6,3,solid)
   if(variant!==1){
    box(x,1.01,-1.77,1.41,.094,.86,0xc98856,solid)
    box(x,.21,-1.77,.134,.81,.135,0x352424,solid)
    box(x-.17,1.11,-1.71,.112,.154,.112,0xfff2d9,solid)
    for(let q of [-1,1]){
     box(x+q*.91,.21,-1.72,.121,.48,.115,metal)
     box(x+q*.91,.665,-1.72,.46,.08,.51,0x59412d,solid)
     box(x+q*1.09,.684,-1.72,.082,.49,.51,0xb76438,solid)
    }
   }else{
    box(x,.22,-1.77,2.45,1.07,.68,0x855236,solid)
    for(let k=0;k<8;k++)box(x-1+k*.27,1.29,-1.77,.18,.38+.17*sin(k*23),.22,[0xedb772,0xeebdb3,0x3e776b][k%3],solid)
   }
   if(abs(p)===3){
    rod([x, .21,-3.59],[x,.69,-3.59],.18,.23,0xc79060,10,solid)
    for(let j=0;j<13;j++){
     let a=tau*j/13,u=cos(a),v=sin(a),h=.6+.7*sin(j*3.6)**2
     let tip=[x+.44*u,.86+h,-3.59+.44*v],mid=[x+.11*u,.74+h*.84,-3.59+.11*v]
     rod([x,.65,-3.59],mid,.012,.009,0x74803a,4,solid)
     let l=[mid[0]+.107*v,mid[1]+.05,mid[2]-.107*u],r=[mid[0]-.107*v,mid[1]+.05,mid[2]+.107*u]
     tri(mid,l,tip,0x508036,solid);tri(mid,tip,r,0x749346,solid)
    }
   }
  }
  units.push([first,E.size()])
 }
}
function furnish(){
 nearbyShops()
 for(let o of windows){
  let d=(o.x-x)**2+(o.z-z)**2
  let A=sin(o.a),B=cos(o.a)
  if(d<(low?50:ultra?142:97)**2)E.instance(...units[o.style%3],o.x,o.z,A,B)
  if(walkers&&d<(low?32:ultra?74:57)**2){
   let h=abs(floor(o.x*12+o.z*31+o.a*99)),store=o.style%3===1
   for(let i=0;i<(store?1:h%3+1);i++){
    let j=h+i*7,s=(h+(i===2?1:i))%2?1:-1,X=(i===1?-1:1)*(h%2?5.4:-2.7)+(store?0:s*.935)
    let t=store?(j%7-3)*.21:-s*1.52+.21*sin(h*5+i),Z=store?-2.54:-1.726
    E.instance(...customers[store?4+h%2:j%4],o.x+B*X+A*Z,o.z-A*X+B*Z,sin(t+o.a),cos(t+o.a))
   }
  }
 }
}

// Room textures are the far walls of perspective-mapped window recesses.
function furnishHome(b,i){
 const n=512
 const R=randomStream(i*576+112)
 function panel(x,y,w,h,c,r=0){
  b.fillStyle=c;b.beginPath();b.roundRect(x,y,w,h,r);b.fill()
 }
 function light(x,y,r,c){
  let g=b.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(255,180,80,0)');panel(0,0,512,512,g)
 }
 function vertical(y,h,a,c){let g=b.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,c);return g}
 function art(x,y,w,h){
  panel(x+6,y+9,w,h,'#190f1244')
  panel(x,y,w,h,'#392a26');panel(x+4,y+4,w-8,h-8,'#fff3db')
  panel(x+13,y+13,w-26,h-26,'#476071')
  panel(x+w*.44,y+h*.2,29,29,'#fca55e',15)
  for(let j=0;j<7;j++)panel(x+13,y+h*.52+j*4,w-26,3,j%2?'#9baaa0':'#d49b6a')
 }
 function books(x,y,w,h){
  panel(x,y,w,h,'#4b332e');for(let j=0;j<4;j++){
   let a=y+j*h/4
   panel(x,a,w,6,'#ab7451')
   for(let k=x+5;k<x+w-10;k+=11){
    let p=20+R()*44;panel(k,a+h*.25-p,9,p,['#ae6661','#ddd4ab','#5a6464','#946d3e','#2a2532'][floor(R()*5)])
    panel(k,a+h*.25-10,9,2,'#ffe7a4')
   }
  }
 }
 function plant(x,y){
  for(let j=0;j<37;j++){
   let t=R()*6.28;b.fillStyle=j%2?'#424934':'#1a392b';b.beginPath();b.ellipse(x+sin(t)*36,y-32-98*R(),11,42,t,0,tau);b.fill()
  }
  panel(x-27,y-10,54,65,'#b98c6d',7)
 }
 panel(0,0,n,n,vertical(0,n,['#d7b896','#f7cca4','#c4c9c6','#d6b690'][i],['#916244','#785346','#4a536a','#654d3c'][i]))
 panel(0,423,512,89,vertical(423,89,'#3c2a22','#967359'))
 for(let j=0;j<4;j++)panel(0,423+j*j*6,512,2,'#39211f63')
 if(i===0){
  art(171,84,191,145);plant(62,376)
  panel(92,322,347,108,'#392c32',24)
  for(let j=0;j<3;j++){
   panel(104+j*107,288,106,93,vertical(288,93,'#deac72','#8d5940'),12)
   panel(104+j*107,374,106,36,vertical(374,36,'#efb57b','#765046'),9)
  }
  panel(115,336,72,53,'#8b3f2d',13);panel(318,322,79,62,'#504946',16)
  panel(205,461,7,51,'#160d12');panel(355,461,7,51,'#160d12');panel(190,452,184,13,'#55392e')
 }else if(i===1){
  books(22,98,153,324);art(245,124,134,99)
  panel(213,254,268,145,'#493233',11)
  panel(193,357,311,101,'#5c4942',12);panel(189,334,321,99,vertical(334,99,'#fff9e0','#9f9282'),13)
  for(let x of [223,355])panel(x,302,118,59,'#fff4dc',15)
  panel(190,382,317,39,'#985953',6)
 }else if(i===2){
  books(348,51,144,372)
  panel(32,204,195,112,'#151622',4);panel(38,210,183,95,vertical(210,95,'#9ee6fc','#2f5b8f'))
  for(let j=0;j<6;j++)panel(50,241+j*5,81+R()*72,2,'#cde3ff')
  panel(38,343,11,94,'#343340');panel(287,343,11,94,'#343340')
  panel(15,336,305,14,'#493834')
  panel(151,276,111,127,'#252633',32);panel(196,385,19,96,'#201c22')
  plant(441,412)
 }else{
  for(let j=0;j<6;j++){
   panel(17+j*80,58,77,127,'#593a30');panel(17+j*80,303,77,124,'#644839')
   panel(79+j*80,147,4,23,'#dcb778');panel(50+j*80,328,17,5,'#dcb778')
  }
  panel(17,186,476,6,'#ffebb5');panel(8,288,489,17,'#eee1ce')
  plant(400,234);panel(26,366,308,14,'#432b23');panel(113,356,86,12,'#e7d8bd')
 }
 let a=[421,319,131,215][i];panel(a,0,3,113,'#443329')
 light(a,129,208,i===2?'#fff6c076':'#ffcf7ddd')
 panel(a-42,105,87,33,'#51352a',12);panel(a-38,133,79,8,'#fff4ba')
 panel(0,0,512,19,'#31232042')
 let edge=b.createLinearGradient(0,0,512,0)
 edge.addColorStop(0,'#170e1e68');edge.addColorStop(.22,'#140e1100');edge.addColorStop(.78,'#140e1100');edge.addColorStop(1,'#190f1e75')
 panel(0,0,n,n,edge)
}
// Store the near furniture in the room tile's alpha channel. A single
// partially transparent fill keeps the underlying RGB wall art intact
// even where the leaves, stems or furniture legs overlap.
function furnishForeground(b,index){
 const style=index%9
 b.save()
 if(index%2){b.translate(512,0);b.scale(-1,1)}
 b.globalCompositeOperation='destination-out';b.globalAlpha=.59;b.fillStyle='#000'
 b.beginPath()
 function oval(x,y,w,h,a=0){b.moveTo(x+w*cos(a),y+w*sin(a));b.ellipse(x,y,w,h,a,0,tau)}
 function stick(x,y,w,h,a){
  const dx=cos(a)*w*.5,dy=sin(a)*w*.5,u=x-h*sin(a),v=y+h*cos(a)
  b.moveTo(x-dx,y-dy);b.lineTo(x+dx,y+dy);b.lineTo(u+dx,v+dy);b.lineTo(u-dx,v-dy);b.closePath()
 }
 function table(x,y,w){
  b.roundRect(x-w/2,y,w,12,4)
  for(let s of [-1,1])stick(x+s*(w/2-19),y+8,8,127,-s*.11)
 }
 function leaves(x,y){
  for(let j=-2;j<=2;j++){
   const a=j*.39
   stick(x,y,4,77,Math.PI+a)
   oval(x+sin(a)*82,y-cos(a)*82-5,10,31,a)
  }
  b.roundRect(x-22,y-8,44,40,6)
 }
 if(style===0||style===6){
  // Console with a potted plant or a small stack of books.
  const x=style===0?112:179
  table(x,382,174)
  if(style===0)leaves(x-8,350)
  else{
   for(let i=0;i<3;i++)b.roundRect(x-58+i*6,371-i*12,71,11,2)
   b.roundRect(x+38,342,27,41,5)
  }
 }else if(style===1){
  // Sloped lampshade, brass stem and pull cord.
  b.rect(105,218,7,258);b.rect(140,228,3,44);oval(141,273,4,6)
  b.moveTo(75,163);b.lineTo(140,163);b.lineTo(161,234);b.lineTo(54,234);b.closePath()
 }else if(style===2||style===8){
  // Upholstered backs step in front of the desk or easel.
  const x=style===2?366:147
  b.roundRect(x-54,336,108,104,21);b.roundRect(x-62,415,124,25,9)
  for(let s of [-1,1])stick(x+s*42,438,9,68,-s*.13)
 }else if(style===3){
  // Counter stool with low back and rail.
  b.roundRect(128,356,98,29,8);b.roundRect(119,407,116,13,5)
  for(let s of [-1,1])stick(177+s*30,382,8,105,-s*.17)
 }else if(style===4){
  // Sideboard, a wide vase and a slender bottle.
  b.roundRect(39,375,178,110,5);b.rect(33,368,190,8)
  oval(104,344,26,26);b.rect(94,302,20,28)
  b.roundRect(143,316,24,53,8);b.rect(149,291,12,29)
 }else if(style===5){
  // Reading table and gooseneck lamp.
  table(146,398,181)
  stick(109,395,7,91,3.53);stick(145,314,7,58,-1.19)
  oval(204,342,31,13,.42);oval(109,393,26,6)
 }else{
  // Hanging planter.
  for(let s of [-1,1])stick(119,11,3,158,-s*.16)
  oval(119,170,37,17);oval(120,191,22,22)
  for(let j=0;j<12;j++)oval(140+sin(j*.91)*32,171+7*j,7,16,j*.72)
 }
 b.fill();b.restore()
}
// Four 512 px layers. Each painted interior gets a 170 px tile. Two
// residential pages, one office page and the existing terminal page.
const apartments=Array.from({length:4},(_,page)=>texture(9,b=>{
 const grid=3,size=512/grid
 const scenes=[[-4,-3,-2,-1,16,17,18,19,20],[0,1,2,3,21,22,23,24,25],[4,5,6,7,26,27,28,29,30],[8,9,10,11,12,13,14,15]][page]
 for(let slot=0;slot<scenes.length;slot++){
  const i=scenes[slot],R=randomStream(2589+i*73)
  b.save();b.translate((slot%grid)*size,floor(slot/grid)*size);b.scale(1/grid,1/grid);b.beginPath();b.rect(0,0,512,512);b.clip()
  if(i<0){furnishHome(b,slot);furnishForeground(b,slot);b.restore();continue}
  const oak='#a87550',iron='#222937',paper='#f6e7cd',gold='#ffca6d',teal='#346368',sky='#91c5ed',walnut='#513731'
  function panel(x,y,w,h,c,r=0){
   b.fillStyle=c
   if(r){b.beginPath();b.roundRect(x,y,w,h,r);b.fill()}else b.fillRect(x,y,w,h)
  }
  function label(x,y,n,c,txt,w=400){
   b.fillStyle=c;b.font='bold '+n+'px Arial';b.fillText(txt,x,y,w)
  }
  function grad(y,h,c,end){
   const g=b.createLinearGradient(0,y,0,y+h);g.addColorStop(0,c);g.addColorStop(1,end);return g
  }
  function disc(x,y,w,h,c,a=0){
   b.beginPath();b.ellipse(x,y,w,h,a,0,tau);b.fillStyle=c;b.fill()
  }
  function wash(x,y,r,color){
   const g=b.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#ffc58900');panel(0,0,512,512,g)
  }
  function chair(x,y,c){
   panel(x-31,y,7,65,iron);panel(x+20,y,7,65,iron)
   panel(x-39,y-77,78,78,c,12);panel(x-42,y-9,85,15,c,5);panel(x-34,y-73,68,4,'#fff4cd36')
  }
  function pot(x,y){
   for(let t=-3;t<=3;t++)disc(x+t*9,y-37-R()*34,13,46,t%2?'#284837':'#55734c',t*.39)
   panel(x-25,y-13,50,53,paper,8);panel(x-26,y-11,52,8,'#d6af86')
  }
  function counter(y,col){
   panel(27,y,458,455-y,col);panel(27,y,458,18,'#130e1838')
   for(let x=26;x<481;x+=33)panel(x,y,3,454-y,'#000a1e24')
   panel(18,y-10,476,16,paper);panel(24,443,464,8,iron)
  }
  function monitor(x,y,c){
   panel(x-6,y-41,12,41,iron);panel(x-30,y-4,60,4,iron)
   panel(x-55,y-91,110,70,iron,4);panel(x-50,y-86,100,60,c)
   for(let j=0;j<4;j++)panel(x-41,y-77+j*12,31+R()*51,4,'#fff6')
  }
  function shelves(x,y,w,n,goods){
   for(let l=0;l<n;l++){
    const row=y+65*l;panel(x,row-63,w,66,'#27232899')
    for(let a=x+5;a<x+w-14;){
     let size=8+R()*15,h=23+R()*36
     panel(a,row-h,size,h,[oak,teal,paper,'#b7523e',iron,gold][floor(R()*6)],goods?4:0)
     panel(a,row-h+7,size,goods?12:4,'#fff8');a+=size+2
    }
    panel(x-4,row,w+8,6,goods?paper:walnut)
   }
  }
  function board(x,y,w,n,title){
   panel(x,y,w,n*26+52,iron,5);label(x+14,y+32,22,gold,title,w-28)
   for(let j=0;j<n;j++){
    let v=y+47+26*j
    panel(x+7,v,w-14,22,j%2?'#344052':'#212f43')
    label(x+13,v+17,15,paper,['07 42    TOKYO     A8','08 21    MIAMI     C2','08 36    DENVER   E4','09 13    ROME      A7','10 26    PARIS     B2'][j%5],w*.68)
    panel(x+w*.78,v+8,w*.15,6,j%3?'#64d0bf':gold)
   }
  }
  function beam(x,y,u,v,width,tint){
   b.beginPath();b.moveTo(x,y);b.lineTo(u,v);b.lineWidth=width;b.strokeStyle=tint;b.stroke()
  }
  function print(x,y,w,h,hue){
   panel(x+6,y+8,w,h,'#10091845')
   panel(x,y,w,h,walnut);panel(x+4,y+4,w-8,h-8,paper);panel(x+12,y+12,w-24,h-24,hue)
   disc(x+.57*w,y+.36*h,.16*w,.16*w,gold)
   beam(x+14,y+h*.73,x+w-14,y+h*.55,10,'#254046')
   beam(x+14,y+h*.81,x+w-14,y+h*.69,6,'#ad6953')
  }
  function lamp(x,y){
   disc(x,444,38,5,iron);panel(x-3,y,6,444-y,walnut)
   wash(x,y+16,146,'#ffc16fd9');panel(x-42,y-33,84,53,grad(y-33,53,'#926944','#fed195'),5)
   panel(x-42,y+17,84,4,'#fff2c7')
  }
  function pendant(x,y){
   panel(x-2,0,4,y,iron);wash(x,y,170,'#ffcc7ba2')
   disc(x,y-10,37,25,walnut);panel(x-40,y-8,80,11,iron,4);disc(x,y+3,34,5,'#fff3bb')
  }
  function cabinet(x,y,w,h,c){
   panel(x+5,y+10,w,h,'#22131a38')
   panel(x,y,w,h,walnut)
   for(let j=0;j<2;j++){
    let u=x+4+w*.5*j
    panel(u,y+4,w*.5-8,h-8,c);panel(u,y+4,w*.5-8,8,'#fff4d23b')
    disc(u+(j?10:w*.5-18),y+.52*h,4,4,gold)
   }
  }
  const office=page>=2
  panel(0,0,512,512,grad(0,456,[paper,'#b48168','#babfab','#dad1c5','#bec9cb','#d6cbb6','#728595','#f8deb4'][i%8],office?'#6e7375':'#835544'))
  if(office)for(let x=12;x<512;x+=69)panel(x,0,2,465,'#26364a29')
  panel(0,442,512,12,iron);panel(0,454,512,58,grad(454,58,'#3b3435',office?'#828892':oak))
  disc(262,459,241,23,'#1b131755')
  if(i===16){
   // Corner den with low media unit, television, book tower and chaise.
   panel(0,0,512,442,'#293c48')
   shelves(26,135,104,5,false)
   panel(174,100,282,169,'#11151d',7);panel(182,108,266,151,grad(108,151,'#1d364a','#754957'))
   disc(383,177,31,31,'#f9a17e');panel(182,204,266,55,'#234557')
   for(let k=0;k<9;k++)panel(352+R()*28,205+5*k,45*R(),2,'#ec906f')
   wash(321,180,217,'#60b4d52b')
   cabinet(154,335,316,88,oak);panel(242,320,163,14,iron,6);pot(79,407)
   panel(84,388,227,107,'#71423e',21);panel(305,415,155,69,'#945548',16)
   panel(108,379,96,61,'#b18670',13)
  }else if(i===17){
   // Laundry room with worktop, stacked linens and two front loaders.
   panel(0,0,512,442,'#718387');cabinet(34,62,144,130,'#dfdacc');cabinet(330,62,148,130,'#dfdacc')
   for(let y of [116,191]){panel(178,y,152,8,oak);for(let j=0;j<3;j++)panel(206,y-13*(j+1),99,12,j===1?teal:paper,6)}
   for(let x of [72,267]){
    panel(x,267,177,176,'#cfcdc2',5);panel(x+9,281,159,23,'#7a8587')
    disc(x+88,365,58,58,iron);disc(x+88,365,47,47,grad(327,82,'#759197','#1d2d3b'))
    disc(x+88,383,39,19,'#c6d8d75e');disc(x+140,292,8,8,paper)
   }
   panel(53,252,410,15,walnut);for(let x of [93,137,181])panel(x,207+R()*9,34,45,teal,7)
   disc(378,234,45,17,'#caa277')
  }else if(i===18){
   // Slatted breakfast nook with built-in bench and tulip table.
   for(let j=0;j<18;j++)panel(j*30,0,4,330,'#622b242d')
   print(107,87,127,160,'#52838a');print(272,87,127,160,'#975145')
   panel(23,286,465,149,walnut,14);for(let x of [34,184,334])panel(x,279,145,105,'#34676a',16)
   panel(36,370,441,25,'#62938c',11);panel(186,330,144,41,'#b77253',10)
   disc(229,451,88,9,iron);panel(215,349,28,99,iron)
   disc(229,351,182,16,walnut);disc(229,346,180,14,paper);disc(187,334,43,11,'#884e3d')
   for(let x of [157,180,203])disc(x,321+R()*7,14,14,gold)
   panel(303,314,32,32,teal,7);pendant(252,127)
  }else if(i===19){
   // Sunroom with hanging planters, a tiered pot stand and a rattan chair.
   panel(0,0,512,442,grad(0,440,'#87a899','#465d52'))
   for(let x of [42,145,352,457])panel(x,0,7,441,'#f7cf8c5e')
   for(let x of [97,264,397]){
    let y=101+R()*86;beam(x-22,0,x-22,y,3,walnut);beam(x+22,0,x+22,y,3,walnut);pot(x,y)
   }
   for(let y of [307,420]){panel(39,y,237,11,oak);for(let x of [47,260])panel(x,y,9,454-y,walnut)}
   for(let x of [88,163,235])pot(x,265+R()*6)
   pot(156,394);pot(61,407);chair(380,383,'#aa653f')
   for(let x=349;x<416;x+=8)panel(x,318,3,55,'#ecc68280')
   pot(442,418)
  }else if(i===20){
   // Painter's studio. The easel and canvas sit in front of stored work.
   print(22,124,135,148,teal);print(371,68,118,158,'#ac5e45')
   beam(90,459,231,66,11,walnut);beam(339,457,231,66,11,walnut)
   panel(133,137,193,208,paper);panel(144,148,171,186,'#546278')
   disc(216,233,55,63,'#bc985b');disc(246,253,56,42,'#813f3c',-.52);disc(241,215,20,48,teal,.29)
   panel(111,339,247,14,oak);panel(368,308,143,137,walnut)
   for(let x of [398,459]){
    for(let j=0;j<7;j++)beam(x,297,x+R()*44-22,238+R()*23,4,j%2?oak:iron)
    panel(x-19,277,38,32,teal,5)
   }
   disc(90,362,57,12,walnut);for(let s of [-1,1])beam(90+s*28,365,90+s*48,461,9,walnut)
  }else if(i===21){
   // Double-height bunks with a ladder and two reading sconces.
   panel(0,0,512,442,'#394f64')
   for(let y of [222,417]){
    panel(56,y-26,361,35,paper,8);panel(73,y-51,92,35,'#e8d4af',10)
    panel(175,y-40,242,51,y<300?'#b07447':'#669799',7)
    panel(40,y,399,24,walnut);panel(94,y-88,7,22,oak)
    wash(95,y-80,101,'#ffbd5bbc');panel(74,y-90,42,18,paper,6)
   }
   for(let x of [46,417])panel(x,52,17,393,oak)
   panel(57,168,359,12,oak)
   for(let x of [284,367])panel(x,148,11,306,'#be9064')
   for(let y=192;y<443;y+=49)panel(286,y,84,10,'#b99469')
  }else if(i===22){
   // Listening room with record sleeves, turntable and floor speakers.
   for(let j=0;j<3;j++)print(43+j*149,99,127,129,[teal,'#8a5245','#6d597b'][j])
   for(let x of [41,395]){panel(x,267,76,179,walnut);for(let y of [308,376]){disc(x+38,y,30,30,iron);disc(x+38,y,14,14,'#666470')}}
   cabinet(130,345,252,98,oak)
   panel(147,318,133,27,iron,4);disc(209,319,50,8,'#15121b');disc(209,318,14,5,gold)
   beam(272,302,228,319,5,paper);panel(298,299,74,45,iron)
   for(let x of [316,349])disc(x,321,10,10,'#979995')
   lamp(75,185)
  }else if(i===23){
   // Primary suite with a padded headboard, quilt and bedside tables.
   panel(0,0,512,441,grad(0,440,'#705957','#3d343b'));print(165,51,182,127,'#426370')
   panel(86,205,340,212,'#38282d',22)
   for(let x=91;x<418;x+=47)panel(x,209,44,140,'#947265',15)
   for(let x of [24,417]){cabinet(x,358,72,74,oak);pendant(x+35,251)}
   panel(83,328,345,112,'#efe0c3',19);for(let x of [104,259])panel(x,291,148,65,paper,18)
   panel(77,352,358,93,grad(352,93,'#799391','#334d50'),14)
   for(let y=365;y<440;y+=22)panel(79,y,354,3,'#bdd6ca55')
   panel(79,385,354,29,'#c49b7d')
  }else if(i===24){
   // Entry mudroom with an arched mirror, coats, boots and bench.
   panel(60,62,153,314,walnut,75);panel(69,71,135,296,grad(71,296,'#c3d3cb','#455564'),68)
   panel(235,115,230,13,walnut);for(let x of [275,358,428]){
    disc(x,135,9,9,iron);beam(x,135,x,156,3,paper)
    panel(x-27,153,55,103+R()*63,x===358?teal:walnut,17)
    panel(x-22,169,7,87,'#fff1cd35')
   }
   for(let x of [134,424])panel(x,360,15,90,walnut)
   panel(118,348,338,21,oak);panel(139,332,115,15,teal,6)
   for(let x of [211,259,342,385]){panel(x,398,19,41,iron,6);panel(x,427,38,16,iron,6)}
   pot(67,406)
  }else if(i===25){
   // Galley with a tiled splashback, hood, pan rail and kitchen island.
   for(let j=0;j<13;j++){panel(j*40,169,2,162,'#54423f55');panel(0,168+j*14,512,2,'#9773655c')}
   for(let x of [18,340])cabinet(x,38,151,133,teal)
   panel(216,0,75,101,iron);panel(184,92,137,44,'#6c7577');panel(184,128,137,10,paper)
   panel(23,184,161,6,walnut);for(let x of [54,111,163]){panel(x,184,5,42,iron);disc(x,234,24,24,'#925034')}
   cabinet(22,312,468,130,teal);panel(14,297,484,17,paper)
   panel(184,319,141,126,iron);panel(197,350,115,75,'#505257')
   for(let x of [204,233,263,294])disc(x,335,6,6,paper)
   panel(215,265,81,32,walnut,5);panel(211,262,89,5,iron);pot(389,262)
   panel(48,387,241,105,oak);panel(39,375,256,17,paper)
   pendant(108,95);pendant(380,95)
  }else if(i===26){
   // Architecture studio with plan boards and a skyline model.
   for(let x of [30,265]){
    panel(x,68,210,175,'#284669')
    for(let j=0;j<4;j++){panel(x+14+j*45,83,2,140,sky);panel(x+14,85+j*37,181,2,sky)}
    for(let j=0;j<6;j++)panel(x+24+R()*122,91+R()*83,19+R()*42,22+R()*28,'#c5e8ed62')
   }
   for(let x=60;x<440;x+=38){let h=21+R()*112;panel(x,350-h,31,h,paper);panel(x+24,350-h,7,h,'#d2a67d')}
   counter(354,walnut);chair(335,404,teal)
  }else if(i===27){
   // Staff kitchen and coffee machine.
   for(let x of [37,275])cabinet(x,63,199,126,'#e6e0d2')
   panel(68,228,121,87,iron);panel(88,259,80,49,'#525966');disc(165,245,6,6,gold)
   for(let x of [110,148,238,283])panel(x,286,28,28,paper,4)
   pot(410,277);counter(325,teal)
   for(let x of [159,334])chair(x,407,walnut)
  }else if(i===28){
   // Network equipment in two aisles of racks.
   for(let x of [38,146,302,410]){
    panel(x,67,82,375,iron)
    for(let y=84;y<423;y+=31){panel(x+6,y,70,24,'#435260');for(let j=0;j<7;j++)panel(x+12+j*9,y+8,5,5,R()<.68?'#243443':j%2?gold:'#8ee3d5')}
   }
   wash(244,372,231,'#45a1bb45')
  }else if(i===29){
   // Two acoustic phone pods, each with a desk and reading light.
   for(let x of [42,264]){
    panel(x,57,198,394,iron,22);panel(x+11,70,176,369,x<80?teal:'#806e66',15)
    panel(x+16,292,101,12,paper);monitor(x+70,293,iron)
    chair(x+123,370,iron);panel(x+52,79,94,7,paper);wash(x+91,92,151,'#f1db8c98')
   }
  }else if(i===30){
   // Shared waiting area with a wall clock and ribbed divider.
   for(let x=26;x<185;x+=13)panel(x,0,8,444,walnut)
   disc(344,150,74,74,iron);disc(344,150,65,65,paper);beam(344,150,315,120,7,walnut);beam(344,150,384,121,5,walnut)
   pot(84,403);for(let x of [192,289,386])chair(x,382,teal)
   disc(226,388,89,10,walnut);panel(217,394,18,78,iron);disc(226,471,58,6,iron)
  }else if(i===0){
   panel(55,77,379,177,walnut);panel(64,85,361,159,'#cc815c');disc(315,144,37,37,gold);disc(199,208,137,34,teal)
   for(let x of [111,232,393])chair(x,379,walnut)
   counter(350,oak);pot(171,300)
   for(let x of [211,335,380])disc(x,332,21,8,paper)
  }else if(i===1){
   for(let x of [15,357]){panel(x,93,140,261,iron);disc(x+70,244,53,53,'#54515a');disc(x+70,244,22,22,iron);disc(x+70,139,19,19,paper)}
   monitor(257,321,'#684e75');counter(349,walnut)
   for(let j=0;j<29;j++){let a=49+j*14;panel(a,337,13,26,paper);if(j%7!==3&&j%7!==6)panel(a+9,337,7,14,iron)}
   chair(290,399,iron)
  }else if(i===2){
   shelves(49,138,251,5,false);chair(355,387,'#ba6f3d');pot(108,411)
   panel(433,207,6,236,walnut);panel(380,182,112,60,paper,11);wash(435,241,163,'#ffcf73d0')
  }else if(i===3){
   panel(24,42,295,398,walnut);panel(34,55,275,11,gold)
   for(let j=0;j<9;j++){let x=38+29*j;panel(x,61,3,33,paper);panel(x-8,88,34,131+R()*158,[paper,teal,iron,oak][j%4],10)}
   panel(335,55,145,362,paper);panel(346,65,123,344,grad(60,310,'#bfd3d4','#907e7e'));pot(342,408)
  }else if(i===4){
   panel(39,78,421,144,paper);for(let k=0;k<7;k++)panel(59+k*54,100,33,26,k%2?gold:sky)
   counter(344,oak)
   for(let x of [119,273,409])monitor(x,332,teal)
   chair(155,393,iron)
  }else if(i===6){
   // A private study with fitted shelves, a leather chair and desk blotter.
   shelves(38,138,118,5,false);shelves(352,138,118,5,false)
   print(185,99,143,130,'#789795');chair(239,355,walnut)
   monitor(356,342,'#455870');pot(109,304)
   cabinet(74,356,353,99,walnut);panel(47,343,407,17,oak)
   panel(174,336,113,8,iron);panel(193,332,77,8,paper)
  }else if(i===5){
   panel(90,71,323,180,iron);panel(100,82,303,158,'#244764')
   for(let j=0;j<8;j++)panel(122+j*34,221,21,-R()*116,j===5?gold:sky)
   for(let x of [77,162,261,353,442])chair(x,379,iron)
   counter(337,walnut);chair(138,410,teal);chair(374,410,teal)
  }else if(i===7){
   panel(54,103,404,114,teal)
   disc(175,157,36,36,gold);disc(189,145,29,29,teal)
   for(let j=0;j<3;j++)panel(243+j*31,138-j*11,21,48+j*11,paper,4)
   monitor(338,330,iron);counter(332,oak);pot(97,404)
  }else if(i===8||i===9){
   for(let x of [44,270]){
    panel(x+83,0,7,70,iron);panel(x,65,186,100,i===8?'#254673':teal)
    label(x+11,126,38,paper,i===8?'Check-in':'Bag drop',165)
    monitor(x+77,342,iron)
   }
   counter(343,i===8?'#2b5174':teal);panel(235,367,110,87,iron);panel(242,415,96,9,'#819499')
  }else if(i===10||i===11){
   if(i===10){board(92,67,239,6,'DEPARTURES');panel(331,67,112,74,gold);label(351,117,40,iron,'D4')}
   else {shelves(313,169,146,3,true);panel(36,105,266,68,iron);label(51,151,33,gold,'Club lounge');pot(108,299)}
   for(let j=0;j<5;j++)chair(65+95*j,389,i===10?'#29384f':'#7a4230')
   panel(20,405,475,12,'#a3aeae')
  }else if(i===12||i===13){
   panel(0,52,512,77,i===12?teal:iron);label(91,104,39,paper,i===12?'CAFÉ  /  BAR':'DUTY   FREE')
   for(let x of [29,276])shelves(x,205,207,3,true)
   counter(356,i===12?oak:'#808c9f');if(i===12)for(let x of [96,182,397])disc(x,328,21,19,paper)
  }else if(i===14){
   panel(54,87,396,90,iron);label(74,148,43,paper,'Baggage   →')
   counter(360,iron)
   for(let x of [44,186,351]){panel(x+28,232,39,69,iron,6);panel(x+33,239,29,53,oak);panel(x,259,106,89,x===44?teal:'#823f3e',13);panel(x+17,259,5,88,paper)}
   for(let x=37;x<484;x+=19)panel(x,368,4,58,'#747980')
  }else {board(40,68,298,10,'ARRIVALS');panel(350,68,125,98,'#dba144');label(373,132,46,iron,'A1');pot(399,401)}
  if(office)for(let x of [48,295]){panel(x,14,172,11,'#ffffed');wash(x+83,8,211,'#fffde77d')}
  else if(i<4){panel(236,0,5,105,iron);panel(173,94,125,41,walnut,14);panel(183,130,105,8,paper);wash(237,143,241,'#ffc570c8')}
  const edge=b.createLinearGradient(0,0,512,0)
  for(let [s,c] of [[0,'#161622b5'],[.16,'#140e110a'],[.79,'#0000'],[1,'#11132390']])edge.addColorStop(s,c)
  panel(0,0,512,512,edge)
  if(page<3)furnishForeground(b,slot+page*13)
  b.restore()
 }
}))
const suite=524288,across=1048576
const officeSuite=suite|0x20000000,sashSuite=suite|0x10000000
const stone=texture(8,(b,n)=>{
 if(surfaceScan(b,n,10))return
 let r=randomStream(515)
 for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
  let x=i*32+16*(j%2)
  b.fillStyle='hsl(28 23% '+(74+r()*20)+'%)';b.fillRect(x,j*16,32,16)
  b.fillStyle='#51424269';b.fillRect(x,j*16,32,1);b.fillRect(x,j*16,1,16)
 }
})
const vent=texture(8,(b,n)=>{
 b.fillStyle='#36343a';b.fillRect(0,0,n,n)
 for(let y=0;y<n;y+=13){b.fillStyle='#a5a4a0';b.fillRect(0,y,n,4);b.fillStyle='#5c5c5d';b.fillRect(0,y+3,n,5)}
 for(let x=0;x<n;x+=64){b.fillStyle='#dfd5c6';b.fillRect(x,0,3,n)}
})
function highrise(x,z,w,d,h,id,tint){
 let v=max(1,round(h/3.18))/6
 const use=id===glass[1]||id===glass[5]||id===glass[8]?officeSuite:suite
 for(let k of [-1,1]){
  front(x,4.6,z+k*d/2,w,h,W,id|use,1,v)
  side(x+k*w/2,4.6,z,d,h,W,id|use|across,1,v)
 }
 rect(x,z,w,d,h+4.6,tint)
}
// Facade proportions and roof crowns stay fixed through the entire approach.
function crown(X,Z,h,w,d,id,trim,s,t){
 let R=randomStream(floor(917*X+Z*431)),style=id%5,y=h+4.6
 {
  box(X,y,Z,w+.44,.38,d+.44,trim)
  box(X,y+.34,Z,w+.69,.143,d+.69,0xd5c8af)
  rect(X,Z,w,d,y+.503,0x575961)
  let dw=w*.63,dd=d*.58,H=h>36?3.71+R()*6:2.38
  if(style===2||style===4){
   highriseAt(y+.48,X,Z,dw,H,dd)
   dw*=.66;dd*=.61;y+=H
  }
  function highriseAt(Y,x,z,dx,dy,dz){
   box(x,Y,z,dx,dy,dz,0xbacbda,id,1,max(.167,round(dy/3)*.167))
   box(x,Y+dy,z,dx+.56,.344,dz+.57,trim)
   for(let b of [-1,1])box(x+b*(dx*.5-.15),Y,z,.42,dy+.62,dz+.41,trim)
  }
  box(X,y+.47,Z,dw,2.47,dd,0xaaa9ab,vent,3)
  box(X,y+2.94,Z,dw+.36,.26,dd+.36,0xd1cabe)
  for(let b of [-1,1]){
   let x=X+b*w*.364
   box(x,h+5.09,Z+1.82,1.81,1.86,3.74,0xc8beba,vent)
   box(x,h+6.95,Z+1.82,1.9,.117,3.81,0xe4e4dc)
   if(style===0||style===4)box(X+b*(dw*.5-.55),y+3.16,Z,1.07,3.55,dd*.96,trim)
  }
  if(h>54||style===0){
   let m=X+dw*.17,z=Z+dd*.29,H=6+R()*16
   box(m,y+3,z,.84,2.7,.86,0x55515b)
   line([m,y+4,z],[m,y+H,z],.099,metal)
   for(let k of [-1,1])line([m+k*3,y+3,z],[m,y+H*.7,z],.026,0x535967)
   for(let b of [.44,.77])box(m,y+b*H,z,.211,1.25,.211,0xe4dcd6)
   box(m,y+H,z,.278,.32,.278,0xff4122,solid)
  }
 }
 // Vertical reveals or projecting balcony decks and rails on street elevations.
 {
  let stories=max(1,round(h/3.18))
  if(style===1||style===4){
   for(let k=1;k<=5;k+=2){
    let u=k/6-.5
    box(X+u*w,4.6,Z+t*d*.5,.32,h,.424,trim)
    box(X+s*w*.5,4.6,Z+u*d,.425,h,.32,trim)
   }
  }else{
   for(let k=2;k<=stories;k+=style===0?3:4){
    let y=4.61+h*k/stories
    front(X,y,Z+t*(d*.5+.062),w+.23,.28,trim)
    side(X+s*(w*.5+.065),y,Z,d+.23,.28,trim)
    rect(X,Z,w+.51,d+.49,y,0xc8c6bf)
   }
  }
  if(style===3||style===1)for(let i=1;i<stories;i+=2){
   let y=4.6+h*i/stories,z=Z+t*(d*.5+.7),x=X-w*.23*s
   rect(x,z,w*.45,1.55,y,0x877971)
   front(x,y-.16,z+t*.781,w*.45,.23,0xe4d2b3)
   front(x,y,z+t*.725,w*.45,.803,0x455365)
   front(x,y+.868,z+t*.751,w*.45,.072,0xb7aea3)
   for(let k of [-1,1])side(x+k*w*.225,y,z,1.53,.86,0x374151)
  }
  if(style===2||style===0){
   for(let j of [-1,1]){
    front(X+j*w*.372,5,Z+t*(d*.5+.017),.62,h-.412,0xbab0a0,stone,1,h/3)
    side(X+s*(w*.5+.22),5,Z+j*d*.368,.7,h-.433,0xc3b7a9,stone,1,h/3)
   }
  }
 }
}
const rollup=texture(9,(b,n)=>{
 b.fillStyle='#eee5d7';b.fillRect(0,0,n,n)
 for(let j=0;j<4;j++)for(let i=0;i<5;i++){
  let x=i*102.4,y=j*128
  b.fillStyle='#786455';b.fillRect(x,y,103,4);b.fillRect(x+9,y+14,84,99);b.fillStyle='#fff6e5';b.fillRect(x+13,y+19,79,97)
  b.fillStyle=j?'#d8cbb9':'#515363';b.fillRect(x+16,y+22,72,86)
  if(!j){b.fillStyle='#d7cbc2';b.fillRect(x+49,y+22,6,86);b.fillRect(x+16,y+61,72,7)}
 }
})
const cedar=texture(9,(b,n)=>{
 // Split shakes with staggered joints and pockets along the lower lips.
 if(finishTile(b,n,1)){
  const R=randomStream(31)
  for(let j=0;j<16;j++){
   const y=j*32
   for(let i=-1;i<9;i++){
    const x=i*64-(j%2)*32
    b.fillStyle='rgba(46,30,21,'+R()*.25+')';b.fillRect(x,y,64,32)
    b.fillStyle='#241511a8';b.fillRect(x,y,2.3,32)
    b.fillStyle='#ffedca67';b.fillRect(x+2,y,1,31)
   }
   const g=b.createLinearGradient(0,y,0,y+32)
   g.addColorStop(0,'#110907c7');g.addColorStop(.19,'#21180e42');g.addColorStop(1,'#ffefd920')
   b.fillStyle=g;b.fillRect(0,y,n,32)
  }
  return
 }
 let R=randomStream(31)
 for(let j=0;j<27;j++){
  let y=19*j
  let g=b.createLinearGradient(0,y,0,y+19);g.addColorStop(0,'#4a4a4b');g.addColorStop(.15,'#a8a5a1');g.addColorStop(1,'#827f7a')
  b.fillStyle=g;b.fillRect(0,y,n,20)
  for(let i=0;i<17;i++){let x=i*32-14*(j%2);b.fillStyle='rgba(40,34,35,'+R()*.25+')';b.fillRect(x,y,32,19);b.fillStyle='#4139368f';b.fillRect(x,y,1.6,19)}
 }
})
const hedging=texture(8,(b,n)=>{
 if(surfaceScan(b,n,15))return
 b.fillStyle='#344625';b.fillRect(0,0,n,n);let R=randomStream(412)
 for(let i=0;i<3800;i++){
  b.fillStyle='hsl('+(67+R()*26)+' 39% '+(13+R()*27)+'%)';b.beginPath();b.ellipse(R()*n,R()*n,2.47,6,R()*3,0,tau);b.fill()
 }
})
// A hedge is clipped on top with a softer lip. UVs track physical metres
// per face. End caps of long hedges used to repeat the texture 20 times.
function clippedHedge(x,y,z,w,h,d,col){
 const bevel=min(.267,w*.191,h*.207,d*.191)
 const start=y+h-bevel
 const layer=(height,inset)=>{
  const l=x-.5*w+inset,r=x+.5*w-inset,a=z-.5*d+inset,b=z+.5*d-inset
  return [[l,height,a],[r,height,a],[r,height,b],[l,height,b]]
 }
 const root=layer(y,bevel*.314),edge=layer(start,0),lip=layer(y+h,bevel)
 const pitch=.674
 for(let i=0;i<4;i++){
  const j=(i+1)%4,u=pitch*(i%2?d:w)
  const brightness=[.82,.79,1,.94][i]
  quad(edge[i],edge[j],root[j],root[i],shadeColor(col,brightness*.92),hedging,u,(h-bevel)*pitch)
  quad(lip[i],lip[j],edge[j],edge[i],shadeColor(col,.355+.65*brightness),hedging,u,1.41*bevel*pitch)
 }
 quad(...lip,col,hedging,(w-2*bevel)*pitch,(d-2*bevel)*pitch)
 // A few irregular shoots break the ruler-straight outline. Keep inside
 // the footprint to avoid clipping the adjacent roadway or footpath.
 const lateral=w>d,t=lateral?w:d,n=min(11,ceil(t*.52))
 for(let i=0;i<n;i++){
  const seed=i*5.971+x+z*.374,phase=sin(seed),c=cos(seed)
  const u=t*((i+.5+.162*phase)/n-.5),r=min(t/(2*n),.72),v=(lateral?d:w)*c*.316
  const head=y+h+bevel*(.35+.47*(1+c))
  const point=(a,b,k)=>lateral?[x+u+a,k,z+v+b]:[x+v+b,k,z+u+a]
  quad(point(-r,-bevel*.47,head),point(r,bevel*.32,head-.075*phase),
   point(r,bevel*.49,start),point(-r,-bevel*.29,start),phase<0?0x679249:0x527c3b,sprays[0]|cut)
 }
}
function porch(x,z,s,Y,h,c,style){
 let r=z+s*6.63
 if(style>=3)front(x,Y+1.17,r,1.67,.699,0xeee0c9)
 if(style>=3)front(x,Y+1.245,r+s*.02,1.44,.524,0x514948,vent)
 for(let k of [-1,1]){
  box(x+k*(h+.55),Y-.21,z,.257,.321,14.68,0xfff0dc)
  box(x+k*(h-.134),.19,z+s*6.434,.264,Y,.284,0xffeed6)
  front(x-1.52+k*.62,.2,r,.101,2.78,0xe8dcca)
  box(x-1.52+k*1.33,.34,r+2.19*s,.209,2.74,.227,0xeee3cf)
  box(x-1.52+k*1.33,.34,r+2.19*s,.35,.49,.38,0xc0a188,stone)
  box(x-1.52+k*1.33,2.78,r+2.19*s,.357,.279,.38,0xe3d5be)
  let l=x-1.52+k*.97
  front(l,1.63,r,.208,.496,0x3f3236);front(l,1.712,r+s*.02,.152,.278,0xffd393,solid)
 }
 front(x-1.52,1.383,r,.82,1.08,W,glass[3]|suite,1/6,1/6)
 front(x-1.09,1.174,r+s*.09,.071,.116,0xe6b881)
 box(x-1.52,.184,r+1.316*s,3.21,.193,2.659,0xe3d4c1)
 box(x-1.52,3.034,r+1.154*s,3.63,.241,2.945,0xeee2d1)
 box(x-1.52,3.265,r+1.154*s,3.714,.116,2.973,0x51463f)
 for(let k of [-1,1]){
  let X=x-5+k*1.44
  front(X,.812,r,.398,2.09,0x454033,vent)
  box(x+3.4+k*2.741,.182,z+s*8.56,.185,2.909,.143,0xeee5d3)
 }
 box(x-5,.2,z+s*7.48,3.97,.675,1.415,W,hedging,2)
 box(x-4,Y+2.95,z-3,1.57,.17,1.64,0x794635)
 box(x-4,Y+3.11,z-3,.78,.39,.688,0x574340)
}
function skyline(){
 const R=randomStream(32665)
 for(let ring=0;ring<3;ring++){
  let radius=2760+ring*252
  // Put the western ridges out to sea beyond the new circuit.
  const ridgeX=a=>radius*sin(a)*(sin(a)<0?1.82:1)
  function ridge(i,bottom){
   let a=i*tau/236
   let h=bottom?-37:65+ring*42+47*sin(a*13+ring)+79*sin(a*4+.269*ring)+19*R()
   // Open the old eastern scenic backdrop over the real airport and
   // its approaches. Taper both ends below sea level.
   const x=ridgeX(a),z=1500+radius*2.22*cos(a)
   if(x>1050&&!bottom){
    const fade=clamp(max(1550-z,z-6430)/640,0,1)
    h=-70+(70+h)*fade
   }
   return [x,h,z]
  }
  let a=ridge(0,false),b=ridge(0,true)
  for(let i=1;i<=236;i++){
   let A=ridge(i,false),B=ridge(i,true),o=(i-.5)*tau/236
   group(ridgeX(o),57,1500+radius*2.22*cos(o),320,3850,()=>quad(a,A,B,b,[0x475d69,0x465576,0x59587a][ring],solid))
   a=A;b=B
  }
 }

}

// The market uses instanced carts. Each has full wheels, curved canvas, a
// vendor and counter stock, including the models used in the reflection pass.
const marketPaint=[0x12746a,0xbb3e29,0x233f67]
const marketSigns=['CITRUS','ESPRESSO','GELATO'].map((name,i)=>texture(9,(b,n)=>{
 const bg=['#126258','#aa3826','#2d4970'][i]
 b.fillStyle=bg;b.fillRect(0,0,n,n);b.strokeStyle='#fbd4a4';b.lineWidth=6;b.strokeRect(7,22,498,468)
 b.scale(1,3.1);b.fillStyle='#fff2cc';b.font='bold 104px Arial';b.textAlign='center';b.fillText(name,256,119,453)
}))
const stucco=typeof reliefAtlas!=='undefined'&&reliefAtlas?texture(8,(b,n)=>{
 b.fillStyle='#ffffff';b.fillRect(0,0,n,n);finishTile(b,n,3,.57)
}):0
const walnut=texture(8,(b,n)=>{
 if(finishTile(b,n,1))return
 let R=randomStream(298)
 for(let i=0;i<n;i++){
  b.fillStyle='hsl(25,46%,'+(34+13*R()+6*sin(i*.12))+'%)'
  b.fillRect(0,i,n,1)
 }
 for(let i=0;i<260;i++){
  let X=R()*n,Y=R()*n
  b.strokeStyle=i%2?'#42180238':'#ffda8b36';b.beginPath();b.moveTo(X,Y);b.quadraticCurveTo(X+28,Y+2,X+82,Y-2);b.stroke()
 }
})
for(const id of [walnut,cedar,stone,bark,ringBark])wrappedTops.add(id)
const priceBoard=texture(8,b=>{
 b.fillStyle='#172528';b.fillRect(0,0,256,256);b.strokeStyle='#deb180';b.lineWidth=9;b.strokeRect(5,5,246,246)
 b.fillStyle='#fff4cd';b.font='italic bold 40px serif';b.textAlign='center';b.fillText('Specials',128,60)
 for(let i=0;i<3;i++){b.fillRect(31,98+47*i,97+17*(i%2),5);b.font='bold 23px Arial';b.fillText('$'+(3+i),199,109+47*i)}
})
function vendorCart(k){
 const color=marketPaint[k],brass=0xf4bc6c
 box(0,.459,0,2.91,.69,1.045,color)
 box(0,.437,0,3.04,.071,1.1,0x3b2822)
 box(0,1.104,0,3.18,.105,1.26,W,walnut,2,1)
 for(let i=-7;i<=7;i++)front(i*.175,.529,-.527,.155,.549,W,walnut)
 for(let s of [-1,1]){
  for(let l of [-1,1]){
   rod([s*1.408,.44,l*.462],[s*1.408,2.498,l*.462],.037,.033,brass,12)
   let p=(t,r,o)=>[s*1.079+r*sin(t),.454+r*cos(t),l*(.512+o)]
   for(let j=0;j<32;j++){
    let a=tau*j/32,b=a+tau/32
    quad(p(a,.267,.024),p(b,.267,.024),p(b,.267,.127),p(a,.267,.127),0x19191b)
    quad(p(a,.267,.129),p(b,.267,.129),p(b,.213,.129),p(a,.213,.129),0x232229)
    quad(p(a,.214,.128),p(b,.214,.128),p(b,.184,.128),p(a,.184,.128),brass)
    if(j%4===0)line(p(a,0,.11),p(a,.188,.11),.01,brass)
   }
   rod(p(0,0,.01),p(0,0,.141),.046,.044,brass,12)
  }
  side(1.46*s,.57,0,s*.978,.431,W,marketSigns[k]|solid)
  front(0,2.109,s*.788,-s*2.15,.35,W,marketSigns[k]|solid)
  front(0,.602,s*.543,-s*1.917,.408,W,marketSigns[k]|solid)
 }
 for(let j=0;j<16;j++){
  let l=-1.694+j*.212,r=l+.212,c=j%2===0?color:0xffe9c2
  function pt(x,t){return [x,2.444+.413*cos(t),.797*sin(t)]}
  for(let i=0;i<14;i++){
   let a=(i-7)*PI/14,b=a+PI/14
   quad(pt(l,a),pt(r,a),pt(r,b),pt(l,b),shadeColor(c,.772+.223*cos(a)))
  }
  for(let s of [-1,1]){
   for(let i=0;i<8;i++){
    let a=i/8,b=a+.125
    let pt2=(u,v)=>[l+u*.212,2.456-v*(.138+.095*sin(u*PI)),s*.785]
    quad(pt2(a,0),pt2(b,0),pt2(b,1),pt2(a,1),c)
   }
  }
 }
 for(let i=-4;i<=4;i++){
  let a=i*.316,h=2.045+i*i*.011
  line([a,h,-.641],[a+.316,h+.011*(i*2+1),-.641],.006,ink)
  oval(a,h-.046,-.641,.033,.048,.033,0xffdc86,8,5,solid)
 }
 front(-1.162,1.222,-.568,.43,.59,W,priceBoard)
 for(let i=-1;i<=1;i++){
  let a=i*.602+.115
  box(a,1.21,-.26,.57,.108,.547,W,walnut)
  if(k===1){
   if(!i){
    box(a,1.22,-.145,.537,.533,.48,0xa23b22)
    front(a,1.31,-.388,.49,.345,0x342a29)
    for(let s of [-1,1])rod([a+s*.122,1.519,-.408],[a+s*.122,1.572,-.438],.068,.076,silver,16)
   }else for(let j=0;j<3;j++)for(let l=0;l<5;l++)rod([a+(j-1)*.151,1.318+l*.036,-.286],[a+(j-1)*.151,1.44+l*.036,-.286],.057,.073,l%2?0xe5d8b9:0xffeadb,12)
  }else for(let j=-1;j<=1;j++)for(let l=-1;l<=1;l++){
   let X=a+j*.161,Z=-.263+l*.155,H=1.395+.027*sin(j+l)
   if(k===2)rod([X,H-.106,Z],[X,H+.067,Z],.016,.062,0xcd873e,9)
   oval(X,H+k*.051,Z,.081,.079,.082,(k?[0xea96a2,0xffdfab,0x935136]:[0xfd8a14,0xc8e335,0xe83826])[i+1],9,6)
  }
 }
 let n=E.size()
 shell([[.96,.172,.11],[1.32,.211,.118],[1.43,.134,.077]],0xf4d7ac,16)
 front(0,1.068,.135,.312,.261,color)
 rod([0,1.37,0],[0,1.53,0],.071,.067,0xa66644,10)
 faceDetail(0,1.59,.018,0xc5875c,0x312120,2,0,14)
 for(let i of [-1,1])rod([i*.184,1.396,0],[i*.32,1.17,.245],.078,.054,0xe4be98,12)
 E.pose(n,0,.183,.465,0,-1)
}
function markets(){
 let carts=[0,1,2].map(k=>prototypeMesh(()=>vendorCart(k),1.5,2.9,720))
 let n=0,base=E.size()
 for(let j=-9;j<=9;j++)for(let side of [-1,1]){
  let x=j*128+side*23,z=-2794,a=0,cart=carts[n++%3]
  if(abs(x)===1175)x-=side*13
  place(cart,x,z,a);wallContact(x,z,3.4,1.4)
  E.instance(cart.start,cart.end,x,z,0,1);E.bake(base);E.rewind(base)
 }
 for(let i=-5;i<=5;i++)for(let j=-6;j<=1;j++)for(let s of [-1,1]){
  if((i*7+j*3+s)%4!==0&&(i!==0||j!==0))continue
  let x=84*i+11.81*s,z=84*j+(s>0?39.27:56.92),a=s*PI/2
  let cart=carts[(n++)%3]
  place(cart,x,z,a);wallContact(x,z,1.39,3.38)
  E.instance(cart.start,cart.end,x,z,sin(a),cos(a));E.bake(base);E.rewind(base)
 }
}

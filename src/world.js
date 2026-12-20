const {sin,cos,abs,PI,floor,ceil,min,max,sqrt,round,hypot}=Math,tau=PI*2,clamp=(x,l,h)=>max(l,min(x,h))
let seed=195761
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[floor(rnd()*a.length)]
const solid=512,cut=1024,road=256|131072,W=0xffffff,obstacles=[]
const images=[],rayBoxes=[],parkedCars=[];let ti=0
// Decide before generating the first material. Phones upload at most 256²
// per layer. Keep exactly the mip they sample, even for procedural artwork
// painted at 512 or 1024. This matches engine.cpp's integer mip filter.
const mobileDisplay=globalThis.matchMedia?.('(pointer:coarse)')?.matches||globalThis.navigator?.deviceMemory<=4
function phoneMip(data,n){
 const rgba=new Uint32Array(data.buffer,data.byteOffset,n*n)
 for(;n>256;n>>=1){
  let dst=0
  for(let y=0;y<n;y+=2){
   for(let i=y*n;i<(y+1)*n;i+=2){
    rgba[dst++]=((rgba[i]>>>2&0x3f3f3f3f)+(rgba[i+1]>>>2&0x3f3f3f3f)+
     (rgba[i+n]>>>2&0x3f3f3f3f)+(rgba[i+n+1]>>>2&0x3f3f3f3f))|0x03010101
   }
  }
 }
 return data.subarray(0,4*n*n)
}
function texture(p,paint,live=false){
 const c=document.createElement('canvas'),n=c.width=c.height=1<<p,i=++ti
 const b=c.getContext('2d',{willReadFrequently:true})
 // Pure pixel generators can skip the canvas write and subsequent readback.
 const raw=paint(b,n)
 const pixels=raw instanceof Uint8ClampedArray?raw:b.getImageData(0,0,n,n).data
 const small=mobileDisplay&&!live&&p>8
 const ptr=E.allocTex(i,small?8:p)
 const bytes=small?phoneMip(pixels,n):pixels
 new Uint8Array(E.memory.buffer,ptr,bytes.length).set(bytes)
 E.mip(i)
 // Static texels already live in the WASM mip chain. Release the drawing
 // surface immediately instead of keeping every backing store until 94%.
 images[i]=live?c:{width:small?256:n}
 if(!live){c.width=1;c.height=1}
 return i
}
// Scan tiles are indexed in tools/landscape.py. If WebP decoding is
// unavailable the deterministic canvas painter still supplies every layer.
function surfaceScan(b,n,tile,opacity=1,repeat=1){
 if(typeof landscapeAtlas==='undefined'||!landscapeAtlas)return false
 const x=(tile%4)*512,y=(tile>>2)*512
 b.save();b.globalAlpha=opacity
 for(let i=0;i<repeat;i++)for(let j=0;j<repeat;j++)b.drawImage(landscapeAtlas,x,y,512,512,i*n/repeat,j*n/repeat,n/repeat,n/repeat)
 b.restore();return true
}
// The final row contains diffuse textures shared with the software renderer.
// Only the first four rows are linear material data for the GPU.
function finishTile(b,n,column,opacity=1){
 if(typeof reliefAtlas==='undefined'||!reliefAtlas)return false
 b.save();b.globalAlpha=opacity
 b.drawImage(reliefAtlas,column*320,1280,320,320,0,0,n,n)
 b.restore()
 return true
}
function noise(b,n,fn){
 let im=b.createImageData(n,n),a=im.data
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
  let v=fn(i,j);a[k]=v[0];a[k+1]=v[1];a[k+2]=v[2];a[k+3]=255
 }b.putImageData(im,0,0)
}
function cloudNoise(n,f){
 let d=new Float32Array(f*f).map(()=>rnd()),l=(x,y)=>d[(y%f)*f+x%f]
 return (x,y)=>{x*=f/n;y*=f/n;let a=floor(x),b=floor(y);x-=a;y-=b;x=x*x*(3-2*x);y=y*y*(3-2*y);return ((1-x)*l(a,b)+x*l(a+1,b))*(1-y)+((1-x)*l(a,b+1)+x*l(a+1,b+1))*y}
}
const clouds=texture(9,(b,n)=>{
 const fields=[8,16,32,64,128,256].map(v=>cloudNoise(n,v))
 const weights=fields.map((_,i)=>.56**i)
 // Keep the same arithmetic and world seed without one callback, array and
 // nested function per texel or a power operation per octave.
 const density=new Float32Array(n*n),pixels=new Uint8ClampedArray(n*n*4)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
  let sum=114
  for(let t=0;t<fields.length;t++)sum+=(fields[t](i,j)-.5)*123*weights[t]
  density[k++]=sum
 }
 const at=(u,v)=>density[(u&511)+(v&511)*n]
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
  const d=at(x,y),l=d-.51*at(x-1,y+3)-.3*at(x-2,y+8)-.19*at(x-4,y+17)
  let star=Math.imul((x+y*n)^17891,73856093)>>>0
  star=Math.imul(star^(star>>>15),2246822519)>>>0
  pixels[k]=d;pixels[k+1]=141+2.6*l-.51*(d-119)
  pixels[k+2]=star%881===0?142+(star%113):0;pixels[k+3]=255
 }
 return pixels
})
// The noise octaves wrap at the tile edges. Build once and keep the
// world's random stream independent of the texture resolution.
function grainFields(n,key,frequencies){
 let before=seed;seed=key
 const fields=frequencies.map(f=>cloudNoise(n,f));seed=before
 return fields
}
function streetFinish(b,n){
 if(surfaceScan(b,n,0))return
 const R=randomStream(93841),[stain,patch,grit]=grainFields(n,452,[4,13,96])
 noise(b,n,(x,y)=>{
  let a=stain(x,y),p=patch(x,y),k=grit(x,y),v=34+14*a+10*p+18*k+R()*22
  if(R()>.97)v+=28*R()
  return [v+1,v+1.7,v+4.7+3*a]
 })
 for(let j=0;j<6800;j++){
  b.fillStyle=j%3?'#17191f30':'#ead9bf33'
  b.fillRect(R()*n,R()*n,.6+R()*1.8,.66+R()*1.4)
 }
 function crack(x,y,a,count,depth){
  b.beginPath();b.moveTo(x,y)
  const forks=[]
  for(let j=0;j<count;j++){
   let q=a+(R()-.5)*1.56,l=1.8+R()*4
   x+=l*cos(q);y+=l*sin(q);b.lineTo(x,y)
   if(depth&&R()<.12)forks.push([x,y,q+1.1,6+floor(R()*12),depth-1])
  }
  b.lineWidth=2+depth;b.strokeStyle='#28211d26';b.stroke()
  b.lineWidth=.53+.36*depth;b.strokeStyle='#16181bd4';b.stroke()
  for(let f of forks)crack(...f)
 }
 crack(92,112,1.03,42,1);crack(385,425,-1.84,24,1)
 // Small pits and exposed grains with a dark edge and a sun-facing bevel.
 for(let i=0;i<2350;i++){
  let x=R()*n,y=R()*n,r=R()*1.36+.21
  b.fillStyle='#12141a6a';b.fillRect(x,y,1.13*r,r)
  b.fillStyle=R()<.55?'#e0dac833':'#99a6b742';b.fillRect(x+.21,y+.62*r,r,.39*r)
 }
}
function stoneWalk(b,n){
 if(surfaceScan(b,n,2))return
 const R=randomStream(775),[wash,cloud,fine]=grainFields(n,892,[5,18,81])
 let colors=Array.from({length:16},()=>R()*13-6)
 noise(b,n,(x,y)=>{
  let i=x&127,j=y&127,k=min(i,j,127-i,127-j)
  let v=141+16*wash(x,y)+8*cloud(x,y)+12*fine(x,y)+19*R()+colors[(x>>7)+4*(y>>7)]
  if(k<1)v*=.54+.21*R()
  else if(k<3)v+=i<3||j<3?17:-16
  if(R()<.018)v*=.6+R()*.26
  return [v+3,v,v-5]
 })
 for(let j=0;j<220;j++){b.fillStyle='#47393219';b.beginPath();b.arc(R()*n,R()*n,.4+R()*2.6,0,tau);b.fill()}
}
// A seamless square of grass. R stores blade brightness, G height above
// the root and B the fraction of sun-bleached stems. The high and low
// renderers share the same understory, while the GPU resolves blade depth.
function makeTurf(n){
 const R=randomStream(411367),data=new Uint8ClampedArray(n*n*4)
 for(let k=0;k<data.length;k+=4){
  data[k]=46+R()*46;data[k+1]=10+R()*34;data[k+2]=24+R()*42;data[k+3]=255
 }
 const scale=n/256
 for(let i=0;i<1460;i++){
  const x=R()*n,z=R()*n,heading=R()*tau,dry=R()**3,tall=R()*.65+.43
  const spread=3+floor(6*R())
  for(let j=0;j<spread;j++){
   const angle=heading+R()*3.7-1.85,lean=sin(angle),run=cos(angle)
   const reach=scale*(4+R()*10)*tall,bend=R()*4-2,light=R()*56
   const rootX=x+scale*(R()-.5)*3,rootZ=z+scale*(R()-.5)*3
   const steps=ceil(reach*1.6)
   for(let k=0;k<=steps;k++){
    const t=k/steps,side=bend*t*t*scale
    const u=rootX+t*reach*lean+side*run,v=rootZ+t*reach*run-side*lean
    const row=4*((floor(v)&(n-1))*n+(floor(u)&(n-1)))
    const tip=(.04+.94*t)*tall
    if(data[row+1]>tip*239)continue
    data[row]=51+light+119*t+19*run
    data[row+1]=tip*239;data[row+2]=dry*184+28
   }
  }
 }
 return data
}
function grassFinish(b,n,rural=false){
 if(surfaceScan(b,n,rural?4:5)){
  const raw=b.getImageData(0,0,n,n).data,tips=makeTurf(256)
  for(let i=0;i<n*n;i++){
   const j=4*((i&255)+256*((i/n|0)&255)),k=i*4
   const contrast=.71+tips[j]*.00195
   raw[k]*=contrast*(.94+tips[j+2]*.0012)
   raw[k+1]*=contrast*1.028;raw[k+2]*=contrast*.938
  }
  return raw
 }
 let R=randomStream(3511),[lo,mi,hi]=grainFields(n,218,[5,19,56])
 noise(b,n,(x,y)=>{
  let p=lo(x,y),k=mi(x,y),l=hi(x,y)
  let v=24*p+23*k+20*l+R()*36
  return rural?[123+v,132+v,114+v]:[29+v*.85,56+v,31+v*.44]
 })
 for(let i=0;i<n*39;i++){
  let x=R()*n,y=R()*n,d=2+R()*5
  b.fillStyle=R()<.5?'#eee99e35':'#0b1c0e4b'
  b.beginPath();b.moveTo(x,y);b.lineTo(x+.9,y);b.lineTo(x-2+5*R(),y-d);b.fill()
 }
}
// Retail back walls use a display case, individually lit shelves, boxes,
// chalk menus and ceramic tile. Furniture and pedestrians sit in front.
function backbar(b,n,kind=0){
 const R=randomStream(722+kind*941),g=b.createLinearGradient(0,0,0,n)
 g.addColorStop(0,'#241d1c');g.addColorStop(.19,'#b99669');g.addColorStop(.8,'#78604b');g.addColorStop(1,'#281f20')
 b.fillStyle=g;b.fillRect(0,0,n,n)
 function tile(x,y,w,h,c){b.fillStyle=c;b.fillRect(x,y,w,h)}
 for(let j=0;j<23;j++)for(let i=-1;i<17;i++)tile(i*32+(j%2)*16,j*17,31,16,'rgba(250,230,204,'+(.16+R()*.24)+')')
 for(let i=0;i<4;i++){
  let x=i*128
  tile(x,84,128,293,'#3e2c24');tile(x+3,90,122,279,'#1c1c1f')
  if((i+kind)%3===0){
   tile(x+6,100,116,252,'#263432')
   b.textAlign='center';b.font='bold 18px Georgia';b.fillStyle='#f1ca8e';b.fillText(['COFFEE','BAKERY','LUNCH'][kind],x+64,136)
   for(let j=0;j<8;j++){
    tile(x+16,159+j*22,42+R()*24,3,'#e1dbc3');tile(x+92,159+j*22,14,3,'#e3b484')
   }
  }else for(let j=0;j<4;j++){
   let y=156+j*67
   for(let k=0;k<10;k++){
    let h=20+35*R(),u=x+6+k*11.2
    tile(u,y-h,9,h,['#8c5836','#b09065','#e7cf9a','#486052','#ba5e45','#586168'][floor(6*R())])
    tile(u,y-h,1.8,h,'#fff8e046');tile(u,y-h*.68,9,9,'#eee2c7b8')
    if(j%2)tile(u+2.5,y-h-6,4,7,'#c8b094')
   }
   tile(x+3,y,122,7,'#84593b');tile(x+3,y,122,1,'#ffd69d')
   let sh=b.createLinearGradient(0,y+6,0,y+45)
   sh.addColorStop(0,'#130f14a6');sh.addColorStop(1,'#23180d00');tile(x+3,y+6,122,39,sh)
  }
  let light=b.createRadialGradient(x+64,82,1,x+64,82,110)
  light.addColorStop(0,'#ffdb925c');light.addColorStop(1,'#ffe4ad00');tile(x-45,0,218,217,light)
  tile(x+48,65,32,5,'#fff3c4')
 }
 for(let i=0;i<64;i++)tile(i*8,375,7.5,137,i%3?'#674431':'#79533a')
 tile(0,373,n,8,'#281c18');tile(0,369,n,5,'#efe0c0');tile(0,490,n,22,'#2e2321')
}
// Skip the discarded draws used to align older world seeds. Squaring the
// affine recurrence advances the exact uint32 generator in O(log n).
function skipWorldRandom(n){
 let a=1664525,c=1013904223
 for(;n;n>>>=1){
  if(n&1)seed=(Math.imul(seed,a)+c)>>>0
  c=Math.imul(c,a+1);a=Math.imul(a,a)
 }
}
const asphalt=texture(9,(b,n)=>{
 // Retain the original map seed for old save coordinates.
 skipWorldRandom(144+3249+512*512+450*4+5*26)
 streetFinish(b,n)
})
const lawn=texture(8,(b,n)=>{skipWorldRandom(65536);return grassFinish(b,n)})
const paving=texture(9,(b,n)=>{skipWorldRandom(65536);stoneWalk(b,n)})
// The window openings and transoms follow room() in both renderers. The
// sandstone and brick piers on materials 9 and 12 take up more of each bay.
const glass=[]
for(let i=0;i<9;i++)glass.push(texture(9,(b,n)=>{
 const R=randomStream(47189+997*i),bay=n/6
 const stone=i===2||i===7,brick=i===3||i===4
 const frame=['#394151','#788f98','#cbbda9','#704a41','#bd7250','#89909a','#39383b','#dbc6ab','#38575b'][i]
 const filter=['#2e455e','#395763','#384659','#383a48','#293e45','#394f62','#433f41','#384453','#294c53'][i]
 const jamb=bay*(i===4||i===7?.105:.043),w=bay-2*jamb,h=bay*.797
 function tile(c,x,y,w,h){b.fillStyle=c;b.fillRect(x,y,w,h)}
 tile(frame,0,0,n,n)
 if(brick||stone){
  surfaceScan(b,n,brick?11:10,brick?.85:.52,brick?5:2)
  // Stagger the mortar joints. Each course has a weathered edge.
  let rows=brick?120:30,cols=brick?54:12,a=n/cols,c=n/rows
  for(let j=0;j<rows;j++){
   let y=j*c,behindPane=brick&&j%20>=3&&j%20<=17
   tile('#33211e62',0,y,n,.81)
   tile('#ffe7cd62',0,y+.88,n,.63)
   for(let k=-1;k<cols;k++){
    let x=(k+.5*(j%2))*a
    let edge=x-bay*floor(x/bay)
    if(behindPane&&edge>jamb&&edge+a<bay-jamb)continue
    b.globalAlpha=R()*.17
    tile(R()<.5?'#fff3ca':'#250f0d',x,y+.8,a,c-.8)
    b.globalAlpha=1
    tile('#38252362',x,y,.87,c)
   }
  }
 }else{
  surfaceScan(b,n,12,.32,2)
  for(let k=0;k<6;k++){
   let p=k*bay
   tile('#13192191',0,p,n,1.3)
   tile('#f4eee15a',0,p+1.3,n,.89)
   tile('#10152596',p,0,1.26,n)
   tile('#eff7ff57',p+1.35,0,1.03,n)
   if(i===1||i===6)tile('#11141854',0,p+bay-5,n,5)
   if(i===5)for(let m=0;m<6;m++)for(let l=1;l<4;l++)tile('#181c2489',m*bay+12,p+2*l,bay-24,1.2)
   if(i===8)tile('#e1fffa64',p+2.48,0,1.2,n)
  }
 }
 for(let y=0;y<6;y++)for(let x=0;x<6;x++){
  // These four original random choices keep the subsequent city seed stable.
  rnd() // Night lighting belongs to the room, never the tiled glass.
  let tint=rnd(),shade=.076+.079*rnd(),film=rnd()<.42?rnd()*.61:0
  let u=x*bay+jamb,v=y*bay+bay*.105
  tile('#141c2a70',u-2.2,v-1.52,w+3.73,h+3.26)
  tile('#ffe2c25e',u+w,v,1.37,h)
  let pane=b.createLinearGradient(u,v,u+.17*w,v+h)
  pane.addColorStop(0,filter)
  pane.addColorStop(.74,tint<.33?'#546777':tint<.66?'#495c68':'#545c70')
  pane.addColorStop(1,'#3a4758')
  tile(pane,u,v,w,h)
  // A second set of baked blinds would show through the moving curtains.
  // Use the same random draws for a quieter coating variation instead.
  b.globalAlpha=tint*.32+film*.48
  tile(filter,u,v,w,h)
  b.globalAlpha=1
  let glassLight=b.createLinearGradient(u,v,u+w,v)
  glassLight.addColorStop(0,'#191d3272')
  glassLight.addColorStop(.06,'#171f300a')
  glassLight.addColorStop(.12+.14*R(),'#d9f3ff12')
  glassLight.addColorStop(.42,'#1a294611')
  glassLight.addColorStop(.49,'#22314915')
  glassLight.addColorStop(.57,'#c1e4f40b')
  glassLight.addColorStop(1,'#111e2d1e')
  tile(glassLight,u,v,w,h)
  let recess=b.createLinearGradient(u,v,u,v+h*shade)
  recess.addColorStop(0,'#11141ea9');recess.addColorStop(1,'#11141e00')
  tile(recess,u,v,w,h*shade)
  tile('#1b232b',u+w*.5-.74,v,1.48,h)
  tile('#1b232b',u,v+.218*h-.64,w,1.28)
  tile('#f8f6e46a',u+w*.5+.74,v,.79,h)
  tile('#f8f6e46a',u,v+.218*h+.68,w,.76)
  // Sill, flashing and narrow streaks below each jamb.
  tile('#fdf0dd96',u-1.6,v+h+1,w+3.2,1.25)
  tile('#0f17205a',u-1.6,v+h+2.25,w+3.2,1.05)
  tile('#211b1435',u,v+h+3.3,.68+R(),2.2+R()*2.6)
  tile('#211b142b',u+w-1.3,v+h+3.3,1.07,2.2+R()*2.6)
 }
}))
const shop=texture(9,(b,n)=>{for(let i=0;i<72;i++)rnd();backbar(b,n)})
function signTexture(paint){
 const id=texture(8,paint)
 // Redraw type at GPU atlas size instead of magnifying a 256px raster.
 images[id].signArt=paint
 return id
}
function label(str,bg,fg='white',font='bold',size=80){
 return signTexture((b,n)=>{b.fillStyle=bg;b.fillRect(0,0,n,n);b.fillStyle=fg;b.textAlign='center';b.textBaseline='middle';b.font=font+' '+size+'px Arial,sans-serif';b.save();b.translate(128,132);b.scale(1,2.15);b.fillText(str,0,0,226);b.restore()})
}
const signs=[label('C O A S T','#172f38','#87ffeb'),label('S U N S E T','#b83f33','#fff5cf'),label('M A R K E T','#212130','#ffc878'),label('B I S T R O','#205167'),label('K A I','#281f31','#ff8982'),label('C A F É','#823c2c','#ffdaaa'),label('H A V E N','#202337','#fcecd7')]
function vSign(str,bg,fg){return signTexture((b,n)=>{b.fillStyle=bg;b.fillRect(0,0,n,n);b.textAlign='center';b.textBaseline='middle';b.fillStyle=fg;b.font='900 40px Arial';b.scale(4,1);[...str].forEach((c,i)=>b.fillText(c,32,28+i*50))})}
const hotel=vSign('HOTEL','#9c3039','#ffcf8c'),ocean=vSign('OCEAN','#173344','#74fff8')
// Build textured triangles. Coordinates are right, up, north.
function tri(a,b,c,col,m=0,u=0,v=0,s=1,t=0,i=1,j=1){E.tri(...a,u,v,...b,s,t,...c,i,j,col,m,0,0,0)}
function quad(a,b,c,d,col,m=0,u=1,v=1){
 // Integer texture repeats preserve the mullions. The room shader uses
 // the integral part for a stable building seed and the opening type.
 let x0=0,y0=0
 if((m&524288)&&(m&255)){
  x0=2+abs(round(a[0]*19+a[2]*31+a[1]*7))%83
  y0=2+abs(round(a[0]*41+a[2]*13-a[1]*17))%73
  if(m&0x40000000)x0+=128 // terminal
  if(m&0x20000000)y0+=128 // office
  if(m&0x10000000)y0+=256 // three-bay masonry
  m&=~0x70000000
  if(abs(b[2]-a[2])>abs(b[0]-a[0]))m|=1048576
 }
 tri(a,b,c,col,m,x0,y0,x0+u,y0,x0+u,y0+v);tri(a,c,d,col,m,x0,y0,x0+u,y0+v,x0,y0+v)
}
function rect(x,z,w,d,y,col,m=0,u=1,v=1){
 let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2
 quad([a,y,e],[b,y,e],[b,y,c],[a,y,c],col,m,u,v)
}
// Project terrain in continuous world coordinates. One scan straddles
// neighboring sectors, even where the CPU bends the coast into short strips.
function groundPatch(x,z,w,d,y,col,material,pitch,slant=0){
 const A=[x-w/2,y,z+d/2],B=[x+w/2,y,z+d/2],C=[x+w/2,y,z-d/2],D=[x-w/2,y,z-d/2]
 const uv=pt=>[(pt[0]+slant*pt[2])/pitch,(-pt[2]+slant*pt[0])/pitch]
 tri(A,B,C,col,material,...uv(A),...uv(B),...uv(C))
 tri(A,C,D,col,material,...uv(A),...uv(C),...uv(D))
}
function front(x,y,z,w,h,col,m=0,u=1,v=1){
 quad([x-w/2,y+h,z],[x+w/2,y+h,z],[x+w/2,y,z],[x-w/2,y,z],col,m,u,v)
}
function side(x,y,z,d,h,col,m=0,u=1,v=1){
 quad([x,y+h,z-d/2],[x,y+h,z+d/2],[x,y,z+d/2],[x,y,z-d/2],col,m,u,v)
}
function dark(c,k){return ((c>>16)*k<<16)|(((c>>8)&255)*k<<8)|((c&255)*k|0)}
// Retain the finish across the cap of a solid instead of ending the
// texture at its top edge. Labels, facades and windows only face out.
const wrappedTops=new Set([paving])
function box(x,y,z,w,h,d,col,m=0,u=1,v=1){
 if(m===hedging)return clippedHedge(x,y,z,w,h,d,col)
 // Metre-scaled plaster for bare buildings, retaining their original paint.
 // Avoid vehicle geometry, emissive props, custom UVs and small fittings.
 if(!m&&h>=2.5&&w>=2.2&&d>=2.2&&u===1&&v===1&&typeof stucco!=='undefined'&&stucco){
  const f=h/2.6
  front(x,y,z-d/2,w,h,dark(col,.82),stucco,w/2.6,f);front(x,y,z+d/2,w,h,col,stucco,w/2.6,f)
  side(x-w/2,y,z,d,h,dark(col,.95),stucco,d/2.6,f);side(x+w/2,y,z,d,h,dark(col,.72),stucco,d/2.6,f)
  return rect(x,z,w,d,y+h,col,stucco,w/2.6,d/2.6)
 }
 front(x,y,z-d/2,w,h,dark(col,.82),m,u,v);front(x,y,z+d/2,w,h,col,m,u,v)
 side(x-w/2,y,z,d,h,dark(col,.95),m,u,v);side(x+w/2,y,z,d,h,dark(col,.72),m,u,v)
 if(wrappedTops.has(m&255))rect(x,z,w,d,y+h,col,m&(512|255),u,clamp(u*d/max(.01,w),.11,64))
 else rect(x,z,w,d,y+h,col,m&512)
}
function line(a,b,w,c,m=0){
 let [x,y,z]=a,[i,j,k]=b
 quad([x-w,y,z],[i-w,j,k],[i+w,j,k],[x+w,y,z],c,m)
 if(abs(x-i)>abs(y-j)||abs(k-z)>abs(y-j))quad([x,y-w,z],[i,j-w,k],[i,j+w,k],[x,y+w,z],c,m)
 else quad([x,y,z-w],[i,j,k-w],[i,j,k+w],[x,y,z+w],c,m)
}
function group(x,y,z,r,lim,f){E.begin(x,y,z,r,lim);f();E.end()}
function building(x,z,w,d,h,id){E.building(x,z,w,d,h,id);rayBoxes.push([x-w/2,0,z-d/2,id,x+w/2,h,z+d/2,0])}
function wall(x,z,w,d){obstacles.push({x,z,w:w/2,d:d/2})}
const metal=0x383344,bulb=0xffedb3
function lamp(x,z,s){
 recordLamp(x+s*3.55,z)
 E.light(x+s*3.55,z,16,0xe9af68)
 wallContact(x,z,.32,.32)
 group(x,4,z,6,170,()=>{
  box(x,.05,z,.38,1,.38,metal);line([x,0,z],[x,7,z],.087,metal)
  line([x,7,z],[x+s*1.6,7.9,z],.082,metal);line([x+s*1.6,7.9,z],[x+s*3.6,7.9,z],.075,metal)
  box(x+s*3.55,7.75,z,1.3,.23,.44,metal);box(x+s*3.55,7.66,z,1.23,.105,.43,bulb,solid)
 })
}
// Rotate a local street furnishing around the intersection.
function orient(X,Z,heading,fn){
 const first=E.size();fn();E.pose(first,X,0,Z,sin(heading),cos(heading))
}
const stopTex=texture(8,(b,n)=>{
 b.translate(128,128);b.fillStyle='#ce241b';b.strokeStyle='#fffde9';b.lineWidth=10;b.beginPath()
 for(let i=0;i<8;i++)b.lineTo(128*sin(PI/8+i*PI/4),128*cos(PI/8+i*PI/4))
 b.closePath();b.fill();b.stroke();b.fillStyle='white';b.textAlign='center';b.font='900 78px Arial';b.fillText('STOP',0,27,206)
})
function stopSign(x,z,s,axis){
 group(x,2,z,17,160,()=>orient(x,z,axis*PI/2+(s<0?PI:0),()=>{
  line([7.3,0,-9.6],[7.3,2.64,-9.6],.046,0x959092)
  front(7.3,1.94,-9.7,1.22,1.22,W,stopTex|cut|solid)
  front(7.3,1.94,-9.66,1.22,1.22,0x70696a,stopTex|cut)
  rect(3,-9.9,5.7,.31,.044,0xfff6db,256)
 }))
}
function signal(x,z,s,axis){
 group(x,3,z,18,225,()=>orient(x,z,axis*PI/2+(s<0?PI:0),()=>{
  let p=10.85,Z=10.85
  line([p,0,Z],[p,6.74,Z],.11,metal)
  line([p,6.44,Z],[.9,6.44,Z],.092,metal)
  line([p,5.46,Z],[p-3,6.44,Z],.06,metal)
  for(let u of [2.3,7]){
   box(u,4.74,Z,.71,1.82,.43,0xe6a533);front(u,4.79,Z-.23,.6,1.7,0x191a22)
   for(let k=0;k<3;k++){
    let y=5.1+k*.53
    for(let j=0;j<12;j++){
     let pt=t=>[u+.193*sin(t),y+.193*cos(t),Z-.265]
     tri([u,y,Z-.265],pt(tau*j/12),pt(tau*(j+1)/12),[0x31ffae,0xffbb13,0xff2814][k],solid|262144|(k<<19)|(axis<<21))
    }
    rect(u,Z-.31,.47,.28,y+.214,0x24212b)
   }
  }
 }))
}
const city=[],parks=[],streets=[],span=84
function avenue(x,z,horiz,sub){
 let w=sub?13:20,r=w/2
 streets.push([x,z,horiz,w])
 group(x,0,z,48,320,()=>{
  repairPatch(x,z,horiz,sub)
  function marking(a,b,d,h,c,y=.023){rect(x+(horiz?b:a),z+(horiz?a:b),horiz?h:d,horiz?d:h,y,c,striping|256,max(1,(horiz?h:d)/4),max(1,(horiz?d:h)/4))}
  for(let s of [-1,1]){
   marking(.145*s,0,.113,span-w-6,0xffbd46)
   marking((r-.72)*s,0,.13,span-w-2,0xe0d9c9)
   if(!sub)for(let i=-3;i<=3;i++)marking(4.5*s,i*8,.16,3.8,0xede3ce)
   if(!sub)for(let i=-7;i<=7;i++)marking(i*1.24,29.98*s,.62,2.4,0xeee5d6)
   if(!sub)marking(s*4.8,27.84*(horiz?-s:s),8.6,.32,0xece2d3)
  }
 })
}
function terrain(x,z,w,d,y=-.01){
 const pieces=ceil(d/84),dz=d/pieces
 for(let k=0;k<pieces;k++){
  let Z=z-d/2+(k+.5)*dz
  group(x,0,Z,hypot(w,dz)/2+.5,700,()=>groundPatch(x,Z,w+.025,dz+.025,y,W,asphalt|road,6.6,.12))
 }
}
function parked(x,z,c,s){parkedCars.push({x,z,c,s})}
function cityBlock(x,z){
 let park=(abs(x)===378&&z===-42)||(abs(x)===210&&z===-462)||(x===-126&&z===42)||(x===126&&z===-210)||(x===-210&&z===-126)
 group(x,0,z,48,330,()=>{
  box(x,0,z,64,.16,64,0xb5a59c)
  rect(x,z,63.8,63.8,.163,W,paving|256,9,9)
  if(park){parks.push([x,z]);rect(x,z,55,55,.2,W,lawn|256,8,8)}
 })
 if(park){pocketPark(x,z);return}
 for(let s of [-1,1])for(let t of [-1,1]){
  let X=x+13.8*s,Z=z+13.8*t,w=23+rnd()*4,d=22+rnd()*5,h=13+80*rnd()**1.85
  let special=abs(x)==42&&z==42
  if(special)h=x<0?(t>0?58:24):(t>0?34:64)
  if(z===126)h*=.52
  if(abs(x)>336)h*=.53
  if(z===-210&&abs(x)===126)h*=1.71
  let id=pick(glass),trim=pick([0xc3a599,0x5c5663,0x665254,0xdccabd,0x625760]),r=round(h/18*6)/6
  if(special)id=glass[x<0?(t>0?0:3):(t>0?2:1)]
  if(urbanKit)streetAnchors.push({X,Z,s,t,h,w,d,id})
  wall(X,Z,27,27);building(X,Z,27,27,h+5,id)
  // One visibility decision for the entire building including the antenna.
  group(X,h*.5+17,Z,h*.5+44,1100,()=>{
   highrise(X,Z,w,d,h,id,trim)
   box(X,4,Z,27.38,1.06,27.38,trim)
   store(X,Z,s,t,id)
   crown(X,Z,h,w,d,id,trim,s,t)
  })
  E.light(X+14.3*s,Z,11,0x6988b4);E.light(X,Z+14.3*t,11,0xa55b44)
  group(X,h*.5+3,Z,h*.5+29,345,()=>{
   for(let i=-1;i<=1;i++){
    box(X+i*10.2,0,Z+13.52*t,.64,4.18,.48,trim)
    box(X+13.52*s,0,Z+i*10.2,.48,4.18,.64,trim)
   }
   for(let a of [-1,1]){
    box(X+a*(w/2-.24),5,Z+t*d/2,.5,h,.44,trim)
    box(X+s*w/2,5,Z+a*(d/2-.24),.44,h,.5,trim)
   }
   let adv=pick(signs)
   side(X+13.76*s,3.35,Z,8*s,1.55,W,adv|solid)
   front(X,3.35,Z+13.76*t,-9*t,1.52,W,pick(signs)|solid)
   if(rnd()<.37||special){
    let xx=X+s*14.5,zz=Z+t*6
    box(xx,5.76,zz,2.25,9,.58,0x352637)
    front(xx,6,zz-.32,2,8.54,W,(s>0?hotel:ocean)|solid)
    front(xx,6,zz+.32,-2,8.54,W,(s>0?hotel:ocean)|solid)
   }
   if(id===glass[7])for(let i=8;i<h+4;i+=6){
    rect(X,Z,w+1,d+1,i,trim);front(X,i-.25,Z-t*(d+.9)/2,w+1,.25,trim);side(X+s*(w+.9)/2,i-.25,Z,d+1,.25,trim)
   }
  })
 }
 for(let s of [-1,1]){
  for(let a of [-24,-7,9,25]){
   let X=x+29.96*s
   if(abs(X)<14||rnd()<.38)palm(X,z+a,9.3+rnd()*5.8)
   else tree(X,z+a,6.3+rnd()*4,pick(treeTex.slice(0,3)))
  }
  for(let a of [-18,18])tree(x+a,z+30*s,7+rnd()*3,pick(treeTex))
  for(let k of [-14,18])lamp(x+31.2*s,z+k,s)
  if(abs(x)>45 || z!==42){
   if(((x+z*s)/84)%3===0)parked(x+33.69*s,z+4*s,[0xadb0b4,0x343546,0xb94735,0xb5bdc9,0x313349][abs((x-z)/84)%5],-s)
  }else{
   if(s>0&&x<0)parked(-8.36,55,0xa7b4c2,-1)
   if(s<0&&x>0)parked(8.36,65,0x812d30,1)
  }
  let u=x+30.81*s
  if(urbanKit)hydrantSites.push([u,z+1,s*PI/2])
  else group(u,.65,z+1,1.5,96,()=>{
   box(u,.17,z+1,.34,.92,.34,0xb83824)
   box(u,1.04,z+1,.395,.12,.4,0xf7492f)
   box(u,.67,z+1,.427,.22,.55,0x9a281d)
   box(u,1.18,z+1,.182,.122,.17,0x5a332b)
  })
 }
}
const shingles=texture(8,(b,n)=>{
 const R=randomStream(57439),shade=Array.from({length:128},()=>86+34*rnd())
 if(finishTile(b,n,0))return
 if(typeof landscapeAtlas!=='undefined'&&landscapeAtlas){
  b.drawImage(landscapeAtlas,896,1920,128,128,0,0,n,n)
  return
 }
 noise(b,n,(x,y)=>{
  x>>=1;y>>=1
  let row=y>>3,u=(x+7*(row&1))&127,lap=y&7
  let v=shade[(row<<3)+(u>>4)]+(R()-.5)*24
  if(lap===0)v*=.47
  else if(lap===1)v*=.77
  else if(lap===7)v+=13
  if(!(u&15))v*=.68
  return [v*1.11,v*.934,v*.86]
 })
})
const siding=texture(8,(b,n)=>{
 const R=randomStream(941850),boards=Array.from({length:16},()=>241+R()*11)
 noise(b,n,(x,y)=>{
  let step=y&15,row=y>>4,v=boards[row]+(R()-.5)*9
  const seam=(x+row*109)&255
  v*=step===0?.47:step===1?.72:step===2?.86:step===3?.93:step===15?1.09:1
  if(seam===0)v*=.76
  if(step===5&&(seam===5||seam===251))v-=53
  return [v,v-1,v-3]
 })
 finishTile(b,n,1,.095)
})
function house(x,z,s){
 if(urbanKit)houseSites.push([x,z,s])
 let Y=rnd()>.45?6.35:3.9,c=pick([0xffd7ad,0xffefe0,0xc2d7d9,0xd5a788,0xfae4c9,0xfcbd86]),roof=pick([0x756d78,0xcc9785,0xb59695]),w=14+3*rnd(),h=w*.5
 wall(x,z,w,13);building(x,z,w,13,Y+2,shop)
 group(x,4,z,14,230,()=>{
  box(x,.2,z,w,Y,13,c,siding)
  let style=(floor(abs(x)/11)+floor(z/27))%5
  if(style===0||style===1)hipped(x,z,w+1.5,14.3,Y+.2,2.4,roof)
  else if(style===2){
   box(x,Y,z,w+1.37,.56,14.2,0x474549)
   box(x,Y+.56,z,w+1.47,.16,14.35,c)
   for(let j of [-1,1]){
    box(x,Y+.715,z+j*6.97,w+1.31,.24,.19,0xe4d4bf)
    box(x+j*(h+.56),Y+.715,z,.19,.24,13.95,0xe4d4bf)
   }
   box(x+2,Y+.71,z+1,2.09,.88,1.57,0xacaca4,vent)
  }else for(let a of [-1,1]){
   let o=z+a*6.54
   tri([x-h,Y,o],[x,Y+3.6,o],[x+h,Y,o],c,siding,0,.52,.5,0,1,.52)
   quad([x,Y+3.6,z-7.28],[x+a*(h+.7),Y,z-7.28],[x+a*(h+.7),Y,z+7.28],[x,Y+3.6,z+7.28],roof,shingles,2.44,2.26)
   line([x,Y+3.6,z+s*7.28],[x+a*(h+.7),Y,z+s*7.28],.14,0xffead5)
  }
  porch(x,z,s,Y,h,c,style);box(x-4,Y,z-3,1.26,3,1.38,0xa14d3a,stone)
  box(x+3.4,.17,z+s*6,6.4,3.1,5,c)
  front(x+3.4,.22,z+s*8.55,5.3,2.71,W,rollup)
  box(x+3.4,3.24,z+s*6,7,.47,5.6,0x684f4d)
  front(x-1.52,.25,z+s*6.56,1.34,2.62,0x5e3730)
  for(let i=0;i<Y-2;i+=3){
   for(let k of [-5,0,5]){
    if(!i&&k>=0)continue
    let a=x+k,y=.99+i
    front(a,y-.14,z+s*6.55,2.54,1.96,0xffedd1)
    front(a,y,z+s*6.57,2.15,1.64,W,pick(glass)|suite,1/6,1/6)
    front(a,y,z+s*6.6,.12,1.64,0xf6edda)
   }
   for(let k of [-1,1])for(let b of [-3,3]){
    let a=x+k*(h+.055)
    side(a,i+.86,z+b,2.57,2.03,0xffe3ce)
    side(a+k*.03,i+1,z+b,2.3,1.75,W,glass[0]|suite|across,1/6,1/6)
    side(a+k*.05,i+1,z+b,.1,1.75,0xffefd6)
    side(a+k*.05,i+1.84,z+b,2.3,.08,0xffefd6)
   }
  }
  // Back windows and roof trim are visible down the side streets.
  let back=z-s*6.58
  for(let k of [-1,1]){
   if(style>=3)line([x,Y+3.6,back-s*.7],[x+k*(h+.7),Y,back-s*.7],.131,0xffefdb)
   box(x+k*(h-.071),.21,z-s*6.45,.21,Y,.29,0xf7e8d2)
   box(x+k*(h+.088),.21,z+s*5.8,.128,Y,.146,0xb9b5ac)
   for(let i=0;i<Y-2;i+=3){
    let a=x+k*3.8
    front(a,.82+i,back,2.82,2.05,0xffebd1)
    front(a,.99+i,back-s*.035,2.53,1.74,W,glass[k+1]|suite,1/6,1/6)
    front(a,.99+i,back-s*.051,.086,1.74,0xeceaea)
    for(let j of [-1,1]){
     let l=x+k*(h+.125)
     side(l,.808+i,z+3*j,2.82,.087,0xeadaca)
     for(let m of [-1,1])side(l,.86+i,z+3*j+m*1.525,.407,2.05,dark(roof,.63),vent)
    }
   }
  }
  if(style>=3)front(x,Y+1.18,back,1.82,.699,0xf6e5d0)
  if(style>=3)front(x,Y+1.26,back-s*.029,1.52,.54,0x5a504b,vent)
  rect(x+3.4,z+12*s,5.9,13,.191,0xcabdb1,paving|256)
  rect(x-1.5,z+12*s,1.6,12,.196,0xd0c6ba)
  box(x+7.4,.1,z+15*s,.14,1.3,.14,0x634a39);box(x+7.4,1.31,z+15*s,.56,.44,.74,0x394156)
 })
}
function suburb(x,z){
 group(x,0,z,51,360,()=>{
  box(x,0,z,71,.13,71,0xaaa394)
  rect(x,z,71,71,.15,W,lawn|256,12,12)
  for(let a of [-33,33]){
   rect(x+a,z,1.85,71,.18,W,paving|256,1,11);rect(x,z+a,71,1.85,.182,W,paving|256,11,1)
  }
 })
 for(let i of [-22,0,22])for(let s of [-1,1]){
  house(x+i,z+s*16.7,s)
  tree(x+i-8,z+s*29.2,8+rnd()*7,pick(treeTex))
  tree(x+i+6,z+s*6,10+rnd()*9,pick(treeTex))
 }
 for(let s of [-1,1]){
  lamp(x+34*s,z-11,s)
  for(let i of [-17,0,17])tree(x+31*s,z+i,9+rnd()*8,pick(treeTex))
  group(x,1,z+9*s,36,130,()=>{box(x,0,z+s,63,1.35,.26,0xcfae92);box(x+29*s,0,z,1.5,1.8,30,W,hedging,15)})
 }
}
function bridge(){
 const red=0xc4452d,light=0xff8752
 for(let s of [-1,1]){
  let X=s*11.95
  for(let z of [256,430]){
   group(X,29,z,42,480,()=>{
    box(X,-10,z,4,75,4.8,red)
    box(X,-8,z,4.65,10,7.5,0x76626a)
    for(let y of [13,32,52,62])box(X,y-.42,z,4.54,1,5.34,red)
    for(let a of [-1,1])box(X+a*1.59,6,z-.12, .29,58,5,light)
    box(X,65,z,1.4,.74,1.4,0xff5531,solid)
    for(let y of [26,46,58]){
     box(X/2,y,z,11.7,2.65,3.6,red)
     line([X,y-5,z],[s*4,y,z],.7,red)
    }
   })
  }
  const cable=z=>z<256?1+63*((z-178)/78)**2:z>430?1+63*((508-z)/78)**2:12+52*((z-343)/87)**2
  for(let z=178;z<508;z+=3){
   group(X,31,z,37,440,()=>{
    line([X,cable(z),z],[X,cable(z+3),z+3],.38,red)
    if((z-178)%9===0)line([X,1,z],[X,cable(z),z],.101,red)
   })
  }
  for(let z=178;z<508;z+=15){
   group(X,0,z,19,420,()=>{
    box(s*9.76,-.46,z+7.5,.53,1.25,15,0xbab0a0)
    box(s*9.76,1.31,z+7.5,.27,.17,15,red)
    for(let i=0;i<15;i+=3)box(s*9.76,.8,z+i,.16,.66,.16,red)
    box(0,-2.65,z+7.5,24,2.62,15,red)
    rect(.145*s,z+7.5,.12,15,.028,0xffbb32,256)
    rect(8.93*s,z+7.5,.18,15,.028,0xfff2cb,256)
    for(let k=0;k<2;k++)rect(4.47*s,z+k*7.5+2,.16,3.7,.025,0xfff0df,256)
   })
   if((z-178)%30===0)lamp(s*9.7,z,-s)
  }
 }
 for(let z=178;z<508;z+=30)terrain(0,z+15,20,30)
 terrain(0,516,20,16)
}
function world(){
 E.setRooms(apartments[0])
 for(let i=-6;i<=6;i++)for(let j=-7;j<=2;j++){
  let x=i*84,z=j*84;city.push([x,z])
  if(i<6&&j<2)cityBlock(x+42,z+42)
  if(i<6)avenue(x+42,z,true,false)
  if(j<2)avenue(x,z+42,false,false)
  if(i>-6&&i<6&&j>-7&&j<2)for(let a of [0,1])for(let s of [-1,1])signal(x,z,s,a)
 }
 for(let i=-6;i<6;i++)for(let j=-7;j<2;j++)terrain(i*84+42,j*84+42,84.01,84.01)
 for(let s of [-1,1]){
  terrain(s*509,-210,10,776)
  for(let i=0;i<12;i++)terrain(i*84-462,s*383-210,84,10)
 }
 for(let i=-4;i<=4;i++)for(let j=0;j<=6;j++){
  let x=i*84,z=516+j*84
  if(abs(i)<4&&j<6)for(let a of [0,1])for(let s of [-1,1])stopSign(x,z,s,a)
  if(i<4&&j<6){suburb(x+42,z+42);terrain(x+42,z+42,84.01,84.01)}
  if(i<4)avenue(x+42,z,true,true)
  if(j<6)avenue(x,z+42,false,true)
 }
 for(let s of [-1,1]){
  terrain(s*339.5,768,7,518)
  for(let i=0;i<8;i++)terrain(i*84-294,s*255.5+768,84,7)
  for(let [w,z] of [[514,178],[343,509]]){
   if(s===1&&z===178){
    for(let [l,r] of [[10,409.6],[430.4,514]])group((l+r)/2,0,z,(r-l)/2+1,520,()=>{
     box((l+r)/2,-9,z,r-l,9.5,.47,0xe1c6b0);box((l+r)/2,1,z,r-l,.1,.16,metal)
     for(let x=l;x<r;x+=4)box(x,.4,z,.13,.7,.13,metal)
    })
    continue
   }
   group(w*.5*s,0,z,w*.55,390,()=>{
    box((w+10)*.5*s,-9,z,w-10,9.5,.47,0xe1c6b0)
    box((w+10)*.5*s,1,z,w-10,.1,.16,metal)
    for(let x=10;x<=w;x+=4)box(x*s,.4,z,.13,.7,.13,metal)
   })
  }

 }

 bridge();marina()
 countryside()
 for(let i=-23;i<23;i++)for(let j=-36;j<74;j++){
  let x=i*100+50,z=j*100+50
  if(abs(x)<1440&&(z>600&&z<6410||z<110&&z>-2730))continue
  group(x,-6,z,75,520,()=>rect(x,z,100,100,-6,W,2048|asphalt,2,18))
 }
 skyline()
 E.bake(0)
}

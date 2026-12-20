// Northern Pacifica, metre coordinates. Road splines drive the pavement,
// route network, traffic, minimap and tire surface queries.
const routes=[],segments=[],lanes=new Map(),towns=[],depots=[],ruralSigns=[],windmills=[],countryTrees=[],rockSites=[],trailheads=[]
const cellLane=(x,z)=>floor(x/50)+256*floor(z/50)
const interiorZone=(X,Z)=>abs(X+3460)<10&&Z>1311&&Z<1479||abs(X)<10.6&&(Z>1420&&Z<1804||Z>3684&&Z<4004)||abs(Z-2140)<8.2&&X< -710&&X> -1050
function onHighway(X,Z){return Z>=1027||Z< -598||abs(X)>514||Z>=509&&abs(X)>343||Z>177&&abs(X-420)<11.3}
function closestRoad(X,Z,all=false){
 if(Z>8000)return trailNearest(X,Z)
 let d=Infinity,s=null,u=0
 for(let a of all?segments:lanes.get(cellLane(X,Z))||[]){
  let dx=X-a.x,dz=Z-a.z,t=clamp(dx*a.A+dz*a.B,0,a.len)
  let v=(dx-t*a.A)**2+(dz-t*a.B)**2
  if(v<d){s=a;d=v;u=t}
 }
 return {s,u,d:sqrt(d)}
}
function paved(X,Z){
 if(X<-1500&&typeof Peninsula!=="undefined"&&Peninsula.surface(X,Z))return true
 if(X>1235&&typeof Lands!=="undefined"&&Lands.surface(X,Z))return true
 if(!onHighway(X,Z))return true
 if(abs(X-940)<27&&abs(Z-2099)<18.5||poiPaved(X,Z)||inAlley(X,Z)||abs(X)>=1492&&abs(X)<1598&&pierStops.some(t=>abs(Z-t)<7))return true
 if(depots.some(b=>abs(X-b.x)<25&&abs(Z-b.z)<24||abs(X-b.x)<8&&abs(Z-b.z+24)<6.1))return true
 const {s,d}=closestRoad(X,Z)
 return s&&d<s.half+.2
}
function highway(name,half,points,curve=false){
 let path={name,half,points:[],dist:0,pieces:[]}
 for(let i=0;i<points.length-1;i++){
  let a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,points.length-1)]
  let steps=ceil(hypot(c[0]-b[0],c[1]-b[1])/(curve?13:routes.length>=18&&c[1]<1027?42:16))
  for(let j=0;j<steps;j++){
   let t=j/steps
   path.points.push(b.map((v,k)=>!curve?v+t*(c[k]-v):v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))))
  }
 }
 path.points.push(points.at(-1))
 let p=path.points
 for(let i=1;i<p.length;i++){
  let [x,z]=p[i-1],[X,Z]=p[i],len=hypot(X-x,Z-z)
  if(len<.01)continue
  let e={x,z,X,Z,half,len,A:(X-x)/len,B:(Z-z)/len,start:path.dist,path}
  path.dist+=len;path.pieces.push(e);segments.push(e)
  for(let a=floor((min(x,X)-35)/50);a<=floor((max(x,X)+35)/50);a++)for(let b=floor((min(z,Z)-35)/50);b<=floor((max(z,Z)+35)/50);b++){
   let key=a+256*b
   if(!lanes.has(key))lanes.set(key,[])
   lanes.get(key).push(e)
  }
 }
 routes.push(path);return path
}
function roadSample(path,d,side=0,smooth=false){
 let ar=path.pieces,l=0,r=ar.length-1
 d=clamp(d,0,path.dist)
 while(l<r){let m=(l+r+1)>>1;if(ar[m].start<=d)l=m;else r=m-1}
 let e=ar[l],t=d-e.start
 let {A,B}=e
 if(smooth){
  // Follow the local tangent continuously while crossing pavement joins.
  let u=t/e.len-.5,n=ar[l+(u>0?1:-1)]||e
  A+=(n.A-A)*abs(u);B+=(n.B-B)*abs(u)
  let r=hypot(A,B)||1;A/=r;B/=r
 }
 return [e.x+e.A*t+B*side,e.z+e.B*t-A*side,Math.atan2(A,B)]
}
function layout(){
 highway('North Freeway',10,[[0,1020],[0,1180],[0,1250],[0,1420],[0,1804],[0,2140],[0,2700],[0,3220],[0,3450]])
 highway('Ocean Expressway',9.8,[[420,168],[420,1180]])
 highway('Sea Cliffs',9.8,[[420,1180],[420,1300],[490,1435],[706,1510],[983,1500],[1190,1560],[1320,1750],[1290,1960],[1210,2140],[1250,2400],[1340,2570],[1335,2780],[1190,3000],[850,3110],[640,3270],[340,3400],[0,3450],[-302,3425],[-600,3300],[-887,3240],[-1140,3160],[-1290,2930],[-1240,2630],[-1190,2440],[-1220,2140],[-1310,1870],[-1230,1590],[-985,1350],[-620,1210],[-252,1180],[0,1180],[252,1180],[420,1180]],true)
 highway('Valley Parkway',7.25,[[-1220,2140],[-1050,2140],[-710,2140],[-380,2140],[0,2140],[420,2140],[760,2140],[1210,2140]])
 highway('Mill Road',5.8,[[-252,1020],[-252,1180],[-282,1350],[-470,1500],[-555,1660],[-524,1820],[-380,1990],[-380,2140],[-380,2320],[-510,2530],[-520,2750],[-423,2930],[-510,3120],[-600,3300]],true)
 highway('Orchard Lane',5.85,[[252,1020],[252,1180],[302,1380],[246,1600],[420,1820],[420,1980],[420,2140],[420,2360],[615,2580],[500,2810],[590,3140],[640,3270]],true)
 highway('Pinecrest Drive',5.7,[[-1240,2630],[-916,2770],[-760,2710],[-520,2750],[-263,2795],[0,2700],[296,2706],[615,2580],[925,2620],[1130,2770],[1335,2780]],true)
 highway('Summit Road',5.3,[[-887,3240],[-733,3060],[-510,3120],[-228,3030],[0,3220],[294,3120],[500,2810]],true)
 highway('Park Loop',5.6,[[760,2140],[790,2350],[925,2430],[1120,2390],[1250,2400]],true)
 highway('Sequoia Road',5.5,[[-1230,1590],[-1060,1680],[-878,1650],[-756,1560],[-555,1660]],true)
 highway('Heron Falls',4.9,[[940,2140],[940,2099]])
 // Main street, the station and short village blocks.
 for(let z of [1980,2360])highway('Willow Street',6,[[420,z],[600,z],[760,z]])
 highway('Market Street',5.7,[[600,1980],[600,2140],[600,2360]])
 highway('Railway Avenue',5.7,[[760,1980],[760,2140],[760,2360]])
 for(let x of [-850,-710])highway('Cedar Lane',5.5,[[x,2570],[x,2880]])
 for(let z of [2570,2880])highway('Cedar Lane',5.5,[[-850,z],[-710,z],[-485,z]])
}
const fieldTex=texture(9,(b,n)=>grassFinish(b,n,true))
const rockTex=texture(9,(b,n)=>{
 if(surfaceScan(b,n,7))return
 const R=randomStream(146)
 let tmp=seed;seed=2420
 let oct=[4,9,17,36,70,148].map(f=>cloudNoise(n,f))
 noise(b,n,(x,y)=>{
  let a=0;for(let i=0;i<6;i++)a+=abs(oct[i](x,y)-.5)*115*.76**i
  let l=115+a+R()*19+11*cos(.17*y+.19*a)
  return [l+5,l+1,l-3]
 });seed=tmp
})
const tiles=texture(8,(b,n)=>{
 let R=randomStream(2204)
 for(let j=0;j<8;j++)for(let i=0;i<4;i++){
  b.fillStyle='hsl(193,10%,'+(82+12*R())+'%)';b.fillRect(i*64,j*32,64,32)
  const x=i*64,y=j*32
  b.fillStyle='#38414f99';b.fillRect(x,y,1.4,32);b.fillRect(x,y,64,1.4)
  b.fillStyle='#fffbf8a8';b.fillRect(x+2,y+2,1,29);b.fillRect(x+2,y+2,61,1)
  b.fillStyle='#392c2319';b.fillRect(x+63,y,1,32);b.fillRect(x,y+31,64,1)
 }
 finishTile(b,n,3,.40)
})
wrappedTops.add(tiles)
wrappedTops.add(rockTex)
function layAsphalt(){
 for(let [index,path] of routes.entries()){
  let w=path.half,h=index<18?-.008+index*.0016:.006+.002*(index%7),free=w>9
  for(let e of path.pieces){
   let {x,z,X,Z,len,A,B}=e,mx=(x+X)*.5,mz=(z+Z)*.5
   group(mx,0,mz,len/2+17,1800,()=>{
    function paintLine(l,r,d1,d2,y,c,mat=striping|256,u=1,v=max(1,(d2-d1)/4)){
     let p=(t,a)=>[x+A*t+B*a,y,z+B*t-A*a]
     quad(p(d2,l),p(d2,r),p(d1,r),p(d1,l),c,mat,u,v)
    }
    paintLine(-w-.72,w+.72,-1.6,len+1.6,-.047,0xc5b8a2,paving|256,3,len/4)
    paintLine(-w,w,-1.26,len+1.26,h,free?0xe2e5e7:0xfff8ee,road|asphalt,w*.346,len/6)
    for(let s of [-1,1]){
     paintLine(s*(w-.8),s*(w-.64),-.15,len+.15,h+.049,0xf9eed7)
     paintLine(s*.105,s*.257,-.1,len+.1,h+.051,0xffbb35)
     if(free){
      for(let t=(9-e.start%9)%9;t<len;t+=9)paintLine(s*4.36,s*4.535,t,t+3.82,h+.052,0xfffbee)
      for(let t=2;t<len;t+=11)paintLine(s*.37,s*.52,t,t+.22,h+.054,0xffae35,solid)
     }
    }
    if(free||w>6){
     for(let s of [-1,1])for(let a of [1.22,3.16]){
      paintLine((a-.19)*s,(a+.19)*s,0,len,h+.002,0xf2eff1,asphalt|road,.12,len/8)
     }
    }
   })
  }
 }
}
function fence(x,z,X,Z,steel=false){
 let L=hypot(X-x,Z-z),n=ceil(L/4.8)
 group((X+x)/2,1,(Z+z)/2,L*.5+3,370,()=>{
  for(let i=0;i<=n;i++){
   let a=x+i*(X-x)/n,b=z+(Z-z)*i/n
   box(a,0,b,.135,steel?.92:1.21,.142,steel?0x7a7a76:0x856343)
  }
  for(let y of steel?[.54,.71]:[.48,.91])line([x,y,z],[X,y,Z],steel?.085:.055,steel?0xb9bfc0:0xeedaba)
 })
}
function causeway(){
 for(let k=0;k<7;k++){
  let z=178+k*50
  group(420,0,z+25,36,1750,()=>{
   box(420,-1.8,z+25,21.85,1.69,50,0xb9b0a2)
   box(420,-8,z+25,6.42,7,3.4,0x898584)
   for(let a of [-1,1]){
    let x=420+a*10.24
    box(x,-.21,z+25,.55,1,50,0xcfc6b5)
    box(x,1.18,z+25,.146,.127,50,0x5e6572)
    for(let j=0;j<50;j+=5)box(x,.79,z+j,.082,.44,.083,0x45414a)
    wallContact(x,z+25,.55,50)
   }
  })
  lamp(430.19,z+7,-1);lamp(409.81,z+7,1)
 }
}
// These 3:1 road signs used to occupy a whole square layer per side.
// A 512 × 256 half-layer keeps the horizontal lettering resolution while
// freeing six layers for landscape and track art on a full asset load.
function highwayPanel(obverse,reverse){
 return texture(9,b=>{
  for(const [i,[text,sub,code]] of [obverse,reverse].entries()){
   b.save();b.translate(0,256*i);b.scale(1,.5)
   b.fillStyle='#0c4b40';b.fillRect(0,0,512,512)
   b.strokeStyle='#ecffef';b.lineWidth=7;b.beginPath();b.roundRect(7,12,498,488,15);b.stroke()
   b.fillStyle='#e7eedc';b.save();b.scale(1,2.4);b.font='bold 49px Arial';b.fillText(text,28,95,365)
   b.font='bold 29px Arial';b.fillText(sub,29,157,441)
   b.fillStyle='#153865';b.beginPath();b.roundRect(405,33,77,71,7);b.fill()
   b.fillStyle='#fff';b.font='bold 41px Arial';b.fillText(code,420,83,55);b.restore()
   b.fillStyle='#ffd073';b.fillRect(28,435,180,20)
   b.restore()
  }
 })
}
function guide(x,z,angle,text,sub,code='01'){
 let back=angle===PI?[z<0?'Lumen City':'High Country','↑  Downtown',z<0?'03':'09']:
  angle===-PI/2?['Valley Pkwy','↑  Willow','04']:
  x===420?['Ocean Drive',z>509?'↑  Causeway':'↑  South Beach','02']:
  z>3370?['Summit','↑  North Freeway','09']:
  z>1900?['North Pass','↑  Oakwood','01']:['Oakwood','↑  Bay Bridge','01']
 if(z===1902)back[1]='↑  Summit'
 const id=highwayPanel([text,sub,code],back),w=11
 group(x,4,z,16,760,()=>orient(x,z,angle,()=>{
  for(let s of [-1,1]){
   rod([s*w,0,0],[s*w,7.26,0],.112,.096,0x858989,10)
   wallContact(x+s*w*cos(angle),z-s*w*sin(angle),.26,.26)
   box(s*w,0,0,.58,1.19,.58,0xc4b8a9)
  }
  for(let y of [5.8,6.83])box(0,y,0,w*2,.111,.11,0x68676c)
  for(let j=-w;j<w;j+=2)line([j,5.8,0],[j+1.99,6.83,0],.044,0xb9bfc3)
  box(3.6,5.025,0,9.56,3.14,.18,0x555960)
  for(const side of [-1,1]){
   const x0=3.6+side*4.745,x1=3.6-side*4.745,z=side*.105
   const y0=side<0?.001:.501,y1=y0+.498
   const a=[x0,8.16,z],b=[x1,8.16,z],c=[x1,5.04,z],d=[x0,5.04,z]
   tri(a,b,c,W,id|solid,0,y0,1,y0,1,y1)
   tri(a,c,d,W,id|solid,0,y0,1,y1,0,y1)
  }
  for(let side of [-1,1])box(3.6,side<0?5.02:8.106,0,9.63,.058,.24,0xd2d5d0)
  for(let u of [-1.17,8.37])box(u,5.03,0,.06,3.15,.25,0xc6cccc)
  for(let a=0;a<3;a++){box(.57+a*3,4.89,-.52,.097,.09,1.12,metal);box(.57+3*a,4.92,-1.08,.896,.101,.214,bulb,solid)}
 }))
}
// Tunnel local coordinates run along +Z. The surrounding rock extends
// to ground on each side, with a clear portal at both ends.
const westSign=label('W E S T   R I D G E','#17343b','#fff2c7','900',43)
const foxSign=label('F O X   H O L L O W','#163e45','#fff2c7','900',43)
const boreSign=label('N O R T H   P A S S','#17343b','#fff2c7','900',43)
function tunnel(X,Z,turn,L,w){
 let A=sin(turn),B=cos(turn)
 const pt=(a,b)=>[X+B*a+A*b,Z+B*b-A*a]
 function block(a,b,d,h){let [x,z]=pt(a,b);wallContact(x,z,abs(B)*d+abs(A)*h,abs(A)*d+abs(B)*h)}
 const rim=(a,z,r=0)=>[(w+r)*cos(a),3.56+(5.2+r)*sin(a),z]
 for(let i=0;i<L;i+=16){
  let len=min(16,L-i),[x,z]=pt(0,i+len/2)
  group(x,4,z,17,620,()=>orient(X,Z,turn,()=>{
   for(let k=0;k<24;k++){
    let a=k*PI/24,b=(k+1)*PI/24
    quad(rim(a,i),rim(b,i),rim(b,i+len),rim(a,i+len),shadeColor(0x848994,1-.36*sin(a)),tiles,.55,len/3)
    quad(rim(a,i,-.07),rim(b,i,-.07),rim(b,i+.26,-.07),rim(a,i+.26,-.07),metal)
   }
   for(let s of [-1,1]){
    side(s*w,0,i+len/2,len,3.6,0xdcd8c4,tiles,len/5,1)
    box(s*(w-.31),-.15,i+len/2,.66,.63,len,0x7a8081)
    for(let y of [1.09,1.46])side(s*(w-.025),y,i+len/2,len,.18,0xe7923e,solid)
    box(s*(w-.15),3.45,i+len/2,.32,.3,len,metal)
    for(let y of [2.89,3.08])side(s*(w-.05),y,i+len/2,len,.06,0x394358)
    for(let t=1;t<len;t+=4)box(s*(w-.68),.36,i+t,.04,.08,.21,0x97e9fa,solid)
    for(let t=1;t<len;t+=8){
     box(s*.59*w,7.24,i+t,1.04,.22,4.3,0x38404a)
     rect(s*.59*w,i+t,.68,4,7.235,0xffefc9,solid)
     box(s*.59*w,7.14,i+t,.39,.12,3.9,0xfff6d6,solid)
    }
    if(i%64===0){
     box(s*(w-.165),.56,i+1.28,.41,1.97,1.31,0xac381b)
     side(s*(w-.39),1.22,i+1.28,.95,1.19,0x334854)
     side(s*(w-.39),2.85,i+1.28,1.12,.4,0x65edb3,solid)
    }
   }
  }))
 }
 for(let s of [-1,1]){
  block(s*(w+.68),L/2,2.7,L);block(s*(w+16.6),L/2,30,L-2)
 }
 for(let e of [0,L]){
  let [x,z]=pt(0,e),sign=e===0?-1:1
  group(x,8,z,59,1700,()=>orient(X,Z,turn,()=>{
   for(let k=0;k<40;k++){
    let a=k*PI/40,b=(k+1)*PI/40
    quad(rim(a,e),rim(b,e),rim(b,e,1.2),rim(a,e,1.2),0xd8c9ae,tiles)
    quad(rim(a,e,1.2),rim(b,e,1.2),[(w+3)*cos(b),14,e],[(w+3)*cos(a),14,e],0x938f85,rockTex,.35,1.5)
   }
   for(let s of [-1,1]){
    box(s*(w+1.49),-.23,e-sign,2.95,4.05,2,0xe3d9bf,tiles)
    for(let k=0;k<10;k++)front(s*(w+.65),k*.31,e+sign*.03,.88,.311,k%2?0xffb239:0x161821)
    box(s*(w+6.22),-.2,e-sign*1.5,7.6,14.26,3,0xb8afa3,rockTex,1,2)
    box(s*(w+8.6),-.1,e-sign,1.72,15,3.06,0xd4cbb8,tiles)
   }
   box(0,13.89,e-sign*.9,2*w+20.28,.75,3.5,0xb5a793)
   front(0,10.44,e+.045*sign,-9.65*sign,2.12,W,(Z>3600?foxSign:X===0?boreSign:westSign)|solid)
  }))
 }
 // Textured irregular ridgeline above the tube
 let R=randomStream(L),rows=[],n=ceil(L/12)
 for(let j=0;j<=n;j++){
  let t=j/n,profile=sin(t*PI)**.64
  let row=[]
  for(let k=-7;k<=7;k++){
   let v=abs(k)/7,h=14+profile*(52+10*cos(.43*j)+9*R())*(1-v**1.65)
   let y=(h+R()*6)*min(1,(1-v)*2.6)-.23
   row.push([k*(5.66+1.5*profile),y,L*t])
  }
  rows.push(row)
 }
 for(let j=0;j<n;j++){
  let [x,z]=pt(0,(j+.5)*L/n)
  group(x,34,z,79,1800,()=>orient(X,Z,turn,()=>{
   for(let i=0;i<14;i++){
    let a=rows[j],b=rows[j+1]
    quad(a[i],a[i+1],b[i+1],b[i],shadeColor(i%5===2?0x969476:0x9c9382,.83+R()*.24),rockTex,1.2,1.6)
   }
   if(j===0||j===n-1){
    let a=rows[j===0?0:n]
    for(let i=0;i<14;i++){
     let y=i>=4&&i<=9?13:0
     quad(a[i],a[i+1],[a[i+1][0],y,a[i][2]],[a[i][0],y,a[i][2]],0xb49a7c,rockTex)
    }
   }
  }))
 }
}
const repairSign=label('A P E X    /    G A R A G E','#142630','#ffbe43','900',42)
const serviceNo=label('S E R V I C E','#e76a25','#fcf2df','bold',52)
const bayNumbers=['01','02'].map(t=>label(t,'#182534','#ffb940','900',112))
const diagnostic=texture(8,(b,n)=>{
 b.fillStyle='#080c16';b.fillRect(0,0,n,n)
 b.fillStyle='#ffb24c';b.font='bold 19px Arial';b.fillText('APEX    /    SYSTEM',13,30)
 for(let k=0;k<4;k++){
  b.fillStyle='#333d53';b.fillRect(10,48+k*48,237,42)
  b.strokeStyle=k%2?'#66e4e0':'#ffc663'
  b.lineWidth=2;b.beginPath()
  for(let i=0;i<84;i++)b.lineTo(14+i*2.72,68+k*48+11*sin(i*(.21+k*.058))*cos(i*.05))
  b.stroke()
 }
})
function workshop(x,z,s){
 // Double-post lift with folded arms and independent work lights.
 for(let u of [-1,1]){
  let p=x+s*5+u*2.62
  box(p,.008,z+5.91,.71,.112,.91,0x30333c)
  box(p,.11,z+5.91,.417,4.39,.52,0x25699c)
  box(p,.36,z+5.62,.137,3.78,.061,0xbec8d3)
  box(p,.165,z+5.57,.344,.44,.11,0x23303b)
  front(p,1.94,z+5.642,.23,1.473,0xd9f7ff,solid)
  wallContact(p,z+5.91,.48,.63)
  for(let t of [-1,1]){
   line([p,.16,z+5.91],[p-u*.61,.16,z+5.91+t*1.68],.097,0xe89421)
   box(p-u*.61,.145,z+5.91+t*1.68,.35,.105,.379,0x20212a)
  }
  for(let j=0;j<4;j++){
   box(p,.89+.18*j,z+5.629,.432,.101,.044,j%2?0x30303b:0xf0ac28)
  }
  for(let d of [1.84,2.06,2.31,2.72]){
   rect(x+s*5+u*d,z+5,.038,13,.014,0xacacaa,256)
  }
 }
 // Stacked tire sets, a tool wall and a diagnostic terminal.
 let X=x+1.257*s
 for(let j=0;j<4;j++){
  let h=.014+j*.255
  shell([[h,.315,.315,X,z+2],[h+.044,.403,.403,X,z+2],[h+.187,.4,.4,X,z+2],[h+.245,.343,.343,X,z+2],[h+.244,.21,.21,X,z+2],[h+.023,.211,.211,X,z+2]],0x2c2d32,21)
  for(let k=0;k<3;k++)rod([X,h+.07+.05*k,z+2],[X,h+.081+.05*k,z+2],.404,.404,0x151619,22)
 }
 wallContact(X,z+2,.77,.77)
 box(X,0,z+11,1.12,1.014,.73,0x424350)
 box(X,.97,z+11,1.286,.087,.778,0xc3c4c9)
 box(X,1.046,z+11,.139,.474,.146,metal)
 box(X,1.291,z+11,1.151,.749,.127,ink)
 front(X,1.325,z+10.925,1.093,.682,W,diagnostic|solid)
 wallContact(X,z+11,1.16,.75)
 X=x+8*s
 front(X,1.788,z+12.93,3.2,1.231,0x353946,vent,2,1)
 for(let j=0;j<12;j++){
  let p=X-1.25+j*.218
  rod([p,2.914,z+12.881],[p,2.3-j*.027,z+12.868],.034,.025,0xc3c8cc,6,solid)
  box(p,2.14-j*.027,z+12.84,.083,.253,.065,j%3?0xd1643e:0x4a689c)
 }
 box(X,1.849,z+11.052,2.81,.088,3.203,0x42454c)
 for(let j=0;j<7;j++){
  let a=X-1+j*.312
  box(a,1.932,z+10.04,.195,.295,.201,[0xe5a333,0x22547a,0xeee7dc][j%3])
  box(a,2.225,z+10.04,.103,.069,.13,ink)
 }
 wallContact(X,z+11.062,2.716,3.14)
 for(let i=0;i<9;i++){
  line([x+s*.35,4.72,z-1.88+i*.295],[x+s*9.55,4.72,z-1.88+i*.295],.058,0x8a959a)
 }
}
function depot(x,z){
 depots.push({x,z});E.light(x,z,25,0xb3d5ff)
 group(x,3,z,40,890,()=>{
  rect(x,z,47,46,-.027,0xe9e8e5,road|asphalt,6,6)
  rect(x,z-24,16,12,-.019,W,road|asphalt,2,1.5)
  for(let s of [-1,1])rect(x+s*7.73,z-23,.16,6,.013,0xe6e0ca,256)
  for(let s of [-1,1]){
   workshop(x,z,s)
   front(x+s*8.99,5.448,z-3.44,1.35,1.35,W,bayNumbers[s>0?1:0]|solid)
   box(x+s*5,4.453,z-2.071,6.8,.15,.143,0x191f2c)
   front(x+s*5,4.48,z-2.149,6.36,.089,0xdbf3ff,solid)
   for(let j=0;j<4;j++){
    let u=x+s*(1+j*2.5)
    line([u,4.471,z-2.071],[u,5.37,z-2.071],.036,metal)
   }
   box(x+s*10.5,0,z+6,.56,6.46,16,0x827e76,tiles,3,2);wallContact(x+s*10.5,z+6,.56,16)
   box(x+s*9.89,0,z-2,.57,5.3,.84,0x203545);wallContact(x+s*9.89,z-2,.57,.84)
   for(let j=0;j<5;j++)front(x+s*9.89,j*.32,z-2.43,.56,.32,j%2?metal:0xffad20)
   box(x+s*4.95,4.89,z+6,9.53,.42,15.9,0x283946)
   for(let i=0;i<6;i++)rect(x+s*5,z+.8+i*2,5.6,.32,4.875,0xffe5be,solid)
   for(let i=0;i<8;i++)rect(x+s*14,z-18+i*3.9,5,.16,.008,0xfff2d5,256)
   for(let i=0;i<3;i++){
    box(x+s*8,.08,z+10+i*1.07,2.71,1.75,.95,0xc04826)
    for(let j=1;j<6;j++)front(x+s*8,.16+j*.265,z+9.51+i*1.07,2.46,.057,metal)
   }
   for(let u of [-1,1])rect(x+s*5+u*2.97,z-.77,.13,25,.012,0xffb337,256)
  }
  box(x,0,z+14,21,6,.44,0xa1a5a4,tiles,3);wallContact(x,z+14,21,.5)
  box(x,0,z+6,.65,5.5,16.5,0x334453);wallContact(x,z+6,.65,16.5)
  for(let j=0;j<8;j++)front(x,.043+j*.241,z-2.268,.632,.236,j%2?0x252935:0xf4a928)
  front(x,2.101,z-2.275,.41,1.199,0xe3f2f3,solid)
  box(x,5.26,z+5.6,22,1.84,18,0x19303b)
  front(x,5.4,z-3.43,12.9,1.49,W,repairSign|solid)
  for(let side of [-5,5])front(x+side,3.05,z+13.7,7.1,1.33,W,serviceNo|solid)
  box(x,5.04,z-3.46,22,.16,.19,0xff9629,solid)
  for(let q of [-8,8])box(x+q,7.1,z+9,4.2,1.47,3.51,0x959b9b,vent,2)
  box(x-17,0,z-14,.25,8,.22,metal);wallContact(x-17,z-14,.25,.25)
  box(x-17,5.9,z-14,6.8,1.6,.27,0xe76a25)
  front(x-17,5.96,z-14.15,6.68,1.53,W,serviceNo|solid)
 })
 lamp(x+18,z-9,-1)
}
function seawall(x,z,w,d){
 wallContact(x,z,w,d)
 group(x,0,z,max(w,d)/2+2,940,()=>{
  let n=ceil(d/12)
  for(let k=0;k<n;k++)box(x,-59,z-d/2+(k+.5)*d/n,w,59.77,d/n,0xdac8a8)
 })
}
function countryside(){
 let start=E.size()
 layout();islandRoads();coastalRoutes();layAsphalt();causeway()
 islandBase()
 guide(0,3372,0,'High Country','↑  Route 9    •    North','09')
 for(let i=0;i<30;i++)for(let j=0;j<26;j++){
  let x=i*100-1450,z=j*100+1077
  group(x,0,z,74,2220,()=>{
   for(let k=0;k<10;k++)groundPatch(x,z-45+k*10,100.005,10.006,-.108,0xa7b378,fieldTex|256,6,.237)
  })
 }
 tunnel(0,1420,0,384,10.8);tunnel(-1050,2140,PI/2,340,8.2)
 depot(522,2172);depot(-780,2600);depot(76,2172)
 guide(0,1118,0,'North Pass','↑  Freeway    ↗  Coast')
 guide(420,211,0,'Sea Cliffs','↑  Ocean Expressway','02')
 guide(0,1354,0,'North Pass','↑  Tunnel    •    384 m')
 guide(0,2054,0,'Valley Pkwy','←  Cedar     Willow  →','04')
 guide(0,1902,PI,'Oakwood','↑  Bay Bridge')
 guide(0,2644,0,'Pinecrest','←  Cedar        Park  →','08')
 guide(-665,2140,-PI/2,'West Ridge','↑  Tunnel    •    340 m','04')
 guide(420,1120,0,'Sea Cliffs','←  North Pass    Coast  ↑','02')
 for(let j of [1210,1250,1290,1330,1370,1408,1816,1856,1896,1936,1976,2016,2056,2096])for(let s of [-1,1])lamp(11.5*s,j,-s)
 for(let s of [-1,1])for(let [a,b] of [[1200,1410],[1814,2119],[2160,2680],[2720,3200],[3240,3435]])fence(s*10.32,a,s*10.32,b,true)
 ruralLife();heronFalls();verges();islandLife()
 if(typeof Peninsula!=="undefined")Peninsula.build()
 E.raiseSurface(start,1)
}
function conifer(model,distant=false){
 if(woodland){
  const id=32+model,{crown}=specimenData[id]
  const R=randomStream(2071+model*917)
  const tint=[0x507a54,0x477264,0x65904b][model]
  // Preserve the measured trunk bend and branch envelope in every view.
  if(!distant)botanicalMesh(id,bark,model===2?0xd4b69a:0xd3a98c)
  else trunk([[0,-.026,0,.019],[0,.38,0,.014],[0,.81,0,.009],[0,1,0,.001]],4,bark,0xc9a385)
  for(let i=0;i<crown.length;i++){
   let [p,q]=crown[i],h=p[1],a=Math.atan2(p[0]-q[0],p[2]-q[2])
   const depth=hypot(p[0]-q[0],p[2]-q[2])
   const span=.052+R()*.032+depth*.19
   let gain=.87+.33*R()+.22*h
   if(!distant&&i%3===0)line(q,p,.0035,0x68543b)
   if(distant&&i%3===1)continue
   for(let s of [-1,1]){
    const k=span*s*(distant?.98:.81)
    const tip=polar(p,a,span*(distant?.84:.69),-.029)
    const ex=polar(p,a+1.57,k,-.045-.022*model)
    const edge=polar(q,a,depth*.38,-.048)
    const root=polar(q,a+.53*s,-.012,.012)
    const upper=polar(p,a,span*.23,.041)
    const c=shadeColor(tint,gain*(1+.094*s))
    quad(tip,ex,polar(edge,a+1.57,k*.72,-.013),root,c,sprays[1]|cut)
    if(!distant&&i%3!==0)quad(upper,polar(p,a+1.57,k*.78,-.026),edge,root,shadeColor(c,1.13),sprays[1]|cut)
   }
  }
  return
 }
 let R=randomStream(314+model*278),col=[0x376446,0x3e6c60,0x507246][model]
 trunk([[0,0,0,.022],[.006,.04,0,.018],[.004,.31,0,.013],[-.005,.6,0,.008],[0,1,0,.001]],7,bark,0xb9866c)
 for(let j=0;j<78;j++){
  let t=j/78,a=2.4*j+R()*.3,y=.153+t*.877,r=(.16+R()*.081)*(1-t)**.72+.009
  let p=[0,y,0],tip=polar(p,a,r,r*(.36*t-.29))
  let c=shadeColor(col,.7+.44*t+R()*.44)
  if(distant&&j%2)continue
  if(!distant&&j%3===0)line(p,tip,.003,0x5d4e37)
  for(let s of [-1,1]){
   let end=polar(tip,a+PI/2,(distant?.38:.22)*r*s,.11*r),side=polar(p,a+.63*s,r*.77,-.58*r)
   quad(end,side,polar(p,a+1.26*s,r*.34,-r*.15),polar(p,a,.019,r*.33),c,sprays[1]|cut)
  }
 }
}
function barn(x,z){
 wall(x,z,22,28)
 group(x,7,z,32,1330,()=>{
  box(x,-.12,z,21,8,25,0xad4733,siding)
  for(let s of [-1,1]){
   let p=z+s*12.53
   tri([x-10.5,7.87,p],[x,13.8,p],[x+10.5,7.87,p],0xb1432f,siding)
   for(let q of [-10,-5,5,10])box(x+q,0,p,.27,8,.22,0xffedd4)
   front(x,.18,p+s*.07,9.6,6.74,0x5f342b,siding)
   for(let q of [-1,1])line([x+q*4.75,.33,p+s*.15],[x-q*4.75,6.81,p+s*.15],.12,0xf9edd6)
   box(x,7.68,p,21,.35,.41,0xffedd4)
   front(x,9,p+.2*s,3,2.3,0x283345,vent)
   quad([x,13.83,z+13.7],[x+11.52*s,7.55,z+13.7],[x+11.52*s,7.55,z-13.7],[x,13.83,z-13.7],0xa49a88,cedar,4,6)
   for(let j=0;j<8;j++)box(x+s*10.52,0,z-10+j*3,.23,7.85,.19,0xf0debb)
  }
  rod([x+16,0,z],[x+16,15,z],3.96,3.96,0xc9c8bf,24,siding)
  oval(x+16,15,z,4,2.46,4,0xa49f95,24,7)
  for(let i=0;i<16;i+=2)rod([x+16,i,z],[x+16,i+.105,z],4.05,4.05,0x6e675c,20)
 });wall(x+16,z,8,8)
}
function ridge(x,z,r,h){
 let R=randomStream(abs(x*392+z)|0),n=67
 group(x,h/2,z,h+r*1.15,2600,()=>{
  function ring(a,t){
   let d=r*(1-t)*(1+.064*sin(5*a+x)+.065*cos(a*7+z)+.023*sin(23*a+3*t)+.014*cos(11*t+33*a))
   let spur=.088*sin(3*a+x+2*t)+.057*cos(a*7+z+2*t)+.032*cos(13*a+x+z+4*t)
   let saddle=.114*cos(a*2+x*.21)*sin(t*PI)
   d*=1+(spur+saddle)*sin(t*PI)
   return [x+cos(a)*d+t*r*.155,-1+h*(1-(1-t)**1.21+(.058*R()-.029+.028*cos(a*6+7*t)+spur*.67+saddle)*sin(t*PI)),z+sin(a)*d]
  }
  let last=Array.from({length:n},(_,j)=>ring(j*tau/n,0))
  for(let i=1;i<=18;i++){
   let next=last.map((_,j)=>ring(j*tau/n,i/18))
   for(let j=0;j<n;j++){
    let k=(j+1)%n
    quad(last[j],last[k],next[k],next[j],shadeColor(i<4+sin(9*j/n+x)*1.5?0x93a469:i<8+sin(25*j/n+z)*3?0x7b805e:0xa89a89,.815+.155*R()+.18*cos(tau*j/n)+.076*sin(39*j/n+z)),rockTex,1,.916)
   }
   last=next
  }
 })
 wall(x,z,r*1.53,r*1.53)
 rockSites.push([x,z,r])
}
function grovePark(x,z){
 parks.push([x,z]);trailheads.push([x,z])
 group(x,2,z,85,660,()=>{
  rect(x,z,139,136,-.061,0x95bc66,fieldTex|256,18,18)
  for(let d of [-49,0,49]){
   rect(x+d,z,3.5,132,-.031,0xe9d9b9,paving|256,1,22)
   rect(x,z+d,131,3.5,-.029,0xe9d9b9,paving|256,22,1)
  }
  for(let i=0;i<60;i++){
   let a=i*tau/60,b=a+tau/60,p=(a,d,y)=>[x+d*sin(a),y,z+d*cos(a)]
   quad(p(a,10,.006),p(a,16,.006),p(b,16,.006),p(b,10,.006),0xe7daba,paving|256)
   quad(p(a,10,0),p(a,10,.59),p(b,10,.59),p(b,10,0),0xd5bb97)
   quad(p(a,10,.59),p(a,9.3,.59),p(b,9.3,.59),p(b,10,.59),0xfdf0c9)
   tri(p(a,9.48,.44),p(b,9.48,.44),p(a,0,.44),0x71cbd9,asphalt|solid)
   if(i%4===0)for(let k=0;k<12;k++){
    const jet=q=>p(a,1.8+q*5.66,.5+q*(1-q)*12)
    line(jet(k/12),jet((k+1)/12),.075,0xcae8ed,solid)
   }
  }
  rod([x,0,z],[x,4,z],1.66,.55,0xd5c5ac,24)
  rod([x,3.46,z],[x,4.13,z],.83,3.05,0xe1d3b8,32)
  for(let s of [-1,1])for(let a of [-38,-23,23,38]){
   for(let k=0;k<5;k++){
    box(x+a,.5,z+s*(2.83+k*.14),3.28,.079,.13,0xad6d3c)
    box(x+a,.58+k*.133,z+s*3.48,3.28,.125,.078,0xad6d3c)
   }
   for(let q of [-1,1])box(x+a+q*1.2,0,z+3.15*s,.12,.52,.6,metal)
   wallContact(x+a,z+3.15*s,3.28,.72)
  }
 })
 wall(x,z,16.55,16.55)
 for(let i of [-58,-40,-18,18,40,58])for(let k of [-58,-40,-18,18,40,58])tree(x+i,z+k,6+rnd()*10,pick([0,0,1,2,3,5]))
 for(let i of [-45,45])for(let d of [-36,0,36])lamp(x+i,z+d,-Math.sign(i))
}
function ruralLife(){
 grovePark(685,2064);grovePark(-635,2650)
 for(let [x,z,r,h] of [[-890,1900,155,99],[-886,2380,139,90],[-254,1628,133,81],[140,1844,88,54],[905,1770,145,146],[1096,1898,78,72],[-227,2480,162,106],[256,2930,82,61],[-1040,2962,122,155],[-880,3020,55,68],[730,2820,144,103],[880,2900,92,80],[-123,1422,55,44],[-149,1800,65,49],[146,1560,93,61],[-696,1780,89,43],[-1120,1812,63,61],[-290,3230,85,74],[-657,2982,46,46],[1165,2545,73,49]])ridge(x,z,r,h)
 for(let [X,Z,s,num] of [[465,2001,-1,5],[454,1958,1,5],[453,2117,1,5],[632,2164,-1,5],[470,2339,1,5],[630,2339,1,5],[-816,2548,1,9],[-794,2903,-1,5],[-665,2858,1,3],[-672,2594,-1,4]]){
  for(let j=0;j<num;j++){
   let x=X+j*25
   if(closestRoad(x,Z).d<19)continue
   house(x,Z,s)
   group(x,0,Z,25,620,()=>rect(x,Z,24.95,28,-.051,0xdde4b2,lawn|256,4,4))
   tree(x-10.8,Z+s*6,6+5*rnd(),floor(rnd()*4))
   if(j%2===1)lamp(x+10,Z+s*12,-1)
  }
 }
 for(let [x,z] of [[232,2360],[302,2520],[-326,2280],[1032,2260],[-1114,2480],[-998,1520],[-591,2090],[980,2757],[68,2980]]){
  barn(x,z)
  for(let s of [-1,1])fence(x-28,z+s*23,x+28,z+s*23)
  for(let j=0;j<14;j++)group(x-45-j*2.8,0,z,42,570,()=>rect(x-45-j*2.8,z,2.67,67,-.046,j%3?0xf8c559:0xb2af5e,fieldTex|256,1,11))
 }
 for(let j=0;j<11;j++){
  let x=j<6?-1137+j*101:74+(j-6)*69,z=j<6?1590-j*45:3300
  windmills.push([x,z])
  group(x,28,z,58,2050,()=>{
   rod([x,0,z],[x,49,z],1.92,1.21,0xf9efe4,14)
   box(x-1,47,z,6,3,3.27,0xfff8ec)
   oval(x+2.6,48.6,z,1.87,1.63,1.63,0xfff2ef,12,6)
  });wallContact(x,z,3.8,3.8)
 }
 for(let j=0;j<4300;j++){
  let x=rnd()*2960-1480,z=1048+rnd()*2560
  if(inReserve(x,z))continue
  if(z>=3440&&abs(x)<27)continue
  if(abs(x)<66&&z>1398&&z<1826||abs(z-2140)<60&&x> -1070&&x< -690)continue
  if(rockSites.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r*.94))continue
  if(x>380&&x<816&&z>1915&&z<2420||x< -520&&x> -890&&z>2490&&z<2940||abs(x-76)<35&&abs(z-2172)<34)continue
  let {s,d}=closestRoad(x,z)
  if(s&&d<s.half+4||obstacles.some(b=>abs(x-b.x)<b.w+3&&abs(z-b.z)<b.d+3))continue
  let q=sin(x*.017)+cos(z*.011)+cos(x*.026-z*.026)
  if(q<.47&&d>23)continue
  tree(x,z,7+(rnd()**1.39)*15,rnd()<.79?5:pick([0,1,1,2,3]))
 }
}
function turbines(){
 for(let [a,b] of windmills){
  if(low&&hypot(a-x,b-z)>500)continue
  for(let j=0;j<3;j++){
   let t=clock*1.07+j*tau/3+b
   const p=(r,q)=>[a+3.36-r*.04,48.6+sin(t)*r+cos(t)*q,b+cos(t)*r-sin(t)*q]
   for(let k=0;k<6;k++){
    let w=q=>.27+sin(q*PI/6)*.86
    quad(p(k*4,w(k)),p((k+1)*4,w(k+1)),p((k+1)*4,-w(k+1)),p(k*4,-w(k)),k===5?0xe56238:0xefedec)
   }
  }
 }
}
function district(x,z){
 if(x<-1500&&typeof Peninsula!=="undefined"&&Peninsula.bounds(x,z))return z<942?"Meridian Links":z<1010?"Meridian Parkway":"Pacifica International Raceway"
 if(inReserve(x,z))return "Heron Falls"
 if(z>8000)return trailName(z)
 if(z>=3509||z<1027)return islandDistrict(x,z)
 if(interiorZone(x,z))return x< -600?'West Ridge':'North Pass'
 if(trailheads.some(p=>hypot(x-p[0],z-p[1])<85))return x>0?'Willow Park':'Cedar Park'
 if(depots.some(p=>hypot(x-p.x,z-p.z)<28))return 'Apex Garage'
 if(z>3040)return 'Summit'
 if(x>382&&x<800&&z>1940&&z<2400)return 'Willow'
 if(x< -490&&x> -923&&z>2450&&z<2990)return 'Cedar'
 let q=closestRoad(x,z)
 return q.s?q.s.path.name:'Highlands'
}
const vergeBeds=[],boulders=[],meadow=[],yieldBoards=[]
function verges(){
 let R=randomStream(207)
 function allowed(x,z,dist){
  if(inReserve(x,z))return false
  if(z>=3440&&abs(x)<27)return false
  if(z<1044||z>3610||abs(x)>1490)return false
  let {s,d}=closestRoad(x,z)
  if(s&&d<s.half+dist)return false
  if(abs(x)<12&&z>1417&&z<1806||abs(z-2140)<10&&x> -1053&&x< -707)return false
  if(obstacles.some(p=>abs(x-p.x)<p.w+2.6&&abs(z-p.z)<p.d+2.6))return false
  return !depots.some(p=>abs(x-p.x)<25&&abs(z-p.z)<26)
 }
 for(let road of routes){
  for(let d=2;d<road.dist;d+=6.5+R()*7){
   let [X,Z]=roadSample(road,d)
   if(Z<1030||interiorZone(X,Z))continue
   for(let dir of [-1,1]){
    let [x,z,a]=roadSample(road,d,dir*(road.half+2.91+R()*1.5))
    if(allowed(x,z,2.3))meadow.push([x,z,a,.7+R()*.64])
    let [u,v]=roadSample(road,d,dir*(road.half+6+R()*14))
    if(!allowed(u,v,5))continue
    if((Z>3050&&abs(X)<90||road.name==='Mill Road'||road.name==='Orchard Lane')&&R()<.74){
     let h=5+R()*10
     tree(u,v,h,R()<.52?5:floor(R()*4))
     for(let q=0;q<3;q++){
      let k=u+R()*6-3,l=v+R()*7-3
      if(allowed(k,l,3))vergeBeds.push([k,l,R()*tau,.71+R()*1.1])
     }
     boulders.push([u+.6,v+1.34,a,.39+R()*.99])
    }else if(R()<.31||abs(X)<160&&Z<1900){
     tree(u,v,6+R()*13,R()<.55?5:floor(R()*4))
     if(R()<.49)vergeBeds.push([u+R()-.5,v+2,R()*tau,.62+R()])
    }else if(R()<.48)vergeBeds.push([u,v,R()*tau,.63+R()*1.28])
    if(R()<.135)boulders.push([u+1,v+2,a,R()*1.34+.5])
   }
  }
 }
 for(let [x,z,r] of rockSites){
  for(let j=0;j<r*.51;j++){
   let a=R()*tau,d=r*(.95+R()*.385),u=x+cos(a)*d,v=z+sin(a)*d
   if(!allowed(u,v,4.5))continue
   if(j%3)tree(u,v,9+R()*17,5)
   else boulders.push([u,v,a,1+R()*2])
  }
 }
 for(let [a,b,t] of [[0,1420,0],[0,1804,PI],[-1050,2140,PI/2],[-710,2140,-PI/2]]){
  for(let sign of [-1,1])for(let j=0;j<28;j++){
   let k=sign*(19+R()*39),d=2.5-R()*21,x=a+k*cos(t)+d*sin(t),z=b-k*sin(t)+d*cos(t)
   if(!allowed(x,z,4))continue
   if(j<15)tree(x,z,6+R()*21,j%4?5:1)
   else boulders.push([x,z,R()*tau,.9+R()*2.5])
  }
 }
 // Highway delineators and timber utility poles on two rural lanes.
 for(let path of routes.slice(0,9)){
  let last=[]
  for(let d=12;d<path.dist-10;d+=29){
   let [X,Z]=roadSample(path,d)
   if(Z<1047||interiorZone(X,Z))continue
   for(let s of [-1,1]){
    let [x,z]=roadSample(path,d,s*(path.half+1.06))
    if(!allowed(x,z,.7))continue
    group(x,.5,z,1.8,360,()=>{
     box(x,-.09,z,.094,1.06,.09,0xf6f1df)
     box(x,.647,z,.102,.229,.105,metal)
     box(x,.712,z,.113,.115,.108,s>0?0xffdf73:0xeefbff,solid)
    })
   }
   if(path.name==='Mill Road'||path.name==='Orchard Lane'){
    let [x,z]=roadSample(path,d,path.half+4)
    if(!allowed(x,z,3)){last=[];continue}
    wallContact(x,z,.31,.31)
    group(x,6,z,42,800,()=>{
     rod([x,-.1,z],[x,9.7,z],.14,.095,0x655041,7,bark)
     box(x,8.7,z,2.95,.173,.162,0x504334)
     for(let a of [-1.24,0,1.24]){
      box(x+a,8.83,z,.1,.31,.14,0xe0dbb9)
      if(last.length){
       let pt=t=>[x+a+t*(last[0]-x),9.12-4*t*(1-t)*.86,z+t*(last[1]-z)]
       for(let r=0;r<6;r++)line(pt(r/6),pt((r+1)/6),.018,0x242328)
      }
     }
    });last=[x,z]
   }
  }
 }
}
// Field notes are deterministic. Fine ground cover is batched by habitat and
// all branches reuse the atlas that already drives the vegetation wind pass.
function habitatBeds(){
 function plant(id,x,z,size=1,y=-.145,tint=W,turn=0){
  const from=E.size()
  botanicalMesh(id,id<37?bark:id<39?rockTex:woodland|cut,
   id<37?0xc3a88a:id<39?0xacb78f:tint)
  E.pose(from,x,y,z,sin(turn)*size,cos(turn)*size)
 }
 function detail(draw,h,r,limit){
  const item=prototypeMesh(()=>draw(false),h,r,-limit)
  item.farStart=E.size();draw(true);item.farEnd=E.size()
  return item
 }
 // Bermudagrass combines cutout leaves with individual clumps in depth.
 function sod(x,z,height,width,angle,tint){
  const c=cos(angle)*width,s=sin(angle)*width
  const A=[x-c,-.189,z+s],B=[x+c,-.189,z-s]
  const C=[x+c+.08,height,z-s-.047],D=[x-c+.067,height*.91,z+s-.064]
  tri(D,C,B,tint,woodland|cut,.006,.506,.494,.506,.494,.744)
  tri(D,B,A,tint,woodland|cut,.006,.506,.494,.744,.006,.744)
 }
 // Seed heads and dry runners weave between the soft clumps. The same seed
 // ensures the primary clusters survive a change of viewing distance.
 const grass=[0,1,2,3,4].map(i=>detail(far=>{
  const S=randomStream(541+234*i)
  for(let j=0;j<28;j++){
   const x=(S()-.5)*2.92,z=(j-13.5)*.248+(S()-.5)*.31
   const size=3.01+S()*2.29,t=S()*tau
   const tint=shadeColor([0xeff8c6,0xffefa1,0xd7e7c0,0xfaf8df,0xbde29c][i],.91+S()*.15)
   if(far&&j%2!==0)continue
   sod(x,z,size*.083,size*(far?.271:.204),t,tint)
   sod(x,z,size*.073,size*.202,t+1.035,shadeColor(tint,.92))
   if(!far&&j%4!==2)plant(j%4===1?47:j%4===3?44:43,x,z,size,-.145,tint,t)
   if(!far&&j%3===0)plant(46,x+.048,z+.05,size*.78,-.156,tint,t+.94)
   if(j%4===0){
    for(let k=0;k<(far?2:5);k++){
     const a=t+k*2.4,b=.18+.052*k
     const p=[x,-.174,z],q=polar(p,a,.078,b),u=polar(q,a,.073,.124)
     const green=i===1?0xb3a962:i===4?0x698443:0x91a44b
     tri(p,polar(q,a+1.57,.026,0),u,shadeColor(green,.88))
     if(k===0||k===3)tri(polar(u,a+1.57,.015,-.03),polar(u,a-1.57,.015,-.03),polar(u,a,.051,.077),0xd5b779)
    }
   }
  }
 },.275,4.34,108))
 // The seed scale for ornamental planting is smaller and the base sits on
 // the raised soil rather than the recessed highland terrain.
 const garden=detail(far=>{
  plant(39,0,0,1.117,-.019)
  if(far)return
  plant(48,-.392,.17,3.73,-.179,0xffe9e1,2.4)
  plant(40,.28,-.21,5.2,-.034,0xffdbeb,1.1)
 },.29,1.07,81)
 const brush=detail(far=>{
  plant(42,0,0,6.32,-.369,0xe9fadc)
  for(let j=0;j<12;j++){
   let a=j*2.4
   let tip=[.29*cos(a),.26+.045*(j%7),.29*sin(a)]
   quad(polar(tip,a-1.57,.33,0),polar(tip,a+1.57,.32,.045),[.13,-.16,0],[-.13,-.16,0],0x658349,sprays[0]|cut)
  }
  if(!far)plant(40,.22,.25,6.72,-.145,0xffdfdf,1.4)
 },.57,1.25,101)
 const beach=detail(far=>{
  plant(41,0,0,6.89,-.115,0xecebb9,.61)
  if(!far){
   plant(43,.32,.036,5.48,-.096,0xf5e0a3,.4)
   plant(44,-.21,.128,4.71,-.124,0xf8ecad,-.35)
   plant(45,.076,.26,3.77,-.133,0xe3e2ad,1.73)
  }
 },.28,1.17,92)
 const stump=detail(far=>{
  plant(35,0,0,1.74,-.107,0xe7edda)
  sod(.72,-.22,.242,.47,1.3,0xecf8c6)
  sod(.26,-.6,.191,.62,-.49,0xa8b48a)
  if(!far){
   plant(44,.35,.24,4.68,-.12)
   plant(47,-.406,.537,4.31,-.143)
  }
 },.42,1.72,145)
 const log=detail(far=>{
  plant(36,0,0,1,-.193,0xefe6d9)
  sod(.07,.327,.19,.961,.03,0xe4f9c6)
  sod(-.77,-.37,.24,.81,-.27,0xb3c46c)
  if(!far){
   plant(38,.94,.44,.464,-.138)
   plant(46,-.77,.42,3.15,-.143)
   plant(44,-1.13,.34,4.35,-.143)
  }
 },.36,2.58,155)
 const moss=[37,38].map(id=>prototypeMesh(()=>plant(id,0,0,1.16,-.109),.49,2.08,-346))
 // Umbrellas of bracken and scattered dry stalks fill the gaps at
 // the edge of the woods. Preserve the flat centre of each road.
 const thicket=[0,1].map(i=>detail(far=>{
  const S=randomStream(2190+131*i)
  for(let j=0;j<10;j++){
   const angle=j*2.4,r=1.31+2.16*S()
   const x=r*cos(angle),z=r*sin(angle),size=.58+.94*S()
   const bottom=[x,-.184,z]
   sod(x,z,.43*size,1.04*size,angle+.64,i?0xf5e197:0xdaf1bf)
   if(far&&j%3===0)continue
   for(let k=0;k<(far?4:9);k++){
    const a=angle+k*2.4,tip=polar(bottom,a,size*(.41+.17*(k%3)),size*(.94+.44*cos(k)))
    const color=i?0x8a9749:0x65804d
    quad(polar(tip,a+1.57,.58*size,.02),polar(tip,a-1.57,.58*size,.29),
     polar(bottom,a-1.57,.29,0),polar(bottom,a+1.57,.29,0),shadeColor(color,.88+.27*sin(a)),sprays[0]|cut)
   }
  }
 },.8,5.8,266))
 const wet=(x,z)=>.69*sin(x*.0088+z*.0151)+.56*cos(z*.0136-x*.0228)+.31*sin(.073*x+.038*z)
 return {grass,garden,brush,beach,stump,log,moss,thicket,wet}
}
function understoryBeds(cover){
 if(!urbanKit||typeof landscapeAtlas==='undefined'||!landscapeAtlas)return
 // Compact herbaceous clusters are most visible from low chase cameras.
 // All 3D models share a single small leaf-atlas texture and existing winds.
 let R=randomStream(961479)
 function specimen(index,scale,y,height,radius,material=planting|cut,range=-74){
  return prototypeMesh(()=>botanicalMesh(index,material,W,scale,y),height,radius,range)
 }
 const gauze=specimen(4,3.45,-.092,.48,1.26),fern=specimen(5,2.7,-.103,.34,1.12)
 const blossom=specimen(6,5.9,-.068,.23,.85),tussock=specimen(7,3.62,-.094,.27,.79)
 const rocks=specimen(8,3.13,.05,.37,4,rockTex,-330),gravel=specimen(9,1.43,.014,.22,2,rockTex,-147)
 // Each measured pine retains its own asymmetry, trunk, branches and buds.
 // A small number of bent needle sprays replace the individual needles.
 const saplings=[25,26,27].map(index=>prototypeMesh(()=>{
  botanicalMesh(index,bark,0xeac8a8,1,-.041)
  for(let [p,q] of specimenData[index].crown){
   let a=Math.atan2(p[0],p[2]),r=.074+.076*R()
   let t=[p[0],p[1]-.041,p[2]],u=[q[0],q[1]-.041,q[2]]
   line(u,t,.0049,0x795436)
   for(let s of [-1,1]){
    let col=shadeColor(0x749b5a,.61+.54*t[1]+.28*R())
    quad(polar(t,a,r,r*.23),polar(t,a+s*.73,r*1.29,-r*.31),polar(u,a+s*1.26,r*.33,-.03),u,col,sprays[1]|cut)
   }
  }
 },.63,.94,-168))
 const shellCast=prototypeMesh(()=>{
  botanicalMesh(24,frontage,W,1.64,-.077)
  // Sea lettuce follows the waterline around a small shell.
  for(let j=0;j<6;j++){
   const x=R()*.58-.29,z=(R()-.5)*.231,a=R()*tau,d=.043+.093*R()
   const mid=[x+cos(a)*d,-.016,z+sin(a)*d],p=[x,-.099,z]
   const t=[x+.17*cos(a),-.072,z+.19*sin(a)]
   const color=j%2?0x746337:0x6c7342
   for(let s of [-1,1]){
    const edge=polar(mid,a+1.56,s*.024,-.028)
    tri(p,mid,edge,color);tri(mid,edge,t,color)
   }
  }
 },.016,.78,-52)
 for(let [x,z,a,k] of meadow){
  if(R()>.168)continue
  const bed=R()>.81?blossom:tussock
  place(cover&&z<=1027?cover.garden:bed,x,z,a+R()*tau,k)
 }
 for(let [x,z,a,k] of vergeBeds){
  if(z>1300&&z<3450&&R()<.13){
   place(saplings[floor(3*R())],x,z,a,k*(1.3+R()*1.31))
   continue
  }
  if(R()>.29)continue
  const chosen=R()>.38?fern:gauze
  const bed=cover?(z<=1027?cover.garden:cover.wet(x,z)>.16?fern:cover.brush):chosen
  place(bed,x+cos(a),z+sin(a),a,k)
 }
 for(let [x,z,a,k] of boulders)if(R()<.28)place(gravel,x,z,a,k)
 for(let [x,z] of parks)for(let j=0;j<22;j++){
  const a=R()*tau
  place(cover&&j%2?cover.garden:j%3?fern:blossom,x+cos(a)*23,z+sin(a)*23,a,.77+R()*.6)
 }
 // Beach-side grass runs, grouped around the hardscape. Leave the driving
 // lanes clear, particularly the straight through public beach access.
 for(let i=-1470;i<1470;i+=7.2+5*R()){
  if(abs(i-round(i/168)*168)<10)continue
  let y=-2824-R()*5
  for(let j=0;j<3;j++){
   const dune=cover&&j===1
   place(dune?cover.beach:j===0?gauze:tussock,i+R()*2,y+R()*1.5-(dune?2.31:0),R()*tau,.7+R()*.94)
  }
  if(R()<.51)place(gravel,i,-2920+R()*6,R()*tau,.37+R()*.47)
 }
 for(let x=-1480;x<1480;x+=3.8+R()*9.4){
  // A narrow tide line intentionally leaves the long east-west run open.
  let z=-2914-6.76*R()+3.1*sin(x*.061)
  place(shellCast,x,z,R()*tau,.95+.16*R())
  if(R()<.34)place(gravel,x+1.34,z+.79,R()*tau,.14+.29*R())
 }
 for(let z of [-2849,-2863,-2873,-2881,-2897,-2910,-2925]){
  for(let s of [-1,1])place(rocks,s*1496,z,R()*tau,1.87+R())
 }
 for(let i=1;i<30;i+=2)place(rocks,-1450+100*i+32,-2928,R()*tau,.88+R())
}
function undergrowth(){
 const cover=woodland?habitatBeds():null
 understoryBeds(cover)
 let R=randomStream(663),types=cover?cover.grass:[]
 if(!cover)for(let i=0;i<5;i++)types.push(prototypeMesh(()=>{
  for(let j=0;j<103;j++){
   let x=(R()-.5)*3.18,z=(R()-.5)*7,y=.09+R()**1.5*.39,d=.013+R()*.015,t=R()*tau
   let c=shadeColor([0x839855,0x929b52,0xad975a,0x718441,0x746f34][i],.76+.36*R())
   for(let side of [-1,1]){
    let a=t+side*.74,u=sin(a)*d,v=cos(a)*d,k=side<0?1:.816
    let px=x+.036*cos(a),pz=z-.036*sin(a)
    let p=[px-u*.62,y*k*.63,pz+v*.62],q=[px+u*.62,y*k*.63,pz-v*.62]
    quad([x-u,-.136,z+v],[x+u,-.136,z-v],q,p,shadeColor(c,.58))
    tri(p,q,[x+.31*y*cos(a),y*k,z-.31*y*sin(a)],c)
   }
   if(j%21===0){
    for(let k=0;k<5;k++){
     let a=tau*k/5
     tri([x,y*.87,z],[x+.042*cos(a),y+.023,z+.042*sin(a)],[x+.042*cos(a+1.08),y+.023,z+.042*sin(a+1.08)],i%2?0xdfa134:0xffebdc)
    }
   }
  }
 },.28,4,-112))
 for(let [x,z,a,k] of meadow){
  const dry=cover?cover.wet(x,z):0,choice=floor(R()*5)
  const patch=dry<-.55?types[1]:dry>.54?types[4]:types[choice]
  place(cover&&z>=509&&z<=1027?cover.garden:patch,x,z,a,k)
 }
 let shrubs=[0,1,2].map(i=>prototypeMesh(()=>{
  for(let j=0;j<41;j++){
   let t=j*2.399,r=R()*.68,y=.52+R()*.89-r*.46
   const leaf=i===0?0x537c36:i===1?0x76934b:y>1.04?0xb25737:y>.73?0x88823e:0x4f7439
   const c=shadeColor(leaf,R()*.49+.79)
   let p=[sin(t)*r,0,cos(t)*r],d=polar(p,t,.65,y)
   quad(polar(d,t+1.57,.61,0),polar(d,t-1.57,.61,.24),polar(p,t-1.57,.46,-.09),polar(p,t+1.57,.46,-.09),c,sprays[i]|cut)
  }
 },.58,1.86,-422))
 for(let [x,z,a,k] of vergeBeds){
  const next=R()
  const bed=cover&&z<=1027&&next<.37?cover.garden:shrubs[floor(next*3)]
  place(bed,x,z,a,k)
 }
 for(let {x,z,turn,h} of forest)if(z>1040&&R()<.28){
  const wet=cover?cover.wet(x,z):0,next=R()
  const wild=cover&&z>1120&&abs(x)<1490&&h>10&&next>.54&&!inReserve(x,z)
  const nearest=wild?closestRoad(x,z):null
  const clear=wild&&nearest.d>(nearest.s?.half||0)+7.5
  const bed=clear?cover.thicket[+(wet<.06)]:
   cover&&wet>.56?cover.moss[0]:shrubs[floor(next*3)]
  if(plantingClear(x,z,(clear?5.6:1.65)*(.5+h*.033)))place(bed,x,z,turn,.5+h*.033)
 }
 const rocks=[0,1,2].map(i=>prototypeMesh(()=>{
  let rows=[]
  for(let k=0;k<7;k++){
   let a=k*PI/12,pts=[]
   for(let j=0;j<11;j++){
    let b=j*tau/11,r=cos(a)*(.87+R()*.17)
    pts.push([sin(b)*r,.98*sin(a)-.24+R()*.075,cos(b)*r*1.39])
   }
   if(k)for(let j=0;j<11;j++){
    let q=(j+1)%11
    quad(rows[j],rows[q],pts[q],pts[j],shadeColor(0x999689,.71+.3*sin(a)+.1*R()),rockTex,.34,.31)
   }
   rows=pts
  }
 },.46,2,-755))
 for(let [x,z,a,k] of boulders){
  let bed=rocks[floor(R()*3)],scale=k
  if(cover){
   const next=R(),wet=cover.wet(x,z)
   if(z>1050&&k<1.45&&next<.235){
    bed=next<.124?cover.stump:cover.log
    scale=clamp(k,.84,1.17)
   }else if(wet>-.33||next<.5)bed=cover.moss[+(next>.51)]
  }
  place(bed,x,z,a,scale)
 }
}
// Harbor at sea level. Floating docks sit 6 m below the original quay.
function marina(){
 let R=randomStream(984)
 let sailColors=[0xcc4225,0x176183,0xe4aa42,0x337f73,0x283859]
 function yacht(X,Z,a,h){
  let color=sailColors[floor(R()*sailColors.length)]
  group(X,5,Z,h+9,1550,()=>orient(X,Z,a,()=>{
   const k=h/22,beam=2.5*k
   let p=(u,v,s)=>[s*beam*(.85+.182*sin(PI*u)-.94*u**6)*v*k,-6.2+v*2.36*k+u**4*.58,(u-.5)*k*18]
   for(let s of [-1,1]){
    for(let j=0;j<16;j++){
     let u=j/16,v=(j+1)/16
     for(let [a,b,c] of [[0,.41,color],[.41,.466,0x18323a],[.466,1,0xfaf7ee]])quad(p(u,a,s),p(v,a,s),p(v,b,s),p(u,b,s),c)
     quad(p(u,1,s),p(v,1,s),p(v,1,0),p(u,1,0),0xb7865b)
     let A=p(u,1,s),B=p(v,1,s)
     if(j%2===0)line(A,[A[0],A[1]+.7,A[2]],.029,silver)
     line([A[0],A[1]+.7,A[2]],[B[0],B[1]+.7,B[2]],.026,silver)
    }
    line([s*beam,-3.8,1],[0,h-5,0],.021,silver)
   }
   let deck=-6.2+k*2.36
   box(0,deck-.24,-1,3.55*k,.986,7*k,0xf5f0df)
   box(0,deck+.51,-1,3.61*k,.525,5.83*k,0x2b414c)
   box(0,deck+1.03,-1,3.69*k,.17,6*k,0xf5f0df)
   rod([0,deck,.3],[0,h-4,.3],.126,.081,0xe1d8c7,9)
   line([0,h-4,.3],[0,deck,8*k],.021,silver)
   line([0,deck+2,.3],[0,deck+2,-7*k],.082,silver)
   let swing=(R()-.5)*.83
   function sail(u,v,s){
    let f=(1-v)*u
    return [f*swing+sin(u*PI)*(.3+.6*(1-v)),deck+2+(h-7.15)*v,.32+s*7*k*f]
   }
   for(let s of [-1,1])for(let i=0;i<9;i++)for(let j=0;j<9;j++){
    let u=i/9,v=(i+1)/9,m=j/9,n=(j+1)/9
    quad(sail(u,m,s),sail(v,m,s),sail(v,n,s),sail(u,n,s),shadeColor(s>0&&(j===3||j===4||j===6)?color:0xfff4de,.91-.13*cos(u*PI)),0)
   }
   box(0,h-4,.3,.15,.157,.155,bulb,solid)
  }))
 }
 for(let s of [-1,1])for(let Z of pierStops){
  yacht(s*1583,Z-36,-s*.52,19)
  yacht(s*1642,Z+48,s*1.07,28)
 }
 for(let [x,z,dir] of [[-310,189,1],[186,499,-1],[470,184,1],[-886,180,1],[926,180,1]]){
  for(let j=0;j<3;j++){
   let p=z+(j+.5)*39*dir
   group(x,-4,p,29,707,()=>{
    box(x,-6.4,p,3.51,1.3,39,0x665040)
    for(let i=0;i<40;i++)rect(x,p+i*.975-19,3.51,.947,-5.08,0xd89961,bark,1,1)
    for(let s of [-1,1]){
     for(let i=0;i<7;i++){
      let a=x+s*1.69,b=p+i*6.1-18.1
      rod([a,-7,b],[a,-4.11,b],.141,.14,0x74635a,7)
      box(a,-4.2,b,.315,.13,.315,0xffefc7,solid)
     }
     box(x+9*s,-6.44,p+6,15.8,1.33,1.36,0xcd9464)
    }
   })
   for(let s of [-1,1])yacht(x+13*s,p+(s===1?0:-9),PI*.5*s,16+R()*10)
  }
 }
 for(let [x,z,h] of [[466,438,34],[-115,415,26],[-1175,342,44]]){
  group(x,16,z,59,1660,()=>{
   oval(x,-8,z,20,6,19,0xa08b78,28,9,rockTex)
   for(let i=0;i<29;i++){
    let a=i*2.4,r=9+R()*12
    oval(x+r*sin(a),-5.4,z+r*cos(a),2.1+R()*2,1+R()*1.65,2.6,0xaa9987,7,4,rockTex)
   }
   for(let i=0;i<6;i++)rod([x,h*i/6-3,z],[x,h*(i+1)/6-3,z],5-i*.37,5-(i+1)*.37,i%2?0xc54a34:0xffecd6,36)
   for(let i=0;i<24;i++){
    let p=(a,y,r=3.57)=>[x+r*cos(a),y,z+r*sin(a)]
    let a=i*tau/24,b=a+tau/24
    line(p(a,h-3),p(a,h-1.51),.048,metal)
    line(p(a,h-1.51),p(b,h-1.51),.043,metal)
    tri(p(a,h+2,3.37),p(b,h+2,3.37),[x,h+4.9,z],0x473538)
    if(i%2===0)line(p(a,h-2.93,2.4),p(a,h+2,2.4),.093,metal)
   }
   rod([x,h-3.4,z],[x,h-3,z],3.74,3.74,0x3b3234,32)
   rod([x,h-3,z],[x,h+2,z],2.27,2.27,0xffedaf,24,solid)
   rod([x,h+4,z],[x,h+7,z],.092,.058,metal,7)
  })
 }
 // Catenary deck lighting on the suspension crossing.
 for(let s of [-1,1])for(let z=180;z<=507;z+=3){
  let y=z<256?1+63*((z-178)/78)**2:z>430?1+63*((508-z)/78)**2:12+52*((z-343)/87)**2
  group(s*11.95,y,z,1,1200,()=>box(s*11.95,y+.24,z,.57,.42,.53,0xffdea2,solid))
 }
}
// Pocket parks sit on the same raised curb as the downtown sidewalks.
function pocketPark(x,z){
 const courts=abs(x)===378,plaza=abs(x)===126
 let R=randomStream(floor(abs(231*x+z*53)))
 for(let j=0;j<28;j++){
  let a=50*rnd()-25,b=50*rnd()-25,h=8+rnd()*11,k=pick(treeTex)
  let t=j*tau/28
  if(courts||abs(a)<18&&abs(b)<18||abs(a)<3||abs(b)<3){
   let d=23.1+R()*2
   a=cos(t)*d;b=sin(t)*d
  }
  tree(x+a,z+b,h,k)
 }
 group(x,3,z,46,590,()=>{
  rect(x,z,55.5,3.5,.212,0xc5b599,paving|256,9,1)
  rect(x,z,3.5,55.5,.213,0xc5b599,paving|256,1,9)
  for(let sign of [-1,1]){
   for(let q of [-10,10]){
    let u=x+q,v=z+sign*18
    box(u,.208,v,5,.29,2.38,0xb6a695,stone)
    box(u,.49,v,4.69,.52,2,W,hedging,2)
    for(let j=0;j<47;j++){
     let a=u+4*(R()-.5),b=v+1.61*(R()-.5)
     tri([a-.085,1,b],[a+.035,1.23,b-.09],[a+.095,1.03,b+.086],j%3===0?0xffad49:0xd84e6c)
    }
    wallContact(u,v,4.85,2.32)
   }
   for(let k=-1;k<2;k++){
    let X=x+19*sign,Z=z+k*5.25
    for(let i=0;i<6;i++){
     box(X+.12*i,.648,Z,.098,.1,3.84,0xb37542)
     box(X+.599,.742+i*.107,Z,.083,.088,3.84,0xb37542)
    }
    for(let t of [-1,1])box(X+.32,.18,Z+t*1.51,.528,.503,.107,metal)
    wallContact(X+.3,Z,.68,3.84)
   }
  }
  if(courts){
   rect(x,z,17.4,31,.235,0x2e665d,256)
   rect(x,z,11.1,23.82,.242,0x3873ac,256)
   for(let s of [-1,1]){
    for(let a of [5.55,4.18])rect(x+a*s,z,.091,23.9,.252,0xfff5dd,256)
    rect(x,z+11.915*s,11.16,.1,.252,0xfff5dd,256)
    rect(x,z+6.4*s,8.34,.096,.252,0xffffed,256)
    box(x+6.35*s,.24,z,.1,1.23,.1,metal)
   }
   rect(x,z,.074,12.81,.253,0xfff5dd,256)
   for(let j=0;j<12;j++)front(x,.31+.083*j,z,12.72,.016,metal)
   for(let j=-65;j<=65;j++)front(x+j*.097,.29,z,.016,1,0x202226)
   front(x,1.29,z,12.78,.048,0xf4ebd2)
   wallContact(x,z,12.78,.1)
  }else if(plaza){
   rect(x,z,28,28,.237,0xeddfce,paving|256,6,6)
   for(let k of [-1,1]){
    let v=x+9*k
    for(let q of [-6,0,6]){
     rod([v,.2,z+q],[v,2.91,z+q],.053,.035,metal)
     rod([v,2.74,z+q],[v,2.89,z+q],2.54,.197,0xf9b754,16)
     rod([v,1,z+q],[v,1.11,z+q],.837,.837,0x754527,16)
     for(let s of [-1,1]){
      box(v+1.3*s,.24,z+q,.5,.52,.54,0xb87445)
      box(v+1.54*s,.721,z+q,.061,.51,.54,0x8b5135)
     }
     wallContact(v,z+q,3.2,1.15)
    }
   }
   rod([x,.22,z],[x,.763,z],3.7,3.7,0xd5c2a5,26)
   for(let s of [-1,1])for(let j=0;j<68;j++){
    let v=j*.13,p=t=>[x+s*2.62*cos(t),.74+t,z+s*2.62*sin(t)]
    rod(p(v),p(v+.13),.24,.246,0xe65c34,8)
   }
   wallContact(x,z,7.31,7.31)
  }else{
   rect(x,z,15,12,.36,0xd4996b,paving|256,4,4)
   for(let s of [-1,1])for(let j=-1;j<=1;j++)box(x+j*6.66,.21,z+s*5,.211,3.83,.212,0x81492e)
   for(let j=-11;j<=11;j++)box(x+j*.72,4.06,z,.32,.23,13,0xa97344)
   for(let k of [-1,1])box(x,3.82,z+k*5,16.2,.24,.36,0x713d28)
   wallContact(x,z,15,12)
  }
 })
 for(let a of [-26,26])for(let b of [-24,24])lamp(x+a,z+b,-Math.sign(a))
}

// Broad, shallow tidal flats under the northern face of the escarpment.
// The last 90 metres of the creek follow the flat part of the valley floor.
const reserveSign=label('HERON   FALLS','#263f36','#f5e8bc','bold',69)
const fallingWater=texture(8,(b,n)=>{
 const [coarse,mid,fine]=grainFields(n,529,[8,24,57])
 noise(b,n,(x,y)=>{
  let s=coarse(x,y*.16),v=mid(x,y*.28),k=fine(x,y*.15)
  let l=clamp((v-.5)*62+(k-.5)*99+117+s*127,112,245)
  return [l*.83,l*.961,l]
 })
})
const reedLake=texture(8,(b,n)=>{
 const [lo,hi]=grainFields(n,33,[6,37])
 noise(b,n,(x,y)=>{
  let v=lo(x,y)*27+hi(x,y)*15
  return [14+v*.42,77+v,81+v]
 })
})
E.freshwater(reedLake,fallingWater)
const inReserve=(x,z)=>x>822&&x<1072&&z>1929&&z<2115
const shallows=(x,z)=>inReserve(x,z)&&((x-940)/92)**2+((z-2017)/55)**2<.97
function heronFalls(){
 let R=randomStream(843)
 const c=0xa79d87,slate=0x817c73
 // irregular concentric rings connect the water to a muddy bank
 let boundary=[]
 for(let i=0;i<84;i++){
  let a=i*tau/84,L=1+.08*sin(4*a)+.048*sin(7*a)+R()*.026
  boundary.push([cos(a)*L*94,sin(a)*L*58])
 }
 group(940,0,2017,123,1350,()=>{
  let center=[940,-.051,2017]
  for(let k=0;k<84;k++){
   let pt=(j,r,y)=>[center[0]+boundary[j][0]*r,y,center[2]+boundary[j][1]*r]
   let n=(k+1)%84
   let a=pt(k,1,center[1]),b=pt(n,1,center[1])
   tri(center,a,b,W,reedLake|256,0,0,...boundary[k].map(q=>q/16),...boundary[n].map(q=>q/16))
   quad(a,b,pt(n,1.063,.074),pt(k,1.063,.074),c,rockTex|256,1,.53)
   quad(pt(n,1.063,.074),pt(k,1.063,.074),pt(k,1.172,-.13),pt(n,1.172,-.13),0x73674c,fieldTex|256)
  }
 })
 // A fractured bedrock face and a stepped cataract with a faster plunge.
 for(let j=0;j<18;j++){
  let X=861+j*7.9,Z=1940+sin(j*.78)*5,H=18+R()*20+13*sin(j*.28)
  if(j>=8&&j<=10){H=28;Z=1938}
  wall(X,Z,8.8,17)
  group(X,H*.5,Z,H+12,1360,()=>{
   let sides=[]
   for(let i=0;i<11;i++)sides.push((.87+R()*.31))
   function edge(i,h){
    let t=tau*i/11,r=sides[i%11]*(1.23-.34*h/H)
    return [X+cos(t)*7.6*r+.8*sin(h),h,Z+sin(t)*10*r-5*h/H]
   }
   for(let q=0;q<6;q++){
    let a=q*H/6-.8,b=(q+1)*H/6-.8
    for(let i=0;i<11;i++){
     quad(edge(i,a),edge(i+1,a),edge(i+1,b),edge(i,b),shadeColor(slate,.72+R()*.43),rockTex,.82,1)
     if(q===5)tri(edge(i,b),edge(i+1,b),[X,H+.42,Z-5],0x778655,fieldTex)
    }
   }
  })
 }
 // Broken lip. Separate channels have different sill heights and launch
 // speeds. Their arcs accelerate downward and break up around the outcrops.
 const dropR=randomStream(9551)
 for(let j=0;j<31;j++){
  let bank=j<7?0:j<18?1:j<22?2:3
  let X=918+j*.89+[0,1.4,2,3.31][bank],Z=1941+dropR()*2
  let h=[19.31,27.11,26.2,15.47][bank]+dropR()*.83
  let span=[.32,.71,.38,.28][bank]*(.58+dropR()*.65)
  let run=14.3+dropR()*4.2,tone=shadeColor(0xe8fbff,.79+.32*dropR())
  group(X,h*.5,1955,32,1260,()=>{
   function pt(t,s){
    let spread=span*(1+.68*t*t+.14*sin(t*17+j))
    let lean=(X-933)*.226*t*t
    return [X+s*spread+lean+.16*sin(t*8+j),h*(1-t*t)-.078,Z+run*t+2.3*sin(1.98*t)]
   }
   for(let i=0;i<17;i++){
    let a=i/17,b=(i+1)/17,v=h*a*a/7,u=h*b*b/7,l=j*.47,r=(j+1)*.47
    tri(pt(a,-1),pt(a,1),pt(b,1),tone,fallingWater,l,v,r,v,r,u)
    tri(pt(a,-1),pt(b,1),pt(b,-1),tone,fallingWater,l,v,r,u,l,u)
   }
   let [U,,V]=pt(1,0),R=.77+dropR(),end=V+5+dropR()*8
   quad(pt(.99,-1),pt(.99,1),[U+R,.002,end],[U-R,.002,end],0x94babb,fallingWater|256,.38,2)
  })
 }
 for(let i=0;i<24;i++){
  let X=918+dropR()*34
  if(abs(X-933)<4&&i%5)continue
  let Z=1951+dropR()*7,r=.74+dropR()*4.35
  boulders.push([X,Z,dropR()*tau,r])
 }
 // Grown-over talus breaks up the exposed column faces.
 for(let j=0;j<125;j++){
  let X=856+R()*155,Z=1947+R()*18,d=abs(X-934)
  if(d<9)continue
  boulders.push([X,Z,R()*tau,.8+R()*min(8,d*.33)])
  if(j%2)vergeBeds.push([X+R()*3,Z+3,R()*tau,1.4+R()*2.1])
  if(j%6===0&&d>19)tree(X,Z+3,8+R()*15,j%4?5:1)
 }
 for(let j=0;j<43;j++){
  let X=852+R()*162
  if(abs(X-935)>12)tree(X,1938+R()*7,14+R()*23,j%4?5:1)
 }
 // Sedges, gravel, coppices and a lookout backed by the access lane.
 for(let [a,b] of boundary){
  let X=940+a,Z=2017+b
  if(abs(X-940)<19)continue
  if(R()>.4)boulders.push([X,Z,R()*tau,.6+R()*2])
  if(R()>.36)vergeBeds.push([940+a*1.077,2017+b*1.077,R()*tau,.9+R()])
  if(R()>.62&&Z>1960)tree(940+a*1.18,2017+b*1.18,6+R()*10,R()<.5?4:1)
  group(X,1,Z,8,288,()=>{
   for(let j=0;j<22;j++){
    let dx=R()*5-2.5,dz=R()*4-2,h=.51+R()*1.07
    let p=[X+dx,-.101,Z+dz],q=[X+dx+.11,h,Z+dz]
    let tone=shadeColor(j%4?0x567330:0xc0af69,.55+R()*.58)
    for(let s of [-1,1])tri(p,[p[0]+.097*s,.37*h,p[2]+.078],q,tone)
    if(j%7===0)rod(q,[q[0]+.029,h+.28,q[2]],.045,.032,0x6c4927,5)
   }
  })
 }
 group(940,0,2095,46,700,()=>{
  rect(940,2099,54,37,.006,0xd3b389,fieldTex|256,7,5)
  for(let s of [-1,1])for(let j=0;j<5;j++)rect(940+s*(8+j*3.8),2092,.09,8,.024,0xfff4cf,striping|256)
  for(let i=-31;i<=31;i++)box(940,-.32,2072+i*.302,5,.48,.29,i%3?0x926645:0xad8661,bark,2.5,.22)
  for(let s of [-1,1]){
   for(let j=-3;j<=3;j++){
    box(940+2.41*s,-.29,2072+j*3,.155,1.53,.155,0x5a4934,bark)
   }
   box(940+2.41*s,1.19,2072,.144,.12,18.24,0x926549,bark)
   wallContact(940+s*2.41,2072,.16,18.24)
   box(949+s*3.31,-.18,2113,.26,3.71,.26,0x422f23,bark)
  }
  wallContact(949,2113,7.1,.32)
  box(949,1.57,2113,7.45,1.68,.26,0x172f28)
  front(949,1.61,2113.146,-7.3,1.59,W,reserveSign|solid)
 })
}
// White egrets dip for food then sweep across the pond. Phase offset avoids
// a synchronized flock, with folded necks and trailing feet during flight.
function egrets(){
 if(endless||abs(x-940)>354||abs(z-2017)>354)return
 // Broad fans of airborne spray and aerated water at the base.
 if(abs(x-933)<222&&abs(z-1962)<215){
  for(let k=0;k<(low?56:181);k++){
   let seed=sin(k*144.6),t=(clock*(1.14+.31*seed)+k*.618034)%1
   let X=933+16*sin(k*78.7)+t*seed*3,Z=1961+sin(k*4.43)*3+t*(4+seed)
   let Y=4*t*(1-t)*(1.82+1.57*cos(k*.141)),r=.038+.103*(1-t)
   tri([X-r,Y,Z],[X+r,Y,Z],[X,Y+2*r,Z+.06],k%4?0xe2f4f7:0x7eb1b7,fallingWater)
  }
  for(let k=0;k<47;k++){
   let X=933+15.5*sin(k*4.6),Z=1960+3.2*cos(k*3.73)
   let radius=.82+sin(k*63+clock*3)*.39
   oval(X,.03,Z,radius*1.4,radius*.61,1.24,0xedffff,6,3,fallingWater)
  }
 }
 for(let i=0;i<7;i++){
  let p=(clock*.033+i*.23)%1,u=clamp((p-.48)/.52,0,1),a=u*tau
  let h=sin(u*PI),X=935+(30+i*2.36)*cos(a+i*.91),Z=2013+38*sin(a+i*.91)
  let fly=min(1,h*4)
  let Y=.36+5*h,neck=.11+.19*(.5+.5*sin(clock*1.26+i))*(1-fly)
  orient(X,Z,-a-i*.91,()=>{
   oval(0,Y,0,.128,.126,.237,0xf1ede1,7,4)
   let base=[0,Y,.128],bend=[0,Y+neck,.23],head=[0,Y+neck+.05,.324]
   line(base,bend,.071,0xe2dfd4);line(bend,head,.071,0xe2dfd4)
   oval(...head,.076,.069,.1,0xfff4ec,6,3)
   rod(head,[0,head[1]-.04,.548],.04,.002,0xe7a041,5)
   for(let s of [-1,1]){
    line([s*.064,Y-.03,-.05],[s*.07,Y-.51+.48*fly,-.1-.55*fly],.022,0x504632)
    if(fly<.015)continue
    let flap=sin(clock*9+i),arm=[s*.36*fly,Y+.24*flap,.116],tip=[s*.71*fly,Y+.34*flap-.115,-.13]
    quad([0,Y,.17],arm,[s*.37*fly,Y+.22*flap,-.198],[0,Y,-.19],0xf1ede2)
    tri(arm,[s*.37*fly,Y+.22*flap,-.198],tip,0xcecbc8)
   }
  })
 }
}

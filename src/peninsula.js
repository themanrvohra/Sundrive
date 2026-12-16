// Cape Meridian, a continuous westward addition to Pacifica. One centreline
// supplies physics, navigation, race timing, AI, geometry and both maps.
const Peninsula=(()=>{
 const west=-3750,south=509,north=3510,straight=1115,startX=-2730,pitZ=1086
 const pad=n=>String(n).padStart(2,'0')
 const bounds=(X,Z)=>X>=west&&X<=-1500&&Z>=south&&Z<=north
 const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
 const mix=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
 const unit2=(a,b)=>{let d=dist(a,b)||1;return [(b[0]-a[0])/d,(b[1]-a[1])/d]}
 // Circular fillets retain a real, constant radius through each apex.
 function arcs(raw){
  let pts=[raw[0].slice(0,2)]
  for(let i=1;i<raw.length-1;i++){
   const a=raw[i-1],b=raw[i],c=raw[i+1],R=b[2]
   if(!R){pts.push(b);continue}
   const [u,v]=unit2(a,b),[p,q]=unit2(b,c)
   const sweep=Math.atan2(u*q-v*p,u*p+v*q),r=R*Math.sign(sweep)
   if(abs(sweep)<.0001)continue
   const cut=r*Math.tan(.5*sweep)
   const X=b[0]-cut*u-v*r,Z=b[1]-cut*v+u*r
   let N=ceil(abs(sweep)*R/9)
   for(let j=0;j<=N;j++){
    let h=j/N*sweep
    pts.push([X+r*(v*cos(h)+u*sin(h)),Z+r*(v*sin(h)-u*cos(h))])
   }
  }
  pts.push(raw.at(-1).slice(0,2));return pts
 }
 const corners=[
  [-1780,1115,165],[-1780,1450,86],[-1940,1620,72],[-1880,1970,136],[-1710,2110,110],
  [-1690,2320,127],[-1920,2630,118],[-1900,2840,135],[-1720,2990,165],[-1790,3370,149],
  [-2230,3370,140],[-2360,3220,132],[-2780,3200,175],[-2910,2910,131],[-2690,2610,137],
  [-2680,2250,146],[-3230,1930,134],[-3460,1890,144],[-3460,1115,156]
 ]
 const main=arcs([[startX,straight],...corners,[startX,straight]])
 // Each shortcut leaves on a tangent and returns before the final sweeper.
 function cutThrough(a,b,via){
  let from=main.reduce((p,t)=>dist(a,t)<dist(a,p)?t:p)
  let to=main.reduce((p,t)=>dist(b,t)<dist(b,p)?t:p)
  const path=arcs([from,...via,to])
  return {path,lap:[...main.slice(0,main.indexOf(from)),...path,...main.slice(main.indexOf(to)+1)]}
 }
 const sprint=cutThrough([-1691,2310],[-2700,2610],[[-1780,2438,75],[-2082,2447,78],[-2225,2610,132],[-2485,2655,67]])
 const club=cutThrough([-1930,1620],[-3400,1900],[[-2070,1740,137],[-2400,1752,111],[-2640,1600,89],[-3060,1658,115],[-3250,1810,93]])
 function trace(points){
  const path=[]
  let total=0
  for(let k=1;k<points.length;k++){
   let a=points[k-1],b=points[k],l=dist(a,b)
   if(l<.001)continue
   let [A,B]=unit2(a,b);path.push({x:a[0],z:a[1],A,B,l,s:total});total+=l
  }
  return {path,total}
 }
 function sample(r,d,lane=0){
  let length=r.lengthM||r.total
  d=d%length;if(d<0)d+=length
  let l=0,h=r.path.length-1
  while(l<h){let m=(l+h+1)>>1;if(r.path[m].s<=d)l=m;else h=m-1}
  const p=r.path[l],u=d-p.s
  const k=u/p.l-.5,t=sqrt(abs(k))*.707
  let next=r.path[(l+(k<0?-1:1)+r.path.length)%r.path.length]
  let a=Math.atan2(p.A+(next.A-p.A)*t,p.B+(next.B-p.B)*t)
  return [p.x+p.A*u+cos(a)*lane,p.z+p.B*u-sin(a)*lane,a]
 }
 const layouts=[main,sprint.lap,club.lap].map((points,i)=>{
  const lap=trace(points)
  const name=['PIR Grand Prix','PIR Ridge','PIR Club'][i]
  return {name,points,meridian:true,lap,pace:68}
 })
 const pit=arcs([[-3240,1115],[-3080,pitZ,250],[-2530,pitZ,220],[-2320,1115]])
 const scenic=arcs([[-1456,936],[-1610,936,96],[-1770,977,95],[-2330,977,112],[-2480,1015,101],[-3190,1015]])
 const lane=arcs([[-2360,965],[-2378,1026,18],[-2440,1073,17],[-2510,1086]])
 const courier=[[-1810,977],[-1810,914],[-1810,865],[-1810,722],[-1810,636]]
 const parking=[[-1810,865],[-1716,865],[-1716,914],[-1810,914]]
 const pitService=[[-3130,1015],[-3130,1051],[-3102,1093]]
 const fairways=[],cartWay=[],hazards=[]
 // Two out-and-back nines with the turn at the clubhouse. Each entry is
 // plan length, dogleg offset, pin offset, bunker side, and water side.
 const design=[
  [[376,-16,9,1,0],[175,10,-6,1,-1],[379,23,-9,-1,0],[153,5,12,-1,1],[499,-19,5,1,1]],
  [[412,-21,5,1,0],[342,16,-4,1,-1],[487,18,9,-1,0],[369,-13,-8,-1,1]],
  [[501,-23,6,-1,0],[356,14,11,-1,1],[387,-18,4,1,0],[361,12,-7,1,-1]],
  [[366,24,5,1,-1],[158,-8,-7,1,0],[493,22,-9,-1,1],[194,-12,3,-1,1],[370,-21,9,1,0]]
 ]
 cartWay.push([-1810,722],[-1810,624],[-1855,579])
 for(let i=0;i<4;i++){
  let sign=i%2?1:-1,X=sign<0?-1885:-3682,Z=560+106*i
  for(let [run,sag,offset,sand,pond] of design[i]){
   const id=fairways.length+1,par=run<210?3:run>450?5:4
   const center=t=>[X+sign*run*t,Z+offset*t+sag*sin(PI*t)*(1+.19*cos(PI*t+id))]
   const points=Array.from({length:21},(_,k)=>center(k/20)),green=points.at(-1),tee=points[0]
   const yardage=round(trace(points).total/.9144)
   const hole={id,tee,green,par,points,yardage,sand,run,sign}
   fairways.push(hole)
   // Keep the paths in the rough and around water features.
   const side=i%2?1:-1
   for(let k=0;k<=6;k++){
    let [a,b]=center(k/6)
    cartWay.push([a,Z+side*(38+4*cos(k+id))+(b-Z)*.29])
   }
   hole.stop=cartWay.at(-1)
   let hazard=([x,z],off,w,d,type=0)=>hazards.push({x,z:z+off,w,d,id,type})
   hazard([green[0]-sign*13,green[1]],sand*15,10,5)
   hazard([green[0]+sign*7,green[1]],-sand*18,7,4)
   if(par>3)hazard(center(.63),-sand*18,15,6)
   if(pond){
    const [a,b]=center(.39)
    hazard([a,Z],-side*27,par===3?25:42,14,1)
   }
   X+=sign*(run+48)
  }
  let stop=cartWay.at(-1)
  if(i===1)cartWay.push([-1858,711],[-1810,722],[-1858,729])
  else if(i!==3){
   const pick=i===0?-3724:-3720
   cartWay.push([pick,stop[1]],[pick,Z+100],[pick,Z+147])
  }
 }
 cartWay.push([-1850,899],[-1810,865])
 const yards=fairways.reduce((s,h)=>s+h.yardage,0)
 const hub=[-1810,722]
 // Append addresses to preserve every existing ID in career save files.
 function register(){
  if(typeof Transit==='undefined')return
  const add=(name,[x,z],type='Golf')=>{
   const item={i:0,type,name,x,z,n:0,id:Transit.locations.length}
   Transit.locations.push(item);return item
  }
  let club=add('Meridian Country Club',hub,'Resort')
  Transit.homes.push(club)
  Transit.meridianTour=[club,...[3,5,8,11,13,16,18].map(n=>add('Meridian • Green '+n,fairways[n-1].stop)),club]
  add('Pacifica International Raceway',[startX,straight],'Racing')
  add('Meridian Pit Lane',[-2840,pitZ],'Racing')
  add('Driving Range',[-1716,865])
 }
 register()
 const darkSteel=0x2d3540, cream=0xfff0cf, amber=0xffbb4e, stripe=0xf8f2e4, indigo=0x172235, coral=0xe23930
 const decals=['PACIFICA INTERNATIONAL RACEWAY','SUNDRIVE','PACIFICA     27','MERIDIAN • LINKS','CLUBHOUSE   →','PIT   60','GRID    ↑','CAPE  /  MERIDIAN','DRIVING   RANGE','LINKS   18','BRAKE','PIT  ENTRY','PIT  EXIT','SECTOR  2','SECTOR  3','PIT   SERVICE','MOTOR  LODGE','←   TRACK','GRANDSTAND  A','GRANDSTAND  B','150','100','50','PARKING   P','GREEN  FEES','CART  DEPOT',...fairways.map(h=>'№ '+pad(h.id)+'   /   PAR '+h.par+'     '+h.yardage+' YD'),...Array.from({length:24},(_,i)=>'BOX   '+pad(i+1))]
 let atlas,curbs,chain,gravel,crowd
 function materials(){
  const R=randomStream(91)
  atlas=texture(10,(b,n)=>{
   b.textAlign='center'
   decals.forEach((s,k)=>{
    let x=(k%4)*256,y=floor(k/4)*56
    b.fillStyle=k>=26&&k<44?'#14392e':k>=20&&k<=22?'#f1eee6':k===1?'#d93a17':k>=44?'#f6c541':'#101e32'
    b.fillRect(x,y,256,56);b.fillStyle=k>=44||k>=20&&k<=22?'#151e30':'#ffefc1'
    b.font='bold 38px Arial';b.fillText(s,x+128,y+41,235)
    b.fillRect(x+7,y+49,242,1)
   })
   // The unused bottom strip supplies two-digit hole plates in Aurelia.
   b.fillStyle='#1d4238';b.fillRect(0,956,1024,68)
   b.font='bold 35px Arial';b.fillStyle='#f0d69b'
   for(let k=0;k<18;k++)b.fillText(pad(k+1),28+56*k,1001,47)
  })
  curbs=texture(7,(b,n)=>{
   for(let k=0;k<2;k++){
    b.fillStyle=k?'#eee5d4':'#d32e28';b.fillRect(0,k*64,n,64)
    for(let j=0;j<4;j++){
     b.fillStyle='#2d171e38';b.fillRect(j*32,64*k,5,64)
     b.fillStyle='#fff4d74d';b.fillRect(j*32+5,64*k,4,64)
    }
    b.fillStyle='#201b2066';b.fillRect(0,k*64,n,2)
   }
   for(let i=0;i<2200;i++){b.fillStyle=R()>.5?'#1c13122a':'#e6e0e222';b.fillRect(R()*n,R()*n,1+R()*2,R()*4)}
  })
  chain=texture(7,(b,n)=>{
   b.clearRect(0,0,n,n);b.strokeStyle='#72797f';b.lineWidth=1.32
   for(let i=-4;i<8;i++)for(let s of [-1,1]){b.beginPath();b.moveTo(i*32,0);b.lineTo(i*32+n*s,n);b.stroke()}
  })
  gravel=texture(8,(b,n)=>{
   b.fillStyle='#8b7861';b.fillRect(0,0,n,n)
   for(let j=0;j<21000;j++){
    const x=R()*n,y=R()*n
    b.fillStyle='#413a3388';b.fillRect(x,y,3,3)
    b.fillStyle=['#d7c4a9','#cfbaa2','#a89c8a','#baa384'][j%4];b.fillRect(x,y,2.3,2)
   }
  })
  // One shared fabric and garage sheet. The top half is a 12 m bleacher
  // section; the bottom contains the workbenches and live timing consoles.
  crowd=texture(9,(b,n)=>{
   function tile(x,y,w,h,c){b.fillStyle=c;b.fillRect(x,y,w,h)}
   function disc(x,y,w,h,c){
    b.fillStyle=c;b.beginPath();b.ellipse(x,y,w,h,0,0,tau);b.fill()
   }
   const shirts=['#eeede5','#286097','#c73c29','#f2a035','#c4d0e2','#293341','#973742','#516f8a']
   tile(0,0,n,n,'#1a2734')
   for(let j=0;j<6;j++){
    const y=j*42
    tile(0,y+6,n,2,'#586276')
    for(let i=0;i<20;i++){
     const x=i*25.6+13+R()*3-1.5
     disc(x,y+24,11,15,'#354b5f')
     tile(x-11,y+19,22,13,'#415c73')
     if(R()<.17)continue
     b.save();b.translate(x,y+R()*4);b.rotate(.24*(R()-.5))
     const col=shirts[floor(R()*shirts.length)],skin=['#d9a780','#90543d','#f1c5a2','#945c40'][floor(4*R())]
     disc(0,22,11,10,col);tile(-8,20,16,13,col)
     for(let s of [-1,1]){
      disc(9*s,27,2.7,6,skin);disc(4.6*s,35,3.5,6,'#202838')
      disc(5.8*s,33,3.8,2.8,'#39435a')
     }
     if(R()>.5)tile(-4,19,8,2,'#ffffff93')
     disc(0,9,5.2,6.7,skin);disc(0,5,5.6,3.9,R()>.6?col:'#231e20')
     if(R()>.5)tile(-5,9,10,2,'#342d32')
     tile(-10,28,20,8,'#0611272a')
     b.restore()
    }
   }
   tile(0,256,512,256,'#313949')
   tile(0,258,512,14,'#121c29')
   for(let i=0;i<8;i++){
    const x=i*64
    tile(x,272,63,144,'#b4bbc2')
    tile(x+2,274,59,140,'#74818e');tile(x+2,284,59,14,'#172033')
    tile(x,380,63,26,'#59697e')
    tile(x+5,309,56,43,'#0a0e17');tile(x+7,311,52,39,'#152133')
    for(let k=0;k<12;k++){
     for(let j=0;j<4;j++)tile(x+9+j*12,313+k*3,4+R()*7,1.3,['#a5e7ff','#b8cde5','#96dbad','#ddc46a'][(k+i+j)%4])
    }
    for(let k=0;k<6;k++)tile(x+5,418+k*10,54,3,'#a6b3bd')
    for(let k=0;k<7;k++)tile(x+3+8*k,389-R()*9,5,13,['#c2ba70','#6c7496','#d0cfd6','#ce6b5c'][k%4])
   }
   tile(0,400,n,5,'#c4cfd6')
   tile(0,480,n,32,'#0e1724')
  })
 }
 function crowdPanel(a,b,c,d,bay=false){
  const lo=bay?.51:.007,hi=bay?.99:.49
  tri(a,b,c,W,crowd,0,lo,1,lo,1,hi)
  tri(a,c,d,W,crowd,0,lo,1,hi,0,hi)
 }
 function grandKit(){
  const seat=prototypeMesh(()=>{
   const point=(a,k,y=0)=>[a,3.032+7.6*k+y,-8+17*k]
   for(let s of [-1,1]){
    const v=13.67*s
    line(point(v,0,1.02),point(v,1,1.02),.047,cream)
    for(let j=0;j<=4;j++)line(point(v,j/4),point(v,j/4,1.02),.049,darkSteel)
    for(let j=0;j<18;j++){
     const f=j/18,t=(j+1)/18
     quad(point(v,f),point(s*15,f),point(s*15,t,-.42),point(v,t,-.42),0x7d8286)
     quad(point(v,t),point(s*15,t),point(s*15,t,-.42),point(v,t,-.42),j%3?0x434850:amber)
    }
   }
   // Front balustrade and tubular roof truss.
   for(let k=0;k<2;k++)line(point(-15,0,.3+k*.73),point(15,0,.3+k*.73),.06,cream)
   for(let i=-15;i<=15;i+=3)line(point(i,0),point(i,0,1.03),.055,0x59646e)
   for(let i=-15;i<15;i+=3)line([i,i%6?12.1:13.33,-11.6],[i+3,i%6?13.33:12.1,-11.6],.09,0x87929e)
   box(0,12.04,-11.6,30,.18,.18,0x74828e)
   for(let j=-2;j<=2;j++)box(j*6,12.02,-11.71,3.32,.19,.2,cream,solid)
  },7,22,-175)
  return seat
 }
 function pitKit(){
  // Modular work bays share one set of geometry and keep their own
  // physical depth so lighting, tire racks and gantries show parallax.
  return prototypeMesh(()=>{
   rect(0,-3.5,12,7,.067,0x707984,paving,2,1)
   crowdPanel([5.89,3.94,-6.85],[-5.89,3.94,-6.85],[-5.89,.092,-6.85],[5.89,.092,-6.85],true)
   rect(0,-3.12,12,7,4.46,0x263141)
   for(let s of [-1,1]){
    side(s*5.94,.065,-3.45,7,4.42,0x414c58)
    side(s*5.93,1.88,-3.45,7,.17,0x8894a1)
    box(s*4.87,.073,-5.36,1.95,2.2,1.48,0x222c38)
    for(let j=0;j<6;j++)front(s*4.87,.26+j*.318,-4.61,1.68,.042,0xb1bfc6)
    for(let j=0;j<3;j++){
     if(s===1)box(0,4.34,-1.12-j*2.33,10,.12,.23,0xeaffff,solid)
     front(s*5.63,1.06+j*.98,.063,.12,.71,0xd6f2fc,solid)
    }
    box(s*3.56,.064,-4.95,.29,3.83,.41,amber)
    box(s*3.56,.074,-3.42,.34,.13,3.38,darkSteel)
    for(let j=0;j<3;j++){
     let u=s*4.89,d=-1.23
     shell([[.071+j*.304,.351,.351,u,d],[.124+j*.304,.405,.405,u,d],[.341+j*.304,.4,.4,u,d],[.369+j*.304,.344,.344,u,d],[.369+j*.304,.239,.239,u,d]],0x171a20,10)
    }
   }
   box(0,3.84,-4.94,7.43,.27,.42,0x39434c)
   for(let j=-2;j<=2;j++)box(j*2.2,3.99,-.036,1.88,.073,.23,0xedf6fa,solid)
   for(let s of [-1,1])rect(2*s,2.45,.14,7,.092,cream,256)
  },2,10,-126)
 }
 function placard(k,X,y,Z,w,h,a=0){
  const u=(k%4)*.25+.003,v=(floor(k/4)*56+2)/1024,U=u+.244,V=v+.051
  const pt=(s,dy)=>[X+w*s*cos(a),y+dy,Z-w*s*sin(a)]
  let A=pt(-.5,h),B=pt(.5,h),C=pt(.5,0),D=pt(-.5,0)
  tri(A,B,C,W,atlas|solid,u,v,U,v,U,V)
  tri(A,C,D,W,atlas|solid,u,v,U,V,u,V)
 }
 function holePlate(number,X,Y,Z){
  const u=(56*(number-1)+1)/1024,v=u+54/1024
  const a=[X-.49,Y+.99,Z],b=[X+.49,Y+.99,Z],c=[X+.49,Y,Z],d=[X-.49,Y,Z]
  tri(a,b,c,W,atlas|solid,u,.94,v,.94,v,.997)
  tri(a,c,d,W,atlas|solid,u,.94,v,.997,u,.997)
 }
 function field(X,Z,w,d,c=0x9dab72){
  const count=ceil(d/(Z<1110?58:13))
  group(X,0,Z,hypot(w,d)*.5+1,2800,()=>{
   for(let j=0;j<count;j++)rect(X,Z-d*.5+d*(j+.5)/count,w+.02,d/count+.02,-.155,c,lawn|256,w/10,d/count/10)
  })
 }
 function pathFill(path,half,depth,color,material=asphalt|road,offset=0,edging=false){
  let prev=0
  for(let i=1;i<path.length;i++){
   const p=path[i-1],q=path[i],l=dist(p,q),u=unit2(p,q)
   const shift=(i,s)=>{
    const a=path[i],b=unit2(path[i-1]||a,path[i+1]||a)
    return [a[0]+s*b[1],depth,a[1]-s*b[0]]
   }
   group((p[0]+q[0])/2,0,(p[1]+q[1])/2,l*.5+half+5,1000,()=>{
    function strip(a,b,c,m,dy=0){
     const at=(j,n)=>{let v=shift(j,n);v[1]+=dy;return v}
     quad(at(i,a),at(i,b),at(i-1,b),at(i-1,a),c,m,(b-a)/6,l/7)
    }
    strip(offset-half,offset+half,color,material)
    if(edging){
     for(let s of [-1,1])strip(s*(half-.47),s*(half-.3),stripe,striping|256,.017)
     strip(-.095,.095,amber,striping|256,.016)
    }
   })
   prev+=l
  }
 }
 function circuitStrip(path,isMain){
  const edges=path.pieces
  function point(idx,s,y){
   const p=edges[max(0,idx-1)],q=edges[min(idx,edges.length-1)]
   const A=p.A+q.A,B=p.B+q.B,D=2/(A*A+B*B)
   return [(idx?p.X:q.x)+s*B*D,y,(idx?p.Z:q.z)-s*A*D]
  }
  const tracks=layouts[0].lap
  for(let i=0;i<edges.length;i++){
   let {x,z,X,Z,A,B,len,start}=edges[i]
   const a=(x+X)/2,b=(z+Z)/2
   const bend=edges[min(edges.length-1,i+1)].A*B-edges[min(edges.length-1,i+1)].B*A
   const turn=abs(bend)>.012
   const merge=abs(b-straight)<.1&&a>=-3290&&a<=-2270
   group(a,1,b,len*.5+39,1800,()=>{
    function band(s,t,y,c,m=256,scale=7){
     quad(point(i+1,s,y),point(i+1,t,y),point(i,t,y),point(i,s,y),c,m,abs(t-s)/(m===(curbs|256)?1.5:8),max(.4,len/scale))
    }
    band(-8,8,isMain?.008:-.003,isMain?0xe8e6ea:0xf5f3f0,road|asphalt)
    if(!isMain)return
    for(let s of [-1,1]){
     const outside=s*bend<0
     if(merge&&s===1)continue
     band(7.49*s,7.73*s,.039,stripe,striping|256)
     if(turn){
      band(7.88*s,9.38*s,.04,W,curbs|256,4.43)
      band(9.38*s,11.42*s,-.016,0x448c76,256|paving)
      if(outside&&b>1140)band(11.42*s,27*s,-.065,0xeddbbf,gravel|256,4.75)
     }
    }
    // White and vermilion impact walls follow the outside of the track.
    if(!turn||i%2===0&&b<1144)return
    const s=bend>0?-1:1,t=31*s
    let p=point(i,t,0),q=point(i+1,t,0)
    // Leave room where the short course merges and the runoff narrows.
    if(hypot(p[0]+1930,p[2]-1622)<95||hypot(p[0]+3397,p[2]-1888)<92||hypot(p[0]+1696,p[2]-2305)<90||hypot(p[0]+2696,p[2]-2608)<91)return
    const upper=point(i,t,1.03),end=point(i+1,t,1.03)
    quad(p,q,end,upper,(i>>1)%2?coral:stripe)
    quad(upper,end,point(i+1,t+s*1.5,1.03),point(i,t+s*1.5,1.03),0x444953)
    quad(upper,end,point(i+1,t,4.12),point(i,t,4.12),W,chain|cut,len,3)
    // The collision grid expects axis-aligned bounds. Small contiguous
    // squares follow the barrier without a broad invisible bounding box.
    const n=ceil(hypot(q[0]-p[0],q[2]-p[2])/1.28)
    for(let k=0;k<n;k++){
     let f=(k+.5)/n;wallContact(p[0]+(q[0]-p[0])*f,p[2]+(q[2]-p[2])*f,1.31,1.31)
    }
   })
  }
 }
 function grandstand(X,Z,count,kit){
  for(let k=0;k<count;k++){
   const u=X+30*k
   place(kit,u,Z)
   group(u,7,Z,29,1460,()=>{
    box(u,-.28,Z,30,3.4,18,0x607380,paving,4,1)
    const step=(x,n)=>[u+x,2.98+7.6*n,Z-8+17*n]
    for(let s of [-1,1])for(let j=0;j<3;j++){
     const a=s<0?-13.69:0,b=s<0?0:13.69
     crowdPanel(step(a,(j+1)/3),step(b,(j+1)/3),step(b,j/3),step(a,j/3))
    }
    for(let s of [-1,1])quad(step(s*15,1),step(s*13.69,1),step(s*13.69,0),step(s*15,0),0x676d75)
    for(let side of [-1,1]){
     const v=u+side*14.8
     box(v,0,Z+8,.57,15.2,.57,0x89939a)
     tri(step(side*14.9,1),step(side*14.9,0),[v,3,Z+9],0x607380)
     line([v,10,Z+8],[v,13.4,Z-11],.22,0xdddcd1)
     line([v,17,Z+8],[v,13.4,Z-11],.115,0xb2b6b9)
    }
    quad([u-15,15.2,Z+10],[u+15,15.2,Z+10],[u+15,13.3,Z-12],[u-15,13.3,Z-12],0xe2dad1)
    box(u,12.85,Z-12,30,.61,.51,indigo)
    front(u,2.45,Z-9.15,30,.31,0xffdb8a,solid)
    placard(k%2, u,1,Z-9.03,19.8,1.44)
   })
   wallContact(u,Z,30,18)
  }
 }
 function grounds(){
  const seat=grandKit(),bay=pitKit()
  grandstand(-3035,1150,12,seat);grandstand(-2510,1150,5,seat)
  for(let i=0;i<24;i++){
   const X=-2982+14*i
   place(bay,X,1071)
   group(X,6,1060,28,1240,()=>{
    const m=i%3
    box(X,4.54,1059,14,7.27,24,0xbab5af,paving,2,1)
    box(X,-.2,1055.5,14,4.82,17,0x1a2332)
    for(let j of [-1,1])box(X+6.51*j,-.11,1067.53,1.04,4.77,7.03,0x747c89,paving)
    box(X,10.35,1061,14,1,28,cream)
    box(X,4.56,1060,14,.64,26,0x414552)
    front(X,5.3,1071.06,14,4.7,W,glass[7]|suite,.34,.17)
    front(X,.03,1064.08,11.9,4.42,0x171b27)
    front(X,4.09,1071.07,11.91,.44,0x464e56)
    front(X,5.27,1071.16,13.86,.21,[0xa5261d,0x156d93,0xed970f][m])
    placard(44+i,X,4.72,1073.08,6.33,1.42,PI)
    box(X+6.86,-.14,1071,.26,10.48,.24,0xe2ded5)
    box(X,12.1,1058,5.4,1.17,4.1,0x79848e)
    rect(X,1078,13.96,14,.058,0xc5c3c1,paving|256,3,3)
    for(let side of [-1,1]){
     rect(X+5.9*side,1078,.17,13,.088,amber,256)
     box(X+5.85*side,.06,1071.79,.22,4.41,.22,m===1?coral:0x4396b7)
    }
   })
   wallContact(X,1056.2,14,18.4)
   for(let j of [-1,1])wallContact(X+j*5.73,1068.11,2.54,6.52)
  }
  group(-2640,14,1056,60,1670,()=>{
   box(-2631,0,1058,24,26,27,0x454e55,glass[4],.77,1.3)
   box(-2622,0,1052,9,31,12,0xcf3726)
   box(-2631,23,1059,28,1,31,indigo)
   box(-2631,24,1059,24,6,29,0x93a3be,glass[7],.62,.21)
   box(-2631,30,1059,29,.68,33,cream)
   for(let k=0;k<4;k++)box(-2631,5*k+3,1059,24.4,.32,27,0xfdecd6)
   rod([-2622,30,1052],[-2622,44,1052],.34,.18,0xb8c4c8)
   placard(7,-2631,19.22,1072.6,23.8,3.27,PI)
  });wallContact(-2631,1058,26,32)
  // Both sides of the main straight, right-hand opening into the pit lane.
  for(let s of [-1,1])for(let X=-3250;X<-2030;X+=30){
   const v=straight+s*12
   if(s<0&&(X<-3050||X>-2530))continue
   wallContact(X,v,30,1)
   group(X,2,v,19,912,()=>{
    box(X,-.11,v,30,1.14,.99,0xa8a5a1)
    const h=s>0?3.6:1.74
    front(X,1,v,30,h,W,chain|cut,33,h)
    for(let j=0;j<3;j++)box(X-15+j*10,1,v,.113,h,.113,0x64696f)
    placard(1+abs(X/30|0)%2,X,.16,v-.51*s,13,.74,s>0?0:PI)
   })
  }
  for(let [X,label] of [[startX,0],[-2120,2]]){
   group(X,6,straight,18,1210,()=>{
    for(let s of [-1,1]){
     box(X,0,straight+s*10.4,1.67,7.7,1.07,darkSteel)
     box(X,0,straight+s*10.4,1.94,1.08,1.45,coral)
     wallContact(X,straight+s*10.4,1.95,1.45)
    }
    box(X,6.7,straight,2,2.31,22,indigo)
    placard(label,X-1.01,6.86,straight,20,2.03,PI/2)
    front(X,5.9,straight,.1,.1,cream)
    if(X===startX){
     box(X-.82,5.44,straight,.51,1.28,4.3,darkSteel)
     for(let i=-2;i<=2;i++){
      const v=straight+i*.77
      box(X-1.127,6.41,v,.27,.09,.69,0x121b21)
      box(X-1.117,5.73,v+.335,.18,.68,.084,0x141820)
     }
    }
   })
  }
  group(startX-82,1,straight,107,650,()=>{
   for(let i=0;i<24;i++){
    const X=startX-12-i*6,Z=straight+(i%2?2.9:-2.9)
    for(let j of [-1,1])rect(X+2.2,Z+j*1.58,1.85,.13,.052,stripe,256)
    rect(X+3.05,Z,.16,3.26,.052,stripe,256)
   }
   for(let j=0;j<32;j++)for(let k=0;k<2;k++)
    rect(startX+.5*k,straight+j*.5-7.75,.5,.5,.052,(j+k)%2?stripe:indigo,256)
  })
  for(let k=0;k<3;k++)for(let s of [-1,1]){
   let X=-2095+50*k,V=straight+10*s
   group(X,2,V,5,510,()=>{box(X,0,V,.12,2,.13,darkSteel);placard(20+k,X-.12,1.3,V,2.3,1.45,PI/2)})
  }
  // Continuous recessed pit entry and pit exit through the paddock lanes.
  pathFill(pit,5.3,.042,0xaca9ac,asphalt|road)
  for(let k=0;k<2;k++)pathFill(pit,.08,.067,stripe,striping|256,k?4.65:-4.65)
  for(let X=-3130;X<-2440;X+=35)group(X,4,1032,40,700,()=>{
   rect(X,1032,35.1,31,.013,0xcaC6be,paving|256,6,6)
   for(let t=0;t<10;t++)rect(X-17.5+3.5*t,1035,.11,7,.045,stripe,256)
   if((X+3130)%70===0&&X>-3060){
    box(X,0,1040,.16,14,.16,0x777f83)
    box(X,13.91,1040,3.4,.16,1.8,0x40434c)
    box(X,13.73,1040,3.4,.21,1.8,0xffefae,solid)
   }
  })
  for(let k=0;k<6;k++)parked(-3047+70*k,1035,carColors[k],1)
  // Shed over the west return. Portals join the slope at either end.
  for(let i=0;i<12;i++){
   let V=1318+14*i
   group(-3460,4,V,22,950,()=>{
    for(let s of [-1,1]){
     box(-3460+s*10.4,-.4,V,1,8.45,14,0xaea9a0,paving,3,1)
     box(-3460+s*9.85,1.15,V,.15,.24,14,0xf4bc54,solid)
     box(-3460+s*9.7,4.59,V,.39,.36,4.6,0xffefcc,solid)
     wallContact(-3460+s*10.4,V,1,14)
    }
    box(-3460,7.25,V,22.3,1.38,14,0x565b60)
    rect(-3460,V,21,14,7.22,0x626465)
   })
  }
 }
 function plot(h,t,nd){
  const p=h.points[t],a=h.points[max(0,t-1)],b=h.points[min(h.points.length-1,t+1)]
  const [A,B]=unit2(a,b)
  return [p[0]-B*nd,p[1]+A*nd]
 }
 function turf(X,Z,w,d,height,tint,mat,id,count=16,edge=0){
  function point(k){
   const a=k*tau/count,scale=1+edge*(.62*sin(3*a+id)+.38*sin(5*a-id))
   return [X+w*scale*cos(a),height,Z+d*scale*sin(a)]
  }
  for(let k=0;k<count;k++){
   let a=point(k),b=point(k+1)
   tri([X,height,Z],a,b,tint,mat|256,0,0,(a[0]-X)/7,(a[2]-Z)/7,(b[0]-X)/7,(b[2]-Z)/7)
  }
 }
 function clubhouse(){
  let X=-1760,Z=722
  group(X,7,Z,103,1300,()=>{
   rect(-1782,Z,120,189,-.077,0xe7dacf,paving|256,17,27)
   rect(-1792,Z,37,55,.016,0xdecab6,paving|256,6,9)
   box(X,-.1,Z,47,9.62,41,0xdab78f,stone,4.7,2)
   hipped(X,Z,51,45,9.5,6.7,0x495357)
   box(X,9,Z,9.3,9.1,9.3,0xf4e8db)
   hipped(X,Z,10.6,10.6,18,5,0x344353)
   for(let s of [-1,1]){
    box(X,-.2,Z+s*36,55,9.4,31,0xe7d5b8,stone,6,2)
    hipped(X,Z+s*36,58,34,9.22,6.1,0x3f4e55)
    box(X-21.8,0,Z+32*s,1.1,13.8,1.1,0xa49787,stone)
    for(let i=0;i<6;i++){
     const v=Z+(23+4.97*i)*s
     for(let j=0;j<2;j++){
      side(X-27.52,.68+4.56*j,v,4.11,3.41,W,glass[i%4]|suite|across,1/6,1/6)
      side(X-27.54,.68+4.56*j,v,.11,3.41,cream)
     }
     box(X-33.1,-.02,v,.38,8.95,.38,cream)
    }
    box(X-30.5,8.69,Z+36*s,6.47,.37,31,cream)
    box(X-31.7,4.4,Z+36*s,8.02,.37,31,cream)
    box(X-37.6,0,Z+36*s,1.72,.73,26,0x629349,hedging,5,1)
    for(let j=0;j<6;j++)box(X-37.4,.62,Z+(26+4.04*j)*s,1.52,.42,2.29,j%2?0xe9b3a4:0xf4e3a1,hedging)
    wallContact(X,Z+36*s,55,31)
   }
   for(let k=-4;k<=4;k++){
    side(X-23.52,.31,Z+4.41*k,4,7.99,W,glass[4]|suite|across,.166,.333)
    box(X-23.66,.05,Z+4.41*k+2.2,.29,8.32,.38,indigo)
   }
   box(X-31,6.99,Z,16.23,.62,23,cream)
   hipped(X-31,Z,17,24,7.58,3.8,0x3b484c)
   for(let t of [-1,1])for(let s of [-1,1]){
    const u=X-33+4.41*s,v=Z+9.5*t
    rod([u,0,v],[u,7.06,v],.55,.45,cream,10)
    box(u,-.03,v,1.5,1.44,1.5,0xb6a28b,stone)
   }
   placard(3,X-39.62,6.24,Z,17.75,1.62,PI/2)
   wallContact(X,Z,47,41)
   for(let i=0;i<10;i++){
    const p=-1790+7.21*i
    for(let s of [-1,1])rect(p,891+s*9,.17,6.9,.014,cream,256)
    if(i%3)parked(p+3.55,900,carColors[(3*i)%8],-1)
   }
   rect(-1764,889,105,53,-.061,0xc5c3c1,paving|256,16,9)
   box(-1744,-.06,831,55,4.2,15,0xe4d9b9,stone)
   hipped(-1744,831,57,16,4.2,3.6,indigo)
   front(-1744,.21,838.56,50,3.16,0x132122)
   for(let k=0;k<9;k++)box(-1769+6.25*k,0,838.65,.39,4.12,.34,cream)
   placard(25,-1744,3.5,839.16,17,1.42,PI)
   wallContact(-1744,831,55,15)
  })
  group(-1630,8,689,214,1220,()=>{
   rect(-1625,678,139,283,-.09,0x8fb96e,fieldTex,13,35)
   rect(-1625,835,139,34,-.081,0xb8b3a0,paving|256,29,7)
   box(-1625,5,827,136,.34,16,cream)
   for(let i=-7;i<=7;i++){
    let X=-1625+i*9
    box(X,0,827,.25,5.17,.23,darkSteel)
    rect(X+3.9,821,4.1,5,.026,0x4e9b6d,lawn,1,1)
   }
   placard(8,-1625,4.11,835.04,27,1.41,PI)
   for(let k=0;k<5;k++){
    const X=-1625+sin(4*k)*26,V=590+k*40
    turf(X,V,14,11,-.066,0xaecd7a,lawn,k)
    box(X,-.07,V,.106,3,.1,cream)
    tri([X,2.1,V],[X,2.9,V],[X-1.2,2.5,V],coral,solid)
   }
   for(let sign of [-1,1])for(let i=0;i<10;i++){
    const X=-1625+sign*70,V=536+i*28
    box(X,0,V,.34,18,.34,0x66706c)
    side(X,0,V+14,28,18,W,chain|cut,24,16)
    wallContact(X,V+14,.3,28)
   }
  })
 }
 function facilities(){
  // LED sports towers alternate sides. Their two pools reach both the
  // racing line and the verge without lighting all of the infield.
  const circuit=layouts[0].lap
  for(let d=18,k=0;d<circuit.total;d+=89,k++){
   const [X,Z]=sample(circuit,d,k%2&&d>900?-16:16)
   if(Z<1130&&X< -2000&&X> -3260||X< -3410&&Z>1280&&Z<1510)continue
   if(closestRoad(X,Z).d<12)continue
   const [u,v,a]=sample(circuit,d)
   recordLamp(u,v);recordLamp(u+7*sin(a),v+7*cos(a))
   group(X,10,Z,15,1020,()=>{
    rod([X,0,Z],[X,17,Z],.29,.186,0x62707a,6)
    box(X,16.6,Z,4.51,1.6,1.38,0x484e57)
    for(let sign of [-1,1])front(X,16.76,Z+sign*.71,4.12,1.19,0xfff1dd,solid)
   });wallContact(X,Z,.61,.61)
  }
  for(let X=-3210;X< -2000;X+=55){
   recordLamp(X,1114);recordLamp(X+8,1118)
   if(X< -2495)recordLamp(X,1086)
   group(X,8,1134,18,916,()=>{
    rod([X,0,1134],[X,17,1134],.27,.19,0x728288)
    box(X,16.55,1134,6,2.4,.51,indigo)
    for(let j=0;j<3;j++)front(X+(j-1)*1.96,16.79,1133.71,1.77,1.94,0xf4f5fa,solid)
   });wallContact(X,1134,.63,.63)
  }
  for(let V=1320;V<1480;V+=19)recordLamp(-3460,V)
  for(let V=656;V<968;V+=44){recordLamp(-1810,V);recordLamp(-1764,V)}
  // Maintenance depot with corrugated doors, windows and ventilators.
  group(-3192,5,1046,66,1000,()=>{
   box(-3192,-.14,1046,66,8.11,24,0x8b9097,paving,7,3)
   box(-3192,7.94,1046,68,.62,26,0x60646c)
   for(let i=0;i<5;i++){
    let X=-3217+12.6*i
    box(X,.04,1034,10,6,.224,0x34434c)
    box(X,8.41,1047,3.5,1.77,3.25,0xb0b09f)
    for(let k=0;k<5;k++)front(X,1.06+k*.88,1033.85,10,.076,0x76818a)
    front(X,3.85,1033.82,9.47,.637,0x172431)
    front(X,6.33,1033.78,4.48,.19,cream,solid)
   }
   placard(15,-3192,7.16,1032.9,26,1.21)
   wallContact(-3192,1046,66,24)
  })
  // Cushioned tire packs at the entrance to pit road and both hairpins.
  for(let [X,Z] of [[-3064,1103],[-2530,1103],[-1751,1296],[-2822,3130],[-3491,1632]]){
   const dx=Z===1103?1:0,dz=1-dx
   group(X,1,Z,9,440,()=>{
    for(let i=-5;i<=5;i++){
     const u=X+.81*dx*i,v=Z+.81*dz*i,color=(i+6)%3===0?0xd63b32:0x282a2f
     shell([[0,.36,.36,u,v],[.27,.41,.41,u,v],[.31,.36,.36,u,v],[.56,.41,.41,u,v],[.61,.36,.36,u,v],[.888,.407,.407,u,v],[.916,.204,.204,u,v],[.636,.185,.185,u,v]],color,6)
    }
   })
   wallContact(X,Z,dx*8+.77,dz*8+.77)
  }
  wallContact(-1743,842,1.33,2.43)
 }


 // Keep the long sight lines of a links course, with isolated windbreaks
 // and dunes curving around the greens. None cross the surveyed cart path.
 function linksKit(){
  const R=randomStream(4487)
  const dune=prototypeMesh(()=>{
   const point=(i,t)=>{
    let a=tau*i/14,w=1+.12*sin(a*3)+.18*cos(a*2+.6)
    return [cos(a)*8.5*w*t,(1-t*t)*.92-.185,sin(a)*3.96*w*t]
   }
   for(let i=0;i<14;i++){
    const outer=point(i,1),next=point(i+1,1),a=point(i,.58),b=point(i+1,.58)
    const tint=i<7?0xaccb7d:0x8aa268
    quad(a,b,next,outer,tint,fieldTex|256,.42,.55)
    tri([0,.735,0],a,b,tint,fieldTex|256)
   }
  },.55,10.4,-389)
  const clump=prototypeMesh(()=>{
   if(woodland&&specimenData?.length>47)for(let j=0;j<4;j++){
    const start=E.size()
    botanicalMesh(j===3?46:43,woodland|cut,0xffefb7,4.11,-.11)
    E.pose(start,sin(j*2.4)*.293,0,cos(j*2.4)*.293,sin(j*2.12),cos(j*2.12))
   }else gardenCrown(0,.042,0,.55,.31,true)
  },.38,1.31,-97)
  const tee=prototypeMesh(()=>{
   for(let s of [-1,1]){
    oval(1.8,.053,s*3.1,.194,.154,.194,s<0?coral:W,6,3)
    rod([0,0,s*2.69],[0,.09,s*2.69],.12,.09,amber,6)
   }
  },.2,4.21,-192)
  const bench=prototypeMesh(()=>{
   rect(0,0,3,.93,-.028,0x736558,gravel|256)
   for(let s of [-1,1]){
    box(s*.846,-.087,0,.092,.52,.496,darkSteel)
    box(s*.846,-.064,.236,.085,.97,.075,darkSteel)
   }
   for(let j=0;j<3;j++){
    box(0,.43,.166*(j-1),2.21,.064,.151,0xb17645,cedar)
    box(0,.548+j*.115,.219,2.21,.101,.044,0xc38251,cedar)
   }
   rod([1.33,-.089,0],[1.33,.72,0],.216,.235,0x2b4641,9)
   rod([1.33,.736,0],[1.33,.782,0],.255,.261,0x9b8968,9)
   rod([1.33,.787,0],[1.33,.797,0],.179,.181,0x182124,9)
  },.56,2.06,-108)
  const cartBuffer=(a,b,margin)=>{
   const {d,s}=closestRoad(a,b)
   return !s||d>margin+s.half
  }
  for(let h of fairways){
   const [X,Z]=h.tee
   place(tee,X,Z,h.sign>0?0:PI)
   place(bench,X+h.sign*2.6,Z+9,h.sign*PI/2)
   const scatter=randomStream(h.id*93)
   for(let m=1;m<20;m+=2){
    const side=scatter()<.5?1:-1
    const [u,v]=plot(h,m,side*(21.9+scatter()*4.96))
    if(!cartBuffer(u,v,3.2)||v<515||u< -3701||hazards.some(q=>((u-q.x)/(q.w+4.1))**2+((v-q.z)/(q.d+3.4))**2<1.1))continue
    tree(u,v,7.8+scatter()*6.63,m===1?1:scatter()<.32?5:floor(scatter()*2))
    if(m!==3&&m!==7&&m!==13)continue
    if(cartBuffer(u+4.3,v,3.2))tree(u+4.3,v,6.27+scatter()*4.73,1)
   }
   for(let k=0;k<3;k++){
    const v=Z+10.34+R()
    place(clump,X+h.sign*(k*1.13-1.3),v,k*2.4,.95+R()*.36)
   }
   // Three staggered plantings around each hole, outside the putting apron.
   for(let j=0;j<3;j++){
    const side=j===1?-1:1
    const [a,b]=plot(h,[3,11,18][j],(23.6+R()*5.2)*side)
    if(!cartBuffer(a,b,6.6)||b<512||hazards.some(q=>((a-q.x)/(q.w+5))**2+((b-q.z)/(q.d+3))**2<1.21))continue
    place(dune,a,b,.39*sin(j*1.34+h.id),.86+R()*.39)
    for(let k=0;k<6;k++)place(clump,a+R()*9-4.5,b+side*(2.4+R()*2.1),R()*tau,.87+R()*.64)
    if((j+h.id)%3===0)continue
    for(let m of [-1,1]){
     const u=a+m*(4+R()*2),v=b+(R()-.5)*3
     if(cartBuffer(u,v,2.87))tree(u,v,7.1+R()*6,(h.id+j)%5===0?5:1+floor(R()*2))
    }
   }
  }
  // A planted collar along each pond and an uneven sandy lip. The outer
  // control points use the same harmonic profile as the hazard's flat bed.
  for(let h of hazards){
   if(h.type){
    for(let i=0;i<29;i++){
     let a=tau*i/29,r=1.09+.22*(.62*sin(3*a+h.id)+.38*sin(5*a-h.id))
     place(clump,h.x+h.w*r*cos(a),h.z+h.d*r*sin(a),R()*tau,1.27+R()*.91)
    }
   }
   group(h.x,.28,h.z,h.w+h.d+2,288,()=>{
    function edge(k,r,y){
     const a=k*tau/19,f=1+.22*(.62*sin(3*a+h.id)+.38*sin(5*a-h.id))
     return [h.x+(h.w*f+r)*cos(a),y,h.z+(h.d*f+r)*sin(a)]
    }
    for(let k=0;k<19;k++){
     const a=.11+.085*cos(k*tau/19*3+h.id),b=.11+.085*cos((k+1)*tau/19*3+h.id)
     const A=edge(k,.13,a),B=edge(k+1,.13,b)
     quad(edge(k,-.49,-.042),edge(k+1,-.49,-.042),B,A,h.type?0xa29371:0xd8b580,beachSand|256,.47,.093)
     quad(A,B,edge(k+1,1.43,-.11),edge(k,1.43,-.11),0x83a365,fieldTex|256,.54,.26)
    }
   })
  }
  // Shaded hitting stalls at the driving range, with dividers and a
  // row of wire ball baskets. The practice fairway has surveyed targets.
  const stall=prototypeMesh(()=>{
   box(0,.04,0,.108,.84,3.65,0x2a594f)
   box(0,.883,0,.122,.051,3.67,0xcc9f54)
   for(let i=0;i<6;i++)box(.684+.086*i,.046,.29,.073,.33,.44,0x526772)
   for(let i=0;i<7;i++)oval(.72+.144*(i%3),.384,.177+.103*floor(i/3),.058,.058,.058,cream,4,2)
   box(4.1,.042,-.54,.035,.041,1.95,cream)
  },.6,6,-98)
  for(let j=0;j<15;j++)place(stall,-1688+j*9,822)
  for(let j=0;j<5;j++){
   const u=-1625+sin(4*j)*26,v=590+j*40
   group(u,1,v,14,489,()=>{
    turf(u,v,10,8,-.044,j%2?0x318a91:0xec9b46,0,0,18)
    turf(u,v,8.96,7.02,-.029,0x9cc578,fieldTex,0,18)
    turf(u,v,3.44,3.15,-.007,0xeac368,0,0,18)
    turf(u,v,2.7,2.51,.003,0x557345,lawn,0,18)
   })
  }
  // A central clock over the entry and two sheltered garden terraces.
  group(-1787,9,722,63,446,()=>{
   for(let q of [-1,1]){
    for(let j=0;j<7;j++){
     const V=722+q*(22+j*4.54)
     box(-1795,4.77,V,.09,1.14,.111,cream)
     box(-1795,5.91,V+q*2.26,.108,.09,4.55,cream)
     box(-1795,4.92,V+q*2.26,.083,.63,4.48,0x64828d,glass[3],.25,.125)
    }
    box(-1795.03,.013,722+q*12.98,6,.65,3,0xa38461,stone)
    for(let j=-1;j<=1;j++)gardenCrown(-1795+j*1.64,.724,722+q*12.98,1.18,j+3,true)
   }
   const pos=(r,a,X)=>[X,15.85+r*cos(a),722+r*sin(a)]
   for(let j=0;j<24;j++){
    const a=tau*j/24,b=tau*(j+1)/24
    tri(pos(0,0,-1764.77),pos(1.55,a,-1764.77),pos(1.55,b,-1764.77),0x263836)
    quad(pos(1.63,a,-1764.78),pos(1.63,b,-1764.78),pos(1.54,b,-1764.78),pos(1.54,a,-1764.78),0xb3a17d)
    if(j%2===0)line(pos(1.24,a,-1764.83),pos(1.42,a,-1764.83),.06,cream)
   }
   for(let [a,r] of [[-.927,.742],[.94,1.166]])line(pos(0,0,-1764.95),pos(r,a,-1764.95),.048,cream)
  })
 }
 function landscape(){
  linksKit()
  for(let h of fairways){
   let [X,Z]=h.tee,[Y,V]=h.green,sign=h.sign
   group((X+Y)/2,.4,(V+Z)/2,h.run*.5+47,1080,()=>{
    function verge(k,s){
     return plot(h,k,s*(13.4+sin(.157*k)*5.36+sin(k*.49+h.id)*2.03))
    }
    for(let n=0;n<20;n++){
     let p=(i,s)=>{let [u,v]=verge(i,s);return [u,-.069,v]}
     quad(p(n,-1),p(n,1),p(n+1,1),p(n+1,-1),n%2?0xabc978:0x92b765,fieldTex|256,3.2,h.run/160)
    }
    rect(X,Z,16,9,-.021,0xaacd7f,fieldTex,1.5,1)
    box(X-.33*sign,-.12,Z+9,.21,1.66,1.44,0x5d4533,cedar)
    placard(25+h.id,X-.48*sign,.61,Z+9,2.4,.89,sign*PI/2)
    turf(Y,V,21.6,16.4,-.053,0x76a44e,fieldTex,h.id,24,.117)
    turf(Y,V,18,13.33,-.029,0xb5d986,fieldTex,h.id,24,.119)
    turf(Y,V,.129,.129,.005,0x15251c,0,h.id,9)
    box(Y,0,V,.059,2.93,.062,cream)
   })
  }
  for(let h of hazards){
   group(h.x,.1,h.z,h.w+h.d,975,()=>{
    turf(h.x,h.z,h.w,h.d,-.002,h.type?0x488ea1:0xf3d499,h.type?lagoon:beachSand,h.id,19,.22)
    if(h.type)for(let k=-1;k<=1;k++){
     let v=h.z+h.d*1.01
     oval(h.x+k*1.41,.29,v,.91,.47,.6,0xab9980,5,2,rockTex)
    }
   })
  }
  clubhouse()
  pathFill(cartWay,2.81,-.009,0xbaa284,gravel|256)
  pathFill(cartWay,2.24,.005,0xe5d7be,paving|256)
  pathFill(courier,6.3,.024,0xcbc6bf,paving|road)
  pathFill(parking,4.4,.021,0xb7b4ac,asphalt|road)
  let R=randomStream(3134)
  for(let i=0;i<655;i++){
   const X=-3700+R()*1811,V=518+R()*403,{d}=closestRoad(X,V)
   if(d<5.7||hazards.some(h=>((X-h.x)/h.w)**2+((V-h.z)/h.d)**2<1.29))continue
   if(fairways.some(h=>h.points.some(([a,b])=>hypot(X-a,V-b)<26)))continue
   tree(X,V,R()*6+5,R()>.85?4:1+floor(R()*3))
  }
 }
 function build(){
  materials()
  for(let i=-44;i< -23;i++)for(let j=-2;j<43;j++){
   const X=i*100+50,Z=j*100+50
   if(X>-3700&&Z>620&&Z<3430)continue
   group(X,-6,Z,75,540,()=>rect(X,Z,100,100,-6,W,2048|asphalt,2,18))
  }
  // Highway() inserts every segment into the existing contact-patch and
  // route indices. Link points also get split at road intersections by GPS.
  const drive=highway('Pacifica International Raceway',8,main),mid=highway('Ridge Circuit',8,sprint.path)
  const short=highway('Club Circuit',8,club.path)
  for(let [label,w,points] of [['Meridian Parkway',7.1,scenic],['Pit Lane',5.3,pit],['East Paddock',5.65,lane],['Service Road',4.2,pitService],['Meridian Links',2.25,cartWay],['Club Drive',6.3,courier],['Valet',4.4,parking]])highway(label,w,points)
  for(let j=south;j<north;j+=200){
   const h=min(north-j,200)
   for(let i=west;i<-1500;i+=250)field(i+125,j+.5*h,250,h,j<1000?0x94b16b:0x93a878)
   seawall(west,j+h/2,.96,h)
  }
  for(let z of [south,north])for(let x=west;x< -1500;x+=150)seawall(x+75,z,150,.86)
  circuitStrip(drive,true);circuitStrip(mid,false);circuitStrip(short,false)
  pathFill(scenic,7.1,.02,W,asphalt|road,0,true)
  pathFill(lane,5.65,.014,W,asphalt|road,0,true)
  pathFill(pitService,4.2,.018,W,asphalt|road)
  grounds();landscape();facilities()
  for(let [X,Z,id,V] of [[-1548,936,7,-11],[-1750,970,4,-13],[-2352,983,17,-16],[-2465,1082,12,-8],[-2830,1087,15,-11],[-3070,1088,5,-11]]){
   group(X,2,Z+V,7,620,()=>{
    box(X,-.02,Z+V,.18,3.51,.19,darkSteel)
    placard(id,X-.11,2.2,Z+V,5.55,1.32,PI/2)
    placard(id,X+.11,2.2,Z+V,5.55,1.32,-PI/2)
   })
  }
  const R=randomStream(2386)
  for(let i=0;i<1270;i++){
   let X=west+22+R()*2170,Z=1210+R()*2274
   if(closestRoad(X,Z).d<39||X> -1630&&Z<1800)continue
   tree(X,Z,8+R()*13,Z>1750&&R()>.24?5:floor(R()*3))
  }
 }
 function map(b,near){
  if(near&&(x> -1220||z<south-245||z>north+245))return
  b.save()
  b.fillStyle='#314d44';b.fillRect(west,south,-1500-west,north-south)
  b.fillStyle='#446447';b.fillRect(west,south,-1500-west,443)
  b.lineJoin='round';b.lineCap='round'
  function stroke(points,w,c){
   b.strokeStyle=c;b.lineWidth=w;b.beginPath()
   for(let [u,v] of points)b.lineTo(u,v)
   b.stroke()
  }
  for(let h of fairways){
   if(near&&(abs(z-h.green[1])>240||x<min(h.tee[0],h.green[0])-200||x>max(h.tee[0],h.green[0])+200))continue
   stroke(h.points,33,'#77a354')
   b.fillStyle='#a7cb7c';b.beginPath();b.ellipse(...h.green,20,15,0,0,tau);b.fill()
   b.fillRect(h.tee[0]-6,h.tee[1]-4,12,8)
  }
  for(const h of hazards){
   b.beginPath();b.ellipse(h.x,h.z,h.w,h.d,0,0,tau)
   b.fillStyle=h.type?'#4a96b3':'#eed6a2';b.fill()
  }
  b.fillStyle='#d6bb81';b.fillRect(-1786,671,56,102);b.fillRect(-2982,1047,336,24)
  b.fillStyle='#8db573';b.fillRect(-1695,536,140,282)
  if(!near){
   stroke(main,max(22,3.62/gpsScale),'#101c24')
   stroke(club.path,20,'#101c24');stroke(sprint.path,20,'#101c24')
  }
  b.restore()
 }
 function overlay(b,near){
  if(endless||near&&(x> -1220||z<south-245||z>north+245))return
  const scale=near?.532:gpsScale
  b.save()
  b.lineJoin='round';b.lineCap='round'
  function stroke(points,w,c){
   b.strokeStyle=c;b.lineWidth=w;b.beginPath()
   for(let [u,v] of points)b.lineTo(u,v)
   b.stroke()
  }
  stroke(main,max(14,2.3/scale),'#f4dbb6')
  if(scale>.124){
   stroke(cartWay,4.8,'#e9dfc7')
   for(const h of fairways){
    let [u,v]=h.green
    if(near&&hypot(x-u,z-v)>207)continue
    b.save();b.translate(u,v);b.scale(1/scale,-1/scale)
    b.fillStyle='#17351f';b.beginPath();b.arc(0,0,8,0,tau);b.fill()
    b.fillStyle='#efffc9';b.font='bold 10px Arial';b.textAlign='center';b.fillText(h.id,0,3.4)
    b.restore()
   }
  }
  b.restore()
 }
 function surface(X,Z){
  return X>=-3148&&X<-2422&&Z>=1015&&Z<=1047||X>=-2990&&X<=-2652&&Z>1064&&Z<1085||
   X>=-1841&&X<=-1721&&Z>=628&&Z<=816||X>=-1816&&X<=-1710&&Z>=863&&Z<=915||
   X>=-1696&&X<=-1555&&Z>=818&&Z<=852
 }
 // Decode once on first visit. Independent wheel pivots preserve axle
 // motion including different spin at each of the four contact patches.
 let cartParts
 function cart(occupied=false,parked=false){
  if(!cartParts)cartParts=linksMesh.map(([n,s])=>{
   let d=new DataView(Uint8Array.from(atob(s),v=>v.charCodeAt(0)).buffer)
   const u=k=>d.getUint16(k,true),p=k=>d.getInt16(k,true)*.0001
   const verts=Array.from({length:n},(_,i)=>[p(i*6),p(i*6+2),p(i*6+4)]),faces=[]
   for(let j=n*6;j<d.byteLength;j+=9)faces.push([u(j),u(j+2),u(j+4),d.getUint16(j+6)*256+d.getUint8(j+8)])
   return {verts,faces,points:verts.map(v=>v.slice())}
  })
  const emit=({points,faces})=>{for(const f of faces)tri(points[f[0]],points[f[1]],points[f[2]],f[3])}
  emit(cartParts[0]);emit(cartParts[1])
  for(let j=0;j<4;j++){
   const side=j%2?1:-1,p=cartParts[2+j%2],angle=j>1||parked?0:steering
   const t=parked?0:wheelRoll[j],A=sin(angle),B=cos(angle),S=sin(t),C=cos(t)
   for(let i=0;i<p.points.length;i++){
    const a=p.points[i],[u,y,v]=p.verts[i],q=y*S+v*C
    a[0]=(j>1?.49:.45)*side+B*u+A*q
    a[1]=.23+y*C-v*S
    a[2]=(j>1?-.83:.82)+B*q-A*u
   }
   emit(p)
  }
  if(parked)return
  for(let u of occupied?[-.27,.27]:[-.27]){
   const top=u<0?0xf5eddb:0x295785,skin=0xbd835a
   oval(u,1.055,-.22,.198,.302,.14,top,10,5)
   oval(u,1.433,-.20,.113,.143,.119,skin,10,6)
   oval(u,1.511,-.23,.122,.091,.126,0x34231f,10,4)
   oval(u,1.557,-.172,.141,.037,.205,indigo,10,3)
   for(let j of [-1,1]){
    const elbow=[u+.209*j,1.001,-.033]
    rod([u+.149*j,1.205,-.195],elbow,.075,.052,top)
    rod(elbow,[u+j*.163,u<0?1.046:.857,u<0?.264:.055],.053,.039,skin)
    rod([u+j*.097,.844,-.205],[u+j*.138,.696,.175],.106,.081,indigo)
    rod([u+j*.138,.696,.175],[u+j*.147,.325,.243],.073,.053,indigo)
   }
  }
 }
 function motion(){
  if(endless||z<265||z>1435)return
  if(z<1175)for(let h of fairways){
   const [u,v]=h.green
   if(hypot(x-u,z-v)>322)continue
   for(let k=0;k<6;k++){
    function knot(i,f){
     const t=i/6,w=sin(5.7*clock+h.id-i*.875)*t
     return [u-.97*t,2.872-.71*f*(1-t)-.14*t+.05*w,v+.27*w+.16*t]
    }
    quad(knot(k,0),knot(k+1,0),knot(k+1,1),knot(k,1),h.id%3?coral:amber)
   }
  }
  if(abs(x+1750)<66&&abs(z-842)<62&&E.size()<1670000){
   orient(-1743,842,-.1,()=>cart(false,true))
  }
  if(abs(x-startX)<284&&abs(z-straight)<133){
   const phase=race?.c.meridian?race.time:99
   for(let i=0;i<5;i++){
    const light=phase<0&&phase>=(i-5)*.8?0xff1904:phase>=0&&phase<2?0x31ff7f:0x30242c
    side(startX-1.10,5.82,straight+(i-2)*.77,.554,.57,light,light===0x30242c?0:solid)
   }
  }
  if(abs(z-1147)>143||x< -3175||x> -2220)return
  for(let j=0;j<17;j++)for(let i=0;i<(low?5:12);i++){
   const a=(j<12?-3035+j*30:-2510+(j-12)*30)-13+(.5+i)*(low?5.3:2.21)
   const r=((i*7+j*3)%16)/16,v=1142+r*17,h=3.37+r*7.6
   if(hypot(a-x,v-z)>112)continue
   const col=[0xe4e3db,0xc81d31,0x156791,0xf1b546,0x255348][(i+j)%5],t=4.11*clock+i*1.42-j
   oval(a,h+.333,v,.231,.376,.186,col,5,3)
   oval(a,h+.78,v,.143,.165,.136,i%3?0xca9874:0x9a6849,5,3)
   for(let s of [-1,1])line([a+.217*s,h+.53,v],[a+s*(.57+.19*sin(t)),h+.716+.441*cos(t+s*.34),v-.19],.061,col)
  }
 }
 const config={layout:0,rolling:false,laps:1,count:12,guide:true},qualifying=new Map()
 const keyFor=c=>'sundrive.pir.'+c.name+'.'+(Dispatch.state.edition||Dispatch.state.car)
 function readBest(key){
  try{return max(0,+localStorage.getItem(key)||0)}catch{return 0}
 }
 function record(key,value){
  if(value<=0||value>=(readBest(key)||Infinity))return false
  try{localStorage.setItem(key,value);return true}catch{return false}
 }
 function label(){
  const c=layouts[config.layout],k=keyFor(c),best=readBest(k+'.lap'),q=qualifying.get(k)
  const pos=q?position(c,q):config.count
  $('pirLap').textContent=(c.lap.total/1609.344).toFixed(2)+' mi • '+(c.lap.total/1000).toFixed(2)+' km'+(best?' • Best '+formatRace(best):'')+(q?' • Qualifying '+formatRace(q):'')
  $('pirLaunch').textContent='Start race  ·  P'+pos+' / '+config.count
 }
 function bind(){
  choice('pirLaps',0,i=>{config.laps=[1,3,5][i]},true)
  choice('pirGrid',1,i=>{config.count=[4,12,24][i];label()},true)
  choice('pirCourse',0,i=>{config.layout=i;label()},true)
  choice('pirStart',0,i=>{config.rolling=!!i},true)
  choice('pirLine',0,i=>{config.guide=!i},true)
  const entries={pirClub:'club',pirPractice:'practice',pirCart:'cart',pirQualify:'qualify',pirTime:'trial',pirLaunch:'race'}
  for(let [id,mode] of Object.entries(entries))$(id).onclick=()=>launch(mode)
 }
 // Sample local curvature every six metres. A backward braking pass and a
 // forward acceleration pass give AI and the changing driver line a common
 // target speed even when the main straight ends just over a crest.
 function limits(c){
  if(c.curve)return c.curve
  const a=c.lap,n=ceil(a.total/6),interval=a.total/n
  const v=new Float32Array(n),lane=new Float32Array(n)
  for(let k=0;k<n;k++){
   const d=k*interval,h=sample(a,d+17)[2]-sample(a,d-17)[2]
   const bend=Math.atan2(sin(h),cos(h))/34
   v[k]=min(82,sqrt(10.2/(abs(bend)+.00057)))
   lane[k]=clamp(500*bend,-4.6,4.6)
  }
  for(let k=2*n-1;k>=0;k--){
   const i=k%n
   v[i]=min(v[i],sqrt(v[(i+1)%n]**2+2*8.1*interval))
  }
  c.pole=0
  let vel=39
  for(let k=0;k<2*n;k++){
   // Keep the post-corner limit as a maximum. Model acceleration
   // separately so a faster player can keep building speed.
   vel=min(v[k%n],sqrt(vel*vel+2*min(7.7,273/vel)*interval))
   if(k>=n)c.pole+=interval/max(1,vel)
  }
  return c.curve={v,lane,n,interval}
 }
 const skill=(i,n)=>.986-.198*i/max(n-2,1)
 const wetFactor=()=>1-.19*clamp(surfaceFilm,0,1)
 function position(c,q){
  limits(c)
  let k=0
  while(k<config.count-1&&q>c.pole/skill(k,config.count)/wetFactor())k++
  return k+1
 }
 const teamPaint=[0xd13b27,0x2355af,0x00a89a,0xf5a91d,0xefeddd,0x53255e,0xc4d741,0x202846,0xb5c4cd,0x4a9b4e]
 function launch(kind){
  const D=Dispatch
  if(D.busy||D.onIsland)return flash('Finish current trips and return to Pacifica')
  if(kind==='club'||kind==='cart'){
   if(kind==='cart'&&!D.choose(19))return flash('Buy the Links Cart in Fleet or use Free Drive')
   closeRace();clearNav();return reset(...hub,PI)
  }
  if(kind!=='practice'&&Transit.level(D.state)<10)return flash('Scored events unlock at level 10')
  closeRace();clearNav()
  const c=layouts[config.layout],lap=c.lap,key=keyFor(c),q=qualifying.get(key)
  const racing=kind==='race',place=racing?(q?position(c,q):config.count):1
  const laps=kind==='qualify'?1:config.laps,total=laps*lap.total
  const n=ceil(lap.total/84)*3
  const r={...lap,c,mode:+!racing,kind,key,total,path:lap.path,lengthM:lap.total,curve:limits(c),
   perLap:n,laps,place,gate:0,bots:[],time:-4,rolling:racing&&config.rolling,start:0,lapStart:0,
   gates:Array.from({length:laps*n},(_,i)=>(i+1)*lap.total/n),progress:0,pit:0,pitDone:false,wear:0,temp:32,
   previous:0,split:0,lapTimes:[],sectorTimes:[],best:0,record:false,started:false,fuel:1}
  for(let i=0;i<(racing?config.count:1);i++){
   const lane=i%2?-2.9:2.9,d=racing?-12-6*i:-65
   const [u,v,a]=sample(r,d,racing?lane:0)
   if(i===place-1){reset(u,v,a);r.progress=d;r.start=d;continue}
   const rank=r.bots.length
   r.bots.push({rival:rank+1,rivalPaint:teamPaint[rank%teamPaint.length],color:rank%8,x:u,z:v,a,lane,base:lane,d,v:0,
    limit:skill(rank,config.count),rolls:[0,0,0,0],turn:0,ox:0,oz:0,oa:0,vx:0,vz:0,spin:0,stun:0})
  }
  race=r;r.traffic=traffic;traffic=false;localTraffic=[];noticeEnd=0
  $('quitRace').hidden=false;$('traffic').disabled=true
  $('traffic').setAttribute('aria-pressed','false');$('raceTraffic').hidden=false
  if(kind==='practice')r.time=-1
  return r
 }

 function index(curve,d){return (floor(d/curve.interval)%curve.n+curve.n)%curve.n}
 function pilot(r,b,dt,grip){
  if(b.stun||abs(b.ox)+abs(b.oz)+abs(b.vx)+abs(b.vz)+abs(b.spin)+abs(b.oa)>.0001)recoverTraffic(b,dt)
  if(b.stun>0||b.done)return
  const {curve}=r,i=index(curve,b.d+6),oldX=b.x,oldZ=b.z,oldA=b.a
  let target=curve.v[i]*b.limit*grip
  const bend=curve.lane[index(curve,b.d+28)]
  const offset=b.base+bend*.42
  // Stagger the field into two flowing lines. Keep space on either
  // side and brake behind a slower car, including after side contact.
  function follow(d,lane,v){
   const gap=d-b.d
   if(gap>0&&gap<52&&abs(lane-b.lane)<2.62)
    target=min(target,v+clamp((gap-6.55-b.v*.17)*.95,-11,26))
  }
  for(let o of r.bots)if(!o.done&&o!==b)follow(o.d,o.lane,o.v)
  if(abs(x-oldX)+abs(z-oldZ)<70){
   const dx=x-oldX,dz=z-oldZ
   follow(b.d+dx*sin(oldA)+dz*cos(oldA),b.lane+dx*cos(oldA)-dz*sin(oldA),speed*cos(yaw-oldA))
  }
  b.braking=target+1<b.v
  b.v=max(0,b.v+clamp(target-b.v,-11.2*dt,dt*min(7.8,265/max(1,b.v))*b.limit*grip))
  b.d+=dt*b.v
  b.lane+=clamp(offset-b.lane,-2.9*dt,2.9*dt)*min(1,b.v*.12)
  ;[b.x,b.z,b.a]=sample(r,b.d,b.lane)
  rollTraffic(b,oldX,oldZ,oldA,dt)
  if(b.d>=r.total){b.done=true;b.v=0}
 }
 function service(r,dt){
  const delta=abs(speed)*dt
  // A race has its own tank, so an event in free drive never edits
  // a player's persistent fuel account or consumes their stored tires.
  const draw=(.74+abs(longAcc)*.061+speed*speed*.000122)*delta
  r.fuel=max(0,r.fuel-draw/39400)
  if(!r.fuel)speed=clamp(speed,-5,8)
  const add=delta*(.73+drift*.9+abs(omega*speed)*.064)/53700
  if(typeof tireState!=='undefined'){
   let t=0,w=0
   for(let p of tireState){
    p.wear=min(1,p.wear+add)
    w+=p.wear;t+=p.temp
   }
   r.wear=w*.25;r.temp=t*.25
  }else{
   r.wear=min(1,r.wear+add)
   r.temp+=(clamp(27+abs(speed)*.86+abs(omega*speed)*6+drift*47,26,134)-r.temp)*dt*.114
  }
  r.pitZone=x>=-2990&&x<=-2652&&z>=1075&&z<=1091
  if(!r.pitZone||abs(speed)>.55){r.pit=0;r.pitDone=false;return}
  if(!r.pitDone&&(r.pit+=dt)>=3){
   repair()
   if(typeof freshTires!=='undefined')freshTires()
   r.fuel=1;r.wear=0;r.temp=32;r.pitDone=true;pressure=1;boostLock=false
  }
 }
 function advance(r,dt){
  const prev=r.time
  r.time+=dt
  if(r.rolling&&prev<0&&r.time>-1){
   // Pace the grid through the final second before releasing controls.
   const roll=min(r.time,0)-max(prev,-1)
   speed=10;r.progress+=10*roll;x+=10*roll
   for(const b of r.bots){
    const u=b.x
    b.v=10;b.x+=10*roll;b.d+=10*roll;rollTraffic(b,u,b.z,b.a,roll)
   }
  }
  if(r.time<0)return
  const grip=wetFactor()
  for(const b of r.bots)pilot(r,b,dt,grip)
  service(r,dt)
  if(!r.started){
   if(x<startX||x>startX+3||abs(z-straight)>10||sin(yaw)<.3){
    r.progress=clamp(x-startX,r.start,0)
    if(!r.mode)r.place=1+r.bots.filter(b=>b.d>r.progress).length
    return
   }
   r.started=true;r.previous=r.lapStart=r.time;r.progress=0
  }
  const gate=r.gates[r.gate],[u,v,a]=sample(r,gate)
  const along=(x-u)*sin(a)+(z-v)*cos(a),side=abs((x-u)*cos(a)-(z-v)*sin(a))
  const pitEntry=v===straight&&u>=-3265&&u<=-2300&&z>=1073&&z<1107
  r.progress=clamp(gate+along,r.gates[r.gate-1]||0,gate)
  if(!r.mode)r.place=1+r.bots.filter(b=>b.d>r.progress).length
  if(along<0||along>5||side>10.5&&!pitEntry||cos(yaw-a)<.06)return
  r.gate++
  const third=r.perLap/3
  if(r.gate%third!==0)return
  const n=(r.gate/third-1)%3
  r.split=r.time-r.previous;r.previous=r.time
  r.sectorTimes[n]=r.split
  r.splitBest=record(r.key+'.s'+n,r.split)
  if(n!==2)return
  const lap=r.time-r.lapStart
  r.lapStart=r.time;r.lapTimes.push(lap)
  r.best=r.best?min(lap,r.best):lap
  r.record=record(r.key+'.lap',lap)||r.record
  if(r.kind==='practice'){
   r.gate=0;r.progress=0
  }else if(r.gate===r.gates.length){
   r.finished=true
   if(!r.mode)r.place=1+r.bots.filter(b=>b.done).length
  }
 }
 function objects(r){
  const cars=r.bots.filter(b=>!b.done&&hypot(x-b.x,z-b.z)<(low?275:455))
  cars.sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))
  for(let b of cars){
   if(E.size()>=1715000)break
   const dist=hypot(b.x-x,b.z-z)
   showTraffic(b,dist<(low?16:32)?0:16,false)
   E.beam(b.x,b.z,sin(b.a),cos(b.a),1,+!!b.braking,+(climate>=2),2.25)
  }
  if(!config.guide)return
  const grip=wetFactor()
  for(let d=ceil((r.progress+4)/8)*8;d<r.progress+126;d+=8){
   const i=index(r.curve,d),v=r.curve.v[i]*grip
   const h=sample(r,d,r.curve.lane[i]*.82)
   const col=speed>v+3?0xfb391c:speed>v-4?0xffae26:0x35d5b8
   orient(...h,()=>{
    for(let s of [-1,1])quad([0,.094,1.4],[s*.99,.094,-.17],[s*.99,.094,-.8],[0,.094,.77],col,solid|256)
   })
  }
 }
 function display(r){
  const elapsed=formatRace(max(0,r.time-r.lapStart))
  const lap=1+r.lapTimes.length,text=r.kind==='practice'?'Practice':r.kind==='trial'?'Time trial':r.kind==='qualify'?'Qualify':'P'+r.place+'/'+(r.bots.length+1)
  let title=text+' · Lap '+lap+(r.kind==='practice'?'':'/'+r.laps)+' · '+elapsed
  let info='Tires '+round((1-r.wear)*100)+'%  '+round(r.temp)+'°C · '+(models[vehicle].ev?'Charge ':'Fuel ')+ceil(r.fuel*100)+'%'
  if(r.time<0)title=(r.rolling?'Rolling start':'Lights out')+' in '+ceil(-r.time)
  else if(!r.started)title='Cross the start line'
  else if(r.pitZone)title=r.pitDone?'Service complete':r.pit?'Pit stop · '+max(0,3-r.pit).toFixed(1)+' s':'Stop to service'
  else if(r.split>0&&r.time-r.previous<4){
   const completed=floor(r.gate/(r.perLap/3))%3
   title=(completed?'Sector '+completed+' · '+formatRace(r.split):'Lap '+(lap-1)+' · '+formatRace(r.lapTimes.at(-1)))+(r.splitBest?' • PB':'')
  }else{
   const p=sample(r,r.gates[r.gate])
   if(dist([x,z],p)>49||cos(yaw-p[2])<-.3){
    const a=Math.atan2(p[0]-x,p[1]-z)-yaw
    title='Rejoin '+['↑','↗','→','↘','↓','↙','←','↖'][(round(a*4/PI)%8+8)%8]+' '+round(dist([x,z],p))+' m'
   }else if(r.fuel<.2)info+=' • Pit soon'
  }
  return [title,info]
 }
 function results(r){
  let msg
  if(r.kind==='qualify'){
   qualifying.set(r.key,r.best)
   msg='Qualified P'+position(r.c,r.best)+' · '+formatRace(r.best)
  }else{
   const score=r.mode?r.lapTimes.reduce((a,b)=>a+b,0):r.time
   record(r.key+'.'+r.kind+'.'+r.laps+'.'+(r.rolling?'rolling':'standing'),score)
   msg=(r.mode?'Time trial':'P'+r.place)+' · '+formatRace(score)
  }
  eventNote(msg+(r.record?' · Lap PB':''))
  label()
 }
 return {build,bounds,surface,layouts,main,pit,cartWay,fairways,hazards,yards,trace,sample,scenic,lane,courier,parking,pitService,
  config,launch,advance,objects,display,results,map,overlay,bind,label,cart,motion,holePlate}
})()


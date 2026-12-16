// Pacifica Island. Each district spans 3 km square, split by the bay.
const SLOTS=20,STRIDE=6600,horizon=Array(SLOTS).fill(null),changedPatches=new Set(),avenues=[],districtRoads=[]
let endless=0
function islandDistrict(x,z){
 if(airfieldLot(x,z))return 'Pacific Airfield'
 if(z>3509)return z>6060?'Cape Aurora':x< -720?'Copper Ridge':x>680?'Eagle Coast':z>4720?'Timberline':'Fox Hollow'
 if(z>=509&&z<1027&&x>=672)return 'Crown Estates'
 if(z>768&&z<936&&x< -840&&x> -1176)return 'Fairway Club'
 if(z>=509)return x<0?'Westhaven':'Coral Springs'
 return z< -2390?'South Beach':abs(x)>1120?'Ocean Drive':z< -1490?'Lumen City':x<0?'Arts District':'Pacific Square'
}
function islandRoads(){
 const block=(name,half,a,b)=>avenues.push(highway(name,half,[a,b]))
 for(let i=-8;i<=8;i++){
  let x=168*i
  block(i===0?'Avenue of Light':abs(i)===8?'Ocean Drive':'Pacific '+(i+9),i%4?7.2:9.3,[x,-2772],[x,abs(x)<=504?-588:84])
 }
 for(let j=1;j<=13;j++){
  let z=-588-j*168
  block(j===13?'Sunset Boulevard':'South '+j,j%4?7.2:9.3,[-1344,z],[1344,z])
 }
 for(let s of [-1,1]){
  for(let z=-588;z<=84;z+=168)block('Pier Street',7.2,[s*504,z],[s*1344,z])
  for(let z of [600,768,936])block('Ocean View',6.1,[s*336,z],[s*1344,z])
  for(let x=504;x<=1344;x+=168)block('Coral Way',6.1,[s*x,600],[s*x,936])
 }
 for(let p of avenues)p.grid=p.pieces[0].A?2:1
 function country(name,w,points,c=true){districtRoads.push(highway(name,w,points,c))}
 country('Route 9',9.8,[[0,3450],[0,4170],[0,4570]],false)
 country('Summit Express',9.8,[[0,4570],[109,4820],[220,5020],[171,5220],[0,5410],[-130,5600],[-101,5820],[0,6110],[0,6310]])
 country('Cape Loop',7.4,[[0,4170],[333,3900],[717,3730],[1020,3790],[1250,4080],[1100,4380],[1190,4640],[1330,4970],[1210,5210],[1280,5570],[1120,5970],[815,6150],[520,6100],[274,6250],[0,6310],[-380,6200],[-710,6270],[-1100,6180],[-1330,5800],[-1180,5420],[-1270,5130],[-1330,4780],[-1050,4490],[-1200,4020],[-890,3790],[-473,3820],[-192,4160],[0,4170]])
 country('Copper Trail',5.5,[[-1180,5420],[-921,5220],[-634,5290],[-390,5140],[-422,4850],[-623,4740],[-690,4470],[-485,4350],[-242,4540],[0,4570]])
 country('Timberline',6.5,[[-710,6270],[-870,5950],[-634,5720],[-634,5290],[-397,5320],[0,5410],[325,5410],[647,5250],[901,5410],[1070,5340],[1210,5210]])
 for(let x of [-1176,-840,-504,-168,168,504,840,1176]){
  highway('Beach access',4.45,[[x,-2772],[x,-2822],[x,-2830],[x,-2838],[x,-2849]])
 }
 highway('Terminal Drive',5.7,[[717,3730],[717,3900]])
 country('Wind River',5.7,[[1100,4380],[823,4480],[735,4730],[498,4780],[220,5020]])
}
function islandBase(){
 for(let strip of [[-2822,178],[509,1027],[3627,6509]]){
  let [a,b]=strip
  for(let x=-1450;x<1500;x+=100)for(let z=a;z<b;z+=100){
   let d=min(100,b-z)
   if(z>=-598&&z<178&&abs(x)<455||z>=509&&z<1027&&abs(x)<255)continue
   group(x,0,z+d/2,82,2550,()=>{
    let n=z>=3627?10:1
    for(let j=0;j<n;j++)groundPatch(x,z+(j+.5)*d/n,100.01,d/n+.01,-.112,z<178?0x94a878:0x9eaf72,fieldTex|256,6,.237)
   })
  }
 }
 for(let s of [-1,1]){
  for(let [a,b] of [[-2822,178],[509,6509]])for(let z=a;z<b;z+=200){
   let l=min(200,b-z);coastWall(s,z,z+l)
  }
  seawall(s*1007,178,986,.73)
  if(s<0)seawall(-921.5,509,1157,.73)
  else {seawall(376.3,509,66.6,.73);seawall(965.2,509,1069.6,.73)}
 }
 for(let z of [6509])for(let x=-1425;x<1500;x+=150)seawall(x,z,150,.73)
}
const airfieldLot=(x,z)=>x>1244&&abs(z-4080)<16||z>3835&&z<4007&&x>417&&x<1056
const onTarmac=(x,z)=>abs(z-3964)<12&&x>430&&x<1030||abs(z-3908)<41&&abs(x-716)<146||abs(z-3948)<11&&abs(abs(x-716)-130)<8
const poiPaved=(x,z)=>onTarmac(x,z)||abs(x-87)<55&&abs(z-6110)<49||endless===1&&abs(x)<134
function islandLife(){
 beachFront();airfield()
 promenade()
 tunnel(0,3684,0,320,10.8)
 guide(0,3602,0,'Fox Hollow','↑  Tunnel    •    320 m','09')
 guide(0,4090,0,'Cape Loop','←  Ridge      Coast  →','16')
 guide(0,-2475,PI,'South Beach','←  Ocean Drive  →','03')
 for(let [x,z,r,h] of [[-725,4970,215,160],[-375,5780,155,100],[695,5720,260,195],[567,4260,185,110],[944,4950,192,89],[-871,4190,120,91],[-180,3840,78,78],[407,5830,114,99]])ridge(x,z,r,h)
 const R=randomStream(8172)
 for(let road of districtRoads)for(let i=6;i<road.dist-8;i+=10){
  let [X,Z]=roadSample(road,i)
  for(let s of [-1,1]){
   let [a,b,t]=roadSample(road,i,(road.half+2)*s)
   if(airfieldLot(a,b))continue
   if(!interiorZone(X,Z)&&closestRoad(a,b).d>road.half+.5){
    meadow.push([a,b,t,.72+R()])
    if(i%40===6)group(a,.5,b,2,315,()=>{
     box(a,-.18,b,.16,1.28,.16,0xdcdac6);box(a,.793,b,.166,.236,.166,metal);box(a,.85,b,.17,.091,.17,s>0?0xfea126:W,solid)
    })
   }
   let [x,z]=roadSample(road,i,(road.half+6+32*R())*s)
   if(airfieldLot(x,z)||closestRoad(x,z).d<14||abs(x)<48&&z<4050||poiPaved(x,z)||abs(x)<168&&z>6040)continue
   if(R()<.81)tree(x,z,8+R()*16,R()<.78?5:floor(R()*4))
   if(R()<.35)boulders.push([x-1,z+1,t,.61+R()*2])
  }
 }
 for(let i=0;i<1370;i++){
  let x=2950*R()-1475,z=3654+2820*R()
  if(airfieldLot(x,z)||closestRoad(x,z).d<36||abs(x)<175&&z>5960||abs(x)<48&&z<4050)continue
  tree(x,z,9+16*R(),5)
 }
 for(let [x,z] of [[-970,5560],[472,5130],[878,4080]])barn(x,z)
 group(87,0,6110,78,1750,()=>{
  for(let i=0;i<12;i++)rect(73,6066+i*8,141,8.01,-.037,W,asphalt|road,14,1)
  for(let i=0;i<14;i++)rect(46+i*4,6148,.11,7,.01,0xfaefc3,256)
 })
 // Cape Aurora's striped lighthouse, gallery and lantern.
 group(113,20,6110,60,2900,()=>{
  for(let i=0;i<6;i++)rod([113,i*7-.4,6110],[113,i*7+7,6110],7-i*.65,6.35-i*.65,i%2?0xefdfb8:0xbc3e2c,32)
  for(let i=0;i<24;i++){
   let a=i*tau/24,x=113+5*cos(a),z=6110+5*sin(a)
   rod([x,42,z],[x,43.1,z],.062,.062,metal)
   line([x,43.1,z],[113+5*cos(a+tau/24),43.1,6110+5*sin(a+tau/24)],.069,metal)
  }
  shell([[41.5,3,3,113,6110],[42,5.2,5.2,113,6110],[42.3,5.2,5.2,113,6110],[42.35,2.7,2.7,113,6110]],metal,32)
  rod([113,42.3,6110],[113,46,6110],2.7,2.7,0xffe0a1,24,solid)
  rod([113,46,6110],[113,49,6110],3.8,.11,0xac352c,24)
 });wall(113,6110,13.8,13.8)
}
const towers=[],bungalows=[],cityProps=[]
// Keep small furniture in a handful of instanced meshes. The raised plinths
// meet either the original 16 cm sidewalks or the wider 6 cm paving.
function publicSpaceKit(){
 const iron=0x28323a,alloy=0xa4aeb0,wood=0xad6840
 function slab(w,d){
  box(0,-.127,0,w,.298,d,0x98928b,stone)
  rect(0,0,w-.035,d-.035,.174,0xc9c0b1,paving|256,w*.7,d*.7)
 }
 const cycle=prototypeMesh(()=>{
  slab(2.47,1.05)
  for(let z of [-.33,.33]){
   // Bent stainless locking hoops with bolted feet.
   for(let s of [-1,1]){
    let x=s*.44
    box(x,.17,z,.163,.043,.135,iron)
    rod([x,.19,z],[x,.93,z],.032,.032,alloy)
    for(let j=0;j<4;j++){
     let point=t=>[s*(.3+.14*cos(t)),.93+.14*sin(t),z]
     rod(point(j*PI/8),point((j+1)*PI/8),.032,.032,alloy)
    }
   }
   rod([-.3,1.07,z],[.3,1.07,z],.032,.032,alloy)
  }
  // A road bicycle with rounded rubber tires, thin rims and laced spokes.
  for(let x of [-.547,.547]){
   let point=(a,r,z)=>[x+r*cos(a),.518+r*sin(a),z]
   for(let j=0;j<24;j++){
    let a=j*tau/24,b=(j+1)*tau/24
    let profile=(u,v)=>point(u,.319+.026*cos(v),.023*sin(v))
    for(let k=0;k<6;k++){
     let c=k*tau/6,d=(k+1)*tau/6
     quad(profile(a,c),profile(a,d),profile(b,d),profile(b,c),k===2||k===3?alloy:0x211f20)
    }
    if(j%2===0)line([x,.518,j%4?.049:-.049],point(a,.3,0),.006,alloy)
   }
   rod([x,.518,-.067],[x,.518,.067],.049,.049,iron,8)
  }
  let crank=[-.1,.465,0],seat=[-.246,.968,0],stem=[.421,.913,0],fork=[.471,.752,0]
  for(let [a,b] of [[seat,crank],[seat,stem],[stem,fork],[fork,crank]])rod(a,b,.029,.024,0xe87826,7)
  for(let s of [-1,1]){
   rod([-.547,.518,.051*s],seat,.016,.015,iron)
   rod([-.547,.518,.051*s],crank,.016,.016,iron)
   rod([.547,.518,.051*s],fork,.017,.026,iron)
   line([-.547,.518+.046*s,.061],[-.1,.465+.105*s,.061],.007,iron)
   rod(crank,[-.1+s*.15,.465,s*.09],.022,.014,alloy)
   box(-.1+s*.15,.45,s*.143,.077,.03,.095,iron)
  }
  rod([-.1,.465,.045],[-.1,.465,.075],.105,.105,iron,13)
  rod(seat,[-.28,1.096,0],.019,.019,alloy)
  oval(-.268,1.095,0,.124,.041,.079,0x58301e,9,4)
  rod(stem,[.44,1.156,0],.021,.021,alloy)
  rod([.44,1.15,-.219],[.44,1.15,.219],.023,.023,iron)
  box(-.346,1.033,0,.04,.057,.053,0xc52e20,solid)
 },.71,1.66,-116)
 const bench=prototypeMesh(()=>{
  slab(2.42,.886)
  for(let j=0;j<5;j++)box(0,.615,.185-j*.102,2.18,.061,.087,wood,cedar,2)
  for(let j=0;j<4;j++)box(0,.745+j*.108,-.295-.023*j,2.188,.093,.053,wood,cedar,2)
  for(let s of [-1,1]){
   let x=.874*s
   box(x,.18,-.03,.152,.086,.58,iron)
   box(x,.249,-.03,.114,.34,.14,iron)
   box(x,.556,-.03,.111,.061,.57,iron)
   rod([x,.565,-.239],[x,1.144,-.394],.04,.038,iron)
   rod([x,.605,.163],[x,.89,.163],.033,.036,iron)
   rod([x,.89,.163],[x,.89,-.315],.036,.036,iron)
  }
 },.67,1.56,-159)
 const bin=prototypeMesh(()=>{
  shell([[-.127,.25,.25],[.208,.28,.28],[.974,.316,.316],[1.02,.335,.335],[1.07,.328,.328],[1.085,.19,.19],[1,.18,.18],[1,0,0]],iron,14)
  for(let j=0;j<14;j++){
   let a=tau*j/14
   line([.28*cos(a),.22,.28*sin(a)],[.312*cos(a),.94,.312*sin(a)],.014,0x58636a)
  }
  shell([[.937,.319,.319],[.963,.319,.319]],0x5a947c,14)
 },.61,.94,-140)
 const terraces=[0x90342a,0x205a50].map((color,id)=>prototypeMesh(()=>{
  slab(2.95,1.82)
  // Pieced canvas umbrella with scalloped valance and underside ribs.
  let tip=[0,2.893,0]
  rod([0,.18,0],tip,.037,.026,iron,8)
  for(let j=0;j<12;j++){
   let a=j*tau/12,b=(j+1)*tau/12,c=(j%2?0xede2bf:color)
   let p=(t,h,r=1)=>[1.352*r*cos(t),h,.869*r*sin(t)]
   let u=p(a,2.315),v=p(b,2.315),l=p(a,2.718,.508),r=p(b,2.718,.508)
   tri(tip,l,r,c);quad(l,u,v,r,shadeColor(c,.934))
   quad(u,p(a,2.236),p(b,2.236),v,shadeColor(c,.762))
   tri(p(a,2.236),p((a+b)*.5,2.193,.966),p(b,2.236),shadeColor(c,.762))
   rod([0,1.97,0],p(a,2.539,.645),.012,.01,wood,4)
  }
  shell([[.185,.265,.265],[.241,.26,.26],[.304,.09,.09],[.889,.055,.055],[.904,.472,.472],[.954,.472,.472],[.954,0,0]],0xbc855b,14)
  for(let s of [-1,1]){
   let x=s*.746
   box(x,.612,0,.437,.056,.472,wood,cedar)
   for(let k of [-1,1]){
    let z=.197*k
    for(let b of [-1,1])rod([x-.213*b,.166,z],[x+.195*b,.62,z],.017,.017,iron,5)
    rod([x+s*.179,.62,z],[x+s*.275,1.104,z],.021,.021,iron,5)
   }
   for(let k=0;k<3;k++)box(x+s*(.237+.014*k),.886+.078*k,0,.042,.064,.448,color)
   shell([[.957,.043,.043,s*.255,.11],[1.093,.059,.059,s*.255,.11],[1.093,0,0,s*.255,.11]],0xe4dcc5,7)
  }
  if(id)box(.15,.958,-.174,.164,.018,.216,0x42403e)
 },1.4,2.35,-194))
 const flowers=[0xe69c43,0xdd575f].map((hue,i)=>prototypeMesh(()=>{
  let R=randomStream(817+i)
  box(0,-.16,0,2.84,.68,1.02,0x907966,stone,3)
  box(0,.493,0,2.93,.139,1.116,0xc5b7a0)
  rect(0,0,2.718,.922,.637,0x4d3828)
  for(let k=0;k<32;k++){
   let x=(R()-.5)*2.46,z=(R()-.5)*.678,y=.847+R()*.345
   for(let j=0;j<5;j++){
    let t=j*tau/5+k
    tri([x-.046,.62,z],[x+.046,.61,z],[x+.24*cos(t),.79+R()*.227,z+.24*sin(t)],j%2?0x86964b:0x526637)
   }
   line([x,.628,z],[x,y,z],.009,0x49603b)
   for(let j=0;j<6;j++){
    let t=j*tau/6
    tri([x,y,z],[x+.09*cos(t),y+.049,z+.09*sin(t)],[x+.09*cos(t+1),y+.039,z+.09*sin(t+1)],k%4?hue:0xffefce)
   }
  }
 },.6,1.83,-123))
 const arbor=prototypeMesh(()=>{
  box(0,-.158,0,6.44,.224,4.78,0xb99778,stone)
  rect(0,0,6.39,4.75,.07,0xd3beaa,paving|256,3,2)
  for(let s of [-1,1]){
   box(0,2.92,s*1.914,6.49,.31,.23,wood,cedar,4)
   for(let k of [-1,1]){
    let x=k*2.67,z=s*1.914
    box(x,.07,z,.22,2.92,.22,wood,cedar)
    box(x,.075,z,.42,.574,.42,0xa99883,stone)
    rod([x,2.264,z],[x-.824*k,3.08,z],.097,.091,wood,4)
    box(x,1.93,z-s*.145,.147,.228,.104,0xffd790,solid)
   }
  }
  for(let i=-7;i<=7;i++)box(i*.43,3.182,0,.159,.211,4.93,0x895a43,cedar)
 },1.65,4.65,-279)
 return {cycle,bench,bin,terraces,flowers,arbor}
}
function buildDistricts(){
 streetFittings()
 const signs=['WEST END','DINER','PIZZA','METRO','NO. 8','GRAND','BAGELS','RECORDS','GROCERY','COFFEE','DELI','HOTEL']
 const glow=[0xe5bf87,0xd7e4ec,0xf9ce94,0xd98460]
 for(let i=0;i<12;i++){
  let height=[22,36,66,42,94,54,28,75,112,18,46,31][i],id=glass[i%9],trim=[0x303646,0xdccdb6,0x9b7962,0x5b5b63][i%4],led=glow[i%4]
  let txt=label(signs[i],'#171629',['#ffac78','#ccd9d9','#ffe1a5','#f88d6e'][i%4],'bold',70)
  towers.push(prototypeMesh(()=>{
   commercialBase(i)
   highrise(0,0,34,30,height,id,trim)
   let y=height+4.6
   for(let s of [-1,1]){
    front(0,3.07,s*15.12,-s*10,1.27,W,txt|solid)
    side(s*17.14,3.07,0,s*10,1.27,W,txt|solid)
    box(0,4.45,s*15.5,34.7,.34,2.8,trim)
    box(s*17.32,4.44,0,1.16,.42,30.7,trim)
    for(let k of [-1,1])box(s*16.83,0,k*14.9,.68,y+.82,.73,trim)
    for(let j=-3;j<=3;j++)box(j*4.41,0,s*15.1,.22,4.44,.29,trim)
    front(0,4.53,s*16.94,21,.065,led,solid)
    if(i%3===0)for(let k=-1;k<=1;k++)box(s*17,5,k*8,.57,height,.5,trim)
    if(i%3===2)front(10,y-5,s*15.17,-s*11,2.1,W,txt|solid)
   }
   for(let k=12;k<height;k+=i%2?15:8)box(0,k,0,34.43,.45,30.4,trim)
   box(0,y,0,34.85,1,30.74,trim)
   if(i%4===1)box(0,y+.21,0,34.93,.099,30.8,0xb59372,solid)
   box(-5,y+1,2,13,3.5,14,trim,stone,3,1)
   for(let k=0;k<3;k++)box(8,y+1,6*k-7,5.5,1.68,4.43,0xb8b5ac,tiles,2,1)
   if(i%3===1){
    box(0,y+1,0,21,6.6,19,W,id,1,.33);box(0,y+7.6,0,22,.55,20,trim)
    rod([4,y+8,1],[4,y+21,1],.43,.086,metal,6);box(4,y+21,1,.34,.41,.34,0xff311e,solid)
   }
  },height*.5+5,height*.5+37,2100))
  towers[i].storeID=i
 }
 for(let i=0;i<6;i++){
  let h=i%2?6.3:3.75,roof=[0x9b5641,0x425369,0x5d5048][i%3],tint=[0xffedca,0xb2ccc7,0xffe4be,0xb0b5c2,0xf5d9c6,0xd3c5ad][i]
  bungalows.push(prototypeMesh(()=>{
   box(0,-.35,0,16,h+.35,12,tint,siding,2,2)
   box(4,0,6,7.1,3.18,3.6,0xdac9ad,stone)
   front(4,.06,7.85,5.96,2.6,0xf4efe0,rollup)
   rect(4,13,6.17,11,.018,0xc3b4a3,paving|256,2,4)
   for(let s of [-1,1]){
    if(i<2){
    quad([0,h+3,-7],[0,h+3,7],[s*9,h,7],[s*9,h,-7],roof,shingles,2,2)
    tri([-8,h,s*6],[0,h+3,s*6],[8,h,s*6],tint)
    }else if(s===1){
     if(i<4)hipped(0,0,17.5,13.6,h,2.62,roof)
     else{
      box(0,h,0,17.6,.39,13,0x4a4844)
      box(0,h+.39,0,17.84,.16,13.24,tint)
      box(0,h+.55,0,14,.39,10,0x807468)
     }
    }
    for(let y=1;y<h-1;y+=3)for(let a of [-5,0,5]){
     side(8.04*s,y,a*.75,2.35,1.68,W,glass[2]|suite|across,1/6,1/6)
     if(s<0||a<0||y>2)front(a,y,s*6.045,2.77,1.68,W,glass[i]|suite,1/6,1/6)
    }
   }
   front(-1.41,.12,6.1,1.55,2.58,0x76483e);box(-3.77,2.84,7,8,.25,3,roof)
   for(let a of [-7,-.41])box(a,.07,8,.31,2.81,.31,W)
   box(-4,.03,7,8,.18,3,0xc9b7a3)
   box(-4.55,h,1,1.26,3.4,1.52,0x875242,stone)
   box(-2.6,2.24,6.16,.25,.35,.21,bulb,solid)
   // Sixty-foot frontages share a foundation. The styles vary in gable windows,
   // shutters, covered stoops and material, even in adjacent lots.
   const trim=i%3===2?0x3d504f:i%3===1?0x384151:0x823521
   for(let s of [-1,1]){
    line([s*8.06,.067,5.762],[s*8.06,h-.29,5.762],.059,trim)
    line([s*8.06,h-.29,5.762],[s*8.76,h-.031,5.762],.052,trim)
    box(8.748*s,h-.112,0,.16,.19,13.762,trim)
    if(i%2){
     box(-4.985+s*1.67,.95,6.103,.51,1.74,.129,trim,vent)
     front(-4.985+s*1.67,1.81,6.181,.493,.081,0xc5b49c)
    }
    box(-4.96*s,.77,-6.115,2.96,.109,.44,trim)
   }
   if(i<2){
    box(0,h+.634,6.088,1.848,1.274,.143,trim)
    front(0,h+.74,6.182,1.56,1.046,W,glass[i]|suite,1/6,1/6)
    front(0,h+.694,6.211,.129,1.142,0xf3e0c5)
   }
   if(i===3||i===4){
    front(-5,.22,8.52,5.01,.117,trim)
    for(let j=0;j<9;j++)line([-7+.54*j,.286,8.351],[-7+.54*j,1.08,8.351],.034,trim)
    line([-7,1.086,8.351],[-2.68,1.086,8.351],.066,trim)
   }
   box(-1.41,.19,8.697,2.045,.084,.63,0xb49b86)
   rect(-1.41,13.71,1.513,10.65,.018,0xe1d0be,paving|256,.68,4.78)
  },5,23,1120))
 }
 cityProps.push(prototypeMesh(()=>{
  rod([0,0,0],[0,8,0],.184,.083,metal)
  rod([0,7,0],[1.72,8.1,0],.095,.08,metal)
  box(2,8,0,2.7,.18,.42,metal);box(2.52,7.88,0,1.59,.13,.36,bulb,solid)
  box(0,.03,0,.49,.49,.49,metal)
 },4,6,610))
 const cityPaving=prototypeMesh(()=>{
  rect(0,0,148.8,148.8,.065,0xb1aca4,paving|256,44,44)
  for(let s of [-1,1]){
   front(0,-.15,74.4*s,148.8,.22,0xe3dbca)
   side(74.4*s,-.15,0,148.8,.22,0xe3dbca)
   for(let i of [-1,1])for(let k of [-57,-33,33,57]){
    rect(71*i,k,2.63,2.65,.084,0x625541,256)
    rect(k,71*i,2.63,2.65,.084,0x625541,256)
   }
   for(let j of [-56,-34,34,56]){
    box(j,.07,67*s,4,.52,1.32,0x92877f)
    box(j,.59,67*s,3.77,.63,1.16,0x44683c)
   }
  }
 },.5,106,1120)
 const parkPath=prototypeMesh(()=>{
  for(let s of [-1,1]){
   rect(s*71,0,6.8,148.8,.065,0xcabda5,paving|256,2,42)
   rect(0,s*71,137,6.8,.065,0xcabda5,paving|256,42,2)
   rect(0,0,s===1?137:4,s===1?4:137,.012,0xe2c398,paving|256,s===1?36:1,s===1?1:36)
  }
 },1,106,930)
 const junction=prototypeMesh(()=>{
  rect(0,0,20,20,.079,W,road|asphalt,2.2,2.2)
  for(let s of [-1,1]){
   for(let a=-6;a<=6;a++){
    rect(a*1.27,s*11.8,.64,2.47,.085,0xfff5e3,striping|256)
    rect(s*11.8,a*1.27,2.47,.64,.085,0xfff5e3,striping|256)
   }
   rect(-4*s,14*s,7.86,.31,.087,W,striping|256)
   rect(14*s,4*s,.31,7.86,.087,W,striping|256)
  }
  for(let axis=0;axis<2;axis++)for(let dir of [-1,1])orient(0,0,axis*PI/2+(dir<0?PI:0),()=>{
   line([11,0,11],[11,6.81,11],.127,metal)
   line([11,6.56,11],[1.62,6.56,11],.099,metal)
   line([11,5.56,11],[7.17,6.56,11],.073,metal)
   box(3.25,4.78,11,.71,1.97,.42,0xd89827)
   front(3.25,4.82,10.76,.62,1.87,0x251d21)
   for(let l=0;l<3;l++){
    let y=5.19+.566*l
    for(let k=0;k<12;k++){
     let pt=t=>[3.25+.201*sin(t),y+.201*cos(t),10.75]
     tri([3.25,y,10.75],pt(k*tau/12),pt((k+1)*tau/12),[0x41ff90,0xffbd21,0xff3629][l],solid|262144|(l<<19)|(axis<<21))
    }
    rect(3.25,10.66,.48,.37,y+.214,metal)
   }
  })
 },3,21,-340)
 const alleys=prototypeMesh(serviceAlleys,1,106,750)
 const pier=prototypeMesh(pierDeck,0,78,1180)
 const quay=prototypeMesh(()=>{
  rect(0,0,102,153,.048,0xc6bcb2,paving|256,23,34)
  rect(0,0,9,153,.064,W,asphalt|road,1,17)
  rect(0,0,.15,153,.081,0xe9d4a0,256)
  for(let k of [-1,1]){
   rect(0,k*42,9,83,.067,W,asphalt|road,1,9)
   rect(k*5,0,.33,149,.09,0xe1d4c4,256)
   if(k<0)continue
   rect(k*81,0,24,168,.082,0xe1d6c6,paving|256,7,46)
   rect(k*81,0,4.5,168,.091,0xb48a64,cedar|256,1,24)
   for(let l of [-61,-38,38,61])box(k*86,.093,l,1.3,.51,4,0x877869)
  }
 },1,132,1100)
 const courtyard=prototypeMesh(()=>{
  rect(0,0,23,29,.075,0xa8b576,fieldTex|256,3,4)
  for(let s of [-1,1])box(s*9,.05,0,1.4,.95,24,W,hedging,6)
 },1,24,610)
 for(let n=0;n<3;n++){let first=E.size();displayFurniture(n);outlets.push([first,E.size()])}
 const curbs=curbKit()
 for(let i=-6;i<6;i++)for(let j=-7;j<2;j++)fitCurbs(curbs,i*84+42,j*84+42,true)
 const kit=suburbKit()
 const publicKit=publicSpaceKit(),streetR=randomStream(987501)
 const parkEntry=prototypeMesh(()=>rect(0,0,4.7,.93,.024,0xcabda5,paving|256,2,1),0,3,-291)
 const base=E.size(),R=randomStream(928)
 for(let i=-7;i<8;i++)for(let j=-12;j<=3;j++){
  let X=i*168,Z=-588+j*168
  if(abs(X)<=504&&j>=0)continue
  install(junction,X,Z,0)
  for(let s of [-1,1])for(let k of [-1,1])wallContact(X+s*11,Z+k*11,.24,.24)
 }
 const footR=randomStream(3341)
 for(let k=-19;k<=19;k++)for(let j=0;j<3;j++){
  let p=people[floor(footR()*340)]
  people.push({...p,X:k*66,Z:-2772,h:true,w:26,s:-1,phase:footR()*112,outer:true,pier:true,jog:j===1,rate:j===1?2.75:p.rate})
  if(j<2)people.push({...p,X:k*67+13,Z:j?-2909:-2882,h:true,phase:(p.phase+31*k+742)%112,outer:true,beach:true,jog:!j,rate:j?p.rate:2.93})
 }
 function walkStrip(X,Z,h,w){
  if(footR()>.57)return
  let p=people[floor(footR()*450)]
  people.push({...p,X,Z,h,w,phase:footR()*110,outer:true})
 }
 function install(item,x,z,t,k=1){
  if(item.storeID!==undefined)registerShop(x,z,t,k,item.storeID)
  place(item,x,z,t,k)
  if(E.size()>base+29000){E.bake(base);E.rewind(base)}
  E.instance(item.start,item.end,x,z,sin(t)*k,cos(t)*k)
 }
 // Keep hard edges aligned with the world axes for the contact solver.
 function fixture(item,x,z,t){
  let [w,d]=item===publicKit.cycle?[2.14,.77]:item===publicKit.bench?[2.14,.61]:
   item===publicKit.bin?[.59,.59]:publicKit.flowers.includes(item)?[2.88,1.08]:[2.04,.53]
  install(item,x,z,t)
  if(abs(sin(t))>.5)wallContact(x,z,d,w)
  else wallContact(x,z,w,d)
 }
 let {bench,cycle,bin,flowers,terraces}=publicKit
 // Edge strip outside each walking line. The west and east slots lie
 // between a tree and a lamp, clear of the existing carts and hydrants.
 for(let i=-6;i<6;i++)for(let j=-7;j<2;j++){
  let x=i*84+42,z=j*84+42,green=parks.some(([X,Z])=>X===x&&Z===z)
  for(let s of [-1,1]){
   let a=s>0?0:PI,b=s*PI/2,t=floor(streetR()*2)
   let which=(i*3+j+s+50)%5
   fixture(green?bench:[cycle,bin,bench,flowers[t],terraces[t]][which],x+31*s,z-20,b)
   let left=x+(streetR()<.5?-1:1)*8
   fixture(green?flowers[t]:[terraces[t],bench,flowers[t],cycle,bin][which],left,z+s*31,a)
   if(streetR()<.55)fixture(which%2?bin:bench,2*x-left,z+s*31,a)
  }
 }
 for(let ix=-8;ix<8;ix++)for(let iz=-13;iz<4;iz++){
  let x=ix*168+84,z=-504+iz*168
  if(abs(x)<504&&iz>=0)continue
  let green=R()<.085||ix===3&&iz===-13
  if(ix!==3||iz!==-13){install(green?parkPath:cityPaving,x,z,0);fitCurbs(curbs,x,z,false)}
  for(let s of [-1,1]){
   let east=x+84*s,north=z+84*s
   if(abs(east)>504||z< -588)walkStrip(east,z,false,20)
   if(abs(x)>504||north< -588)walkStrip(x,north,true,20)
  }
  for(let s of [-1,1]){
   for(let j of [-57,-33,33,57])tree(x+s*71,z+j,8+R()*4,iz<=-12||ix===0||ix===-1?4:floor(R()*4))
   for(let j of [-44,0,44]){install(cityProps[0],x+s*72,z+j,s>0?PI:0);recordLamp(x+s*69.5,z+j);wallContact(x+s*72,z+j,.35,.35)}
  }
  if(ix===3&&iz===-13)continue
  if(green){
   // Shift trees away from paths and seating without advancing the city seed.
   for(let i=0;i<20;i++){
    let u=R()*118-59,v=R()*118-59
    if(abs(u)<4)u+=u<0?-5:5
    if(abs(v)<4)v+=v<0?-5:5
    if(abs(u)<20&&abs(v)<14)v+=v<0?-18:18
    tree(x+u,z+v,7+R()*11,i%4)
   }
   for(let s of [-1,1]){
    let u=x+9*s,v=z+5*s,t=s>0?PI:0
    install(publicKit.arbor,u,v,t)
    install(parkEntry,u,z+2.34*s,0)
    for(let k of [-1,1]){
     fixture(bench,u+k*1.28,v+.93*s,t)
     fixture(flowers[k>0?0:1],u+k*5,v,t)
     wallContact(u+k*2.67,v+1.914,.33,.33)
     wallContact(u+k*2.67,v-1.914,.33,.33)
    }
    fixture(bin,u+4.21*s,v-1.823*s,t)
    fixture(cycle,x-8*s,v,t)
   }
   continue
  }
  for(let s of [-1,1]){
   let t=s>0?0:PI,n=floor(streetR()*2),a=streetR()<.5?1:-1
   // Two café tables share a canopy color. Keep the central walking
   // strip, alleys at ±22.5 and the planters at ±34 and ±56 open.
   if(streetR()<.59){
    for(let k of [-1,1])fixture(terraces[n],x+a*9+k*1.77,z+66*s,t)
    fixture(flowers[n],x+a*9,z+67.88*s,t)
   }else fixture(bench,x+a*9,z+66.1*s,t)
   fixture(streetR()<.52?cycle:bin,x-a*10,z+68*s,t)
   if(streetR()<.61)fixture(streetR()<.48?bench:flowers[1-n],x+s*67,z-11*a,s*PI/2)
  }
  passages.add(shopKey(x,z));install(alleys,x,z,0)
  for(let s of [-1,1]){tree(x+s*11,z,8.3,1);wall(x+s*11,z,2.46,23)}
  for(let i of [-1,0,1])for(let j of [-1,0,1]){
   if(!i&&!j)continue
   let n=floor(R()*12),k=.84+.168*R(),u=x+45*i,v=z+45*j,t=j<0?PI:j>0?0:i*PI/2
   if(iz===-13||abs(x)>1160)n=[0,3,6,9,11][floor(R()*5)]
   install(towers[n],u,v,t,k)
   wall(u,v,(j?34:30)*k,(j?30:34)*k)
   building(u,v,(j?34:30)*k,(j?30:34)*k,(towers[n].height*2-5)*k,glass[n%9])
  }
 }
 residences(install,kit,walkStrip)
 shoreline(install,pier,quay,courtyard)
 E.bake(base);E.rewind(base)
}

// The three freeways use a bounded ring of road meshes and shadow maps.
// Coordinates are local to a moving origin. The same mile looks the same
// after a U-turn, a trip to the island or a save and restore.
const trailOrigin=20907,sectionSize=432,period=sectionSize*SLOTS,trailNames=['Pacifica Island','Midtown','Palm Gardens','Highland Pass']
let trailOffset=0,previousSection=NaN,baseProps,islandTraffic
function initTrail(){
 baseProps=E.propCount();islandTraffic=movers
 for(let o of catalog)o.islandCount=o.transforms.length
}
function trailName(Z){return trailNames[endless]+' · '+(abs(Z-trailOrigin+trailOffset)/1000).toFixed(1)+' km'}
function trailX(Z){
 let d=Z-trailOrigin+trailOffset
 return endless===1?0:endless===2?19*sin(d*.005)+9*sin(d*.011):
  92*sin(d*.0034)+32*sin(.0069*d)+15*sin(.0101*d+.54*sin(.0021*d))
}
function trailNearest(X,Z){
 let t=Z,a,r
 for(let j=0;j<4;j++){
  a=(trailX(t+1)-trailX(t-1))*.5;r=sqrt(1+a*a)
  t+=((X-trailX(t))*a+Z-t)/(r*r)
 }
 let x=trailX(t)
 return {u:0,d:hypot(X-x,Z-t),s:{x,z:t,A:a/r,B:1/r,half:9.55,path:{name:trailNames[endless]}}}
}
function trailSection(k,slot){
 const first=trailBase+STRIDE*slot,base=trailOrigin+sectionSize*k-trailOffset
 const R=randomStream(Math.imul(k,18798183)+endless*941107),scenery=[],walls=[]
 const urban=endless===1,suburb=endless===2
 E.rewind(first)
 function add(item,x,z,a,h=1,w=0,d=0){
  scenery.push([item,x,z,a,h])
  if(w)walls.push({x,z,w:w*h*.5,d:d*h*.5,a})
 }
 function forestAt(x,z,h,type){
  add(specimens[type][floor(R()*3)],x,z,R()*tau,h,.055,.055)
 }
 // Swept ribbons share their endpoints, including the lane stripes.
 for(let i=0;i<sectionSize;i+=9){
  let Z=base+i,X=trailX(Z),Y=trailX(Z+9)
  function strip(a,b,y,c,m=256,u=1,v=1,start=0,end=9){
   function p(j,t){return [X+(Y-X)*t/9+j,y,Z+t]}
   quad(p(a,end),p(b,end),p(b,start),p(a,start),c,m,u,v)
  }
  strip(-310,310,-.18,urban?0x7a8081:0x98a86e,urban?paving|256:fieldTex|256,62,1)
  strip(-10.7,10.7,-.056,0xc3b9a6,paving|256,6,2)
  strip(-9.7,9.7,.014,W,road|asphalt,2.35,1)
  for(let s of [-1,1]){
   strip(.097*s,.241*s,.041,0xffb83b,striping|256)
   strip(8.72*s,8.9*s,.046,0xf7ecd7,striping|256)
   strip(4.26*s,4.42*s,.048,W,striping|256,1,1,0,3.67)
   if(urban){
    strip(9.72*s,89*s,.02,0xc3bbb2,paving|256,21,2)
    if(i%144<18){
     strip(s*9.69,s*115,.048,W,asphalt|road,11,1)
     strip(9.8*s,115*s,.056,0xffc643,256,1,1,i%144===0?8.8:0,i%144===0?9:.22)
    }
    strip(s*89,s*108,.021,W,asphalt|road,2,1)
    strip(s*98,s*98.3,.07,0xffbc45)
   }else if(suburb){
    strip(10.3*s,12.14*s,.001,0xe1d7c1,paving|256,1,2)
   }else{
    let x=X+s*11
    if(i%27===0){
     box(x,-.38,Z,.142,1.39,.142,0xede2cf);box(x,.793,Z,.15,.15,.153,0xffb853,solid)
    }
    for(let j=0;j<3;j++){
     let ridge=(t,u)=>56+19*sin(.009*t+s)+12*sin(.027*t+s)+4*sin(.09*t)+26*u
     function point(t,u){let d=t+trailOffset;return [s*(259+134*u+24*sin(d*.018+s)),u?ridge(d,u)*u*.59:-11,t]}
     quad(point(Z,j),point(Z+9,j),point(Z+9,j+1),point(Z,j+1),[0x687d56,0x696e5d,0x9f9483][j],rockTex,1,5)
    }
   }
  }
 }
 for(let s of [-1,1]){
  walls.push({x:s*(urban?113:224),z:base+216,w:.45,d:216})
  if(urban){
   for(let j=0;j<3;j++)for(let t=0;t<3;t++){
    let z=base+39+j*144+t*42
    for(let n of [35,73,134]){
     let scale=.87+.13*R()
     add(towers[floor(R()*12)],s*n,z,-s*PI/2,scale,34,30)
    }
    add(cityProps[0],s*12,z,s>0?PI:0,1,.35,.35)
    forestAt(s*14,z+12,7+R()*5,k%3?4:1)
   }
   for(let j=0;j<3;j++)for(let t=0;t<8;t++)rect((t+1)*s*1.05,base+21+j*144,.61,3,.058,0xf5e8c8,256)
  }else if(suburb){
   for(let j=0;j<16;j++){
    let z=base+13.5+j*27,t=Math.atan2(trailX(z+1)-trailX(z-1),2)
    for(let dz of [31,84])add(bungalows[floor(R()*6)],trailX(z)+s*dz,z,t-s*PI/2,1,16,14)
    forestAt(trailX(z)+s*17,z+9,6+5*R(),j%3===0?4:floor(4*R()))
    forestAt(trailX(z)+s*51,z,10+6*R(),floor(4*R()))
    if(j%2===0)add(cityProps[0],trailX(z)+s*12.8,z,s>0?PI:0,.81,.3,.3)
   }
  }else{
   for(let j=0;j<68;j++){
    let z=base+R()*sectionSize
    forestAt(trailX(z)+s*(16+R()**2*80),z,7+R()*18,j%6?5:floor(R()*4))
   }
  }
  box(s*(urban?113:224),-.26,base+216,.56,1.24,sectionSize,0x908b77)
 }
 let last=E.size()
 if(last-first>STRIDE)throw Error('Road section exceeds buffer')
 E.raiseSurface(first,0);E.roadBlock(slot,first,last,0,base+216,810)
 E.prepareShadow(slot,base);E.bake(first)
 E.rewind(dynamicStart)
 for(let [item,x,z,a,h] of scenery){
  if(E.size()>dynamicStart+38000){E.bake(dynamicStart);E.rewind(dynamicStart)}
  let from=E.size()
  E.instance(item.start,item.end,x,z,sin(a)*h,cos(a)*h);E.raiseSurface(from,0)
 }
 E.bake(dynamicStart);E.rewind(dynamicStart);E.prepareShadow(-1,0)
 horizon[slot]={k,base,first,last,scenery,walls};changedPatches.add(slot)
}
function trailContacts(solve){
 for(let patch of horizon)if(patch&&abs(z-patch.base-216)<241)for(let b of patch.walls)solve(b,false)
}
function refreshTrail(){
 if(!endless)return
 if(abs(z-trailOrigin)>period*.55){
  let shift=Math.sign(z-trailOrigin)*period
  z-=shift;trailOffset+=shift
  for(let b of movers){b.z-=shift;b.p-=shift}
  for(let b of wreckage)b.z-=shift
  let tracks=new Set(tireMarks.flatMap(t=>[t.from,t.to]))
  if(rubberAnchor)tracks.add(rubberAnchor)
  for(let list of tracks)for(let p of list)p[2]-=shift
  if(destination){destination[1]-=shift;lastNav=-1}
  previousSection=NaN
 }
 const center=floor((z-trailOrigin+trailOffset)/sectionSize)
 if(previousSection===center)return
 previousSection=center
 for(let j=center*2-19;j<=center*2+20;j++){
  let h=endless===1?0:endless===2?1.3*sin(.88*j):10*sin(j*.94)+4*sin(j*1.86)
  E.setHill((j%40+40)%40,h)
 }
 for(let k=center-9;k<=center+9;k++){
  let slot=(k%SLOTS+SLOTS)%SLOTS
  if(horizon[slot]?.k!==k||horizon[slot].base!==trailOrigin+sectionSize*k-trailOffset)trailSection(k,slot)
 }
 E.trimProps(baseProps)
 for(let item of catalog)item.transforms.length=item.islandCount
 for(let i=0;i<SLOTS;i++){
  let p=horizon[i]
  if(!p)continue
  if(abs(p.k-center)>9){E.roadBlock(i,0,0,0,0,0);horizon[i]=null;continue}
  for(let a of p.scenery)place(...a)
 }
}
function startTrail(mode,offset=0){
 E.trimProps(baseProps)
 for(let o of catalog)o.transforms.length=o.islandCount
 horizon.fill(null);previousSection=NaN
 for(let i=0;i<SLOTS;i++)E.roadBlock(i,0,0,0,0,0)
 changedPatches.clear()
 endless=mode;trailOffset=offset
 if(!mode){movers=islandTraffic;return}
 refreshTrail()
 movers=Array.from({length:24},(_,i)=>{
  let limit=[0,18,14,25][endless]+(i*13%7)
  let b={trail:true,serial:i,p:z-1187+i*100,v:limit,limit,color:i%8,dir:i%2?1:-1,offset:i%3?5.99:2.24,ox:0,oz:0,oa:0,stun:0,vx:0,vz:0,spin:0}
  trailCar(b);return b
 })
}
function trailCar(b,dt=0){
 if(b.stun>0)return
 let gap=(z-b.p)*b.dir,inLane=abs(x-b.x)<2.23&&gap>0&&gap<48
 let limit=b.limit*(rain?climate===4?.78:.9:1)
 let target=inLane?min(limit,sqrt(max(0,gap-(rain?9:6))*(rain?7:9))):limit
 b.braking=b.v>target+.8;b.v+=clamp(target-b.v,-7*dt,3*dt)
 b.p+=dt*b.dir*b.v
 if(abs(b.p-z)>1200){
  const dir=b.p>z?-1:1
  b.p+=dir*2400
  b.serial+=24*dir
  b.donor=b.spec=b.crush=null
 }
 b.z=b.p;b.x=trailX(b.z)+b.dir*b.offset;b.a=Math.atan2(trailX(b.z+1)-trailX(b.z-1),2)+(b.dir<0?PI:0)
 if(!b.donor)streetVehicle(b,false)
}

// South Beach boardwalk sits outside the street grid. The wheel is built
// in two parts, fixed piers and a moving rim with upright gondolas.
const pierBoard=label('S O U T H   B E A C H','#092939','#8cf4ff','900',41)
function promenade(){
 let R=randomStream(73311)
 for(let i=-8;i<8;i++){
  let X=84+168*i
  group(X,0,-2802,92,1200,()=>{
   rect(X,-2802,168.08,40,.029,0xe2c4a2,paving|256,53,13)
   for(let k=0;k<7;k++){
    let u=X-72+k*24
    box(u,.03,-2812,4.8,.53,1,0x9b6755,cedar)
    box(u,.53,-2812.38,4.8,.68,.18,0x754945,cedar)
    wallContact(u,-2812,4.8,1)
    box(u,.035,-2786,5,.51,2.75,0xb29573,stone)
    box(u,.56,-2786,4.64,.092,2.46,0x584334)
    wallContact(u,-2786,5,2.75)
    tree(u,-2786,10+R()*5,4)
    if(k%2)tree(u+9,-2817,8+R()*6,4)
   }
   for(let j=0;j<6;j++){
    let u=X-74+j*28
    rod([u,0,-2791],[u,4.7,-2791],.112,.065,metal)
    oval(u,4.88,-2791,.32,.45,.32,0xffdfad,9,4,solid)
    wallContact(u,-2791,.21,.21)
    E.light(u,-2791,12,0xeeb779)
   }
  })
 }
 group(0,51,-2803,91,2440,()=>{
  for(let s of [-1,1]){
   for(let j of [-1,1]){
    rod([s*21,0,-2804+j*6],[0,55,-2804+j*1.86],1.5,.85,0xe9dcc3,12)
    rod([s*21,0,-2804+j*6],[0,55,-2804+j*1.86],.88,.42,0xffc5a7,10,solid)
    box(s*21,0,-2804+j*6,5,2,5,0x665d58,stone)
    wallContact(s*21,-2804+j*6,5,5)
   }
   rod([0,55,-2804+5*s],[0,55,-2804],3.1,3.1,0xd97254,24)
  }
  box(0,.03,-2803,32,2.3,12,0x9d6256,stone)
  box(0,2.33,-2803,32,4.66,12,W,shop,2)
  wallContact(0,-2803,32,12)
  box(0,7,-2803,34,.66,13.3,0xffad4f,solid)
  box(0,7.42,-2796,23,3.01,.38,metal)
  front(0,7.44,-2795.79,-22.92,3,W,pierBoard|solid)
 })
 for(let j=0;j<3;j++)for(let s of [-1,1]){
  let X=s*(140+270*j)
  group(X,4,-2805,24,740,()=>{
   box(X,0,-2805,24,4,14,W,shop,2)
   box(X,4,-2805,25,.55,15.5,0xfff2cf)
   wall(X,-2805,24,14)
   for(let u=0;u<16;u++)quad([X-12+u*1.5,4,-2798],[X-10.5+u*1.5,4,-2798],[X-10.5+u*1.5,3,-2795],[X-12+u*1.5,3,-2795],u%2?0x228fa5:W)
  })
 }
 for(let i=0;i<2;i++){
  let X=i? -78:602,Z=i?6341:-2740
  depot(X,Z)
 }
}
function promenadeMotion(){
 if(endless||abs(z+2804)>1730||abs(x)>1180)return
 let n=32,turn=clock*.048,red=0xfc594d,white=0xfff0cb
 function point(t,r,k=0){return [r*cos(t),55+r*sin(t),-2804+k]}
 for(let j=0;j<n;j++){
  let a=turn+j*tau/n,b=a+tau/n,m=(a+b)/2
  let color=[0xff6327,0xffcb35,0x2ce5ff,0xf73183][j%4]
  if(climate>=5){
   let lit=climate===8?(j%4?0xffcb81:0xffecd1):color
   rod(point(a,46,2),point(b,46,2),.28,.28,lit,5,solid)
   if(j%2===0)line(point(a,44,1.98),point(a,4,1.98),.117,lit,solid)
  }
  for(let s of [-1,1]){
   let k=s*1.5
   rod(point(a,46,k),point(b,46,k),.31,.31,white,6)
   rod(point(a,44.5,k),point(b,44.5,k),.18,.18,white,5)
   rod(point(a,46,k),point(a,3,-k),.077,.04,white,4)
   line(point(a,46,k*1.23),point(b,46,k*1.23),.099,color,solid)
   line(point(a,45.9,k),point(m,44.5,k),.097,red)
   line(point(m,44.5,k),point(b,45.9,k),.097,red)
  }
  let [u,y,v]=point(a,46)
  box(u,y-3,v,2.61,.88,2.85,color)
  box(u,y-2.12,v,2.46,1.48,2.74,0x7799b5,glass[3],.33,.17)
  box(u,y-.64,v,2.78,.39,3.09,color,solid)
  rod(point(a,46,-1.85),point(a,46,1.85),.14,.14,metal)
 }
 oval(0,55,-2798,3.1,3.1,.8,0xff7041,32,10,solid)
}

// A light-aircraft field on the natural east-west bench above Wind River.
// Keep the approach clear. The strip and the two return taxiways are driveable.
const terminalLettering=label('PACIFIC  •  AIR','#162d38','#fff7e2','900',67)
const hangarNumbers=['04','05','06'].map(n=>label(n,'#253d48','#fff7d9','900',124))
function airfield(){
 const linen=0xe8e5d9,steel=0x454e56,orange=0xf4a04d,glass=0x345464
 for(let i=0;i<20;i++){
  let x=445+30*i
  group(x,.4,3964,24,1540,()=>{
   for(let k=-1;k<=1;k++)rect(x,3964+k*8,30.002,8.004,-.042,0xc3c2c3,road|asphalt,3.75,1)
   rect(x,3964,14,.45,.021,linen,256|striping,4,1)
   for(let s of [-1,1]){
    let z=3964+11.3*s
    rect(x,z,30.002,.28,.001,linen,256|striping,8,1)
    box(x,-.12,z+s*1.28,.21,.29,.21,steel)
    box(x,.163,z+s*1.28,.25,.144,.25,i===0||i===19?0xff5430:0xffeab0,solid)
    if(i<1||i>18)for(let j=0;j<4;j++)rect(x,z-s*(2.1+2.2*j),20,1.38,.028,linen,256|striping,4,1)
    if(i===3||i===16)rect(x,z-s*4,22,3,.011,linen,256|striping,6,1)
   }
  })
 }
 for(let k=-1;k<=1;k++)group(716+k*97,0,3908,74,1090,()=>{
  for(let j=0;j<10;j++)rect(716+k*97,3871.1+8.2*j,97.01,8.202,-.036,0xc8c1b8,paving|256,13,1)
  rect(716+k*97,3935,97.01,.15,.008,orange,256)
  for(let j=-4;j<=4;j++){
   let x=716+k*97+10*j
   rect(x,3925,.12,5,.005,linen,256);rect(x,3927.5,2.1,.14,.007,linen,256)
  }
 })
 for(let s of [-1,1]){
  let x=716+s*130
  group(x,0,3945,24,1040,()=>{
   rect(x,3950,16,9,-.035,W,asphalt|road,2,1)
   for(let t of [-1,1])rect(x+t*7.64,3946,.16,18,.007,orange,256)
   rect(x,3949,.16,29,.008,orange,256);rect(x,3947,14,.41,.008,orange,256)
   for(let i=0;i<9;i++)rect(x-6+i*1.5,3946,.85,.25,.008,orange,256)
  })
 }
 // Control tower with a flared observation room, external catwalk and aerials.
 let X=696,Z=3886
 wall(X,Z,8.8,8.8)
 group(X,16,Z,32,2300,()=>{
  shell([[-1,4.65,4.65,X,Z],[2,4.6,4.6,X,Z],[21.5,2.74,2.74,X,Z],[23.7,5.9,5.9,X,Z]],0xc9c3b6,12)
  shell([[23.66,6,6,X,Z],[24.04,6,6,X,Z],[24.12,4.6,4.6,X,Z],[24.63,4.6,4.6,X,Z]],steel,12)
  shell([[24.6,4.6,4.6,X,Z],[27.6,5.3,5.3,X,Z]],glass,12)
  shell([[27.6,5.9,5.9,X,Z],[28.1,5.9,5.9,X,Z],[28.74,.1,.1,X,Z]],linen,12)
  let p=(i,r,y)=>[X+r*sin(tau*i/12),y,Z+r*cos(tau*i/12)]
  for(let i=0;i<12;i++){
   line(p(i,4.62,24.61),p(i,5.36,27.7),.13,0x141f2b)
   line(p(i,5.86,24),p(i,5.86,25.2),.064,steel)
   line(p(i,5.86,25.2),p(i+1,5.86,25.2),.049,steel)
   if(i%2===0)line(p(i,4.7,1.9),p(i,2.82,21.5),.32,0x8d999a)
  }
  for(let n=0;n<4;n++){
   let x=X+1.38*n-2.4
   rod([x,28,Z],[x,33+n%3,Z],.088,.033,steel)
   box(x,33+n%3,Z,.225,.18,.23,0xff2c0b,solid)
  }
  box(X,.03,Z-4.56,2.6,3.25,.2,glass)
  front(X,4,Z-4.53,3.65,1.17,W,terminalLettering|solid)
 })
 // An open passenger pavilion facing the car park. The seating, ticket
 // counter, gate openings and baggage carts also read through the rear.
 group(660,4,3886,36,1480,()=>{
  box(660,-.55,3886,54,.72,18,0xb6b6b1,paving,9,3)
  box(660,4.83,3886,57,.5,21,steel)
  box(660,5.3,3886,57,.27,21,linen)
  box(660,5.5,3886,49,.57,13.5,0xbec6c5)
  for(let x of [643,653,665,674])box(x,6,3886,5,1.3,2.45,0x788185,vent,3,1)
  for(let i=0;i<=10;i++){
   let x=634+i*5.2
   for(let s of [-1,1]){
    rod([x,.02,3886+s*7],[x,4.92,3886+s*8.75],.18,.129,steel,7)
    line([x,3.38,3886+s*8.14],[x+1.4,4.88,3886+s*8.75],.106,linen)
    if(i<10)box(x+2.6,4.786,3886+s*5,2.5,.07,.31,0xffeac7,solid)
   }
  }
  for(let x of [643,650,657,667,674]){
   for(let s of [-1,1]){
    box(x,.16,3886+s*4,4.46,.38,.87,0xa76f40)
    box(x,.48,3886+s*3.61,4.4,.61,.09,0x22596c)
   }
  }
  box(660,.1,3886,30,3.96,1.17,0x87674e)
  box(660,.17,3884.52,31,1.12,.87,0xceb997)
  for(let x=647;x<=674;x+=3.15){
   box(x,1.24,3884.46,1.08,.66,.19,0x142432)
   front(x,2.81,3885.38,2.83,.92,W,terminalLettering|solid)
  }
  for(let z of [3875.3,3896.7])front(660,4.95,z,z>3886?-19:19,2.43,W,terminalLettering|solid)
 })
 wall(660,3886,54,18)
 for(let i=0;i<3;i++){
  let X=754+33*i,Z=3890
  wall(X,Z,30,28)
  group(X,5,Z,32,1080,()=>{
   box(X,-1,Z,30,8.5,28,0xb4b4ab,tiles,8,3)
   for(let s of [-1,1]){
    quad([X-15.6,7.35,Z-14.45],[X,10.1,Z-14.45],[X,10.1,Z+14.45],[X-15.6,7.35,Z+14.45],0x86949b,tiles,5,6)
    quad([X+15.6,7.35,Z-14.45],[X,10.1,Z-14.45],[X,10.1,Z+14.45],[X+15.6,7.35,Z+14.45],0xb9bcc1,tiles,5,6)
    let z=Z+s*14.1
    tri([X-15,7.28,z],[X,10.1,z],[X+15,7.28,z],0x2e4357)
    front(X,0,z,25,6.88,0x849398,vent,4,2)
    for(let k=-3;k<=3;k++)box(X+k*4,0,z+s*.064,.145,6.84,.12,linen)
    front(X,7,z+s*.1,-s*3.24,1.98,W,hangarNumbers[i]|solid)
   }
  })
 }
 for(let [x,z,a,c] of [[647,3916,-.58,0x14819b],[675,3916,.41,0xcd4135],[765,3918,1.12,0xd78629],[809,3917,-.37,0x294e80]]){
  wall(x,z,9,8)
  group(x,2,z,14,1060,()=>orient(x,z,a,()=>bushPlane(c)))
 }
 for(let x of [626,686,733,842])lamp(x,3871,1)
}
function bushPlane(livery){
 const white=0xe9e6d9,black=0x192530
 function ring([z,h,w,y],k){return [cos(tau*k/16)*w,y+h*sin(tau*k/16),z]}
 let body=[[-5,.12,.09,1.36],[-3,.23,.28,1.31],[-1,.7,.71,1.24],[.5,.82,.76,1.21],[1.31,.67,.662,1.16],[1.91,.41,.571,1.06],[2.88,.375,.45,1.07],[3.14,.28,.11,1.07]]
 for(let j=1;j<body.length;j++)for(let k=0;k<16;k++){
  let a=body[j-1],b=body[j],col=k===15||k===8?livery:white
  if(j>=3&&j<=5&&k>=0&&k<=7)col=black
  quad(ring(a,k),ring(b,k),ring(b,k+1),ring(a,k+1),shadeColor(col,.86+.19*sin((k+.5)*tau/16)))
 }
 for(let s of [-1,1]){
  function foil(x,y,z,r){return [s*x,y,z+r]}
  for(let i=0;i<9;i++){
   let u=i*.68,v=u+.68
   let p=(x,j)=>foil(x,2.001+.03*x+.104*sin(tau*j/8),.1,.87*cos(tau*j/8)*min(1,4.3-.57*x))
   for(let j=0;j<8;j++)quad(p(u,j),p(v,j),p(v,j+1),p(u,j+1),i===8?livery:shadeColor(white,j<4?1:.72))
  }
  line([.47*s,.71,0],[4*s,2.12,.25],.067,white)
  line([.75*s,1.28,.66],[.38*s,2.02,.43],.071,white)
  line([.47*s,.74,-.24],[1.08*s,.28,-.39],.092,white)
  rod([s*.96,.275,-.39],[s*1.16,.275,-.39],.27,.27,black,12)
  quad([0,1.52,-3.6],[2.29*s,1.49,-4.31],[2.29*s,1.49,-4.86],[0,1.52,-4.94],livery)
  line([0,1.06,3.17],[s*.26,1.06+s*.997,3.17],.094,black)
 }
 rod([-.1,.215,2.3],[.1,.215,2.3],.213,.213,black,12)
 line([0,.22,2.3],[0,.83,2.25],.09,black)
 quad([0,1.41,-3.42],[0,3.05,-4.78],[0,3.05,-5.36],[0,1.42,-4.96],livery)
}

// South Beach is an additional 3 km of driveable sand below the promenade.
// The apron and strand follow the same vertical curve as tire contact.
const beachSand=texture(9,(b,n)=>{
 if(surfaceScan(b,n,6))return
 const [clumps,ridges,fine]=grainFields(n,952,[5,21,93]),R=randomStream(86)
 noise(b,n,(x,y)=>{
  let a=clumps(x,y),d=ridges(x,y)
  let ripples=sin(tau*y/16+2.29*a+1.29*d),l=24*a+17*d+18*fine(x,y)+14*R()+4.32*ripples
  return [201+l,178+l*1.07,140+l*1.16]
 })
 for(let i=0;i<770;i++){b.fillStyle=i%2?'#ffe4b466':'#553f2d33';b.fillRect(R()*n,R()*n,.67+1.4*R(),.48+R())}
})
const rescueMark=label('L I F E G U A R D','#a03722','#fffbd5','bold',56)
function beachFront(){
 const R=randomStream(11091)
 for(let n=0;n<30;n++){
  let X=-1450+100*n
  group(X,0,-2878,84,1540,()=>{
   for(let j=0;j<29;j++){
    let wet=clamp((j-21)/6,0,1),tint=shadeColor(0xfffdf6,1-.15*wet)
    groundPatch(X,-2824-j*4,100.003,4.007,-.067,tint,beachSand|256,5.7,.174)
   }
   // A buoy line and timber groynes mark the shallow edge of the beach.
   for(let j=0;j<10;j++){
    let x=X-45+j*10
    oval(x,.28,-2934,.21,.24,.21,j%3?0xfff2b3:0xe55626,6,3)
    line([x,.245,-2934],[x+10,.245,-2934],.035,0xddd1a5)
   }
   if(n%2)for(let j=0;j<13;j++){
    let x=X+32+R()*.74,z=-2923-j*1.18
    box(x,-.5,z,.84,.77+R()*.6,1.37,0x847866,rockTex)
    wallContact(x,z,.87,1.13)
   }
  })
  wallContact(X,-2934,100,.25)
 }
 for(let side of [-1,1])for(let j=0;j<13;j++){
  let z=-2826-j*9
  group(1499*side,.2,z,8,1040,()=>box(1499*side,-.32,z,.87,1.61,9.1,0x9d866a,rockTex))
  wallContact(1499*side,z,.9,9.11)
 }
 for(let k=-8;k<8;k++){
  const X=k*168+84
  // Clear north-south entries, and leave an unobstructed east-west run
  // between the beach club parasols and the wet intertidal sand.
  if(k%2===0){
   let Z=-2853
   wall(X,Z,6,6)
   group(X,3,Z,14,1250,()=>{
    let timber=0xab8763
    for(let i of [-2,2])for(let j of [-2,2]){
     rod([X+i,-.32,Z+j],[X+i,3.63,Z+j],.137,.15,timber,8,bark)
     line([X+i,.33,Z+j],[X-i,2.35,Z+j],.128,0x80613f)
    }
    box(X,2.37,Z,6,.26,6.75,0xe9ddba,cedar,4,4)
    box(X,2.61,Z,4.41,1.4,3.98,0x1c7f89,siding,3,1)
    box(X,4.02,Z,4.41,1.18,3.98,0x203b4c)
    box(X,5.15,Z,5.37,.21,4.93,0xe9dfc9)
    hipped(X,Z,5.71,5.06,5.34,.83,0xcd4f37)
    for(let q of [-1,1]){
     for(let i=-2;i<=2;i++){
      box(X+i*1.07,3.91,Z+q*2,.093,1.27,.112,0xf7eecf)
      box(X+i*1.43,2.61,Z+q*3.17,.078,.98,.08,timber)
     }
     box(X,3.51,Z+q*3.17,5.91,.083,.094,timber)
     front(X,2.83,Z+q*3.24,-q*4.46,.733,W,rescueMark|solid)
    }
    for(let j=0;j<11;j++)box(X+2.53,.16+.224*j,Z+6.79-.36*j,1.21,.154,.415,timber)
    wallContact(X+2.53,Z+5,1.24,3.98)
    rod([X-2.47,2.6,Z],[X-2.47,7.6,Z],.04,.04,0xededdf)
    quad([X-2.47,7.56,Z],[X-3.46,7.45,Z+.1],[X-3.46,6.84,Z+.1],[X-2.47,6.92,Z],0xffbf38)
   })
  }
  for(let j=0;j<6;j++){
   let x=X+(j-2.5)*18+4*R(),z=-2865-7*R(),tone=[0x138999,0xd35832,0xffaf38,0x3275b5][(j+k+8)%4]
   wallContact(x,z,.17,.17)
   group(x,1,z,5,610,()=>{
    rod([x,-.16,z],[x,2.71,z],.043,.034,0xf2deb1)
    for(let a=0;a<16;a++){
     let p=(j,r,h)=>[x+r*sin(j*PI/8),h,z+r*cos(j*PI/8)]
     let color=a%2?tone:0xffeed1
     tri([x,2.77,z],p(a,1.4,2.47),p(a+1,1.4,2.47),color)
     quad(p(a,1.4,2.47),p(a+1,1.4,2.47),p(a+1,1.94,2.16),p(a,1.94,2.16),color)
     tri(p(a,1.94,2.16),p(a+1,1.94,2.16),p(a+.5,1.88,1.96),color)
    }
    for(let s of [-1,1]){
     let u=x+s*1.31
     box(u,.192,z-.89,.8,.125,1.5,0xfff3d6)
     quad([u-.39,.31,z-.16],[u+.39,.31,z-.16],[u+.39,.88,z+.39],[u-.39,.88,z+.39],tone)
     for(let j of [-1.34,-.34])box(u,-.14,z+j,.71,.36,.08,0xcabb98)
     wallContact(u,z-.61,.78,1.94)
    }
   })
   if(j%2&&k%2===0)tree(x+4.84,-2850-R()*5,8+R()*6,4)
  }
 }
}

// Breaking wave crests along the southern shelf. Each crest advances over
// the beach slope before receding, leaving disconnected patches of foam.
const surfLace=texture(8,(b,n)=>{
 const [slack,wash,fizz]=grainFields(n,387,[7,22,91])
 let img=b.createImageData(n,n),pixels=img.data
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const index=4*(j*n+i),v=j/n,d=slack(i,j),w=wash(i,j),k=fizz(i,j)
  let light=clamp(.86+.19*d+.26*k,0,1)
  pixels[index]=205*light;pixels[index+1]=243*light;pixels[index+2]=253*light
  let coverage=.47*d+.27*w+.26*k-.38*v-.39
  pixels[index+3]=coverage>.035?204:0
 }
 b.putImageData(img,0,0)
})
function seaBreak(){
 if(z> -2720||endless)return
 let middle=floor(x/2),span=low?50:106
 for(let k=0;k<3;k++){
  function pt(i,flank){
   let X=i*2,t=clock*1.16+k*.72
   let u=sin(X*.134+clock*.27)+.37*cos(X*.537-t)+.17*sin(X*1.53)
   let wash=sin(t)*1.3+.33*sin(2*t+.3)+.74*u
   let Z=-2926.51+wash-4.12*k-flank*(1.74+.62*sin(t+X))
   let sea=-6-E.ground(Z)
   let Y=max(-.052,sea+.021)+(flank?0:.029+.057*abs(u))
   return [X,Y,Z]
  }
  for(let i=max(-749,middle-span);i<min(749,middle+span);i++){
   let a=pt(i,0),b=pt(i+1,0),c=pt(i+1,1),d=pt(i,1),u=i*.19+k,v=u+.19
   tri(a,b,c,0xb4ced4,surfLace|cut|256,u,0,v,0,v,1)
   tri(a,c,d,0xb4ced4,surfLace|cut|256,u,0,v,1,u,1)
  }
 }
}

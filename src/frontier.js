// Pacifica Island. Each district spans 3 km square, split by the bay.
const SLOTS=20,STRIDE=6600,horizon=Array(SLOTS).fill(null),changedPatches=new Set(),avenues=[],districtRoads=[]
let endless=0
function islandDistrict(x,z){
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
    for(let j=0;j<n;j++)rect(x,z+(j+.5)*d/n,100.01,d/n+.01,-.112,z<178?0x94a878:0x9eaf72,fieldTex|256,9,d/n*.09)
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
 for(let z of [-2822,6509])for(let x=-1425;x<1500;x+=150)seawall(x,z,150,.73)
}
const poiPaved=(x,z)=>abs(x-87)<55&&abs(z-6110)<49||endless===1&&abs(x)<134
function islandLife(){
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
   if(!interiorZone(X,Z)&&closestRoad(a,b).d>road.half+.5){
    meadow.push([a,b,t,.72+R()])
    if(i%40===6)group(a,.5,b,2,315,()=>{
     box(a,-.18,b,.16,1.28,.16,0xdcdac6);box(a,.793,b,.166,.236,.166,metal);box(a,.85,b,.17,.091,.17,s>0?0xfea126:W,solid)
    })
   }
   let [x,z]=roadSample(road,i,(road.half+6+32*R())*s)
   if(closestRoad(x,z).d<14||abs(x)<48&&z<4050||poiPaved(x,z)||abs(x)<168&&z>6040)continue
   if(R()<.81)tree(x,z,8+R()*16,R()<.78?5:floor(R()*4))
   if(R()<.35)boulders.push([x-1,z+1,t,.61+R()*2])
  }
 }
 for(let i=0;i<1370;i++){
  let x=2950*R()-1475,z=3654+2820*R()
  if(closestRoad(x,z).d<36||abs(x)<175&&z>5960||abs(x)<48&&z<4050)continue
  tree(x,z,9+16*R(),5)
 }
 for(let [x,z] of [[-970,5560],[472,5130],[760,3950]])barn(x,z)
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
function buildDistricts(){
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
  people.push({...p,X:k*66,Z:-2772,h:true,w:26,s:-1,phase:footR()*112,outer:true,pier:true})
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
   for(let i=0;i<20;i++)tree(x+R()*118-59,z+R()*118-59,7+R()*11,i%4)
   continue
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
  let b={trail:true,p:z-1187+i*100,v:limit,limit,color:i%8,dir:i%2?1:-1,offset:i%3?5.99:2.24,ox:0,oz:0,oa:0,stun:0,vx:0,vz:0,spin:0}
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
 if(abs(b.p-z)>1200)b.p+=b.p>z?-2400:2400
 b.z=b.p;b.x=trailX(b.z)+b.dir*b.offset;b.a=Math.atan2(trailX(b.z+1)-trailX(b.z-1),2)+(b.dir<0?PI:0)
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

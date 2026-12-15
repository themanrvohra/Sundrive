// Garage editions share an existing slot for audio, career ownership and upgrades.
// Geometry is local, indexed and loaded on demand. A single-file build embeds it.
const collectionFiles=/*vehicle-data*/{}
const collection=[
 {id:'aventador',base:13,name:'Lamborghini Aventador',paint:0,info:'V12  ·  AWD',spec:{wb:2.7,radius:.323,hub:.89,width:1.073,len:2.48,mass:1575,power:515000,drive:16200,limit:97,awd:.31}},
 {id:'f40',base:8,name:'Ferrari F40',paint:1,info:'Twin-turbo V8  ·  RWD',spec:{wb:2.522,radius:.33442,hub:.809,width:.99,len:2.31,mass:1254,power:352000,drive:11900,limit:90,awd:0,mu:1.14}},
 {id:'m4',base:11,name:'BMW M4 Competition',paint:9,info:'Twin-turbo six  ·  RWD',spec:{wb:2.858,radius:.367,hub:.791,width:.962,len:2.45,mass:1730,power:375000,drive:13300,limit:80,awd:0,mu:1.15}}
]
const catalogue=[
 ["570s-2016","McLaren 570S",8,0,"V8 turbo",1440,419,91,0.0,{"wb":2.6775,"radius":0.342,"hub":0.834,"width":0.992,"len":2.265}],
 ["artura-2023","McLaren Artura",0,13,"V6 hybrid",1498,500,92,0.0,{"wb":2.6406,"radius":0.35,"hub":0.833,"width":0.991,"len":2.27}],
 ["cilindri","Ferrari 12Cilindri",13,11,"V12",1670,610,94,0.0,{"wb":2.7031,"radius":0.356,"hub":0.855,"width":1.013,"len":2.365}],
 ["elva-2021","McLaren Elva",2,2,"V8 turbo",1269,600,91,0.0,{"wb":2.6741,"radius":0.341,"hub":0.843,"width":1.001,"len":2.305}],
 ["estoque-2008","Lamborghini Estoque",10,15,"V10 concept",1930,412,83,0.4,{"wb":3.1116,"radius":0.361,"hub":0.837,"width":0.995,"len":2.575}],
 ["f1lm","McLaren F1 LM",13,0,"V12",1062,500,100,0.0,{"wb":2.7678,"radius":0.334,"hub":0.807,"width":0.965,"len":2.18}],
 ["f430","Ferrari F430",6,1,"V8",1450,360,87,0.0,{"wb":2.6479,"radius":0.331,"hub":0.776,"width":0.934,"len":2.255}],
 ["f488","Ferrari 488 Pista Spider",8,4,"V8 turbo",1380,530,94,0.0,{"wb":2.6405,"radius":0.345,"hub":0.842,"width":1.0,"len":2.3}],
 ["f812","Ferrari 812 Superfast",13,14,"V12",1630,588,94,0.0,{"wb":2.7214,"radius":0.345,"hub":0.853,"width":1.011,"len":2.33}],
 ["ferzor","Lamborghini Ferzor",15,12,"EV concept",1600,866,105,0.44,{"wb":2.7108,"radius":0.338,"hub":0.982,"width":1.14,"len":2.395}],
 ["gallardo","Lamborghini Gallardo",14,9,"V10",1500,412,90,0.3,{"wb":2.5376,"radius":0.316,"hub":0.795,"width":0.953,"len":2.17}],
 ["gt-2020","McLaren GT",8,17,"V8 turbo",1530,456,91,0.0,{"wb":2.6762,"radius":0.343,"hub":0.832,"width":0.99,"len":2.34}],
 ["huracan","Lamborghini Huracán EVO",14,13,"V10",1422,470,90,0.33,{"wb":2.6327,"radius":0.329,"hub":0.824,"width":0.982,"len":2.26}],
 ["lanzador-2023","Lamborghini Lanzador",3,16,"Electric concept",2150,1060,115,0.45,{"wb":2.9301,"radius":0.39,"hub":0.911,"width":1.069,"len":2.5}],
 ["m2","BMW M2",5,9,"I6 turbo",1725,338,79,0.0,{"wb":2.7511,"radius":0.335,"hub":0.816,"width":0.974,"len":2.29}],
 ["m3","BMW M3",11,13,"I6 turbo",1740,390,80,0.24,{"wb":2.8424,"radius":0.34,"hub":0.807,"width":0.965,"len":2.395}],
 ["m5","BMW M5",4,11,"V8 turbo",1940,460,84,0.33,{"wb":2.964,"radius":0.35,"hub":0.818,"width":0.976,"len":2.485}],
 ["nine11","Porsche 911 Carrera 4S",0,14,"Flat six",1565,331,85,0.3,{"wb":2.3851,"radius":0.33,"hub":0.822,"width":0.98,"len":2.25}],
 ["revuelto","Lamborghini Revuelto",12,0,"V12 hybrid",1772,747,97,0.32,{"wb":2.7689,"radius":0.359,"hub":0.877,"width":1.035,"len":2.475}],
 ["roma-2020","Ferrari Roma",8,16,"V8 turbo",1570,456,89,0.0,{"wb":2.6722,"radius":0.344,"hub":0.842,"width":1.0,"len":2.33}],
 ["sf90","Ferrari SF90 XX Stradale",12,1,"V8 hybrid",1560,758,89,0.38,{"wb":2.6531,"radius":0.347,"hub":0.856,"width":1.014,"len":2.425}],
 ["temerario","Lamborghini Temerario",8,2,"V8 hybrid",1690,677,95,0.31,{"wb":2.6739,"radius":0.352,"hub":0.864,"width":1.022,"len":2.355}],
 ["urus-2019","Lamborghini Urus",1,10,"V8 turbo",2200,478,85,0.42,{"wb":3.0074,"radius":0.395,"hub":0.869,"width":1.027,"len":2.555}],
 ["urus-2025","Lamborghini Urus SE",9,17,"V8 hybrid",2420,588,86,0.42,{"wb":3.0053,"radius":0.397,"hub":0.817,"width":0.975,"len":2.56}]
]
for(const [id,name,base,paint,engine,mass,kw,limit,awd,fit] of catalogue){
 const ev=/^E/.test(engine),suv=id.startsWith('urus')
 collection.push({id,name,base,paint,info:engine+(awd?'  ·  AWD':'  ·  RWD'),forged:true,
  spec:{...fit,mass,power:kw*1000,limit,ev,awd,cab:suv?1:0,mu:suv?1.05:1.16,height:suv?.66:.46,
   drive:Math.min(mass*(awd?13:10),6000+kw*19),drag:suv?.55:.37}})
}
for(const [source,id,base,suffix,paint,wing] of [
 ['m4','m4-club',11,'Club',10,[1.34,-2.19]],
 ['nine11','911-rs',0,'Circuit',4,[1.23,-1.91]],
 ['lanzador-2023','lanzador-r',7,'R',12,[1.48,-2.06]]
]){
 const c=collection.find(v=>v.id===source)
 collection.push({...c,source,id,base,wing,paint,name:c.name+' '+suffix,info:'SunDrive tuned · '+c.info,
  spec:{...c.spec,power:Math.round(c.spec.power*1.16),drive:c.spec.drive*1.12,mass:c.spec.mass-65,mu:1.28,limit:c.spec.limit+6}})
}
const defaults='nine11 urus-2019 elva-2021 lanzador-2023 m5 m2 f430 lanzador-r f40 urus-2025 estoque-2008 m4 revuelto aventador huracan ferzor'.split(' ').map(id=>collection.find(c=>c.id===id))
for(const [i,c] of defaults.entries())Object.assign(models[i],c.spec,{name:c.name})
let finishMode=0
function chooseFinish(i){
 finishMode=i;dirty=true
 for(const [j,b] of [...$('finish').children].entries())b.setAttribute('aria-pressed',String(i===j))
 $('colors').style.opacity=i===3?'.4':'1'
 $('shadeName').textContent=i===3?'Deep black':([...$('colors').children].find(v=>v.rgb===paint)?.title||'')
 rememberPaint()
}
function rememberPaint(){
 if(!edition)return
 try{localStorage.setItem('sundrive.style.'+edition.id,JSON.stringify([paint,finishMode]))}catch{}
}
function applyStyle(c){
 let saved
 try{saved=JSON.parse(localStorage.getItem('sundrive.style.'+c.id))}catch{}
 const b=[...$('colors').children].find(v=>v.rgb===saved?.[0])||$('colors').children[c.paint]
 b.click();chooseFinish(Number.isInteger(saved?.[1])&&saved[1]>=0&&saved[1]<5?saved[1]:c.wing?4:0)
}
let edition=null,editionCabin=false,editionRequest=0
async function decodeEdition(car){
 if(car.parts)return
 const key=car.source||car.id,src=collectionFiles[key]
 let bytes
 if(src)bytes=Uint8Array.from(atob(src),v=>v.charCodeAt(0))
 else{
  const response=await fetch('vehicles/'+key+'.bin')
  if(!response.ok)throw Error('Missing vehicle')
  bytes=await response.arrayBuffer()
 }
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const view=new DataView(raw),parts=[]
 let pos=0,total=0
 while(pos<raw.byteLength){
  const flags=view.getUint32(pos,true),color=view.getUint32(pos+4,true)
  const count=view.getUint16(pos+8,true),faces=view.getUint16(pos+10,true)
  pos+=12;total+=faces
  if(!count||!faces||total>80000)throw Error('Invalid mesh')
  const v=new Float32Array(count*6)
  for(let j=0;j<count;j++)for(let k=0;k<3;k++,pos+=2)v[j*6+k]=view.getInt16(pos,true)*.0001
  if(flags&4096)for(let j=0;j<count;j++)for(let k=3;k<6;k++)v[j*6+k]=view.getInt8(pos++)/127
  const indices=new Uint32Array(faces*3)
  for(let k=0;k<indices.length;k++,pos+=2){
   const index=view.getUint16(pos,true)
   if(index>=count)throw Error('Invalid index')
   indices[k]=6*index
  }
  // The source rims use a single material across the lip, spokes and
  // barrel. Bake depth and face angle into the finish once per mesh.
  const rim=color===0xe3ddda
  const shade=rim?new Float32Array(faces):null
  if(rim)for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2]
   const x=Math.abs((v[a]+v[b]+v[c])/3),y=(v[a+1]+v[b+1]+v[c+1])/3-car.spec.radius,z=(v[a+2]+v[b+2]+v[c+2])/3
   const face=(car.source||car.id)==='m4'?(z>0?.931:.961):car.id==='f40'?(z>0?.946:.972):(z>0?1.043:1.063)
   const r=Math.hypot(y,Math.abs(z)-car.spec.wb/2)
   const ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vy=v[c+1]-v[a+1],vz=v[c+2]-v[a+2]
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
   const front=Math.abs(nx)/(Math.hypot(nx,ny,nz)||1)
   const gloss=.095+.68*front+.23*ny/(Math.hypot(nx,ny,nz)||1)
   shade[i/3]=r<.046?.12:x<face-(car.id==='f40'?(z>0?.074:.078):.069)?.115:gloss
  }
  parts.push({flags,color,v,indices,shade})
 }
 if(total<6000)throw Error('Empty vehicle')
 car.parts=parts
 // Bound decoded mesh memory. Vehicle bytes remain available through the browser cache.
 for(const other of collection)if(other!==edition&&other!==car&&!other.pending)delete other.parts
}
function buildEdition(car){
 for(const {flags,color,v,indices,shade} of car.parts){
  let c=color===0xe3ddda?alloys[alloy]:color===0x413941?hides[upholstery]||car.trim:color
  for(let j=0;j<indices.length;j+=3){
   let a=indices[j],b=indices[j+1],d=indices[j+2]
   if(editionCabin&&v[a+2]<1.05&&Math.abs(v[a])<.76)continue
   const tint=shade?shadeColor(c,shade[j/3]):color===0x99161b&&v[a+2]>0?0xabb7c1:c
   const mat=color===0x99161b&&v[a+2]<-1?led:flags

   E.tri(v[a],v[a+1],v[a+2],v[a+3],v[a+4],v[b],v[b+1],v[b+2],v[b+3],v[b+4],v[d],v[d+1],v[d+2],v[d+3],v[d+4],tint,mat,v[a+5],v[b+5],v[d+5])
  }
 }
 editionDetails(car)
 // Attach the home-island plate in the model's recessed rear panel.
 if(!car.forged&&car.id!=='aventador'){
  const bmw=(car.source||car.id)==='m4',y=bmw?.642:.579,z=bmw?-2.481:-2.122
  box(0,y-.012,z+.031,.41,.171,.058,0x111219,plastic)
  front(0,y,z,.38,.146,W,plate|plastic)
 }
}
function syncEdition(){
 const status=$('editionStatus')
 for(const c of collection)c.button?.setAttribute('aria-pressed',String(c===edition))
 status.textContent=edition?edition.name+'   /   '+edition.info+'   /   '+Math.round(models[vehicle].power/745.7)+' hp   /   '+models[vehicle].mass+' kg':Dispatch.state.edition?'Loading '+models[vehicle].name+'…':'Select a model to load it.'
}
async function selectEdition(c,restore=false){
 const id=++editionRequest,s=Dispatch.state
 const inGarage=!$('pausePane').hidden
 if(!restore&&!s.free&&!s.owned.includes(c.base)){
  $('editionStatus').textContent='Unlock with '+defaults[c.base].name+' in Fleet, or choose Free Roam.'
  return
 }
 $('editionStatus').textContent='Loading '+c.name+'…'
 try{await (c.pending??=decodeEdition(c))}catch(err){
  if(id===editionRequest)$('editionStatus').textContent='Model unavailable. Reconnect and tap to retry.'
  return
 }finally{delete c.pending}
 if(id!==editionRequest||s!==Dispatch.state)return
 if(!restore&&inGarage&&$('pausePane').hidden){syncEdition();return}
 if(restore){
  if(s.car!==c.base||s.edition!==c.id)return
  edition=c
  applyStyle(c);loadVehicle(c.base);describeCar();dirty=true
 }else{
  if(!Dispatch.choose(c.base,false,c)){
   $('editionStatus').textContent='Finish the current trip or rental before switching.'
   return
  }
  if(race)closeRace()
  applyStyle(c)
  selectAngle(0);garageAngle=.69;garageTilt=.086
  selectView(0);orbit=.33
  Dispatch.persist()
 }
 for(const b of $('garage').children)b.classList.remove('active')
 syncEdition()
}

// Small marque tiles stay sharp in driver view and turn with the steering wheel.
const crests={}
let scriptPlate
function makeCrests(){
 scriptPlate=texture(9,b=>{
  b.fillStyle='#12151c';b.fillRect(0,0,512,512)
  b.font='italic bold 22px Arial';b.textAlign='center'
  collection.forEach((c,i)=>{
   b.fillStyle='#e2e4e7'
   b.fillText(c.name.slice(c.name.indexOf(' ')+1),128+i%2*256,24+32*floor(i/2),221)
  })
 })
 for(const make of ['BMW','Ferrari','McLaren','Lamborghini','Porsche']){
  crests[make]=texture(8,b=>{
   b.fillStyle='#13141a';b.fillRect(0,0,256,256)
   const disk=(r,c)=>{b.fillStyle=c;b.beginPath();b.arc(128,128,r,0,tau);b.fill()}
   const lettering=(s,y,n,c)=>{b.fillStyle=c;b.font='bold '+n+'px Arial';b.textAlign='center';b.fillText(s,128,y,190)}
   if(make==='BMW'){
    disk(123,'#bec6cf');disk(116,'#101115');disk(82,'white')
    for(let a of [PI,0]){b.fillStyle='#198ee4';b.beginPath();b.moveTo(128,128);b.arc(128,128,80,a,a+PI/2);b.fill()}
    lettering('B M W',41,27,'white')
   }else if(make==='McLaren'){
    b.fillStyle='#fb5517';b.beginPath();b.moveTo(92,91);b.quadraticCurveTo(302,-32,207,115);b.quadraticCurveTo(246,36,92,91);b.fill()
    lettering('McLaren',159,48,'white')
   }else{
    b.translate(128,128)
    for(let i=0;i<2;i++){
     b.fillStyle=i===0?'#edbe61':make==='Ferrari'?'#ffdb19':make==='Porsche'?'#d8a543':'#151517'
     b.beginPath();b.moveTo(-110,-96);b.quadraticCurveTo(0,-130,110,-96);b.quadraticCurveTo(113,66,0,118);b.quadraticCurveTo(-113,66,-110,-96);b.fill()
     b.scale(.925,.925)
    }
    b.setTransform(1,0,0,1,0,0)
    if(make==='Lamborghini'){
     lettering('LAMBORGHINI',78,21,'#edbe61')
     b.fillStyle='#e6b45f';b.beginPath()
     for(let [x,y] of [[54,91],[86,115],[111,107],[163,112],[197,95],[179,123],[166,158],[176,179],[151,166],[141,139],[111,144],[98,176],[83,181],[96,139],[75,143]])b.lineTo(x,y)
     b.fill()
    }else{
     if(make==='Porsche'){
      for(let i=0;i<3;i++){b.fillStyle='#a51a17';b.fillRect(156,78+12*i,46,8);b.fillRect(62,133+12*i,41,8)}
      lettering('PORSCHE',67,26,'#211717')
     }else{
      for(let i=0;i<3;i++){b.fillStyle=['#238742','white','#e82827'][i];b.fillRect(48,44+6*i,160,6)}
      lettering('S   F',188,26,'#171619')
     }
     b.fillStyle='#19171c';b.beginPath()
     for(let [x,y] of [[99,98],[106,80],[123,77],[130,68],[146,92],[144,112],[160,136],[177,104],[170,141],[151,148],[162,169],[149,169],[129,144],[134,169],[120,169],[118,140],[125,124],[103,110],[92,129],[89,106],[103,101],[121,109],[118,90]])b.lineTo(x,y)
     b.fill()
    }
   }
  })
 }
}
// Find the rear deck surface on the actual model rather than assuming a
// common bumper location. Sample along the center line in model space.
function rearCrest(car){
 const y=car.spec.cab===1?1.03:car.make==='BMW'?.865:.733
 let z=0
 for(const {v,indices} of car.parts)for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  if(v[a+2]>-1||Math.abs(v[a])>.68)continue
  const u=v[b]-v[a],w=v[c]-v[a],h=v[b+1]-v[a+1],k=v[c+1]-v[a+1],det=u*k-w*h
  if(abs(det)<1e-9)continue
  const t=(-v[a]*k-w*(y-v[a+1]))/det,s=(u*(y-v[a+1])+h*v[a])/det
  if(t>=0&&s>=0&&t+s<=1)z=min(z,v[a+2]*(1-t-s)+t*v[b+2]+s*v[c+2])
 }
 return [y,z]
}
function editionDetails(car){
 const [badgeY,badgeZ]=car.crest??=rearCrest(car)
 if(badgeZ<-1.4){
  box(0,badgeY,badgeZ-.006,.067,.067,.024,0x202025,plastic)
  front(0,badgeY-.034,badgeZ-.019,.068,.068,W,crests[car.make]|plastic)
 }
 const {wb,hub,radius}=car.spec
 if(car.forged)for(let s of [-1,1])for(let d of [-1,1])wheel(s*(hub+.13),d*wb/2,s,radius)
 if(car.wing){
  const [y,z]=car.wing
  for(let s of [-1,1]){
   rod([s*.46,y-.38,z+.15],[s*.46,y,z],.027,.024,black,8,plastic)
   box(s*.896,y,z,.018,.125,.264,black,plastic)
   box(s*(hub+.124),.147,0,.071,.045,wb-.69,0x18191d,plastic)
  }
  for(let i=-9;i<=9;i++)box(i*.095,y+.0006*i*i,z,.096,.032,.227,0x252733,plastic)
 }
 if(editionCabin){
  if(!['elva-2021','f488'].includes(car.id)){
   const y=car.spec.cab===1?.427:seatDrop[buildID]
   for(let s of [-1,1])rod([s*.77,.873+y,.737],[s*.642,1.44+y,-.132],.046,.032,0x17181e,12,plastic)
  }
  const start=E.size()
  cockpit(-.39,0xc88c64,car.spec.ev);rearview()
  E.pose(start,0,(car.spec.cab===1?.427:buildID===2?-.05:0)+seatDrop[buildID],0,0,1)
 }
}

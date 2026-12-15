// Garage editions share an existing slot for audio, career ownership and upgrades.
// Geometry is local, indexed and loaded on demand. A single-file build embeds it.
const collectionFiles=/*vehicle-data*/{}
const collection=[
 {id:'aventador',base:13,name:'Lamborghini Aventador',paint:0,info:'V12  ·  AWD',spec:{wb:2.7,radius:.323,hub:.89,width:1.073,len:2.48,mass:1575,power:515000,drive:16200,limit:97,awd:.31}},
 {id:'f40',base:8,name:'Ferrari F40',paint:1,info:'Twin-turbo V8  ·  RWD',spec:{wb:2.522,radius:.33442,hub:.809,width:.99,len:2.31,mass:1254,power:352000,drive:11900,limit:90,awd:0,mu:1.14}},
 {id:'m4',base:11,name:'BMW M4 Competition',paint:9,info:'Twin-turbo six  ·  RWD',spec:{wb:2.858,radius:.367,hub:.791,width:.962,len:2.45,mass:1730,power:375000,drive:13300,limit:80,awd:0,mu:1.15}}
]
let edition=null,editionCabin=false,editionRequest=0
async function decodeEdition(car){
 if(car.parts)return
 const src=collectionFiles[car.id]
 let bytes
 if(src)bytes=Uint8Array.from(atob(src),v=>v.charCodeAt(0))
 else{
  const response=await fetch('vehicles/'+car.id+'.bin')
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
   const face=car.id==='m4'?(z>0?.931:.961):car.id==='f40'?(z>0?.946:.972):(z>0?1.043:1.063)
   const r=Math.hypot(y,Math.abs(z)-car.spec.wb/2)
   const ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vy=v[c+1]-v[a+1],vz=v[c+2]-v[a+2]
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
   const front=Math.abs(nx)/(Math.hypot(nx,ny,nz)||1)
   const gloss=.095+.68*front+.23*ny/(Math.hypot(nx,ny,nz)||1)
   shade[i/3]=r<.046?.12:x<face-(car.id==='f40'?(z>0?.074:.078):.069)?.115:gloss
  }
  parts.push({flags,color,v,indices,shade})
 }
 if(total<10000)throw Error('Empty vehicle')
 car.parts=parts
}
function buildEdition(car){
 for(const {flags,color,v,indices,shade} of car.parts){
  let c=color===0xe3ddda?alloys[alloy]:color
  for(let j=0;j<indices.length;j+=3){
   let a=indices[j],b=indices[j+1],d=indices[j+2]
   const tint=shade?shadeColor(c,shade[j/3]):color===0x99161b&&v[a+2]>0?0xabb7c1:c
   const mat=color===0x99161b&&v[a+2]<-1?led:flags

   E.tri(v[a],v[a+1],v[a+2],v[a+3],v[a+4],v[b],v[b+1],v[b+2],v[b+3],v[b+4],v[d],v[d+1],v[d+2],v[d+3],v[d+4],tint,mat,v[a+5],v[b+5],v[d+5])
  }
 }
 // Attach the home-island plate in the model's recessed rear panel.
 if(car.id!=='aventador'){
  const bmw=car.id==='m4',y=bmw?.642:.579,z=bmw?-2.481:-2.122
  box(0,y-.012,z+.031,.41,.171,.058,0x111219,plastic)
  front(0,y,z,.38,.146,W,plate|plastic)
 }
}
function syncEdition(){
 const status=$('editionStatus')
 for(const c of collection)c.button?.setAttribute('aria-pressed',String(c===edition))
 status.textContent=edition?edition.info+'   /   '+Math.round(models[vehicle].power/745.7)+' hp   /   '+models[vehicle].mass+' kg':'Select a model to load it.'
}
async function selectEdition(c,restore=false){
 const id=++editionRequest,s=Dispatch.state
 const inGarage=!$('pausePane').hidden
 if(!s.free&&!s.owned.includes(c.base)){
  $('editionStatus').textContent='Unlock with '+models[c.base].name+' in Fleet, or choose Free Roam.'
  return
 }
 $('editionStatus').textContent='Loading '+c.name+'…'
 try{await decodeEdition(c)}catch(err){
  if(id===editionRequest)$('editionStatus').textContent='Model unavailable. Reconnect and tap to retry.'
  return
 }
 if(id!==editionRequest||s!==Dispatch.state)return
 if(!restore&&inGarage&&$('pausePane').hidden){syncEdition();return}
 if(restore){
  if(s.car!==c.base||s.edition!==c.id)return
  edition=c;Object.assign(models[c.base],c.spec,{name:c.name})
  if(s.upgrades[c.base]?.includes('Motor'))models[c.base].power*=1.18
  if(s.upgrades[c.base]?.includes('Tires'))models[c.base].mu*=1.08
  loadVehicle(c.base);describeCar();dirty=true
 }else{
  if(!Dispatch.choose(c.base,false,c)){
   $('editionStatus').textContent='Finish the current trip or rental before switching.'
   return
  }
  if(race)closeRace()
  $('colors').children[c.paint].click()
  selectAngle(0);garageAngle=.69;garageTilt=.086
  selectView(0);orbit=.33
  Dispatch.persist()
 }
 for(const b of $('garage').children)b.classList.remove('active')
 syncEdition()
}

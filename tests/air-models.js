// Exercise the actual Sundrive flight renderer with each airframe at both
// detail levels. Set SCENES to a directory to save real in-engine views.
const fs=require('node:fs'),harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1500));process.exitCode=1})
async function check(){
 const seedCode=code.replace('Dispatch.init()',`globalThis.test={A:Aviation,E,T:Transit,F:AirModels,L:Lands,D:Dispatch,
  probe(p){x=p.x;z=p.z;yaw=angle=p.yaw;frame=null;Dispatch.stage(p);E.rewind(dynamicStart);Lands.invalidate();Lands.scene({car:0},p);return E.size()},
  getDynamic:()=>dynamicStart, move(u,v,a){x=u;z=v;yaw=angle=a;speed=0;dirty=true;frame=null;draw()},
  stage(p){x=p.x;z=p.z;yaw=angle=p.yaw;frame=null;Dispatch.stage(p);Dispatch.flightDraw()}
 };Dispatch.init()`).replace('return {init,open,tick,roadStep,choose','return {stage(p){plane=p},init,open,tick,roadStep,choose')
 const canvas=Object.getPrototypeOf(create('canvas'))
 canvas.getContext=function(k){this.width=+this.getAttribute('width')||300;this.height=+this.getAttribute('height')||150;return sheet(this).getContext(k)}
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 global.confirm=()=>true
 await eval(seedCode)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 const {A,E,T,F,D,L}=test
 const save=name=>{
  if(process.env.SCENES)fs.writeFileSync(process.env.SCENES+'/'+name+'.webp',$('screen').tile.toBuffer('image/webp',94))
 }
 const btn=[...$('dispatch').querySelectorAll('button')].find(s=>s.textContent.startsWith('Free Roam'))
 if(btn)btn.click()
 if(process.env.PROBE){
  const p=A.start(8,0,false,0)
  console.log("static",test.getDynamic())
  for(const u of [-2120,-1640,-485,0,1360,1800,2000,2220,2414,2610,2840,3200,3860,4500,5120,6220,6490,6820,7100]){
   let peaks=[]
   for(const v of [0,232,375,520,-535]){
    Object.assign(p,{camera:1,x:T.P+u,z:T.Z+v,y:T.H,gear:true,gearDown:1,ground:true,lights:true})
    peaks.push(test.probe(p))
   }
   assert(Math.max(...peaks)<1790000)
   console.log(u,...peaks)
  }
  return
 }
 const road=[[T.P-1620,T.Z+228,0,'lobby'],[T.P-1578,T.Z+248,3.141,'shed'],[T.P-1756,T.Z+310,1.44,'hotel'],[T.P+452,T.Z-420,3.39,'remote'],[T.P-436,T.Z-720,0,'satellite'],[T.P+163,T.Z+214,-1.12,'gate'],[T.P,T.Z+200,0,'apron']]
 for(const [a,b,c,name] of road){test.move(a,b,c);save(name)}
 for(const m of A.types){
  const id=m.id
  if(process.env.IDS&&!process.env.IDS.split(',').includes(String(id)))continue
  // Check physical extents and rig channels on the actual shipping
  // payload, separately from the screen-space smoke test below.
  const mesh=fs.readFileSync('dist/aircraft/flight-'+id+'.bin')
  const n=mesh.readUInt16LE(4),nf=mesh.readUInt16LE(6),scale=mesh.readUInt16LE(10)
  const atPos=12+mesh.readUInt16LE(8)*4
  let lo=1e6,hi=-1e6,back=1e6,nose=-1e6
  const channels=new Set()
  for(let i=0;i<n;i++){
   const x=mesh.readInt16LE(atPos+i*6)/scale,z=mesh.readInt16LE(atPos+i*6+4)/scale
   lo=Math.min(lo,x);hi=Math.max(hi,x);back=Math.min(back,z);nose=Math.max(nose,z)
   const j=atPos+n*9+nf*6+i
   if(mesh[j+n])channels.add(mesh[j])
  }
  assert(Math.abs((hi-lo)-m.span)<.06,m.name+' span')
  assert(Math.abs((nose-back)-m.length)<.06,m.name+' length')
  for(const part of [3,4,6,7])assert(channels.has(part),m.name+' missing control '+part)

  const p=A.start(id,0,false,0)
  Object.assign(p,{camera:1,x:T.P-1639,z:T.Z,y:T.H,gear:true,gearDown:1,ground:true,lights:true})
  const start=test.getDynamic()
  E.rewind(start)
  L.airframe(p,true)
  assert(E.size()>start+100)
  const at=performance.now()
  await F.load(id)
  assert(F.ready(id),m.name+' missing payload')
  const load=performance.now()-at
  let cost=0,tris=0
  for(let j=0;j<5;j++){
   E.rewind(start)
   p.fan+=.61
   const time=performance.now()
   F.draw(p,false)
   cost+=performance.now()-time
   tris=E.size()-start
   assert(tris>2500&&tris<(id===7||id===12||id===14?53000:23000),m.name+' unexpected triangle budget '+tris)
  }
  test.stage(p)
  assert(E.size()<1790000)
  save('depart'+id)
  const d=m.length
  Object.assign(p,{camera:6,flyby:{x:p.x+d*.41,z:p.z+d*.73,y:p.y+d*.156,end:9999}})
  test.stage(p)
  save('side'+id)
  p.camera=1
  const high=E.size()
  Object.assign(p,{x:T.P-838,z:T.Z,y:T.H+61,alt:61,gear:false,gearDown:0,ground:false,roll:.08,pitch:.045,ias:74,flapTravel:.25})
  test.stage(p)
  save('cruise'+id)
  console.log(id,m.name,tris,high,load.toFixed(1)+' ms asset',(cost/5).toFixed(2)+' ms geometry')
 }
}

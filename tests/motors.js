// NODE_PATH must include node-web-audio-api. Optional argument is a folder
// for mono 44.1 kHz float32 samples of each engine before master compression.
const {OfflineAudioContext}=require('node-web-audio-api')
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('src/motors.js','utf8')
const physics=fs.readFileSync('src/physics.js','utf8')
const designer=process.argv.includes('--designer'),garage=designer||process.argv.includes('--garage'),recorded=process.argv.includes('--recorded')
const banks=fs.readFileSync('src/resonance.js','utf8')
const catalogue=fs.readFileSync('src/collection.js','utf8').split('const defaults=')[0]
const {models,profiles,create,createFieldAudio,gearFor,gearRPM,builds,select}=new Function(`
 const {min,max,abs,sin,cos}=Math,clamp=(a,b,c)=>min(c,max(a,b))
 ${physics}
 ${banks}
 ${source}
 ${designer?fs.readFileSync('src/x7.js','utf8').split('const localDriver=')[0]:garage?catalogue:'const collection=[]'}
 let edition=null
 return {
  models,profiles:motorProfiles,create:createPowertrain,createFieldAudio,gearFor,gearRPM,
  builds:${designer?"designerList.map(c=>({...c,id:'designer-'+c.key,spec:{...models[c.base],ev:!c.sound[1],power:c.kw*1000,limit:c.limit,mass:c.mass}}))":"collection.map(c=>({...c,sound:carVoice(c)}))"},
  select(c,index){
   edition=c
   vehicle=c?.base??index
   if(typeof physicsMode!=='undefined')physicsMode=2
   if(c)models[vehicle]={...c.spec,name:c.name}
  }
 }
`)()
if(!garage)models.push(...['Parcel','Semi','Bus','Links'].map((name,i)=>({name,ev:i===3,power:[155000,420000,270000,10500][i],mass:[2390,8400,10200,430][i]})))
const rate=44100
async function render(i){
 const car=garage?builds[i]:null
 select(car,i)
 const model=car?{...car.spec,name:car.name}:models[i],p=car?.sound||profiles[i]
 assert.equal(!p[1],!!model.ev)
 const context=new OfflineAudioContext(1,rate*4.5,rate)
 let now=0,bursts=0
 const ac=new Proxy(context,{get(o,k){
  if(k==='currentTime')return now
  if(k==='createOscillator'&&now>0)bursts++
  const value=o[k]
  return typeof value==='function'?value.bind(o):value
 }})
 const noise=context.createBuffer(1,rate*3,rate),data=noise.getChannelData(0)
 for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
 const dest=context.destination
 const field=recorded?createFieldAudio(ac,{motor:dest,exhaust:dest,turbo:dest},true,
   async group=>fs.readFileSync('dist/audio/'+group+'.sfx')):null
 const motor=create(ac,dest,noise,{},field)
 field?.preload('contact')
 for(let j=0;j<270;j++){
  now=j/60
  const a=Math.max(0,Math.min(31,(now-.32)*11)-Math.max(0,now-3.16)*7)
  const gear=gearFor(a)
  field?.begin()
  motor(car?car.base:i,a,now>.32&&now<3.16?1:0,now>3.4?.7:0,gear,gearRPM(a),0,0,now<4.31)
  field?.finish()
  if(field&&j===0)await field.ready()
  if(field&&j===170)assert(field.active()>0,'no recorded layer '+model.name)
 }
 assert.equal(bursts===0,!!model.ev)
 const audio=(await context.startRendering()).getChannelData(0)
 let peak=0,power=0
 for(const s of audio){peak=Math.max(peak,Math.abs(s));power+=s*s}
 const rms=Math.sqrt(power/audio.length)
 console.log(model.name,p[0],rms.toFixed(3),peak.toFixed(3),bursts)
 assert(rms>.006&&peak<1.55)
 if(process.env.SAMPLES&&garage)fs.writeFileSync(process.env.SAMPLES+'/car-'+car.id+'.raw',Buffer.from(audio.buffer))
 if(process.argv[2]&&!process.argv[2].startsWith('--')&&!garage)fs.writeFileSync(process.argv[2]+'/'+i+'.raw',Buffer.from(audio.buffer))
}
;(async()=>{
 const count=garage?builds.length:models.length
 const bank=garage?builds.map(c=>c.sound):profiles
 assert.equal(bank.length,count)
 assert.equal(new Set(bank.map(p=>p.slice(1).join())).size,count)
 for(let j=0;j<count;j++)await render(j)
})().catch(e=>{console.error(e);process.exitCode=1})

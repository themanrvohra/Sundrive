// NODE_PATH must include node-web-audio-api. Optional argument is a folder
// for mono 44.1 kHz float32 samples of each engine before master compression.
const {OfflineAudioContext}=require('node-web-audio-api')
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('src/motors.js','utf8')
const physics=fs.readFileSync('src/physics.js','utf8')
const garage=process.argv.includes('--garage')
const catalogue=fs.readFileSync('src/collection.js','utf8').split('const defaults=')[0]
const {models,profiles,create,gearFor,ratios,builds,select}=new Function(`
 const {min,max,abs}=Math,clamp=(a,b,c)=>min(c,max(a,b))
 ${physics.slice(0,physics.indexOf('const wheelRise'))}
 ${physics.slice(physics.indexOf('const ratios='),physics.indexOf('const gearRPM='))}
 ${physics.match(/const smooth=.*$/m)[0]}
 ${source}
 ${garage?catalogue:'const collection=[]'}
 let edition=null
 return {
  models,profiles:motorProfiles,create:createPowertrain,gearFor,ratios,
  builds:collection.map(c=>({...c,sound:carVoice(c)})),
  select(c){edition=c}
 }
`)()
if(!garage)models.push(...['Parcel','Semi','Bus','Links'].map((name,i)=>({name,ev:i===3})))
const rate=44100
async function render(i){
 const car=garage?builds[i]:null
 select(car)
 const model=car?{name:car.name,...car.spec}:models[i],p=car?.sound||profiles[i]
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
 const motor=create(ac,context.destination,noise)
 for(let j=0;j<270;j++){
  now=j/60
  const a=Math.max(0,Math.min(31,(now-.32)*11)-Math.max(0,now-3.16)*7)
  const gear=gearFor(a)
  motor(car?car.base:i,a,now>.32&&now<3.16?1:0,now>3.4?.7:0,gear,Math.max(.09,a/ratios[gear-1]),0,0,now<4.31)
 }
 assert.equal(bursts===0,!!model.ev)
 const audio=(await context.startRendering()).getChannelData(0)
 let peak=0,power=0
 for(const s of audio){peak=Math.max(peak,Math.abs(s));power+=s*s}
 const rms=Math.sqrt(power/audio.length)
 console.log(model.name,p[0],rms.toFixed(3),peak.toFixed(3),bursts)
 assert(rms>.006&&peak<1.55)
 if(process.argv[2]&&!garage)fs.writeFileSync(process.argv[2]+'/'+i+'.raw',Buffer.from(audio.buffer))
}
;(async()=>{
 const count=garage?60:models.length
 const bank=garage?builds.map(c=>c.sound):profiles
 assert.equal(bank.length,count)
 assert.equal(new Set(bank.map(p=>p.slice(1).join())).size,count)
 for(let j=0;j<count;j++)await render(j)
})().catch(e=>{console.error(e);process.exitCode=1})

// npm install --no-save node-web-audio-api
// Check every packaged cue, loop transitions, cold loading, caching and
// actual stereo Web Audio playback with no audio hardware or network.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {OfflineAudioContext}=require('node-web-audio-api')
const text=name=>fs.readFileSync(name,'utf8')
const voices=text('src/motors.js')
const bankLib=text('src/resonance.js')
const {make,decode,profiles}=new Function(voices+'\n'+bankLib+'\nreturn {make:createFieldAudio,decode:decodeSoundBank,profiles:garageVoices}')()
const file=name=>fs.readFileSync('dist/audio/'+name+'.sfx')
const manifest=JSON.parse(text('tools/audio-sources.json'))
const packets=new Map()
const reports=new Map()
let cueCount=0
function measure(data){
 let e=0,peak=0
 for(const s of data){e+=s*s;peak=Math.max(peak,Math.abs(s))}
 return {rms:Math.sqrt(e/data.length),peak}
}
function testDecode(ctx){
 for(const source of Object.values(manifest)){
  assert.equal(source.license,'https://creativecommons.org/publicdomain/zero/1.0/')
  assert(source.page.startsWith('https://')&&source.sha256.match(/^[a-f0-9]{64}$/))
  for(const [name,id,start,end,join] of source.clips){
   if(!packets.has(name))packets.set(name,decode(ctx,file(name)))
   const pcm=packets.get(name)[id].getChannelData(0),{rms,peak}=measure(pcm)
   assert(rms>.001&&rms<.47&&peak<=1&&Number.isFinite(peak),name+'/'+id+' has bad audio levels')
   if(join){
    // The seam should be comparable with a normal sample-to-sample jump.
    let delta=0
    for(let k=1;k<pcm.length;k++)delta+=(pcm[k]-pcm[k-1])**2
    const seam=Math.abs(pcm[0]-pcm.at(-1))
    assert(seam<.015+9*Math.sqrt(delta/pcm.length),name+'/'+id+' loop seam')
   }
   cueCount++
  }
 }
 const total=[...packets.values()].reduce((n,v)=>n+Object.keys(v).length,0)
 assert.equal(total,cueCount)
 assert.throws(()=>decode(ctx,file('six').subarray(0,252)))
 console.log(Object.keys(manifest).length,'source files,',cueCount,'cues,',packets.size,'banks')
}
async function test(){
 const rate=44100,ctx=new OfflineAudioContext(2,rate*14,rate)
 testDecode(ctx)
 let now=0
 const ac=new Proxy(ctx,{get(o,k){
  if(k==='currentTime')return now
  const v=o[k];return typeof v==='function'?v.bind(o):v
 }})
 const outputs={}
 for(const key of ['motor','exhaust','turbo','road','ambient','weather','navigation','traffic','ui','effects','collision','plane','cockpit'])outputs[key]=ctx.destination
 const read=async name=>{
  reports.set(name,(reports.get(name)||0)+1)
  return file(name)
 }
 const a=make(ac,outputs,true,read)
 assert.equal(reports.size,0)
 a.preload('contact');a.preload('contact');await a.ready()
 assert.equal(reports.get('contact'),1)
 const cars=['m4','f40','mustang','sprinter','micra','cyber']
 for(const [k,id] of cars.entries()){
  const p=[id,...profiles[id]]
  for(let j=0;j<60;j++){
   const u=j/60
   now=k+u
   a.begin()
   a.motor(id,p,p[2]+(p[3]-p[2])*u,u,u*38,.35*u,false)
   a.finish()
   await a.ready()
  }
 }
 for(let i=0;i<120;i++){
  now=6+i/60
  a.begin()
  a.drive({speed:29,rough:i<45,sand:i<20,wet:.8,brakeCycle:i<19,rain:1,storm:true,surf:.5,city:.2,birds:.4,
   airport:.27,horn:i>66&&i<76,blink:i<27,turn:'Left',falls:.5,crickets:.8,
   ripples:.4,leaves:.55,grass:i>28,joint:Math.floor(i/30),wheelbase:2.67})
  a.traffic(0,14,5,35,-.78,2)
  a.finish()
  await a.ready()
 }
 // In OfflineAudioContext, onended callbacks wait for startRendering().
 // Release the previous scene's pending transients before the impact.
 a.clear()
 assert(a.collision(.95))
 for(const [k,id] of [0,2,3,8].entries()){
  const p={ground:true,id,camera:0,gear:true,flaps:2,gearDown:1,engine:true,battery:true}
  for(let j=0;j<60;j++){
   now=8+k+j/60
   p.spool=j/60;p.vx=j;p.vz=0;p.ground=j<7||j>54;p.reverse=j>54
   a.flight(p,{length:k===3?43:12,prop:k!==3},{doppler:1.08,falloff:.85},0)
   await a.ready()
  }
 }
 assert.deepEqual([...reports.keys()].sort(),[...packets.keys()].sort())
 assert(a.loaded().length<=7)
 now=12;a.enable(false)
 assert.equal(a.active(),0);assert.equal(a.loaded().length,0)
 const result=await ctx.startRendering(),left=result.getChannelData(0),right=result.getChannelData(1)
 for(let j=0;j<12;j++){
  const {rms,peak}=measure(left.slice(j*rate,(j+1)*rate))
  assert(rms>.002&&peak<1.5,'Signal range '+j+' '+rms+' '+peak)
  console.log(cars[j]||['Road','Rain','Piston','Turboprop','Twin','Jet'][j-6],rms.toFixed(4),peak.toFixed(4))
 }
 assert(measure(left.slice(13*rate)).peak<.0001)
 assert(left.some((v,i)=>Math.abs(v-right[i])>.001))
 if(process.env.MIX_RAW)fs.writeFileSync(process.env.MIX_RAW,Buffer.from(left.buffer))
 const broken=make(ac,outputs,true,async()=>new Uint8Array(4))
 broken.preload('contact');await broken.ready()
 assert.equal(broken.loaded().length,0)
 console.log('Stereo, bank cache, corrupt bank rejection and sample mute OK')
}
test().catch(error=>{console.error(error);process.exitCode=1})

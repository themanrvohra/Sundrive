// Exercise the full synthesis graph without speakers or a browser.
const {OfflineAudioContext}=require('node-web-audio-api'),fs=require('node:fs')
const assert=require('node:assert/strict')
const lib=['transit','aero','propulsion'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
const {Aviation:A,aircraftSound}=new Function(lib+'\nreturn {Aviation,aircraftSound}')()
async function check(m){
 const rate=44100,ctx=new OfflineAudioContext(1,rate*6,rate)
 let t=0,seed=55
 const ac=new Proxy(ctx,{get(o,k){
  if(k==='currentTime')return t
  const v=o[k]
  return typeof v==='function'?v.bind(o):v
 }})
 const noise=ac.createBuffer(1,rate*3,rate)
 const samples=noise.getChannelData(0)
 for(let j=0;j<samples.length;j++)samples[j]=(seed=seed*16807%2147483647)/1073741824-1
 const graph=aircraftSound(ac,ctx.destination,ctx.destination,noise)
 const p=A.start(m.id,0,true,0)
 for(let j=0;j<360;j++){
  t=p.elapsed=j/60
  p.engine=p.battery=t>.4;p.spool=Math.min(1,Math.max(0,t-.4)*.54)
  p.camera=t<2?0:t<3?1:t<5?6:1
  p.x=t*75;p.vx=p.ias=75;p.ground=t<1.3||t>4.9;p.reverse=t>4.9
  p.flyby={x:300,y:p.y,z:p.z+25}
  p.gear=t<1.5||t>4.5;p.gearDown=Math.min(1,Math.max(0,2.5-t,t-4.5))
  const params=graph.update(p,m,t<5.35)
  if(j===200)assert(params.doppler>1)
  if(j===280)assert(params.doppler<1)
 }
 const data=(await ctx.startRendering()).getChannelData(0)
 const rms=(a,b)=>Math.sqrt(data.slice(rate*a,rate*b).reduce((p,v)=>p+v*v,0)/((b-a)*rate))
 const power=rms(2.4,3),approach=rms(3.8,4.2)
 assert(rms(0,.3)===0&&rms(5.76,6)<.0001&&rms(.5,1)>.001)
 assert(power>.015&&approach>0)
 const peak=data.reduce((p,v)=>Math.max(p,Math.abs(v)),0)
 assert(peak<1&&Number.isFinite(peak))
 console.log(m.name,'RMS',power.toFixed(4),'peak',peak.toFixed(4))
}
;(async()=>{for(const m of A.types)await check(m)})()

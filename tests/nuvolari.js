// CHROMIUM=/path/to/chromium node tests/nuvolari.js
// Set SCENES to an existing directory to keep the rendered frames.
const {readFileSync,writeFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  const file=process.env.AUDI||'dist/coach/audi.sdc'
  await page.route('http://localhost/**',route=>route.fulfill(route.request().url().endsWith('sdc')?
   {body:readFileSync(file)}:{contentType:'text/html',body:'<canvas width="820" height="354"></canvas>'}))
  await page.goto('http://localhost/')
  await page.addScriptTag({path:'dist/coach/driver.js'})
  const source=readFileSync('src/x7.js','utf8')
  await page.addScriptTag({content:source.slice(source.indexOf('function calibrateCockpit('),source.indexOf('const localDriver='))})
  const measures=await page.evaluate(async()=>{
   const renderer=OriginalDriver.create()
   const rig=await OriginalDriver.load(new Uint8Array(await (await fetch('/audi.sdc')).arrayBuffer()))
   calibrateCockpit(rig)
   renderer.set(rig)
   const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
   const corners=rig.wheels.map(w=>{
    const stats=w.roll.children.map(part=>{
     const p=part.geometry.attributes.position.array
     let r=0,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity
     for(let i=0;i<p.length;i+=3){
      const y=p[i+1],z=p[i+2]
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z)
      r=Math.max(r,Math.hypot(y,z))
     }
     return {name:part.material.name,r,off:Math.hypot(minY+maxY,minZ+maxZ)/2}
    })
    const tire=stats.find(p=>p.name==='tire')
    return {offset:tire.off,disc:stats.find(p=>p.name==='brake_disk').off,
     radius:w.radius,r:Math.max(...stats.map(p=>p.r)),
     knuckle:w.yaw.children.some(p=>p.material?.name==='metal_red')}
   })
   window.frame=(side,angle,steering)=>{
    const v={w:820,h:354,f:790,dx:side*5.96,dy:.73,dz:0,a:-side*Math.PI/2,pitch:.015,yaw:0,cam:1,steering,
     wheelRoll:rig.wheels.map(w=>angle*.3003/w.radius),wheelRise:[0,0,0,0],wb:2.6022,
     dive:0,roll:0,curb:0,curbRoll:0,curbPitch:0,grade:0,gradeX:0,flip:0,flipHeight:0,sunHeight:.84,sunZ:-.6}
    ctx.fillStyle='#8398ac';ctx.fillRect(0,0,820,354)
    renderer.render(ctx,v)
    rig.root.updateMatrixWorld()
    const centers=rig.wheels.map(w=>w.roll.localToWorld(w.center.clone().set(0,0,0)).distanceTo(w.center))
    return [canvas.toDataURL('image/jpeg',.94),centers,rig.wheels.map(w=>[w.yaw.rotation.y,w.roll.rotation.x])]
   }
   return corners
  })
  console.log('Wheel offsets (mm)',measures.map(c=>(c.offset*1000).toFixed(3)))
  for(const side of [-1,1])for(const [i,t] of [[0,0],[1,Math.PI/2],[2,Math.PI],[3,1.5*Math.PI],[4,Math.PI*2],[5,-.8]]){
   const [url,centers,turns]=await page.evaluate(([s,i,t])=>frame(s,t,i===5?s*.44:0),[side,i,t])
   if(process.env.SCENES)writeFileSync(process.env.SCENES+'/wheel'+side+'_'+i+'.jpg',Buffer.from(url.split(',')[1],'base64'))
   assert(centers.every(d=>d<.000001))
   if(i===5)assert(turns.slice(0,2).every(([a])=>Math.abs(a)>.3)&&turns.slice(2).every(([a])=>!a))
   for(let j=0;j<4;j++)assert(Math.abs(turns[j][1]*measures[j].radius+t*.3003)<1e-6)
  }
  for(const c of measures)assert(c.knuckle&&c.offset<.0001&&c.disc<.00012&&Math.abs(c.radius-c.r)<.0002,JSON.stringify(c))
  console.log('Four concentric hubs, independent tire radii, fixed calipers, steering, reverse and full revolution passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

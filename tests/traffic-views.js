// Run node tests/traffic-views.js [dist/index.html] after building.
// Optional SCENES points at an existing directory for the comparison sheets.
const fs=require('node:fs')
const setup=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',setup+';return ('+views.toString()+')()')(require,process).catch(error=>{
 console.error(String(error.stack).slice(0,1200))
 process.exitCode=1
})
async function views(){
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 const probe=code.replace('Dispatch.init()',`globalThis.views={
  fleet,closeTraffic,
  render(donor,range,a,lit,W,H,atScale){
   // Isolate one traffic car in an empty part of the map. Distance from
   // the player selects the shell. Camera distance controls magnification.
   E.rewind(dynamicStart)
   const b={x:12800,z:0,a,donor,bodyColor:0x999fa7,braking:lit,rolls:[1,2,3,4]}
   x=b.x;z=-range;low=ultra=superUltra=rain=false
   E.clearBeams(x,z)
   climate=lit?6:0
   showTraffic(b,false,false)
   // Hold ambient lighting and exposure fixed while switching the lamps.
   climate=0
   const d=atScale?range:8.5,up=atScale?1.85:1.35
   const tilt=Math.atan2(up-.85,d),focal=atScale?960:W*(a===0||a===PI?1.98:1.28)
   E.conditionsNow(1,0,0,0,-1,1,0,0,0)
   setCoat();E.lamps(0);E.atmosphere(0,glassShade,0)
   E.settings(1,0,0,lights(0),lights(1),0,0,0,1,0,1,models[vehicle].wb,0)
   E.localCamera(0,0,E.size())
   const p=E.render(W,H,focal,x,up,-d,0,1,sin(tilt),cos(tilt),x,z,0,1,0x999fa7,0,0,dynamicStart,1,false,E.size())
   E.localCamera(0,0,-1)
   return new Uint8ClampedArray(E.memory.buffer,p,W*H*4).slice()
  }
 };Dispatch.init()`)
 await eval(probe)
 assert(lastTick,$('load').textContent)
 const {fleet,closeTraffic,render}=global.views
 await closeTraffic()
 const W=240,H=156
 let minimum=Infinity
 for(const car of fleet){
  assert(car.fine,car.id+' close shell missing')
  for(const range of [7,39,120])for(const a of [0,Math.PI]){
   const off=render(car,range,a,false,W,H,false)
   const on=render(car,range,a,true,W,H,false)
   const pixels=[0,0]
   for(let i=0;i<on.length;i+=4){
    const u=i/4%W
    if(Math.abs(u-W/2)<8)continue
    if(Math.abs(off[i]-on[i])>16||Math.abs(off[i+2]-on[i+2])>16)pixels[+(u>W/2)]++
   }
   minimum=Math.min(minimum,...pixels)
   assert(Math.min(...pixels)>3,[car.id,range,a?'headlights':'brake lamps',...pixels].join(' '))
  }
 }
 console.log(fleet.length+' vehicles, three detail levels, both ends, both sides. Minimum lamp coverage '+minimum+' pixels at common magnification.')
 if(!process.env.SCENES)return
 for(let offset=0;offset<fleet.length;offset+=9){
  const cars=fleet.slice(offset,offset+9),width=286,height=164
  const output=createCanvas(width*5,height*cars.length),g=output.getContext('2d')
  for(const [j,car] of cars.entries()){
   for(const [i,d] of [7,39,120,80,150].entries()){
    const scaled=i>=3,px=i*width,py=j*height
    g.putImageData(new ImageData(render(car,d,.62,false,width,height,scaled),width,height),px,py)
    g.fillStyle='#161921';g.font='12px sans-serif'
    g.fillText(car.id+'   '+d+' m'+(scaled?'   at scale':''),px+8,py+15)
   }
  }
  fs.writeFileSync(process.env.SCENES+'/traffic-'+(1+offset/9)+'.png',output.toBuffer('image/png'))
 }
}

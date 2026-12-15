// Capture the engine's own rendered views, using a small virtual camera dolly.
// Run from the repository root with a built dist. No network, no overlays.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+album.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1})
async function album(){
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 const {Image}=require('@napi-rs/canvas')
 const getCanvas=Object.getPrototypeOf(create('canvas'))
 getCanvas.getContext=function(k){
  this.width=+this.getAttribute('width')||300;this.height=+this.getAttribute('height')||150
  return sheet(this).getContext(k)
 }
 const dir=process.env.SCENES
 fs.mkdirSync(dir,{recursive:true})
 let album,shot
 const source=code.replace('let X=x-A*d,Z=z-B*d','let X=x-A*d,Z=z-B*d; if(shot){X-=B*shot.offset; Z+=A*shot.offset; f*=shot.zoom}')
 .replace('Dispatch.init()',`album={collection,pause,chooseFinish,paintChoice,
  render({X,Z,cl,a,turn,offset,zoom,carColor,t,height}) {
   w=canvas.width=+process.env.WIDTH||1040; h=canvas.height=Math.round(w*.55)
   cam=0;frame=null;clock=t;traffic=false;walkers=true;superUltra=ultra=true;low=balanced=false
   x=X;z=Z;angle=a;yaw=a-turn;orbit=0;tilt=height
   clearDynamics();changeSky(cl);lightMode=1;paintChoice(carColor);chooseFinish(5)
   dirty=true;draw()
  }};Dispatch.init()`)
 await eval(source)
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 $('dispatch').querySelector('button').click()
 const cars=[['f40',0xce2218],['aventador',0xff990b],['taycan',0x99b7ca],['m2',0x315687]]
 for(let [id,carColor] of cars){
  let car=album.collection.find(c=>c.id===id)
  if(!car||process.env.MODEL&&process.env.MODEL!==id)continue
  album.pause(true);await car.button.onclick();album.pause(false)
  for(const [i,[X,Z,a,turn,cl,offset,zoom,height]] of [
   [2.6,30,.08,-.71,0,1.64,1.39,-.114],
   [2.6,66,.16,2.56,0,1.77,1.32,-.159],
   [2.6,-147,-.1,.63,8,1.69,1.33,-.127],
   [2.55,310,0,-.74,0,1.69,1.41,-.125],
   [1.5,-2088,.16,2.42,0,1.79,1.41,-.17],
   [2.58,-78,0,.63,3,1.78,1.36,-.106]
  ].entries()){
   if(process.env.SHOT&&+process.env.SHOT!==i)continue
   album.render(shot={X,Z,cl,a,turn,offset,zoom,carColor,t:17.5,height})
   fs.writeFileSync(dir+'/'+id+i+'.webp',$('screen').tile.toBuffer('image/webp',94))
   global.gc?.()
  }
 }
}

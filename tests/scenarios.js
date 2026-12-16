// Optional CPU quality checks using the actual generated textures and WASM.
// node tests/scenarios.js <directory for renders> [cars]
const fs=require('fs'),assert=require('assert'),path=require('path')
const {createCanvas,ImageData}=require('@napi-rs/canvas')
const out=process.argv[2]
if(!out)throw Error('Specify an output directory')
fs.mkdirSync(out,{recursive:true})
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const E=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('vendor/engine.wasm'))).exports
const game=read('game').replace(/^await loadStage.*$/gm,'')
function part(first,last){
 let a=game.indexOf(first),b=game.indexOf(last,a+1)
 assert(a>=0&&b>a,first+last)
 return game.slice(a,b)
}
const production=['world','geometry','car','physics','collection','impacts','roadfleet','footpaths','actors','events','gps','gpu','region','approach','districts','frontier','marina']
 .map(n=>n==='gps'?read(n).split('const landmarks=')[0]:read(n)).join('\n')
const test=`
const $=id=>({textContent:id==='district'?'Downtown':'',hidden:true,setAttribute(){}})
const document={createElement:()=>createCanvas(2,2)}
const canvas=createCanvas(800,450),ctx=canvas.getContext('2d')
`+production+part('world();','await new Promise(ready=>')+
 part('let x=2.57','function resize')+part('const conditions=','const driveNotes')+
 part('const headlight=','const selectTab')+part('let exposureLevel','function refreshHour')+
 part('function collision(','let lastPaint=')+`
function sound(){}function instruments(){}
let rainDetail=1,bladePhase=0,wiperSetting=0,lightMode=0,km=false,ac=null,fovScale=1
let row=0
const scenes=[
 ['tide',-218,-2920,-1.96,0,9],['cascade',935,2003,Math.PI,1,9],['cycleway',143,-2788.55,Math.PI/2,1,1],['sandbar',168,-2851,-2.31,1,2],['strand',-706,-2893,1.57,0,3,4],['falls',940,2094,Math.PI,1],['egret',955,2057,3.36,1,1],['airfield',719,3877,-1.16,1],['apron',784,3937,-2.53,0],['runway',449,3966,1.57,1],['midday',2.57,31,0,1],['downtown-night',2.57,31,0,6],
 ['shopfront',5.7,27,1.571,1],['terrace',72,-62,-1.56,1],['wetSand',-221,-2919,-1.1,1],
 ['estates',942,765.5,1.571,1],['residential',2.57,537,0,0],
 ['freeway',2.7,1285,0,1,3,0,67.056],['sunrise',2.6,2720,0,0,4],
 ['summit',-2.64,3395,Math.PI,1,5],['coast',422.5,1250,0,1,12],
 ['storm',2.57,31,0,4,14,2],['night-rain',2.57,31,0,7,15],['port',1468.5,-1596,.975,1,12],
 ['cockpit',2.57,31,0,0,0,2],['classic',2.57,31,0,5,6,2],
 ['bridge',2.57,198,0,0,3,4],['west-tunnel',-790,2142,-1.571,1,11],
 ['maximum',2.57,31,0,0,13],['tracking',2.57,696,0,1,11,4]]
const times={}
function renderScene([name,X,Z,A,q,i=0,view=0,v=0,rotation=0]){
 x=X;z=Z;yaw=angle=A;orbit=rotation;vehicle=i;cam=view;speed=v;clock=3.3
 loadVehicle(vehicle);clearDynamics();clearSpawn()
 climate=q;rain=q===3||q===4||q===7;downpour=surfaceFilm=+rain
 dayMode=+(name==='sunrise');islandHour=dayMode?6.52:17.4
 skyShow=skyNext=q;bladePhase=2.67
 superUltra=ultra=name==='maximum'
 low=name==='performance';balanced=!low&&!ultra&&name!=='high'
 w=canvas.width=superUltra?1600:low?720:960
 h=canvas.height=round(w*9/16);f=h;frame=null;dirty=true;probeFlags=-1
 let a=performance.now()
 for(let j=0;j<2;j++){
  if(j===1)a=performance.now()
  frameDt=1/30;clock+=frameDt;animateTraffic(frameDt)
  paintScene()
 }
 times[name]=round((performance.now()-a)*10)/10
 const pixels=ctx.getImageData(0,0,w,h).data
 let samples=new Set()
 for(let i=0;i<pixels.length;i+=428)samples.add(pixels[i])
 assert(samples.size>28,name)
 assert(E.size()<1750000)
 fs.writeFileSync(path.join(out,name+'.jpg'),canvas.toBuffer('image/jpeg',92))
 console.log(name,times[name],E.size())
}
if(cars){
 for(let i=0;i<models.length;i++)for(let [label,angle] of [['front',2.62],['rear',.48],['side',1.53],['inside',0]]){
  renderScene(['v'+i+label,2.57,31,0,1,i,label==='inside'?2:0,0,angle])
 }
}else{
 for(let s of scenes)renderScene(s)
 for(let name of ['performance','balanced','high'])renderScene([name,2.57,31,0,7])
}
console.log('WASM MiB',E.memory.buffer.byteLength/1048576, 'RSS MiB',process.memoryUsage().rss/1048576)
`
// Run scenarios with embedded artwork unless the fallback path is requested.
const atlas=process.argv.includes('--fallback')?Promise.resolve(null):require('@napi-rs/canvas').loadImage('src/landscape.webp')
atlas.then(image=>{
 const models=process.argv.includes('--fallback')?'':fs.readFileSync('src/botany.bin').toString('base64')
 new Function('E','assert','fs','path','out','createCanvas','ImageData','cars','process','landscapeAtlas','botanicalFile',test)(
  E,assert,fs,path,out,createCanvas,ImageData,process.argv[3]==='cars',process,image,models)
})

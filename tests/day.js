// Run each time control against the same state transitions as the menu.
const game=require('fs').readFileSync('src/game.js','utf8'),assert=require('assert')
const cut=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+1))
new Function('assert',`
const {min,max,floor,sin}=Math,clamp=(x,l,h)=>min(h,max(l,x))
let el={},$=id=>el[id]??={setAttribute(){}}
function choice(id,start,cb){cb(start);return cb}
let climate=0,rain=false,dirty=false,downpour=0,surfaceFilm=-1,clock=0,ac=true,mute=false,rumbles=0
function noiseHit(){rumbles++}
`+cut('const conditions=','const driveNotes=')+cut('let exposureLevel=',"choice('physicsMode'")+`
for(let mode of [1,2]){
 islandHour=0;selectCycle(mode)
 const secs=(mode===1?12:30)*60
 let minutes=[],steps=secs*30,seen=new Set(),flash=false
 for(let i=0;i<steps;i++){
  clock+=1/30;runWeather(1/30)
  if(i%1800===0)minutes.push($('hourText').textContent)
  seen.add(climate)
  assert(islandHour>=0&&islandHour<24)
  assert(downpour>=0&&downpour<=1&&skyBlend>=0&&skyBlend<=1)
  assert(surfaceFilm>=0&&surfaceFilm<=1)
  if(stormLight>.1)flash=true
  if(islandHour>11&&islandHour<12)assert.strictEqual(surfaceFilm,0)
  if(islandHour>14.64&&islandHour<14.78)assert(surfaceFilm>.95)
 }
 assert(flash&&rumbles>0)
 assert([0,1,2,3,4,5,6,7].every(n=>seen.has(n)))
 assert(islandHour<.001||islandHour>23.999)
 console.log(minutes.length,'minute cycle, thunder events',rumbles)
 rumbles=0
}
changeSky(7);assert(!dayMode&&rain&&downpour===1)
runWeather(5);assert.strictEqual(surfaceFilm,1)
changeSky(1);assert(!rain&&surfaceFilm===1)
runWeather(10);assert(surfaceFilm>0&&surfaceFilm<1)
runWeather(20);assert.strictEqual(surfaceFilm,0)
$('localHour').value=360;$('localHour').oninput()
assert(dayMode===1&&islandHour===6&&$('hourText').textContent==='06:00')
changeSky(4);assert(!dayMode&&rain&&climate===4)
changeSky(8);assert(!rain&&!stormLight&&thunderAt<0)
`)(assert)

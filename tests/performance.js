// Run node tests/performance.js from the project root. No DOM or GPU needed.
// --fit prints a JSON object of [drive force, launch factor] pairs for specs.js.
const fs=require('node:fs'),assert=require('node:assert/strict'),zlib=require('node:zlib')
const source=name=>fs.readFileSync('src/'+name+'.js','utf8')
const driver=source('x7')
const harness=fs.readFileSync('tests/impact-work.js','utf8').split('new Function(\'assert\',`')[1].split('`+get(')[0]
const designer=driver.split('const localDriver=')[0]+driver.slice(driver.indexOf('function originalCar('),driver.indexOf('function paintDesigner('))
function readRig(key){
 const file=zlib.gunzipSync(fs.readFileSync('dist/coach/'+key+'.sdc'))
 const meta=JSON.parse(file.subarray(8,8+file.readUInt32LE(4)).toString())
 return {length:meta.length||5.181,height:meta.height||1.835,
  wheels:meta.centers.map(([x,y,z])=>({center:{x,y,z},radius:y}))}
}
const check=new Function('assert','readRig','fit',harness+source('physics')+source('impacts')+source('specs')+
 source('collection').split('let finishMode=')[0]+designer+';('+exercise.toString()+')()')
check(assert,readRig,process.argv.includes('--fit'))
function exercise(){
 const cars=[...collection,...designerList.map(m=>originalCar(readRig(m.key),m))]
 const base=models.map(m=>({...m})),tune={}
 let failures=[],worstTime=0,worstSpeed=0,count=0
 const dt=1/120,sixty=60*.44704
 physicsMode=1;handling=0;boostMode=0
 keys={w:true}
 function accelerate(initial,goal,maxTime){
  clearDynamics();x=yaw=angle=clock=0;z=242;speed=initial
  for(let i=0;i<maxTime*120;i++){
   const old=speed
   z=242;clock+=dt;step(dt)
   if(speed>=goal)return clock-dt+dt*(goal-old)/(speed-old)
  }
  return Infinity
 }
 for(const car of cars){
  assert(car.performance,car.id+' missing performance reference')
  const {seconds,mph,basis}=car.performance
  vehicle=car.base
  const v=models[vehicle]={...base[vehicle],...car.spec}
  assert(mph>0&&Number.isFinite(mph)&&Math.abs(v.limit-mph*.44704)<1e-6,car.id)
  assert(['direct','derived','game'].includes(basis),car.id)
  assert.equal(!!v.coldGas,['roadster','designer-tesla'].includes(car.id))
  const target=v.coldGas?.6:seconds
  if(fit&&seconds&&!v.coldGas){
   const trial=()=>accelerate(0,sixty,seconds+.1)
   const ceiling=round(v.mass*(sixty/seconds*1.53+1))
   v.drive=ceiling;v.launchGrip=1
   if(trial()>seconds){
    let lo=1,hi=2.4
    for(let j=0;j<10;j++){
     v.launchGrip=(lo+hi)/2
     if(trial()>seconds)lo=v.launchGrip
     else hi=v.launchGrip
    }
    v.launchGrip=round(min(2.4,hi*1.075)*1000)/1000
   }
   let lo=0,hi=ceiling
   while(hi-lo>1){
    v.drive=round((lo+hi)/2)
    if(trial()>seconds)lo=v.drive
    else hi=v.drive
   }
   v.drive=hi
  }
  tune[car.id]=[v.drive,v.launchGrip]
  if(target==null)assert(mph<60,car.id)
  else{
   const actual=accelerate(0,sixty,target+5)
   worstTime=max(worstTime,abs(actual-target))
   if(abs(actual-target)>.12)failures.push([car.id,'0–60 mph',actual,target])
   count++
  }
  // Rerun from rest over flat, clear, dry asphalt. The full-throttle
  // equilibrium must round to the advertised whole-mph speed.
  accelerate(0,v.limit,110)
  const terminal=speed/.44704
  worstSpeed=max(worstSpeed,abs(terminal-mph))
  if(!(abs(terminal-mph)<.5))failures.push([car.id,'speed cap',terminal,mph])
 }
 assert.equal(Object.keys(garagePerformance).length,cars.length)
 if(fit)console.log(JSON.stringify(tune,null,1))
 console.error(count,'launches and',Object.keys(tune).length,'speed governors. Max error',worstTime.toFixed(3),'s and',worstSpeed.toFixed(3),'mph')
 assert.deepEqual(failures,[])
}

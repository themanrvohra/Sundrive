// Replay a front impact and a side impact against each garage model's actual wheelbase.
// Run from the repository root with node tests/designer-impact.js.
const fs=require('node:fs'),assert=require('node:assert/strict'),zlib=require('node:zlib')
const source=name=>fs.readFileSync('src/'+name+'.js','utf8')
const driver=source('x7')
const harness=fs.readFileSync('tests/impact-work.js','utf8').split('new Function(\'assert\',`')[1].split('`+get(')[0]
const specs=driver.split('const localDriver=')[0]+driver.slice(driver.indexOf('function originalCar('),driver.indexOf('function paintDesigner('))
function readRig(key){
 const file=zlib.gunzipSync(fs.readFileSync('dist/coach/'+key+'.sdc'))
 const meta=JSON.parse(file.subarray(8,8+file.readUInt32LE(4)).toString())
 return {length:meta.length||5.181,height:meta.height||1.835,
  wheels:meta.centers.map(([x,y,z])=>({center:{x,y,z},radius:y}))}
}
const check=new Function('assert','readRig',harness+source('physics')+source('impacts')+specs+';('+exercise.toString()+')()')
check(assert,readRig)
function exercise(){
 physicsMode=3
 assert.equal(designerList.length,16)
 for(const entry of designerList){
  const car=originalCar(readRig(entry.key),entry)
  vehicle=entry.base
  const v=models[vehicle]=car.spec
  assert(v.wb>1.9&&v.hub>.45&&v.radius>.21&&v.len>1.65,entry.key)
  const {width,length}=bodyGeometry(v)
  for(const side of [false,true]){
   clearDynamics();x=yaw=angle=0;z=242;cells.clear()
   const barrier=side?{x:width+.09,z:z+v.wb*.5,w:.1,d:.37}:{x:0,z:z+length+.09,w:4,d:.1}
   cells.set(cellID(0,10),[barrier])
   speed=side?1:28;lat=side?16:0
   contacts(1/120)
   assert(damage>0&&dents.length===1&&runningGear.absorbed>0,entry.key+' impact')
   assert(dents[0].every(Number.isFinite),entry.key+' invalid dent')
   if(side){
    assert(dents[0][0]>.5&&tireState[1].bent>tireState[0].bent,entry.key+' damaged wrong side')
   }else{
    assert(speed<5&&dents[0][1]>1.5&&runningGear.engine>0,entry.key+' front impact')
   }
   repair()
   assert(!dents.length&&!damage&&!runningGear.engine&&tireState.every(t=>!t.bent&&!t.flat))
  }
  console.log(entry.key,'front, right wheel and repair passed')
 }
}

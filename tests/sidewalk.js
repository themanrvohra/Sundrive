// Run with node tests/sidewalk.js. Check the exact data and runtime used by
// production in every clip, on both skinned meshes, at both detail levels.
const fs=require('node:fs'),assert=require('node:assert/strict')
const actors=fs.readFileSync('src/actors.js','utf8')
const clips=fs.readFileSync('src/footpaths.js','utf8')
const code=actors.slice(actors.indexOf('const sidewalkClips='),actors.indexOf('function pedestrian('))
const {townRig,poseWalker,curbDistance}=new Function('const {min,floor}=Math;'+clips+'\n'+code+';return {townRig,poseWalker,curbDistance}')()
let count=0
for(const rig of townRig){
 for(const garment of rig.lod){
  assert(garment.faces.every(v=>v<garment.p.length))
  for(let i=0;i<5;i++)assert(garment.mat.some(mask=>(mask&15)===i),'Missing garment '+i)
  for(let i=0;i<garment.weight.length;i+=4)assert(Math.abs(garment.weight.slice(i,i+4).reduce((s,w)=>s+w,0)-1)<1e-6)
 }
 for(let clip=0;clip<6;clip++)for(const detail of [false,true]){
  for(let i=0;i<43;i++){
   const {p}=poseWalker(rig,detail,clip,i/43,i/43,Math.min(1,i/5),.97)
   let minY=2,maxY=0
   for(let j=0;j<p.length;j+=3){
    assert(Math.abs(p[j])<1&&Math.abs(p[j+2])<1)
    maxY=Math.max(maxY,p[j+1]);minY=Math.min(minY,p[j+1])
   }
   assert(minY<(clip===4?.051:1e-4)&&minY>=-1e-7&&maxY>(clip===4?1.39:1.48)&&maxY<2.01,JSON.stringify({minY,maxY,clip,i,detail}))
   assert(rig.limbs.every(part=>part.ankle[1]>=0&&part.ankle[1]<.54))
   count++
  }
 }
}
for(const [len,ramp] of [[56,1],[10.19,.49]]){
 assert.equal(curbDistance(0,len,ramp),0)
 assert.equal(curbDistance(len,len,ramp),len)
 let prev=0
 for(let t=0;t<=len+.01;t+=.01){
  const pos=curbDistance(t,len,ramp)
  assert(pos>=prev&&pos-prev<.011)
  prev=pos
 }
}
console.log(count,'skinned poses checked with continuous curb travel')

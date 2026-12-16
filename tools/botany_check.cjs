// Run "node tools/botany_check.cjs" at the repository root. Exercise the
// game's decoder without requiring the raw source glTF files or a canvas.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('src/geometry.js','utf8')
const from=src.indexOf('const specimenData='),to=src.indexOf('const sprays=',from)
assert(from>=0&&to>from)
const decode=new Function('botanicalFile',src.slice(from,to)+';return specimenData')
const raw=fs.readFileSync('src/botany.bin')
assert.equal(raw.toString('ascii',raw.length-4),'FR28')
const oldEnd=raw.readUInt32LE(raw.length-12)
const tex=raw.readUInt32LE(raw.length-8)
assert(oldEnd>0&&tex>oldEnd)
assert.equal(raw.length-tex,1024+512*512+12)
assert.equal(decode(''),null)
const legacy=decode(raw.subarray(0,oldEnd).toString('base64'))
const specimens=decode(raw.toString('base64'))
assert.equal(legacy.length,28)
assert.equal(specimens.length,49)
assert.deepEqual(specimens.slice(0,28),legacy)
let triangles=0
for(let [id,{xyz,faces,crown}] of specimens.entries()){
 assert(xyz.length>0&&faces.length>0)
 assert(xyz.every(v=>v.every(Number.isFinite)))
 assert(faces.every(v=>v.length===3&&v.every(i=>i>=0&&i<xyz.length)))
 if(id>=28&&id<=34)assert(crown.length>=50)
 if(id>=39)assert(xyz.every(p=>p.length===5&&p.slice(3).every(x=>x>=0&&x<=1)))
 triangles+=faces.length
}
assert.equal(specimens.pixels.length,4*512*512)
const coverage=new Set()
for(let i=3;i<specimens.pixels.length;i+=4)coverage.add(specimens.pixels[i])
assert.deepEqual(coverage,new Set([8,255]))
console.log('Botany passed, including legacy data and fallback.',specimens.length,'mesh records,',triangles,'faces.')

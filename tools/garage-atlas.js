// Regenerate the complete sheet in bounded batches. Use --merge dir to
// assemble the saved PNG batches after inspecting them individually.
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {spawnSync}=require('node:child_process')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
async function main(){
 const count=Number(fs.readFileSync('tests/collection.js','utf8').match(/assert\.equal\(sim\.collection\.length,(\d+)\)/)[1])
 const merge=process.argv[2]==='--merge'
 const dir=merge?process.argv[3]:fs.mkdtempSync(path.join(os.tmpdir(),'garage-'))
 const batch=Number(process.env.BATCH||26)
 const atlas=createCanvas(2160,120*Math.ceil(count/9)),g=atlas.getContext('2d')
 for(let start=0;start<count;start+=batch){
  const out=path.join(dir,'atlas'+start+'.png')
  if(!merge){
   const cp=spawnSync(process.execPath,['--expose-gc','--max-old-space-size=235','tests/collection.js'],{stdio:'inherit',env:{...process.env,GALLERY:out,FROM:start,TO:start+batch}})
   if(cp.status!==0)throw Error('Failed to render row batch '+start+'. Partial sheets in '+dir)
  }
  const cells=await loadImage(out)
  if(cells.width!==atlas.width||cells.height!==atlas.height)throw Error('Mismatched gallery dimensions')
  g.drawImage(cells,0,0)
 }
 for(let i=0;i<count;i++){
  if(!g.getImageData(i%9*240+120,Math.floor(i/9)*120+60,1,1).data[3])throw Error('Empty cell '+i)
 }
 fs.writeFileSync('src/gallery.webp',atlas.toBuffer('image/webp',91))
 if(!merge)fs.rmSync(dir,{recursive:true})
 console.log('Studio portraits',count,atlas.width,atlas.height)
}
main().catch(error=>{console.error(error);process.exitCode=1})


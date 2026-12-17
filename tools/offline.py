"""Build a disk-playable, lazy-loading edition without an HTTP server.
Run python3 tools/offline.py <empty directory> after bash build.sh.
"""
import sys,shutil,base64,json
from pathlib import Path
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
dist=Path('dist')
index=(dist/'index.html').read_text()
shim="""
const roadPack=(function(){
 const pending=new Map()
 window.SunDriveData=(path,body)=>{
  const request=pending.get(path)
  if(!request)return
  try{
   if(typeof Uint8Array.fromBase64==='function')return request.resolve(Uint8Array.fromBase64(body))
   const src=atob(body),b=new Uint8Array(src.length)
   for(let i=0;i<b.length;i++)b[i]=src.charCodeAt(i)
   request.resolve(b)
  }catch{request.reject()}
 }
 return async path=>{
  // Disk wrappers are keyed by the asset name, without web cache revisions.
  path=path.split("?")[0]
  if(!pending.has(path)){
   const asset=document.createElement('script')
   const req={}
   req.promise=new Promise((accept,reject)=>{
    const clear=()=>{pending.delete(path);asset.remove()}
    req.resolve=b=>{clear();accept(b)}
    req.reject=()=>{clear();reject(Error('Missing game file '+path))}
    asset.onerror=req.reject
    asset.onload=()=>{if(pending.get(path)===req)req.reject()}
   })
   pending.set(path,req)
   asset.src='./'+path+'.js'
   document.head.appendChild(asset)
  }
  const bytes=await pending.get(path).promise
  return new Response(bytes)
 }
})()
"""
assert all("await fetch('" + folder + '/' in index for folder in ('audio','coach','aircraft','vehicles')), 'Unexpected asset loader'
index=index.replace('await fetch(','await roadPack(').replace('<script>','<script>'+shim+';\n',1)
index=index.replace("if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})",'')
for f in sorted(dist.rglob('*')):
 if not f.is_file() or f.name in ['index.html','sw.js','_headers','_redirects']:continue
 target=out/f.relative_to(dist)
 target.parent.mkdir(parents=True,exist_ok=True)
 if f.suffix in ['.sdc','.sfx','.bin','.uv']:
  b=base64.b64encode(f.read_bytes()).decode()
  target.with_suffix(f.suffix+'.js').write_text('SunDriveData('+json.dumps(f.relative_to(dist).as_posix())+',"'+b+'");')
 else:shutil.copy(f,target)
(out/'SunDrive.html').write_text(index)
print('Disk build',len(index),'characters')

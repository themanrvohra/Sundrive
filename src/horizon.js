// A low-bandwidth, deterministic map of the *same* blocks that the
// detailed street builder uses. Lives in a worker until transfer. Each
// tile has contiguous triangles, laid out to match engine.cpp's Tri.
function distantBlocks({U,Z,H,glass,facades,paving,lawn}){
 const index=new Uint32Array(23*40+1)
 const vertex=new Float32Array(64000*22),flags=new Int32Array(vertex.buffer)
 let at=0
 function tri(a,b,c,col,mat,shade=1){
  for(const v of [a,b,c]){
   vertex[at++]=v[0];vertex[at++]=v[1];vertex[at++]=v[2]
   vertex[at++]=v[3];vertex[at++]=v[4];vertex[at++]=0
  }
  vertex[at++]=(col>>16)*shade;vertex[at++]=(col>>8&255)*shade;vertex[at++]=(col&255)*shade
  flags[at++]=mat
 }
 function quad(a,b,c,d,col,mat,shade=1){
  tri(a,b,c,col,mat,shade);tri(a,c,d,col,mat,shade)
 }
 function top(X,V,w,d,y,col,mat=0,u=1,v=1){
  const l=X-w/2,r=X+w/2,f=V-d/2,b=V+d/2
  quad([l,y,b,0,0],[r,y,b,u,0],[r,y,f,u,v],[l,y,f,0,v],col,mat)
 }
 function building(X,V,w,d,h,col,mat,u,v,roof,pitch=0,base=0){
  const l=X-w/2,r=X+w/2,f=V-d/2,b=V+d/2,a=H+h
  const loop=[[l,b],[l,f],[r,f],[r,b],[l,b]]
  for(let j=0;j<4;j++){
   let [x,z]=loop[j],[q,t]=loop[j+1],n=u*(j%2?1:d/w)
   quad([x,a,z,0,0],[q,a,t,n,0],[q,H+base,t,n,v],[x,H+base,z,0,v],col,mat,[.95,.82,.72,1][j])
  }
  if(!pitch)top(X,V,w,d,a,roof)
  else{
   for(const s of [-1,1]){
    const z=V+s*d/2
    quad([l,a,z,0,0],[r,a,z,1,0],[r,a+pitch,V,1,1],[l,a+pitch,V,0,1],roof,0,s===1?1:.78)
    const x=X+s*w/2
    tri([x,a,f,0,0],[x,a,b,1,0],[x,a+pitch,V,.5,1],col,0)
   }
  }
 }
 for(let u=0;u<23;u++)for(let v=-20;v<20;v++){
  index[u*40+v+20]=at/22
  if(u>=15&&v<=-16)continue
  const X=U+2480+160*u,V=Z+80+160*v,k=u*43+v+20
  if(u<7){
   top(X,V,142,142,H+.04,0xbdafa0,paving|256,19,19)
   for(let i of [-1,1])for(let j of [-1,1]){
    const m=(k+32+i+3*j)%6
    building(X+i*53,V+j*36,25,64.4,11.89+.86*m,0xfffaf1,facades[(m+k)%4],1,1,0x694f44)
   }
   if(k%4===0||!u){
    const h=32+6*(k%13),rise=Math.round(h*.72),inset=3+2*(k%3)
    building(X,V,44,72,rise+.56,0xd2d9d9,glass[k%9],2,rise/21,0x656a69)
    const topW=44-2*inset,topD=72-2*inset
    building(X,V,topW,topD,h+.56,0xd2d9d9,glass[k%9],topW/22,(h-rise)/21,0x656a69,0,rise+.45)
    building(X,V,23.6,29.6,h+5.74,0x727876,0,1,1,0x969895,0,h+.5)
   }else top(X,V,41,119,H+.08,0x89ab6e,lawn,5,13)
  }else{
   if(u<16)for(const t of [-1,1]){
    const type=(k+(t>0?1:0))%2
    building(X+t*36,V,type?11.21:10.13,type?9.7:18.09,type?6.67:6.02,0xe7d8c2,glass[1],.75,.33,type?0xc7b395:0x515660,type?0:3.12)
    top(X+t*58,V-t*(type?7.68:4),23,5.53,H+.067,0xbcb7aa,paving|256,5,1)
   }
   for(let j=0;j<4;j++){
    const t=j%2===0?-1:1,i=(k*7+j)%15,b=V+(j<2?-40:40)
    const rich=u>=16,h=rich?9+i%3:6+i%3
    const col=rich?0xeee2ca:[0xefe8d6,0xbaa183,0xc9d2da,0xaa7860,0xf9e9d6][i%5]
    building(X+t*36,b,rich?23:14+i%5,rich?38:13+i%2*4,h,col,glass[(i+4)%8],rich?2:1,.7,i%3===0?0xd8d2c4:0x7b5847,i%3===0?0:rich?2:5)
    top(X+t*59,b,24,rich?8:5,H+.054,0xb7afa0)
    if(rich)top(X+t*14,b+13,8,17,H+.04,0x318d99)
   }
  }
 }
 if(at>vertex.length)throw Error('District terrain capacity')
 index[23*40]=at/22
 return {index,data:vertex.slice(0,at)}
}
function makeHorizon(makeConfig){
 let job=null,url,atlas=null,disabled=false
 const dispose=()=>{
  job?.terminate();job=null
  if(url){URL.revokeObjectURL(url);url=null}
 }
 function warm(){
  if(job||atlas||disabled)return
  if(typeof Worker==='undefined'){disabled=true;return}
  try{
   const src='onmessage=e=>{const result=('+distantBlocks.toString()+')(e.data);postMessage(result,[result.index.buffer,result.data.buffer])}'
   url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
   job=new Worker(url)
   job.onmessage=e=>{atlas=e.data;dispose()}
   job.onerror=e=>{e.preventDefault();disabled=true;dispose()}
   job.postMessage(makeConfig())
  }catch{disabled=true;dispose()}
 }
 function emit(done,reach,limit){
  // Standalone files and restrictive hosts can disallow blob workers.
  // Build once on demand in that case. Never omit an island on timeout.
  if(!atlas){dispose();atlas=distantBlocks(makeConfig())}
  const {index,data}=atlas,{U,Z}=Transit
  const draw=(start,end)=>{
   if(end<=start)return
   const dest=E.appendDistrict(end-start)
   if(!dest)throw Error('Island mesh capacity')
   new Float32Array(E.memory.buffer,dest,(end-start)*22).set(data.subarray(start*22,end*22))
  }
  let from=-1,count=E.size()
  for(let n=0;n<920;n++){
   const dx=U+2480+160*floor(n/40)-x,dz=Z+160*(n%40-20)+80-z
   const len=index[n+1]-index[n]
   if(!done[n]&&dx*dx+dz*dz<=reach*reach&&count+len<=limit){
    if(from<0)from=index[n]
    count+=len
   }else if(from>=0){draw(from,index[n]);from=-1}
  }
  if(from>=0)draw(from,index[920])
 }
 return {warm,emit}
}

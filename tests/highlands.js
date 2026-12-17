// Run node tests/highlands.js after building the game. Set SCENES to an
// existing directory for the eight cameras, or pass --drive to follow
// every road from end to end through the production 120 Hz car solver.
const fs=require('node:fs')
const harness=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',harness+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})
async function check(){
 const {abs,hypot,sin,cos,atan2,min,max,floor}=Math
 const hook=`globalThis.testArea={
  R:Highlands,T:Transit,D:Dispatch,A:Aurelia,L:Lands,E,snap,reset,asphalt:asphalt|road,gravel:rockTex|256,reedLake,fallingWater,
  get pose(){return [x,z,yaw,speed,orbit,tilt]},
  move(X,V){x=X;z=V},
  time(v){clock=v},
  drive(axis,acc){pad.axis=axis;pad.acc=acc;clock+=1/120;step(1/120)},
  draw(){frame=null;cam=0;Lands.invalidate();draw()},
  quiet(){traffic=false}
 };Dispatch.init()`
 await eval(code.replace('Dispatch.init()',hook))
 assert(lastTick,$('load').textContent)
 lastTick(t+=120)
 ;[...$('dispatch').querySelectorAll('button')].find(b=>b.textContent.startsWith('Free Roam')).click()
 const {R,T,E,D,A,L,snap}=testArea,{U,Z,H}=T
 D.state.island=1;D.state.unlocked=true;testArea.quiet()
 for(const [u,v] of [[6150,0],[6150,1920],[6390,-800]]){
  const a=U+u,b=Z+v
  assert(R.contains(a,b))
  assert.equal(R.surface(a,b),1)
  assert(abs(R.height(a,b)-H)<.001)
 }
 for(let u=6150;u<=9250;u+=10)assert(abs(R.height(U+u,Z-800)-H)<.001)
 for(let v=-800;v<=3260;v+=10)assert(abs(R.height(U+6150,Z+v)-H)<.001)
 assert.equal(R.destinations.length,8)
 assert.equal(R.roads.length,9)
 assert(!R.contains(U+6100,Z))
 for(const [u,v,h] of [[7080,675,54],[8090,2160,214],[7100,590,72]]){
  assert(abs(R.height(U+u,Z+v)-h)<.01)
 }
 assert(L.height(U+8760,Z+2905)>540)
 const connected=new Set(snap(T.terminals[1].x,T.terminals[1].z).ends)
 for(const a of connected)for(const b of a.next)connected.add(b)
 // Read back the exact packed WASM triangles for independent road and
 // water checks. The comparison covers both sides of the curved road.
 const cells=new Map(),key=(u,v)=>floor(u/64)+1024*floor(v/64)
 let surfaceCount=0,water=0,falls=0
 function verify(start,end){
  const p=E.carStorage(start,end),mem=new Float32Array(E.memory.buffer,p,(end-start)*22),flags=new Int32Array(mem.buffer,p,mem.length)
  for(let i=0;i<mem.length;i+=22){
   for(let j=0;j<21;j++)assert(Number.isFinite(mem[i+j]))
   const id=flags[i+21]
   if((id&255)===testArea.reedLake)water++
   if((id&255)===testArea.fallingWater)falls++
   if(id!==testArea.asphalt&&!(id===testArea.gravel&&mem[i+18]===255&&mem[i+19]===188&&mem[i+20]===121))continue
   const [a,h,b,,, ,c,j,d,,, ,e,k,f]=mem.subarray(i,i+15)
   const det=(c-a)*(f-b)-(d-b)*(e-a)
   if(!det)continue
   const test=(x,z,y)=>{
    const t=((x-a)*(f-b)-(z-b)*(e-a))/det,r=((c-a)*(z-b)-(d-b)*(x-a))/det
    return t>=-.001&&r>=-.001&&r+t<=1.001&&abs(h+t*(j-h)+r*(k-h)-y)<.004
   }
   for(let x=floor(min(a,c,e)/64);x<=floor(max(a,c,e)/64);x++)for(let z=floor(min(b,d,f)/64);z<=floor(max(b,d,f)/64);z++){
    const id=x+1024*z
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(test)
   }
   surfaceCount++
  }
 }
 let minClearance=Infinity,count=0,grade=0,length=0
 const base=E.size()
 testArea.move(U+7100,Z+590)
 R.build(null,base+58000)
 verify(base,E.size());E.rewind(base)
 assert(surfaceCount>2600&&water>250&&falls>400)
 for(const r of R.roads){
  const pts=r.points
  assert(pts.length>16)
  for(let i=1;i<pts.length;i++){
   const [a,b]=pts[i-1],[c,d]=pts[i]
   const len=hypot(c-a,d-b),s=(c-a)/len,h=(d-b)/len
   assert(len>0)
   length+=len
   const y1=L.height(a,b),y2=L.height(c,d)
   grade=max(grade,abs(y1-y2)/len)
   assert(snap(a,b).ends.every(n=>connected.has(n)),r.name+' disconnected')
   for(let j=.5;j<len;j+=1.7)for(const lateral of [-1,0,1]){
    const offset=lateral*(r.width-1.55)
    const x=a+s*j+h*offset,z=b+h*j-s*offset
    assert(R.surface(x,z)>0&&A.onRoad(x,z)>0)
    const y=R.height(x,z)
    assert(abs(L.height(x,z)-y)<.002)
    assert(cells.get(key(x,z))?.some(test=>test(x,z,y)),r.name+' mesh at '+[x-U,z-Z,y])
    testArea.move(x,z)
    A.boundary(o=>{
     const a=o.a||0,dx=x-o.x,dz=z-o.z
     const clear=hypot(max(0,abs(dx*cos(a)-dz*sin(a))-o.w),max(0,abs(dx*sin(a)+dz*cos(a))-o.d))
     minClearance=min(minClearance,clear)
     assert(clear>1.1,r.name+' obstruction '+[x-U,z-Z,o.x-U,o.z-Z])
    })
    count++
   }
  }
 }
 assert(grade<.15&&length>17000)
 console.log('Sampled',count,'lane positions on',(length/1000).toFixed(2),'km of roads. Maximum grade',(grade*100).toFixed(1)+'%, minimum clearance',minClearance.toFixed(2),'m.')
 for(let p of R.destinations){
  const {x,z,yaw,orbit,tilt}=p
  assert([yaw,orbit,tilt].every(Number.isFinite)&&abs(tilt)<.27)
  const q=snap(x,z)
  assert(hypot(q[0]-x,q[1]-z)<.001&&q.ends.every(n=>connected.has(n)))
  testArea.move(x,z)
  for(let n of [0,3,4750,6400,13600,28600,36000,58000,81000]){
   const start=E.size()
   R.build(n===13600?{alt:950}:null,start+n,(a,b,w,d)=>{
    assert(hypot(max(0,abs(x-a)-w/2),max(0,abs(z-b)-d/2))>2.6,p.name+' blocked')
   })
   assert(E.size()<=start+n,p.name+' exceeded '+n)
   if(n>=6400)assert(E.size()>start+5200)
   if(n===58000){
    const next=E.size()
    let state
    for(let clock of [13.2,13.9]){
     testArea.time(clock)
     R.animate(null,next+2100)
     const count=E.size()-next
     assert(count<=2100)
     if(p.type==='Waterfall'||p.name==='Starwatch Observatory'){
      assert(count>=100,p.name+' unavailable animation')
      const data=new Float32Array(E.memory.buffer,E.carStorage(next,E.size()),count*22)
      if(state)assert(state.some((v,i)=>v!==data[i]),p.name+' static')
      state=data.slice()
     }
     E.rewind(next)
    }
   }
   E.rewind(start)
  }
  const index=A.poi.findIndex(m=>m.name===p.name)
  assert(index>=0)
  A.explore();$('aureliaExplore').querySelector('[data-go="'+index+'"]').click()
  const [X,V,a,,o,l]=testArea.pose
  assert(hypot(X-x,V-z)<.001&&abs(a-yaw)<.001&&abs(o-orbit)<.001&&abs(l-tilt)<.001,p.name+' camera')
  if(process.env.SCENES){
   testArea.draw()
   fs.writeFileSync(process.env.SCENES+'/'+p.name.replaceAll(' ','-')+'.png',$('screen').tile.toBuffer('image/png'))
  }
 }
 console.log('All Highland stops, rendered road surfaces, mesh budgets and animations passed.')
 if(!process.argv.includes('--drive'))return
 for(const r of R.roads){
  const pts=r.points,start=pts[0],goal=pts.at(-1),target=r.dirt?11:14
  testArea.reset(...start,atan2(pts[1][0]-start[0],pts[1][1]-start[1]))
  let i=1,error=0,arrived=false
  for(let tick=0;tick<pts.length*340;tick++){
   const [x,z,yaw,speed]=testArea.pose
   if(hypot(x-goal[0],z-goal[1])<4){arrived=true;break}
   let a,b,c,d,len,s,h,f
   do{
    ;[a,b]=pts[i-1];[c,d]=pts[i]
    len=hypot(c-a,d-b);s=(c-a)/len;h=(d-b)/len
    f=(x-a)*s+(z-b)*h
    if(f<=len||i===pts.length-1)break
    i++
   }while(true)
   error=max(error,abs((x-a)*h-(z-b)*s))
   const look=max(8,speed*.87)
   let left=f+look,j=i
   while(left>len&&j<pts.length-1){
    left-=len;j++
    ;[a,b]=pts[j-1];[c,d]=pts[j]
    len=hypot(c-a,d-b);s=(c-a)/len;h=(d-b)/len
   }
   const u=a+s*left,v=b+h*left
   const command=2*hypot(4,speed*speed/(r.dirt?7.5:9.7))*sin(atan2(u-x,v-z)-yaw)/look
   testArea.drive(min(1,max(-1,command)),max(0,min(1,(target-speed)*.58+.17)))
   assert(error<r.width-1,r.name+' left road at '+[x-U,z-Z,error])
  }
  assert(arrived,r.name+' stalled at '+testArea.pose.slice(0,4))
  console.log('Drove',r.name,'with maximum centre offset',error.toFixed(2),'m')
 }
}

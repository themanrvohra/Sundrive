// The east coast is continuous across the town, the mountain pass and
// the race park. All points below use the same metres as the physics solver.
const Aurelia=(()=>{
 const {U,Z,H}=Transit,east=U+9250,seam=U+6150
 const gates=[-2560,-1440,0,1920]
 const sites=typeof AureliaSights==='undefined'?null:AureliaSights
 const peaks=typeof Highlands==='undefined'?null:Highlands
 const motors=typeof RacePark==='undefined'?null:RacePark
 const natural=(peaks?.destinations||[]).map(p=>({...p,kind:'Highlands'}))
 const tracks=(motors?.destinations||[]).map(p=>({...p,kind:'Motorsport'}))
 const gems=(sites?.lots||[]).map(({x,z,name,type},i)=>({
  x,z:z-46,name,yaw:0,orbit:1.035,tilt:[-.25,-.42,-.18,-.51][i],type,kind:'City',
  // On a wide screen, back down the same street for the tall tower.
  wide:i===3?{x,z:z-197,orbit:.43,tilt:-.342}:null
 }))
 const riverside={x:U+4096,z:Z+1440,name:'Willow Run',type:'Park',kind:'City',yaw:PI/2,orbit:-1.66,tilt:.041}
 const poi=[...natural,...tracks,...gems,riverside]
 for(const p of poi)p.i=1
 const toIndex=(i,j)=>i*40+j+20
 // The same cell mask suppresses the worker-generated distant houses
 // as well as the detailed terraces, even while approaching by air.
 const reserved=new Uint8Array(920),wetlands=[]
 for(const p of sites?.lots||[])reserved[toIndex(p.i,p.j)]=1
 function rill(v){
  return 4148+176*sin(v*.00224)+64*sin(v*.0041+.27)+31*cos(v*.0064)
 }
 function half(v){return 13+7*cos(v*.0047)+18*(.5+.5*cos(v*.006-1.4))**6}
 for(let j=-20;j<20;j++){
  let v=160*j+80,a=rill(v),b=rill(v-80),c=rill(v+80)
  for(let i=7;i<16;i++){
   let u=2480+i*160,id=toIndex(i,j)
   if(reserved[id]||u<min(a,b,c)-127||u>max(a,b,c)+127)continue
   reserved[id]=2;wetlands.push({u,v,i,j})
  }
 }
 let board=0
 function init(){
  // Bake a legible sign atlas once and let the normal mip chains handle
  // distance. No timers or canvas reads during driving.
  const titles=['Rally park','Grand Prix','Willow Run','Highlands','Trailhead','Circuit','Aurelia Intl','Hudson']
  board=texture(9,(b,n)=>{
   for(let j=0;j<8;j++){
    const X=256*(j%2),Y=128*floor(j/2)
    b.fillStyle=j<2||j===5?'#233443':'#19483d';b.fillRect(X,Y,256,128)
    b.strokeStyle='#e4ebdb';b.lineWidth=3;b.strokeRect(X+7,Y+7,242,114)
    b.font='600 33px Inter,Arial';b.textAlign='center';b.fillStyle='#f4f7e9';b.fillText(titles[j],X+128,Y+52,226)
    b.lineWidth=6;b.beginPath();b.moveTo(X+128,Y+106);b.lineTo(X+128,Y+72)
    b.moveTo(X+109,Y+89);b.lineTo(X+128,Y+70);b.lineTo(X+147,Y+89);b.stroke()
   }
  })
  peaks?.init?.()
  motors?.init?.()
 }
 function routes(){
  for(const v of gates)connect(node(U+6080,Z+v),node(seam,Z+v))
  for(const region of [peaks,motors]){
   if(!region)continue
   for(const {points} of region.roads){
    let last
    for(const [a,b] of points){
     const curr=node(a,b)
     if(last)connect(last,curr)
     last=curr
    }
   }
  }
 }
 function onRoad(X,V){
  const u=X-U,v=V-Z
  if(u>6088&&u<=6150)return gates.some(t=>abs(t-v)<=6.1)?1:0
  if(u<6150)return 0
  if(v< -800)return motors?.surface(X,V)||0
  return peaks?.surface(X,V)||0
 }
 function alt(X,V){
  return peaks&&X>=seam&&V>=Z-800&&peaks.contains(X,V)?peaks.height(X,V):H
 }
 // Altitude on the flight HUD is above local ground. The autopilot's
 // pressure altitude and flight plan keep the airport datum.
 function clearance(p){
  p.terrainWarning=false
  if(!p.airborne||p.ground||p.x<seam-1040||p.x>east+1040||p.z<Z-1840||p.z>Z+4300){
   p.agl=p.alt;return
  }
  const ground=alt(p.x,p.z)
  p.agl=max(0,p.y-ground)
  if(p.alt>1850)return
  if(ground>H+.01&&p.y<=ground){p.failed='Terrain contact in the Aurelia Highlands';return}
  // Sample ahead along the flight path. The normal approaches at both
  // airports are outside this area, so they retain their own callouts.
  for(let t=.5;t<=5;t+=.5){
   const y=alt(p.x+t*p.vx,p.z+t*p.vz)
   if(y>H+1&&p.y+t*p.vy<y+32){p.terrainWarning=true;break}
  }
 }
 function boundary(solve){
  if(x<seam-280)return
  // Visible fence segments terminate at the four entrances. The connectors
  // are actual roads, so damage, steering and GPS continue without a teleport.
  if(abs(x-seam)<30){
   let first=-3260
   for(const v of [...gates,3269]){
    const end=v-9
    solve({x:seam,z:Z+(first+end)*.5,w:.24,d:(end-first)*.5},false)
    first=v+9
   }
  }
  if(x<seam-36)return
  if(z>=Z-835)peaks?.barriers(solve)
  if(z<=Z-765)motors?.barriers(solve)
 }
 function panel(X,V,dir,t,hit){
  const d=abs(x-X)+abs(z-V)
  if(d>320)return
  // Driver's right, looking along the east-west arterial.
  const q=V-9.98*dir
  box(X,H,q,.115,4.58,.115,0x667075)
  box(X,H+2.76,q,.14,1.84,3.68,0x737d76)
  hit(X,q,.21,.21)
  const a=t%2*.5+.004,c=a+.491,b=floor(t/2)*.25+.003,f=b+.243
  const p=(v,h)=>[X-.076*dir,H+h,q+v*dir]
  const A=p(1.84,4.6),B=p(-1.84,4.6),C=p(-1.84,2.76),D=p(1.84,2.76)
  tri(A,B,C,W,board|solid,a,b,c,b,c,f);tri(A,C,D,W,board|solid,a,b,c,f,a,f)
 }
 function access(hit){
  for(let j=0;j<gates.length;j++){
   const V=Z+gates[j],X=U+6119
   rect(X,V,62,12,H+.038,0xd3d2c9,road|asphalt,7,1.4)
   for(const s of [-1,1]){
    rect(X,V+s*5.72,62,.15,H+.056,0xe8e5d7,256)
    rect(X,V+s*.118,62,.102,H+.058,0xeeba51,256)
   }
   if(abs(z-V)>450||abs(x-X)>410)continue
   panel(X-8,V,1,j===2?3:j===3?4:j,hit)
   panel(X+12,V,-1,j%2?6:7,hit)
   for(const s of [-1,1]){
    const q=V+s*6.96
    box(X,H,q,60,.19,.51,0xcdc6b5)
    box(X,H+.65,q,60,.24,.11,0xa1acb0)
    for(let a=-28;a<=28;a+=4)box(X+a,H+.16,q,.1,.64,.098,0x656b71)
    hit(X,q,60,.47)
   }
  }
  if(abs(x-seam)>730)return
  // Avenue on the old waterfront. Openings afford views up the valley.
  let prev=-3260
  for(const v of [...gates,3269]){
   const end=v-9,mid=Z+(prev+end)/2
   const a=seam
   box(a,H,mid,.37,.62,end-prev,0xb2ae9e)
   box(a,H+1.02,mid,.098,.072,end-prev,0x464a4a)
   const begin=ceil(max(prev,z-Z-156)/3)*3
   for(let q=begin;q<min(end,z-Z+156);q+=3)box(a,H+.6,Z+q,.063,.43,.063,0x383f40)
   prev=v+9
  }
 }
 function crossing(u,v){
  return abs(u-160*round(u/160))<10.9||abs(v-160*round(v/160))<10.9
 }
 // A pedestrian bridge over the greenway. The timber deck and the steel
// ribs follow separate curves, joined by diagonal braces at each bay.
 function footbridge(v,hit){
  const X=U+rill(v),V=Z+v,l=half(v)*1.4+2
  if(abs(X-x)>208||abs(V-z)>192||abs(X-U-160*round((X-U)/160))<l+12)return
  const pt=(t,d,r=0)=>[X+l*t,H+.15+(1-t*t)*(2.65+r),V+d]
  const tint=0x315c59,rail=0xa55b30
  for(let i=-12;i<12;i++){
   const a=i/12,b=(i+1)/12
   quad(pt(a,-2.1),pt(a,2.1),pt(b,2.1),pt(b,-2.1),0xbe8e65,cedar,2,2)
   for(const s of [-1,1]){
    const d=s*2.1
    const A=pt(a,d),B=pt(b,d),p=pt(a,d,4.5),q=pt(b,d,4.5)
    rod(A,B,.27,.27,tint,4);rod(p,q,.23,.23,tint,5)
    rod(i%2?B:A,i%2?p:q,.083,.083,tint,4)
    const P=[A[0],A[1]+1.23,A[2]],Q=[B[0],B[1]+1.23,B[2]]
    rod(A,P,.06,.06,tint,4);rod(P,Q,.09,.09,rail,4)
   }
  }
  for(let s of [-1,1]){
   box(X+s*l,H,V,1.42,.51,5.6,0xbfb7a4,stone)
   hit(X+s*l,V,1.42,5.6)
   for(let r of [-1,1]){
    const u=X+s*(l+1),b=V+r*2.86
    box(u,H,b,.18,4.3,.18,tint)
    box(u,H+4.3,b,.48,.55,.48,0xfbd292,solid)
    box(u,H+4.83,b,.63,.11,.63,tint)
   }
  }
 }
 function river(plane,limit,hit,treeAt){
  const reach=plane?8500:low?850:2350,u0=x-U,v0=z-Z
  if(abs(u0-4148)>reach+500)return
  const near=abs(u0-4148)<820&&(!plane||plane.alt<170)
  function point(v,l,h){return [U+rill(v)+l*half(v),H+h,Z+v]}
  // Draw the full ribbon before spending any of the budget on details.
  // A shallow foreshore and bank lie below the pavement of each street.
  for(let v=-3216;v<3216&&E.size()<limit-8;v+=12){
   if(abs(v-v0)>reach)continue
   const next=v+12
   function band(d,y,color,m){
    quad(point(v,-d,y),point(next,-d,y),point(next,d,y),point(v,d,y),color,m,1,1)
   }
   if(near&&abs(v-v0)<260){
    band(1.34,-.011,0xab9f72,fieldTex)
    band(1.095,-.005,0x789584,rockTex)
   }
   band(1,.003,0x9beacf,reedLake|256)
  }
  if(!near)return
  // Visit the closest crossing first. Never let distant details consume the
  // railing budget on the bridge the player is actually driving across.
  const j0=round(v0/160)
  for(let offset of [0,-1,1,-2,2]){
   let j=j0+offset,v=j*160,a=rill(v),span=half(v)*1.28+11
   if(abs(j)>19||abs(v-v0)>235||abs(a-u0)>235)continue
   for(const s of [-1,1]){
    const count=ceil(span/4),V=Z+9.53*s+v
    for(let m=-count;m<count&&E.size()<limit-66;m++){
     const X=U+a+4*m+2
     if(abs(X-U-160*round((X-U)/160))<14)continue
     box(X,H,V,4,.26,.35,0xb2b4a4)
     box(X,H+.95,V,4,.095,.12,0x426967)
     box(X,H+.57,V,4,.055,.052,0x426967)
     box(X-1.95,H+.24,V,.078,.71,.081,0x344a48)
     hit(X,V,4,.35)
    }
   }
  }
  const vArch=round((v0-240)/320)*320+240
  if(abs(vArch)<3190&&E.size()<limit-2800)footbridge(vArch,hit)
  // Paved walks, low coping and reed clumps follow both banks.
  for(let v=max(-3216,12*floor((v0-162)/12));v<min(v0+162,3216)&&E.size()<limit-300;v+=12){
   if(abs(u0-rill(v))>190)continue
   for(let s of [-1,1]){
    const p=point(v,s*1.13,.022),q=point(v+12,s*1.13,.022)
    if(crossing(p[0]-U,v)||crossing(q[0]-U,v+12)||crossing((p[0]+q[0])/2-U,v+6))continue
    const shift=(a,d)=>[a[0]+s*d,a[1],a[2]]
    quad(p,q,shift(q,3.2),shift(p,3.2),0xe4d5c0,paving|256,4,1)
    rod(p,q,.117,.117,0xb9a789,4)
    if(v%24===0){
     const a=point(v,s*1.03,0)
     for(let i=0;i<9;i++){
      const X=a[0]+sin(i*11)*.65,V=a[2]+cos(17*i)*.79
      rod([X,H,V],[X+.19,H+.66+sin(i)*.37,V+.11],.068,.009,i%2?0x789449:0x485b27,3)
     }
    }
   }
  }
  // Scatter trees from near to far, so the shore remains planted at low detail.
  const trees=[]
  for(const p of wetlands){
   if(abs(p.u-u0)>315||abs(p.v-v0)>315)continue
   for(let j=0;j<42;j++){
    const t=57*p.i+p.j*127+j*113,u=p.u+64*sin(t*7.161),v=p.v+64*cos(t*5.149)
    if(abs(u-rill(v))<half(v)*1.26+6||abs(v-vArch)<5&&abs(u-rill(v))<half(v)*1.4+9)continue
    trees.push([hypot(u-u0,v-v0),u,v,8+sin(t)*2.2+7*(j%4===0)])
   }
  }
  trees.sort((a,b)=>a[0]-b[0])
  for(const [d,u,v,h] of trees){
   if(d>(low?132:220)||E.size()>limit-1000)break
   treeAt(U+u,Z+v,h)
  }
 }
 function build(plane,hit,treeAt){
  if(!plane&&x<U+1900)return
  const a=x-U,b=z-Z
  const close=a>5470&&(!plane||plane.alt<(b>=-800?780:220)),racing=b< -800
  const allowance=low?36000:ultra?81000:58000
  const farPeak=plane?13600:low?6400:10400
  const farPark=plane?8000:4400
  function hills(){
   if(!peaks||!plane&&a<2300)return
   const n=close&&b>=-1100?allowance:farPeak
   peaks.build(plane,min(1682000,E.size()+n),hit)
  }
  function track(){
   if(!motors||!plane&&(a<4320||b>1150))return
   const n=close&&b< -520?allowance:farPark
   motors.build(plane,min(1682000,E.size()+n),hit)
  }
  if(racing){track();hills()}else{hills();track()}
  if(plane||a>5000)access(hit)
  if(plane||a<6900){
   sites?.build(plane,min(1689000,E.size()+(plane?.alt>210?3500:low?9500:16800)),hit)
   river(plane,min(1693000,E.size()+(low?20500:32200)),hit,treeAt)
  }
 }
 function motion(plane){
  if(x<seam-4400)return
  if(x>=seam-750&&z>Z-1250)peaks?.animate(plane,min(1745000,E.size()+2100))
  if(x<seam)sites?.motion?.(plane,min(1745000,E.size()+1850))
 }
 function map(b,scale,full){
  b.save()
  if(full||x>=seam-260){
   peaks?.map(b,scale,full)
   motors?.map(b,scale,full)
  }
  if(full||x>=seam-320){
   b.beginPath()
   for(const v of gates){b.moveTo(U+6080,Z+v);b.lineTo(seam+1,Z+v)}
   b.lineWidth=max(12,1/scale);b.strokeStyle='#ddcfaa';b.stroke()
  }
  if(full||abs(x-U-4148)<610){
   b.fillStyle='#598161'
   for(let p of wetlands)if(full||abs(p.v+Z-z)<300&&abs(p.u+U-x)<300)b.fillRect(U+p.u-72,Z+p.v-72,144,144)
   b.beginPath()
   for(const s of [-1,1])for(let i=0;i<=160;i++){
    const v=-s*(i*40-3200)
    b.lineTo(U+rill(v)+s*half(v),Z+v)
   }
   b.closePath();b.fillStyle='#2996ab';b.fill()
   b.lineWidth=max(12,.85/scale);b.strokeStyle='#9faeab';b.beginPath()
   for(let j=-20;j<=20;j++){
    let v=j*160
    if(!full&&abs(z-Z-v)>280)continue
    b.moveTo(U+rill(v)-half(v)-10,Z+v);b.lineTo(U+rill(v)+half(v)+10,Z+v)
   }
   b.stroke()
  }
  b.restore()
 }
 // Progress belongs to the same local Free Roam or Career profile. Keep a
 // fixed bit for each destination, independent of display order in Explore.
 const idMap=['Veil Falls','Starwatch Observatory','Lake Kingfisher','Osprey Bridge',
  'Larch Basin','Silver Cascade','Glacier Lake','Red Cedar Grove','Aurelia Grand Prix',
  'Red Bluff Rally','Aurelia Paddock','Red Bluff Service Park','Wavecrest Hall',
  'North Quay Wheel','Orchid Gardens','Meridian Spire','Willow Run']
 for(const p of poi)p.flag=1<<idMap.indexOf(p.name)
 function discover(){
  const s=Dispatch.state
  if(!Dispatch.onIsland||Dispatch.plane)return
  for(let p of poi){
   if(s.aureliaSeen&p.flag)continue
   if((p.x-x)**2+(p.z-z)**2<54**2||p.wide&&(p.wide.x-x)**2+(p.wide.z-z)**2<36**2)
    s.aureliaSeen=(s.aureliaSeen|0)|p.flag
  }
 }
 function district(){
  if(race?.c?.park)return race.c.name
  let best=Infinity,name=''
  for(let p of poi){
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<best){name=p.name;best=d}
  }
  if(best<148**2||name==='Meridian Spire'&&best<222**2)return name
  if(x>seam)return z<Z-2000?'Red Bluff':z<Z-800?'Aurelia Motor Park':'Aurelia Highlands'
  return abs(x-U-rill(z-Z))<115?'Willow Run':''
 }
 function landmarks(){
  const items=poi.map(p=>[p.name,p.x,p.z,p.kind])
  for(let p of [Transit.terminals[1],...Transit.locations.filter(p=>p.i===1&&['Service','Resort','Golf','Cargo'].includes(p.type))]){
   if(!items.some(([n])=>n===p.name))items.push([p.name,p.x,p.z,p.type])
  }
  return items
 }
 const hue=p=>p.kind==='Motorsport'?'#ffbc65':p.kind==='City'?'#dbbcff':'#78e6c4'
 const symbol=p=>p.kind==='Motorsport'?'M6 20V4h13v9H6m6-9v9M6 8.5h13':
  p.type==='Waterfall'?'M3 4h9v11M7 4v9M16 7v9M3 18q2 3 5 0t5 0 5 0l3 1':
  p.type==='Lake'?'M3 10l6-6 6 6 3-3 3 3M3 14q2 3 5 0t5 0 5 0l3 1M3 19q2 3 5 0t5 0 5 0l3 1':
  p.type==='Forest'||p.type==='Park'?'M12 3l-6 7h3l-5 7h16l-5-7h3zM12 17v4':
  p.kind==='City'?'M3 20h18M5 20V9l5 3V4l5 2v8l4-3v9':'M2 19L11 4l6 10 2-3 3 8H2M7 11l4 2 3-3'
 function pins(b,scale,mark){
  const placed=[]
  for(const p of poi){
   if(placed.some(q=>hypot(p.x-q.x,p.z-q.z)*scale<(scale<.042?10:17)))continue
   placed.push(p)
   if(hypot(p.x-x,p.z-z)*scale<13||destination&&hypot(p.x-destination[0],p.z-destination[1])*scale<13)continue
   mark(p.x,p.z,10)
   b.save();b.translate(p.x,p.z);b.scale(1/scale,-1/scale)
   const r=scale<.042?4.5:9
   b.fillStyle='#0e2133';b.strokeStyle=hue(p);b.lineWidth=1.5
   b.beginPath();b.arc(0,0,r,0,tau);b.fill();b.stroke()
   if(r>6&&typeof Path2D==='function'){
    b.scale(.59,.59);b.translate(-12,-12);b.lineWidth=2.4;b.lineJoin='round';b.stroke(new Path2D(symbol(p)))
   }else{b.fillStyle=hue(p);b.beginPath();b.arc(0,0,1.8,0,tau);b.fill()}
   b.restore()
  }
 }
 function pickPin(X,V,scale){
  let best=15/scale,point=null
  for(const p of poi){
   const d=hypot(p.x-X,p.z-V)
   if(d<best){best=d;point=p}
  }
  return point
 }
 function outline(c){
  const xp=c.points.map(p=>p[0]),zp=c.points.map(p=>p[1]),u=min(...xp),v=max(...zp)
  const w=max(...xp)-u,h=v-min(...zp),k=min(142/w,67/h)
  const line=c.points.map(([X,V])=>[(80+k*(X-u-w/2)).toFixed(1),(40+k*(v-V-h/2)).toFixed(1)])
  return '<svg aria-hidden="true" viewBox="0 0 160 80"><path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round" d="M'+line.join('L')+'Z"/><circle cx="'+line[0][0]+'" cy="'+line[0][1]+'" r="3.8" fill="white" stroke="#122333"/></svg>'
 }
 function travel(p){
  if(!Dispatch.onIsland||!Dispatch.state.free||Dispatch.busy)return
  const view=innerWidth>innerHeight&&p.wide||p
  const pt=snap(view.x,view.z),[a,b]=pt.ends
  clearNav()
  reset(pt[0],pt[1],p.yaw??Math.atan2(b[0]-a[0],b[1]-a[1]))
  if(cam<2){orbit=view.orbit||0;tilt=view.tilt||0}
  discover();Dispatch.persist();flash(p.name)
 }
 function chart(p){
  if(!Dispatch.onIsland||Dispatch.plane)return
  gps(true)
  $('landmark').value=String(poi.indexOf(p))
  destination=snap(p.x,p.z);navigation(true);fitRoute()
 }
 function explore(){
  const panel=$('aureliaExplore'),here=Dispatch.onIsland
  $('pacificExplore').hidden=$('pacificSave').hidden=here
  panel.hidden=!here
  if(!here)return
  const free=Dispatch.state.free&&!Dispatch.busy,canDrive=!Dispatch.busy
  const visited=p=>!!(Dispatch.state.aureliaSeen&p.flag)
  const count=poi.filter(visited).length
  const trial=(c,i)=>{
   let best=motors.best(i)
   return '<article class="aurCircuit '+(i?'gravel':'')+'"><div><small>'+(i?'Dirt':'Asphalt')+' · '+(km?(c.total/1000).toFixed(2)+' km':(c.total/1609.344).toFixed(2)+' mi')+' · '+c.turns+' turns</small><strong>'+c.name+'</strong>'+
   (best?'<small>Best lap '+formatRace(best)+'</small>':'')+'</div>'+outline(c)+
   '<footer><button data-route="'+poi.indexOf(tracks[i])+'">Route</button><button data-trial="'+i+'" '+(canDrive?'':'disabled')+'>Time trial</button><button class="aurStart" data-grid="'+i+'" '+(canDrive?'':'disabled')+'>Race</button></footer></article>'
  }
  function stop(p){
   const n=poi.indexOf(p)
   return '<div class="aurStop"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="'+hue(p)+'" stroke-width="1.75" stroke-linejoin="round"><path d="'+symbol(p)+'"/></svg>'+
   '<span>'+p.name+(visited(p)?' <b class="aurCheck" aria-label="Visited">✓</b>':'')+'</span><button data-route="'+n+'">Route</button>'+(free?'<button data-go="'+n+'">Go</button>':'')+'</div>'
  }
  panel.innerHTML=(Dispatch.canReturn()?'<button class="aurReturn" data-pacifica><span>Teleport to Pacifica</span><span>Downtown ↗</span></button>':'')+
   '<h2>Aurelia Motor Park</h2>'+motors.courses.map(trial).join('')+
   (canDrive?'':'<p>Finish your trip or rental to race.</p>')+
   '<div class="aurProgress"><span>Places visited</span><progress max="'+poi.length+'" value="'+count+'"></progress><b>'+count+' / '+poi.length+'</b></div>'+
   '<h2>Highlands</h2>'+natural.map(stop).join('')+
   '<h2>City landmarks</h2>'+poi.filter(p=>p.kind==='City').map(stop).join('')+
   '<h2>At the track</h2>'+tracks.map(stop).join('')
  panel.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn||btn.disabled)return
   if(btn.hasAttribute('data-pacifica'))return Dispatch.returnToPacifica()
   const {go,route,trial,grid}=btn.dataset
   if(grid!=null)motors.start(+grid,true)
   else if(trial!=null)motors.start(+trial)
   else if(go!=null)travel(poi[+go])
   else if(route!=null)chart(poi[+route])
  }
 }
 return {discover,clearance,pins,pickPin,explore,east,seam,gates,reserved,poi,tracks,natural,gems,init,routes,onRoad,alt,boundary,build,motion,map,district,landmarks}
})()

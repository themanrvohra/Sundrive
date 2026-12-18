// Aurelia's eastern watershed. Design coordinates in metres from AUR.
// Both rendering and the suspension sample the same triangulated ground.
const Highlands=(()=>{
 const {U,Z,H}=Transit
 const {min,max,sin,cos,abs,PI,floor,ceil,sqrt,hypot}=Math,tau=2*PI
 const clamp=(a,l,h)=>max(l,min(a,h))
 const lo=6150,hi=9250,south=-800,north=3260
 const contains=(X,V)=>X>=U+lo&&X<=U+hi&&V>=Z+south&&V<=Z+north
 const mix=(a,b,f)=>a+(b-a)*f
 const sat=t=>clamp(t,0,1)
 const S=t=>sat(t)**2*(3-2*sat(t))
 const key=(u,v)=>floor(u/64)+256*floor(v/64)
 const local=(u,y,v)=>[u+U,y,v+Z]
 const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
 const roads=[],destinations=[],links=[],lanes=new Map(),approaches=new Map(),nodes=new Map()
 // Tangents use chord lengths so a short hairpin can follow a long
 // straight. Elevation tangents are monotone to keep passes rounded.
 function route(name,anchors,width=6,dirt=false){
  const path=[],points=[]
  function tangent(i){
   const a=anchors[max(0,i-1)],b=anchors[i],c=anchors[min(i+1,anchors.length-1)]
   const d=dist(a,b)||1,e=dist(b,c)||1,len=dist(a,c)
   let p=(b[2]-a[2])/d,q=(c[2]-b[2])/e
   return [(c[0]-a[0])/len,(c[1]-a[1])/len,p*q>0?2*p*q/(p+q):0]
  }
  const slopes=anchors.map((_,i)=>tangent(i))
  for(let i=1;i<anchors.length;i++){
   const a=anchors[i-1],b=anchors[i],d=dist(a,b),count=ceil(d/12)
   for(let j=+(i>1);j<=count;j++){
    const t=j/count,f=t*t*(3-2*t)
    const [u,v,h]=a.map((n,k)=>mix(n,b[k],f)+d*t*(1-t)*((1-t)*slopes[i-1][k]-t*slopes[i][k]))
    const p={u,v,h,path,index:path.length,dirt,width}
    points.push([u+U,v+Z]);path.push(p)
    if(j===0||j===count){
     const id=u+','+v
     if(!nodes.has(id))nodes.set(id,[])
     nodes.get(id).push(p)
    }
   }
  }
  for(const p of path){
   const a=path[max(0,p.index-1)],b=path[min(path.length-1,p.index+1)]
   p.yaw=Math.atan2(b.u-a.u,b.v-a.v)
   p.c=cos(p.yaw);p.s=sin(p.yaw)
   if(p===a)continue
   const du=p.u-a.u,dv=p.v-a.v,d2=du*du+dv*dv
   const link={a,b:p,du,dv,d2,len:sqrt(d2),u:(p.u+a.u)/2,v:(p.v+a.v)/2}
   links.push(link)
   // Coarse buckets for the wider cut-and-fill zone during the survey.
   for(let i=floor((link.u-212)/192);i<=floor((link.u+212)/192);i++){
    for(let j=floor((link.v-212)/192);j<=floor((link.v+212)/192);j++){
     const k=i+256*j
     if(!approaches.has(k))approaches.set(k,[])
     approaches.get(k).push(link)
    }
   }
   for(let i=floor((link.u-72)/64);i<=floor((link.u+72)/64);i++){
    for(let j=floor((link.v-72)/64);j<=floor((link.v+72)/64);j++){
     let k=i+256*j
     if(!lanes.has(k))lanes.set(k,[])
     lanes.get(k).push(link)
    }
   }
  }
  roads.push({name,points,width,dirt})
  return path
 }
 // Shared anchors are exact navigation junctions. Two paved city
 // entrances, the raceway gate and both sides of the long crossing.
 const gate=[6390,0,H],cedarFork=[6500,1920,H],west=[6470,590,72],east=[7760,590,72]
 const falls=[6520,1110,77],cirque=[8500,1710,257],col=[7760,2610,211]
 route('South Gate Road',[[6390,-800,H],[6390,-762,H],[6390,-685,H],[6300,-440,44],[6380,-200,41],[6390,-90,H],gate])
 route('Kingfisher Drive',[[6150,0,H],[6270,0,H],gate,[6490,0,H],
  [6710,-114,44],[6910,-101,53],[7070,11,61],[7230,38,61],[7470,117,64],[7660,235,68],[7770,407,72],east])
 route('Red Cedar Road',[gate,[6390,75,H],[6490,337,58],[6470,514,72],west,[6470,670,72],
  [6380,885,77],falls,[6530,1270,77],[6430,1480,66],[6500,1790,39],cedarFork])
 route('Veil Falls Road',[falls,[6650,1110,77],[6780,1215,78],[6870,1240,78],[6910,1240,78]],5.4)
 const crossing=route('Osprey Bridge',[west,[6540,590,72],[7100,590,72],[7660,590,72],east])
 route('Starwatch Pass',[east,[7760,677,72],[7860,782,82],[8070,830,99],[8170,881,109],
  [8280,852,119],[8310,710,129],[8230,460,151],[8280,320,164],[8210,214,175],[8030,120,191],
  [7970,27,199],[8020,-60,207],[8340,-173,232],[8570,-120,253],[8840,135,282],[8790,293,296],
  [8620,560,322],[8620,720,335],[8620,800,335],[8790,1070,312],[8680,1430,284],cirque,
  [8540,1910,241],[8570,2130,230],[8510,2320,233],[8420,2500,247],[8280,2670,256],[8020,2730,240],col])
 route('North Face Highway',[col,[7510,2700,185],[7340,2560,160],[7090,2510,134],
  [6980,2380,117],[7090,2200,95],[6970,2090,78],[6800,2000,60],[6670,1920,45],[6560,1920,36],
  cedarFork,[6350,1920,H],[6150,1920,H]])
 route('Larch Basin Trail',[cirque,[8370,1655,257],[8150,1600,245],[7940,1610,245],
  [7810,1580,251],[7680,1670,266],[7530,1720,275],[7470,1930,290],
  [7390,2090,276],[7460,2240,259],[7610,2360,241],[7680,2530,219],col],4.5,true)
 route('Silver Cascade Spur',[[8150,1600,245],[8130,1687,238],[8046,1747,227],[7984,1752,227],[7957,1752,227]],4.5,true)
 function nearest(u,v,r=64){
  let d=r*r,edge,f
  const candidates=r>64?approaches.get(floor(u/192)+256*floor(v/192)):lanes.get(key(u,v))
  for(let s of candidates||[]){
   let a=u-s.a.u,b=v-s.a.v,t=sat((a*s.du+b*s.dv)/s.d2)
   let g=(a-s.du*t)**2+(b-s.dv*t)**2
   if(g<d){f=t;edge=s;d=g}
  }
  return edge?{d:sqrt(d),y:mix(edge.a.h,edge.b.h,f),edge}:null
 }
 function surface(X,V){
  const s=nearest(X-U,V-Z,6.1)
  return s&&s.d<=s.edge.a.width?s.edge.a.dirt?2:1:0
 }
 const pads=[
  [6895,1243,54,24,78], // timber rim at Veil Falls
  [8642,760,47,44,335], // high observatory
  [7220,52,49,33,61],   // lakeside cabins
  [7971,1754,37,17,227],
  [7504,1979,33,33,290], // timber fire tower
  [8280,2692,42,30,256],
  [6380,885,33,38,77]
 ]
 function place(name,u,v,type,heading,tilt){
  const p=nodes.get(u+','+v)[0]
  destinations.push({name,x:u+U,z:v+Z,yaw:p.yaw,orbit:heading-p.yaw,tilt,type})
  return p
 }
 place('Veil Falls',6780,1215,'Waterfall',1.14,-.19)
 place('Starwatch Observatory',8620,720,'Landmark',.32,-.114)
 place('Lake Kingfisher',7230,38,'Lake',-.48,-.074)
 place('Osprey Bridge',7100,590,'Landmark',1.58,-.08)
 place('Larch Basin',7470,1930,'Trail',.25,-.134)
 place('Silver Cascade',7984,1752,'Waterfall',-.84,-.088)
 place('Glacier Lake',8280,2670,'Lake',-2.89,.064)
 place('Red Cedar Grove',6380,885,'Forest',.21,-.21)
 for(const ps of nodes.values())if(ps.length>1)for(const p of ps){
  for(let j=max(0,p.index-2);j<=min(p.path.length-1,p.index+2);j++)p.path[j].junction=true
 }
 const lakes=[
  {u:7080,v:675,r:467,s:552,y:54},
  {u:8090,v:2160,r:366,s:396,y:214}
 ]
 function radius(q,a){
  return 1+.061*sin(5*a+q.r)+.055*cos(3*a)+.044*cos(9*a+q.s)+.022*sin(13*a)
 }
 function edge(q,u,v){
  const a=(u-q.u)/q.r,b=(v-q.v)/q.s
  return (hypot(a,b)-radius(q,Math.atan2(b,a)))*min(q.r,q.s)
 }
 function bank(q,a,offset=0){
  const r=radius(q,a)+offset/min(q.r,q.s)
  return [q.u+cos(a)*q.r*r,q.v+sin(a)*q.s*r]
 }
 const spills=[
  {q:lakes[0],a:1.54,high:225,width:84,run:62},
  {q:lakes[1],a:3.21,high:344,width:47,run:51}
 ]
 for(const w of spills){
  const [u,v]=bank(w.q,w.a)
  // Drop towards the centre of the basin, the crest is back from the edge.
  const dir=w.a-(w.q===lakes[0]?.54:0)
  w.u=u;w.v=v;w.aX=-cos(dir);w.aZ=-sin(dir)
  w.p=(side,y,run)=>local(u+w.aX*run+w.aZ*side,y,v+w.aZ*run-w.aX*side)
 }
 const bridge=(u,v)=>u>=6540&&u<=7660&&abs(v-590)<=6.73
 // Granite spines with eroded saddles. The summit heights are absolute.
 // Distinct southern and northern ridgelines frame each lake from below.
 const summits=[
  [7520,-453,288,520,384],[8100,-460,391,520,453],[8440,-542,318,405,332],
  [7940,435,212,310,369],[8600,221,382,414,449],[9050,935,549,509,766],
  [9010,1420,487,401,613],[8150,1330,534,532,527],[7830,1220,441,580,421],
  [7420,1450,354,472,530],[6890,1590,283,417,391],[6960,1830,217,369,345],
  [7700,1950,377,582,644],[7620,2210,293,368,343],[7950,1920,286,433,324],
  [8810,2380,338,447,721],[8760,2905,617,523,526],[8450,3070,543,447,414],
  [7750,3015,494,721,502],[7300,2865,361,431,544],[6730,2560,287,425,583]
 ]
 function relief(u,v){
  let h=0
  for(const [a,b,y,r,s] of summits){
   const i=(u-a)/r,j=(v-b)/s,d=i*i+j*j
   if(d>1.6)continue
   const angle=Math.atan2(j,i)
   const rib=1+.123*sin(angle*5+v*.003)+.085*cos(u*.004-angle*9)+.061*sin(17*angle)
   h=max(h,(y-H)*sat(1-sqrt(d)*rib))
  }
  let noise=sin(u*.027+v*.011)+.6*cos(.019*v-.032*u)+.72*sin(.043*v-.01*u)
  let grit=sin(.12*u+.077*v)*cos(.071*u-.13*v)
  let valley=49+29*sin(u*.009-v*.003)+13*cos(v*.013)+7*noise
  h=H+max(h+(.8+min(h/160,1))*(9*noise+8*grit),valley)
  for(const q of lakes){
   const d=edge(q,u,v)
   if(d<241){
    let base=q.y+max(0,d)*(.077+noise*.032)
    h=mix(base,max(h,q.y+7),S(d/232))
   }
  }
  for(const w of spills){
   let d=(u-w.u)*w.aX+(v-w.v)*w.aZ,t=(u-w.u)*w.aZ-(v-w.v)*w.aX
   if(d>0||d< -320||abs(t)>300)continue
   const ledge=w.high-12+noise*6-min(0,d+60)*.20
   h=mix(h,ledge,S((270-abs(t))/159)*S((320+d)/134)*S((-d-7)/58))
  }
  h=mix(h,41+.19*max(0,min(hi-u,north-v))+13*noise,S(1-min(hi-u,north-v)/225))
  const s=nearest(u,v,205)
  if(u>6540&&u<7660&&abs(v-590)<100)h=min(h,63+.01*max(0,abs(v-590)-15)**2)
  if(s&&!bridge(s.edge.u,s.edge.v)){
   const t=max(0,s.d-s.edge.a.width)
   const limit=t*(.17+.0035*t)
   h=mix(s.y+clamp(h-s.y,-limit,limit),h,S((t-45)/146))
  }
  for(const [a,b,r,s,y] of pads){
   const d=max(abs(u-a)-r,abs(v-b)-s)
   if(d<30)h=mix(y,h,S(d/30))
  }
  return mix(H,h,S(min(u-lo,v-south)/205))
 }

 // Incremental Delaunay sweep. Survey both verges before adding
 // scattered samples. This keeps asphalt, embankments and shore on
 // the same mesh, without buried roads or cracks on hairpins.
 function triangulate(points){
  const open=[],faces=[],rim=[]
  function circle(a,b,c){
   const i=b.u-a.u,j=b.v-a.v,k=c.u-a.u,l=c.v-a.v,d=2*(i*l-k*j)
   if(abs(d)<1e-8)return
   const p=i*i+j*j,q=k*k+l*l,u=(p*l-q*j)/d,v=(q*i-p*k)/d
   open.push({a,b,c,u:u+a.u,v:v+a.v,r:u*u+v*v})
  }
  function mark(a,b){
   for(let i=0;i<rim.length;i+=2)if((rim[i]===a&&rim[i+1]===b)||(rim[i]===b&&rim[i+1]===a)){
    rim.splice(i,2);return
   }
   rim.push(a,b)
  }
  function keep(t){
   if(t.a.y!==undefined&&t.b.y!==undefined&&t.c.y!==undefined)faces.push(t)
  }
  circle({u:-30000,v:-24000},{u:8000,v:50000},{u:46000,v:-24000})
  points.sort((a,b)=>a.u-b.u||a.v-b.v)
  let last
  for(const p of points){
   if(last&&abs(p.u-last.u)<1e-7&&abs(p.v-last.v)<1e-7)continue
   last=p;rim.length=0
   for(let i=open.length-1;i>=0;i--){
    const t=open[i],du=p.u-t.u
    if(du>0&&du*du>t.r+1e-7)keep(t)
    else if(du*du+(p.v-t.v)**2<t.r+1e-7){
     mark(t.a,t.b);mark(t.b,t.c);mark(t.c,t.a)
    }else continue
    const end=open.pop()
    if(i<open.length)open[i]=end
   }
   for(let i=0;i<rim.length;i+=2)circle(rim[i],rim[i+1],p)
  }
  open.forEach(keep)
  return faces
 }
 const bounds=new Map()
 function wall(a,b,w=.37,lake=false){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
  const entry={x:x+U,z:z+Z,w,lake,d:dist(a,b)/2+.18,a:Math.atan2(b[0]-a[0],b[1]-a[1])}
  for(let i=floor((x-entry.d-21)/64);i<=floor((x+entry.d+21)/64);i++){
   for(let j=floor((z-entry.d-21)/64);j<=floor((z+entry.d+21)/64);j++){
    let k=i+256*j
    if(!bounds.has(k))bounds.set(k,[])
    bounds.get(k).push(entry)
   }
  }
 }
 function barriers(solve){
  const u=x-U,v=z-Z
  if(u>hi-24)solve({x:U+hi,z:Z+(north+south)/2,w:1,d:(north-south)/2},false)
  if(v>north-24)solve({x:U+(hi+lo)/2,z:Z+north,w:(hi-lo)/2,d:1},false)
  for(const b of bounds.get(key(u,v))||[])if(!b.lake||!bridge(u,v))solve(b,false)
 }
 const data=new Map()
 let coarse=null,fine=null
 function survey(far){
  const random=randomStream(16904),points=[]
  const point=(u,v,y,type=0)=>points.push({u,v,y,type})
  const pitch=far?103:53
  const sample=(u,v,r=16)=>{
   if(u<=lo||u>=hi||v<=south||v>=north)return
   if(lakes.some(q=>edge(q,u,v)<(far?5:11)))return
   const s=nearest(u,v,r)
   if(s&&!bridge(s.edge.u,s.edge.v))return
   point(u,v,relief(u,v))
  }
  for(let v=south+pitch*.5;v<north;v+=pitch){
   for(let u=lo+pitch*.5;u<hi;u+=pitch)sample(u+pitch*(random()-.5)*.83,v+pitch*(random()-.5)*.83)
  }
  for(const [u,v,y] of summits){
   sample(u,v)
   for(let j=0;j<(far?6:y>388?46:21);j++){
    let a=tau*random(),r=random()*137+20
    sample(u+r*cos(a),v+r*sin(a))
   }
  }
  const border=far?37:73
  for(let j=0;j<=border;j++){
   const u=mix(lo,hi,j/border),v=mix(south,north,j/border)
   if(!nearest(u,south,11))point(u,south,H)
   point(u,north,relief(u,north))
   if(j&&j<border){if(!nearest(lo,v,11))point(lo,v,H);point(hi,v,relief(hi,v))}
  }
  for(let u of [6552,7648,6578,7622]){
   for(let v of [579,601])point(u,v,(u===6552||u===7648)?66:60)
  }
  for(const q of lakes){
   const n=far?52:148
   let prev=bank(q,0)
   for(let j=1;j<=n;j++){
    const a=j*tau/n,p=bank(q,a)
    point(...p,q.y,4)
    if(!far){
     wall(prev,p,.37,q===lakes[0])
     const offset=4+random()*4
     point(...bank(q,a,offset),q.y+.45+random()*.56,3)
     if(j%2===0)sample(...bank(q,a,25+16*random()))
    }
    prev=p
   }
  }
  for(const w of spills){
   for(let j=-6;j<=6;j++){
    const t=j*w.width*.23
    for(let r of (far?[-72]:[-90,-48,-24])){
     const p=w.p(t,0,r)
     sample(p[0]-U,p[2]-Z)
    }
   }
  }
  for(const [u,v,a,b,y] of pads)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j)sample(u+a*i,v+b*j,9)
  function section(p){
   if(p.path===crossing&&p.u>6540&&p.u<7660)return
   if(far&&p.index%4&&p.index!==p.path.length-1&&!p.junction)return
   const width=p.width
   for(let s of [-1,1]){
    const u=p.u+p.c*width*s,v=p.v-p.s*width*s
    point(u,v,p.h,p.dirt?2:1)
    if(!far&&!p.junction){
     if(p.index%2===0&&p.u>lo+1&&p.v>south+1)point(p.u+p.c*(width+2)*s,p.v-p.s*(width+2)*s,p.h-.084,5)
     if(p.index%3===0)sample(p.u+p.c*25*s,p.v-p.s*25*s)
    }
   }
  }
  for(const {a,b} of links){if(!a.index)section(a);section(b)}
  const faces=triangulate(points)
  for(const t of faces){
   const {a,b,c}=t,i=b.u-a.u,j=b.v-a.v,k=c.u-a.u,l=c.v-a.v
   t.u=(a.u+b.u+c.u)/3;t.v=(a.v+b.v+c.v)/3;t.h=(a.y+b.y+c.y)/3
   const det=i*l-j*k
   t.area=abs(det)*.5
   t.dx=((b.y-a.y)*l-(c.y-a.y)*j)/det
   t.dz=((c.y-a.y)*i-(b.y-a.y)*k)/det
   t.grade=hypot(t.dx,t.dz)
   // The triangular roadbed itself receives the asphalt texture.
   const mn=min(a.type,b.type,c.type),mx=max(a.type,b.type,c.type)
   t.kind=0
   if(mn===4&&mx===4)t.kind=4
   else if(mn>=1&&mx<=2){
    const s=nearest(t.u,t.v,far?11:8.2)
    if(s&&s.d<s.edge.a.width+(far?4:1.86))t.kind=s.edge.a.dirt?2:1
   }else if(mn>=3&&mx<=4)t.kind=3
   else if(mn&&mx===5)t.kind=5
   if(!far){
    // Retain the plane equation and barycentric transform only.
    // The original triangulation and survey points can be collected.
    const tile={u:t.u,v:t.v,h:t.h,dx:t.dx,dz:t.dz,kind:t.kind,grade:t.grade,
     x:a.u,z:a.v,bx:l/det,bz:-k/det,cx:-j/det,cz:i/det}
    for(let r=floor(min(a.u,b.u,c.u)/64);r<=floor(max(a.u,b.u,c.u)/64);r++){
     for(let s=floor(min(a.v,b.v,c.v)/64);s<=floor(max(a.v,b.v,c.v)/64);s++){
      const n=r+s*256
      if(!data.has(n))data.set(n,[])
      data.get(n).push(tile)
     }
    }
   }
  }
  return faces
 }
 function facet(u,v){
  for(const t of data.get(key(u,v))||[]){
   const i=u-t.x,j=v-t.z,b=i*t.bx+j*t.bz,c=i*t.cx+j*t.cz
   if(b> -1e-6&&c> -1e-6&&b+c<=1.000001)return t
  }
 }
 function ground(u,v){
  const t=facet(u,v)
  return t?t.h+(u-t.u)*t.dx+(v-t.v)*t.dz:relief(u,v)
 }
 function height(X,V){
  const u=X-U,v=V-Z
  if(bridge(u,v))return 72
  if(!fine)prepare(false)
  return ground(u,v)
 }
 function map(b,scale,large){
  const u=large?0:x-U,v=large?0:z-Z
  // The clipped minimap spans 179 m in every direction. Keep a margin for
  // line caps, and skip this whole layer in the neighboring race park.
  if(!large&&(u<lo-220||u>hi+220||v<south-220||v>north+220))return
  if(!mapDetails)mapDetails=buildMapDetails()
  const visible=(f,a,d)=>large||f.x0<=a+220&&f.x1>=a-220&&f.z0<=d+220&&f.z1>=d-220
  b.save();b.translate(U,Z)
  b.beginPath();b.rect(lo,south,hi-lo,north-south);b.clip()
  b.fillStyle='#345847';b.fillRect(lo,south,hi-lo,north-south)
  for(const shape of mapDetails.bands){
   if(!visible(shape,u,v))continue
   b.beginPath()
   for(const p of shape.points)b.lineTo(p[0],p[1])
   b.closePath();b.fillStyle=shape.color;b.fill()
  }
  for(const shape of mapDetails.shores){
   if(!visible(shape,u,v))continue
   b.beginPath()
   for(const p of shape.points)b.lineTo(p[0],p[1])
   b.strokeStyle='#c7bc8d';b.lineWidth=14;b.stroke()
   b.fillStyle='#268b9c';b.fill()
  }
  for(const w of spills){
   b.strokeStyle='#8ce2e9';b.lineWidth=w.width*.53;b.lineCap='round'
   b.beginPath();b.moveTo(w.u-w.aX*120,w.v-w.aZ*120);b.lineTo(w.u+w.aX*22,w.v+w.aZ*22);b.stroke()
  }
  b.translate(-U,-Z);b.lineJoin='round';b.lineCap='round'
  for(const r of mapDetails.routes){
   if(!large&&!visible(r,x,z))continue
   b.beginPath()
   for(let i=0;i<r.points.length;i+=(scale>.28?1:3))b.lineTo(r.points[i][0],r.points[i][1])
   const end=r.points[r.points.length-1]
   b.lineTo(end[0],end[1])
   b.lineWidth=max(r.width*2,(large?2.4:1.6)/scale)
   b.strokeStyle=r.dirt?'#ce995b':'#f2d9a1';b.stroke()
  }
  b.restore()
 }
 let mapDetails
 function buildMapDetails(){
  // Keep the same vector geometry at every zoom, including in software.
  function bounds(points){
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for(const p of points){
    x0=min(x0,p[0]);x1=max(x1,p[0]);z0=min(z0,p[1]);z1=max(z1,p[1])
   }
   return {points,x0,x1,z0,z1}
  }
  const bands=[],colors=['#43684d','#557454','#748265','#999b87','#d1d4c7']
  for(let k=0;k<5;k++)for(const [u,v,h,r,s] of summits){
   const f=1-(k*84+38)/h
   if(f<.09)continue
   const points=[]
   for(let i=0;i<=23;i++){
    const a=i*tau/23,t=f*(1+.11*sin(a*5+v*.003)+.083*cos(u*.004-a*9))
    points.push([u+r*t*cos(a),v+s*t*sin(a)])
   }
   bands.push({...bounds(points),color:colors[k]})
  }
  const shores=lakes.map(q=>bounds(Array.from({length:85},(_,i)=>bank(q,i*tau/84))))
  const routes=roads.map(r=>({...bounds(r.points),width:r.width,dirt:r.dirt}))
  return {bands,shores,routes}
 }
 // Encode once in the engine's Tri layout. Keep consecutive triangles in
 // the same 128 m block so indexStream can cull whole mountains at once.
 function bake(faces){
  for(const t of faces)t.cell=floor(t.u/128)+128*floor(t.v/128)
  faces.sort((a,b)=>a.cell-b.cell)
  const mesh=new Float32Array(faces.length*22),mat=new Int32Array(mesh.buffer)
  let i=0
  for(const t of faces){
   const {u,v,h,dx,dz,grade,kind}=t
   let tint,texture,pitch,light=1,angle=0
   if(kind===1){
    texture=asphalt|road;pitch=6;tint=0xe8e5df
   }else if(kind===2||kind===3||kind===5){
    texture=rockTex|256;pitch=kind===3?5:3
    tint=kind===2?0xffbc79:kind===3?0xffdb9e:0xcdc6b3
   }else if(kind===4){
    texture=reedLake|256;pitch=27;tint=0xd3ffff
   }else{
    const band=sin(u*.021)+.64*cos(.027*v)+.77*sin(u*.015-v*.014)
    const ice=h+band*15>366&&grade<1.94
    const stone=grade>1.03+.14*band||h+11*band>323
    texture=ice?striping:stone?rockTex:fieldTex
    pitch=ice?12:stone?14:13
    angle=stone?1.17:0
    light=clamp(.94+(.35*dx-.28*dz)/sqrt(1+grade*grade)+.042*band,.48,1.27)
    if(ice)tint=0xe5f4ff
    else{
     // Warm meadows transition gradually to exposed slate. Compensate
     // for the different mean brightness of the two scan tiles.
     const rock=max(S((grade-.43-.06*band)/.86),S((h-265+band*13)/77))
     const high=S((h-118)/188)
     const red=mix(58+39*high+8*band,85+8*high,rock)
     const green=mix(103+12*high+4*band,90+7*high,rock)
     const blue=mix(49+7*high+band,86+13*high,rock)
     tint=(min(255,red*(stone?1.78:1.46))<<16)|(min(255,green*(stone?1.875:1.4))<<8)|min(255,blue*(stone?2:1.67))
    }
   }
   for(const p of [t.a,t.b,t.c]){
    mesh[i++]=U+p.u;mesh[i++]=p.y;mesh[i++]=Z+p.v
    mesh[i++]=(p.u+.39*p.v)/pitch;mesh[i++]=(p.v-.39*p.u+angle*p.y)/pitch;mesh[i++]=0
   }
   mesh[i++]=(tint>>16)*light;mesh[i++]=(tint>>8&255)*light;mesh[i++]=(tint&255)*light;mat[i++]=texture
  }
  return mesh
 }
 function prepare(far){
  const faces=survey(far)
  const seen=new Set(),east=[],northEdge=[]
  for(const t of faces)for(const p of [t.a,t.b,t.c]){
   if(seen.has(p))continue
   if(p.u===hi)east.push(p)
   if(p.v===north)northEdge.push(p)
   seen.add(p)
  }
  const packet={mesh:bake(faces),coast:[east.sort((a,b)=>a.v-b.v),northEdge.sort((a,b)=>a.u-b.u)],canopy:[],groves:new Map()}
  const R=randomStream(6841)
  for(const t of faces){
   if(t.kind||t.h>331||t.grade>1.15||t.area<455||R()>(far?.87:.79))continue
   const {u,v,h:y}=t
   if(nearest(u,v,27)||spills.some(w=>hypot(u-w.u,v-w.v)<124))continue
   const clump=t.area>802&&R()<.81
   packet.canopy.push({u,v,y:y-(clump?2.7:0),size:22+R()*19,type:clump?3:R()>.43?0:1,
    angle:clump?Math.atan2(-t.dx,t.dz)+.29*(R()-.5):R()*tau,tint:shadeColor(0xe4efdd,.71+R()*.28)})
  }
  if(far)coarse=packet
  else{
   fine=packet
   // Mark continuous runs of barrier where the shoulder drops away.
   for(const l of links){
    const {a,b,u,v}=l
    if(a.junction||b.junction||a.path===crossing)continue
    for(const s of [-1,1]){
     const off=a.width+.82
     if(ground(u+a.c*s*(off+17),v-a.s*s*(off+17))>a.h-7)continue
     if(!l.rails)l.rails=[]
     l.rails.push(s)
     wall([a.u+s*a.c*off,a.v-s*a.s*off],[b.u+s*b.c*off,b.v-s*b.s*off],.14)
    }
   }
   for(const s of [-1,1])wall([6540,590+s*6.38],[7660,590+s*6.38],.22)
  }
 }
 function terrain(packet){
  const {mesh,coast}=packet
  const ptr=E.appendDistrict(mesh.length/22)
  if(!ptr)throw Error('Highland terrain capacity')
  new Float32Array(E.memory.buffer,ptr,mesh.length).set(mesh)
  let R=randomStream(4417)
  for(const pts of coast)for(let j=1;j<pts.length;j++){
   const a=pts[j-1],b=pts[j],u=a.u===hi&&b.u===hi?1:0,v=1-u
   const rim=p=>local(p.u,p.y,p.v)
   const knee=p=>local(p.u+u*11,p.y*.43,p.v+v*11)
   const sea=p=>local(p.u+u*16,-9,p.v+v*16)
   quad(rim(a),rim(b),knee(b),knee(a),shadeColor(0xb3aaa2,.78+R()*.29),rockTex,3,3)
   quad(knee(a),knee(b),sea(b),sea(a),shadeColor(0x9d9890,.69+R()*.24),rockTex,3,2)
  }
 }
 const distance=(u,v)=>hypot(u+U-x,v+Z-z)
 const iron=0x46515a,rust=0xca4b26,ochre=0xffbb36,ivory=0xfdf2d9
 function bridgeDeck(far){
  // Parabolic main cables, vertical suspenders and paired portals at
  // the transfer piers. Low detail keeps the full span and silhouette.
  const bottom=69.85,shade=0x863a26
  rect(U+7100,Z+590,1120,12.6,72,0xe7e6e4,asphalt|road,184,2)
  box(U+7100,bottom,Z+590,1120,2.08,13.51,shade)
  for(const u of [6810,7390]){
   box(U+u,48,Z+590,10,20,35,0x9b9992,stone,4,5)
   box(U+u,66.5,Z+590,12,2.4,36,0xe6d5bc)
   for(let s of [-1,1]){
    box(U+u,68,Z+590+11.9*s,6.6,102,6.5,rust)
    box(U+u,170,Z+590+11.9*s,6.91,5.1,6.8,shade)
    box(U+u,175,Z+590+11.9*s,4.25,1.44,4.25,0xe37037)
    if(!far){
     box(U+u,176.47,Z+590+11.9*s,1.4,1.5,1.4,0xff5b2a,solid)
     for(let k of [-1,1]){
      box(U+u+3.31*k,69,Z+590+11.9*s,.21,98,2.55,0xeb6831)
      box(U+u,69,Z+590+11.9*s+3.28*k,2.83,99,.21,shade)
     }
    }
   }
   for(let y of [93,127,161]){
    box(U+u,y,Z+590,5.5,4.23,24,rust)
    for(let s of [-1,1]){
     const p=local(u,y-4,590+s*8.8),q=local(u,y,590+s*4.1)
     quad([p[0]-2.71,p[1],p[2]],[p[0]+2.71,p[1],p[2]],[q[0]+2.71,q[1],q[2]],[q[0]-2.71,q[1],q[2]],shade)
     if(!far&&y>95)rod(local(u,y-30,590+s*9),local(u,y,590-s*9),.84,.84,shade,4)
    }
   }
  }
  for(let s of [-1,1]){
   let v=590+s*7.92
   for(const [a,b,start,end,sag,n] of [[6540,6810,71,171,29,18],[6810,7390,171,171,86,40],[7390,7660,171,71,29,18]]){
    let prev
    for(let k=0;k<=n;k+=far?2:1){
     const t=k/n,u=mix(a,b,t),y=mix(start,end,t)-4*sag*t*(1-t)
     const p=local(u,y,v+s*3.98*(y-71)/100)
     if(prev){
      if(far)quad(prev,p,[p[0],p[1]+1,p[2]],[prev[0],prev[1]+1,prev[2]],rust)
      else rod(prev,p,.47,.47,rust,4)
      if(k<n&&y>72){
       const q=local(u,71,v-s*1.17)
       if(far)quad(p,q,[q[0]+.63,q[1],q[2]],[p[0]+.63,p[1],p[2]],iron)
       else rod(p,q,.14,.18,iron,4)
      }
     }
     prev=p
    }
   }
   if(!far){
    const rail=590+6.38*s
    box(U+7100,71.95,Z+rail,1120,.68,.51,0x90999e)
    box(U+7100,73.08,Z+rail,1120,.12,.18,0xe7cda2)
    for(let u=6540;u<7661;u+=4.45){
     if(distance(u,rail)>222)continue
     const a=local(u,72.62,rail),b=local(u,73.1,rail)
     quad(a,b,[b[0]+.122,b[1],b[2]],[a[0]+.122,a[1],a[2]],iron)
    }
   }
  }
 }
 const shoulder=(a,s,y)=>local(a.u+a.c*s,a.h+y,a.v-a.s*s)
 function furniture(quality,limit){
  const range=quality===0?221:quality===1?357:535
  for(const l of links){
   if(E.size()>limit-110)break
   const {a,b,u,v,len}=l,d=distance(u,v)
   if(d>range)continue
   if(!a.junction&&!b.junction){
    // Small offset above the actual sloping triangle including the
    // diagonal across the two edges. Split the line at steep curves.
    const pt=(f,r,raise)=>{
     const X=mix(a.u+a.c*r,b.u+b.c*r,f),V=mix(a.v-a.s*r,b.v-b.s*r,f)
     return local(X,height(U+X,Z+V)+raise,V)
    }
    function stripe(r,w,c,h=.022,material=striping|256){
     const chunks=d<120&&abs(a.s*b.c-a.c*b.s)>.042?3:1
     for(let j=0;j<chunks;j++){
      const t=j/chunks,k=(j+1)/chunks
      quad(pt(t,r-w,h),pt(t,r+w,h),pt(k,r+w,h),pt(k,r-w,h),c,material,1,len/4/chunks)
     }
    }
    for(const s of [-1,1]){
     if(!a.dirt){
      stripe(s*(a.width-.58),.082,ivory)
      stripe(s*.167,.073,ochre,.037)
     }else if(d<182){
      stripe(s*1.42,.35,0xc2946a,.031,rockTex|256)
     }
    }
   }
   if(l.rails)for(const s of l.rails){
    const off=(a.width+.82)*s
    const col=a.dirt?0xa88966:0xa6afb0
    quad(shoulder(a,off,.52),shoulder(b,off,.52),shoulder(b,off,.85),shoulder(a,off,.85),col)
    if(d>182)continue
    quad(shoulder(a,off,.85),shoulder(b,off,.85),shoulder(b,off-.133*s,.85),shoulder(a,off-.133*s,.85),ivory)
    for(let k=0;k<2;k++){
     const [X,Y,V]=shoulder(a,off+s*.11,0).map((q,i)=>mix(q,shoulder(b,off+s*.11,0)[i],k/2))
     box(X,Y-.32,V,.139,1.18,.143,iron)
     if(!k)rect(X,V,.17,.17,Y+.87,ochre,solid)
    }
   }
  }
 }

 // Broken granite with a tilted cap. The same strata form the rim
 // above a waterfall, the boulder apron and low foreshore rocks.
 function crag(center,radius,depth,h,tone,R,n=6){
  const [X,Y,V]=center,turn=R()*tau,lean=(R()-.5)*radius*.41
  let first,last
  for(let i=0;i<=n;i++){
   const a=turn+i*tau/n,c=cos(a),s=sin(a)
   let row
   if(i===n)row=first
   else{
    const k=.78+R()*.27,t=.59+.34*R(),p=.7+.28*R()
    row=[[X+c*k*radius,Y,V+s*k*depth],[X+lean+c*t*radius,Y+h*p,V+s*t*depth]]
   }
   if(i){
    const color=shadeColor(tone,.8-.18*c+.104*s)
    quad(last[0],row[0],row[1],last[1],color,rockTex,radius*.34,h*.26)
    tri(last[1],row[1],[X+lean,Y+h,V],shadeColor(tone,1.12),rockTex)
   }else first=row
   last=row
  }
 }
 // Gravity bends every individual strand, with a faster launch and
 // a wider spray on the second sill. UV distance grows down the arc.
 function curtains(w,tier,detail){
  const {top,bottom,lip,run,radius}=tier
  const n=detail===2?47:detail===1?25:9
  const steps=detail===2?12:detail===1?8:4
  const R=randomStream(319+top)
  // A continuous, dark inner curtain lies behind the separate streams.
  const wide=top===225
  const bands=wide?[[-1,-.47],[-.34,.64],[.76,.94]]:[[-.95,-.17],[-.11,.85]]
  for(const [left,right] of bands){
   const p=(a,s)=>w.p(s*radius*(1+.23*a*a),mix(top,bottom-.5,a*a),lip-1.4+run*a*(.85+.025*sin(5*s)))
   for(let j=0;j<steps;j++){
    let a=j/steps,b=(j+1)/steps
    let A=p(a,left),B=p(a,right),C=p(b,right),D=p(b,left)
    const t=(a+a*a*3),k=(b+b*b*3),e=radius*.19*(right-left)
    tri(A,B,C,0x9ed3dc,fallingWater,0,t,e,t,e,k)
    tri(A,C,D,0x9ed3dc,fallingWater,0,t,e,k,0,k)
   }
  }
  for(let j=0;j<n;j++){
   const t=(j+.5)/n*2-1
   if(n>12&&(abs(t+.4)<.053||abs(t-.69)<.037))continue
   const s=radius*t,k=run*(.91+R()*.098+.09*cos(6*t)),half=radius/n*(1.16+R()*.64)
   const phase=R()*tau,crest=top+R()*1.33
   const tint=shadeColor(j%5?0xfffffe:0xbde4ec,.88+.22*R())
   const p=(a,l)=>{
    const offset=t*radius*.216*a*a+(.21+.53*a)*sin(phase+a*13)
    return w.p(s+offset+half*l*(1+.44*a*a),mix(crest,bottom-.6,a*a),lip+k*a+sin(a*3+phase)*.6)
   }
   for(let i=0;i<steps;i++){
    const a=i/steps,b=(i+1)/steps,A=p(a,-1),B=p(a,1),C=p(b,1),D=p(b,-1)
    const u=j*.27,v=phase+(a+a*a*3),e=phase+(b+b*b*3)
    tri(A,B,C,tint,fallingWater,u,v,u+.29,v,u+.29,e)
    tri(A,C,D,tint,fallingWater,u,v,u+.29,e,u,e)
   }
  }
 }
 for(const w of spills){
  const split=w.q===lakes[1]
  w.tiers=split?[
   {top:w.high,bottom:292,lip:-20,run:27,radius:21},
   {top:292,bottom:w.q.y,lip:14,run:39,radius:28}
  ]:[{top:w.high,bottom:w.q.y,lip:-20,run:w.run,radius:41}]
 }
 function waterfall(w,detail){
  const R=randomStream(w.high),base=w.q.y,r=w.width*.5
  const n=detail===2?35:detail===1?22:12
  // Wet basalt under the channels. The wall recedes at both ends
  // so the plateau joins the mountain instead of ending in midair.
  function sill(top,lip,width,back,drop,level){
   const step=width*3.9/n
   let prev
   for(let i=0;i<=n;i++){
    const side=(i-n*.5)*step
    const edge=abs(side)/width
    const crest=top-1+max(0,edge-.87)*(R()*30-16)-max(0,edge-1.08)*(top-drop)*.28
    const face=lip-2-R()*4-max(0,edge-1)*31
    const row=[w.p(side,crest-14,back),w.p(side,crest,face),
     w.p(side,mix(crest,drop,.25)+R()*7,face+R()*5),
     w.p(side,mix(crest,drop,.64)+R()*6,face+R()*10),
     w.p(side,drop-5,face+R()*24)]
    if(i){
     for(let a=0;a<4;a++){
      const color=shadeColor(a===0?0xa5977d:edge<1?0x686461:0xab9d88,.76+R()*.37)
      quad(prev[a],row[a],row[a+1],prev[a+1],color,rockTex,step/8,(crest-drop)/28)
     }
    }
    prev=row
    if(detail&&i%2===1){
     const amount=level?.41:.25+.57*R()
     crag(w.p(side,drop-4,face+19),step*1.91,step*2.14,8+amount*(crest-drop),edge<.91?0x8c8783:0xafa28f,R,5)
    }
   }
  }
  sill(w.high,-22,r,-91,base,0)
  if(w.tiers.length===2)sill(292,13,32,-34,base,1)
  for(const t of w.tiers){
   const {lip,top,radius}=t
   // A winding current feeds the lip from a notch above the rock.
   let last
   for(let i=0;i<=7;i++){
    const f=i/7,s=sin(6*f)*14*f,d=lip-f*(lip>0?28:104)
    const row=[-1,1].map(j=>w.p(s+j*radius*(1.04-.38*f),top+f*1.25,d))
    if(last)quad(last[0],last[1],row[1],row[0],0xabecff,reedLake,4,1)
    last=row
    if(detail&&i&&i<7)for(let j=0;j<2;j++){
     let p=row[j]
     crag([p[0],p[1]-15,p[2]],14,15,19+R()*14,0xa09a8d,R,5)
    }
   }
   curtains(w,t,detail)
  }
  if(detail){
   // Buttresses on either flank interrupt the near-vertical strata.
   for(let k=0;k<(detail===2?25:9);k++){
    const s=k%2?1:-1,x=s*(r+19+R()*73),size=9+R()*12
    const h=(w.high-base)*(.23+R()*.67)
    crag(w.p(x,base-11,-22+R()*19),size,size*.81,h,0x929491,R,6)
   }
   for(let k=0;k<(detail===2?46:19);k++){
    const s=k%2?1:-1,rad=2+R()*11
    crag(w.p(s*r*(1.06+R()*1.59),base-4,R()*53),rad*1.6,rad*1.13,rad*1.45,0x95877d,R,5)
   }
  }
 }
 // Two counterbalanced cabins run on the line to the weather station.
 // The upper saddle carries a short second span over the summit ridge.
 const liftYaw=Math.atan2(374,127),liftS=sin(liftYaw),liftC=cos(liftYaw)
 let liftVisible=false
 function cable(t,r=0){
  const first=t<.895,a=first?t/.895:(t-.895)/.105
  const y=first?mix(349,555,a)-a*(1-a)*82:mix(555,560,a)-a*(1-a)*7
  return local(mix(8676,9050,t)+liftC*r,y,mix(808,935,t)-liftS*r)
 }
 function gondolaLine(hit,detail){
  liftVisible=true
  const dark=0x344b57,orange=0xc35f2c
  for(const t of [0,.895,1]){
   const [X,Y,V]=cable(t),start=E.size(),h=t===.895?33:27
   if(t===.895){
    hit(X,V,3.6,3.6)
    rod([0,-h,0],[0,0,0],1.8,.69,dark,8)
    box(0,-.11,0,13,.53,.88,orange)
    for(let j of [-1,1])box(j*4.8,-.29,0,1,.5,3.48,iron)
   }else{
    hit(X,V,15,14)
    for(let j of [-1,1])for(let k of [-1,1]){
     box(j*6.6,-h,k*5.67,1.35,h-6,1.39,0xb9ac9c,stone)
     box(j*7.5,-7,k*6,.58,8.7,.58,orange)
    }
    box(0,-7.68,0,16.3,1.54,13.7,dark)
    box(0,-6.14,0,5.36,6,13.4,0xe0dfcc)
    box(0,-4.04,0,5.47,2.26,13.7,0x548693)
    box(0,.52,0,16.3,1.16,14.72,dark)
    box(0,.35,0,16.41,.19,14.86,orange)
    if(t&&detail){
     rod([0,1.36,0],[0,21,0],.46,.13,ivory,5)
     for(let k=0;k<5;k++){
      box(0,20-k*3,0,4.22,.17,.21,orange)
      for(let j of [-1,1])box(j*2.1,19.3-k*3,0,.17,1.54,.21,dark)
     }
     box(0,21,0,.55,.64,.55,0xff4014,solid)
    }
   }
   E.pose(start,X,Y,V,liftS,liftC)
  }
  for(const s of [-4.8,4.8])for(const [a,b,n] of [[0,.895,22],[.895,1,5]]){
   for(let j=0;j<n;j++){
    const A=cable(mix(a,b,j/n),s),B=cable(mix(a,b,(j+1)/n),s)
    if(detail)rod(A,B,.088,.088,iron,4)
    else quad(A,B,[B[0],B[1]-.32,B[2]],[A[0],A[1]-.32,A[2]],iron)
   }
  }
 }
 function gondolas(limit){
  if(!liftVisible||distance(8863,871)>964||E.size()+240>limit)return
  const t=sat(.5-.55*cos(clock*tau/104))
  for(const side of [-1,1]){
   const [X,Y,V]=cable(side<0?t:1-t,side*4.8),at=E.size()
   const tint=side<0?0xd55129:0xf1aa24
   box(0,-5.84,0,3.3,1.08,3.88,tint)
   box(0,-4.76,0,3.24,1.76,3.83,0x30586b)
   box(0,-3,0,3.32,.37,3.89,0xeaeada)
   box(0,-2.63,0,.26,2.64,.32,iron)
   for(let k of [-1,1]){
    box(k*1.62,-4.76,0,.061,1.76,.19,tint)
    for(let j of [-1,1])box(k*1.61,-4.76,j*1.88,.11,1.76,.11,tint)
   }
   E.pose(at,X,Y,V,liftS,liftC)
  }
 }
 function animate(plane,limit){
  gondolas(limit)
  for(const w of spills){
   const dist=distance(w.u,w.v)
   if(dist>1030)continue
   const R=randomStream(w.high+918),n=dist<370?156:74
   for(const t of w.tiers){
    const {lip,top,run,bottom,radius}=t
    for(let i=0;i<n&&E.size()+6<=limit;i++){
     const side=(R()-.5)*radius*2.31,k=R(),time=(clock*(.154+.052*k)+R())%1
     const tint=i%3===0?0xadd9df:0xe7f9fa
     const strand=(t,s)=>w.p(side*(1+.19*t*t)+s,mix(top,bottom,t*t),lip+run*(1.11+.082*k)*t)
     const next=min(1,time+.018+.039*k)
     tri(strand(time,-.6),strand(time,.62),strand(next,.2),tint,fallingWater)
     const b=(clock*(.63+.33*k)+R())%1
     const forward=lip+run+(bottom===w.q.y?R()*7+b*18:b*4)
     const foam=(d,y)=>w.p(side+d,bottom+y+4*b*(1-b)*(1.8+7*k),forward)
     tri(foam(-1.4,0),foam(1.5,.3),foam(0,1.5),tint,fallingWater)
    }
    if(bottom!==w.q.y)continue
    for(let i=0;i<7&&E.size()+32<=limit;i++){
     let prev
     const life=(clock*.091+i/7)%1,r=2+life*38
     for(let j=0;j<=16;j++){
      const a=j*PI/16
      const arc=dr=>w.p((radius*.65+r+dr)*cos(a),bottom+.09+.06*sin(a*11+clock*1.42),lip+run+(r+dr)*sin(a))
      const row=[arc(0),arc(1.9-1.62*life)]
      if(j)quad(prev[0],row[0],row[1],prev[1],shadeColor(0xb4e3e5,1-.43*life),fallingWater)
      prev=row
     }
    }
   }
  }
 }

 // One shared atlas. The three trees are grown from branch whorls and
 // needle sprays. Alpha survives the renderer's mipmapped cutout path.
 let atlas=0
 const signs=[
  ['VEIL FALLS','RIM TRAIL   •   WATERFALL'],
  ['STARWATCH','OBSERVATORY     335 M'],
  ['KINGFISHER','LODGE   •   BOAT HOUSE'],
  ['OSPREY','SUSPENSION BRIDGE'],
  ['LARCH BASIN','UNPAVED    /    2.1 KM'],
  ['SILVER CASCADE','GLACIER LAKE'],
  ['GLACIER LAKE','NORTH FACE ROAD'],
  ['RED CEDAR','OLD GROWTH FOREST'],
  ['HIGHLANDS','AURELIA   •   RESERVE']
 ]
 function paintAtlas(b){
  const R=randomStream(97246)
  b.fillStyle='rgba(50,75,49,0.035)';b.fillRect(0,0,512,512)
  function stroke(x,y,a,c,w,tint){
   b.strokeStyle=tint;b.lineWidth=w;b.beginPath();b.moveTo(x,y);b.lineTo(a,c);b.stroke()
  }
  for(let kind=0;kind<3;kind++){
   const ox=85+kind*170,leaf=kind===2
   const hue=kind===0?123:kind===1?91:67
   b.save();if(leaf)b.scale(1,.65)
   b.save();b.beginPath();b.rect(ox-81,3,162,348);b.clip()
   for(let i=leaf?4:0;i<25;i++){
    const t=i/25,y=5+t*344
    stroke(ox,y,ox,y+15,1+8*t,'#573d31')
    stroke(ox+2*t,y,ox+2*t,y+15,1+1.6*t,'#987653')
   }
   const n=leaf?56:123
   for(let j=0;j<n;j++){
    const t=1-j/n,side=j%2?1:-1,y=(leaf?232:264)*t+(leaf?43:13)
    const taper=.04+t**(kind?.85:.94)
    const r=(leaf?sqrt(1-(2*t-1)**2):taper*(.92+.12*cos(t*64)))*73
    const dx=side*(.44+.61*R())*r
    const bend=kind===0?.48:kind===1?.22:-.28
    const dy=(bend+.29*R())*abs(dx)-(leaf?7:2)
    const tone=11+(1-t)*12+12*R()+3*side
    stroke(ox,y,ox+dx,y+dy,2.7,'#433329')
    for(let k=0;k<21;k++){
     const f=k/21,x=ox+dx*f,c=y+dy*f+abs(dx)*.14*sin(PI*f)
     const tint='hsl('+(hue+R()*23-13)+','+(leaf?48:36)+'%,'+floor(tone+8*f+R()*15-6)+'%)'
     if(leaf){
      b.fillStyle=tint
      for(let p=0;p<6;p++){
       const a=x+R()*26-13,h=c+R()*22-11,r=2+R()*5
       b.fillRect(a,h,r,r*.88)
      }
     }else{
      const d=(R()-.57)*24*(1.3-f*.5)*(.28+t*.74)
      stroke(x,c,x+side*(3+R()*10)*taper,c+d,1.8+R()*2.2,tint)
      stroke(x+3*side*taper,c,x+side*(6+R()*6)*taper,c+d-5,1.2,tint)
      stroke(x,c,x-side*4*taper,c+d*.7+5,1.3,tint)
     }
    }
   }
   b.restore();b.restore()
  }
  // Reuse the third column below the birch for a distant stand of
  // individually grown cedars. Its eight crowns follow the contour.
  b.clearRect(340,232,170,120)
  for(let i=0;i<8;i++){
   const h=69+R()*41,w=h*(.39+R()*.18)
   b.drawImage(b.canvas,i%3?1:171,1,167,350,3+341+i*17,347-h,w,h)
  }
  for(let i=0;i<signs.length;i++){
   const u=i%3*170,v=357+floor(i/3)*51
   b.fillStyle='#f6d895';b.fillRect(u+3,v+3,164,45)
   b.fillStyle='#173b33';b.fillRect(u+5,v+5,160,41)
   b.fillStyle='#efb048';b.beginPath();b.arc(u+23,v+23,10,0,tau);b.fill()
   b.fillStyle='#f2f1e6';b.beginPath()
   for(const [x,y] of [[9,34],[22,18],[26,25],[31,20],[39,34]])b.lineTo(x+u,y+v)
   b.fill();b.textAlign='center';b.font='bold 15px Arial'
   b.fillText(signs[i][0],u+99,v+24,119)
   b.font='bold 8px Arial';b.fillStyle='#f6d895'
   b.fillText(signs[i][1],u+99,v+37,119)
  }
 }
 function card(A,B,C,D,tint,material,x,y,w,h){
  const l=x/512,r=(x+w)/512,t=y/512,d=(y+h)/512
  tri(A,B,C,tint,material,l,t,r,t,r,d)
  tri(A,C,D,tint,material,l,t,r,d,l,d)
 }
 function board(u,v,yaw,id,hit){
  const y=ground(u,v),a=cos(yaw),c=sin(yaw)
  const P=(s,t,f=0)=>local(u+s*a+f*c,y+t,v-s*c+f*a)
  for(let side of [-1,1]){
   const [X,Y,V]=P(1.86*side,-.27)
   box(X,Y,V,.23,3.33,.23,0x977550,bark)
   hit(X,V,.25,.25)
  }
  for(let side of [-1,1]){
   const p=(s,t)=>P(s*side,t,side*-.12)
   card(p(-2.5,3.11),p(2.5,3.11),p(2.5,1.73),p(-2.5,1.73),W,atlas,id%3*170+3,360+floor(id/3)*51,164,45)
  }
 }
 // Forest cells use an independent seed. Density varies across drainage
 // lines. Keep sightlines to the falls and the observatory open.
 function grove(u,v){
  const R=randomStream(floor(u)*21+floor(v)*31+74821)
  const points=[]
  const n=178
  for(let i=0;i<n;i++){
   const X=u+128*(R()-.5),V=v+128*(R()-.5)
   if(X<=lo+5||X>=hi-8||V<=south+5||V>=north-8||bridge(X,V))continue
   if(X>6750&&X<7170&&V>1160&&V<1284||X>7800&&X<8570&&V>2050&&V<2205)continue
   if(X>7860&&X<8050&&V>1730&&V<1880||X>8140&&X<8390&&V>2470&&V<2670)continue
   if(X>7170&&X<7250&&V>38&&V<126)continue
   if(spills.some(w=>hypot(X-w.u,V-w.v)<128))continue
   const h=sin(X*.023)+cos(V*.031+X*.01)+.8*sin(.042*X+.047*V)
   if(h< -1.42&&R()>.08||pads.some(([a,b,w,d])=>abs(a-X)<w&&abs(b-V)<d))continue
   if(nearest(X,V,10.8))continue
   const t=facet(X,V)
   if(!t||t.kind||t.grade>1.18||t.h>345+13*h)continue
   const y=t.h+(X-t.u)*t.dx+(V-t.v)*t.dz
   const type=R()>(y>223?.94:.82)?2:h>0?1:0
   const k=type===2?.69:1
   const size=(13+R()*17)*k*(y>249?.8:1)
   const angle=R()*PI,tint=shadeColor(type===2?0xf5c17b:0xf6f5e3,.67+R()*.44)
   points.push({u:X,v:V,y,size,type,angle,tint})
  }
  return {u,v,points}
 }
 function tree(p,mode,hit){
  const {u,v,size,type,angle,tint}=p
  const y=p.y-.9
  if(mode>0)hit(u+U,v+Z,max(.42,size*.04),max(.42,size*.04))
  const model=typeof specimens!=='undefined'&&specimens[5]?.[type]
  if(mode===3&&model&&model.farEnd-model.farStart<=480){
   let at=E.size()
   E.instance(model.farStart,model.farEnd,0,0,sin(angle)*size,cos(angle)*size)
   E.pose(at,u+U,p.y,v+Z,0,1)
   return
  }
  const count=mode===2?3:mode===1?2:1
  for(let j=0;j<count;j++){
   const a=angle+j*PI/count
   const span=size*(type===2?.33:.264)*(mode?1:1.2)
   const c=cos(a)*span,s=sin(a)*span
   const P=(d,h)=>local(u+d*c,y+h*size,v+d*s)
   card(P(-1,1),P(1,1),P(1,0),P(-1,0),tint,atlas|cut,type*170+3,2,164,p.crown?281:type===2?228:350)
  }
  if(mode>=2){
   rod(local(u,y-.6,v),local(u,y+size*.44,v),size*.016,size*.009,0x946c4e,5,bark)
   if(type===2)return
   for(let j=0;j<9;j++){
    const a=angle+2.4*j,r=size*(.234-.013*j),h=y+size*(.31+j*.056)
    const point=(t,w,k)=>local(u+(sin(a)*t+cos(a)*w)*r,h+k*r,v+(cos(a)*t-sin(a)*w)*r)
    quad(point(1,-.4,-.12),point(1,.4,-.12),point(0,.32,.14),point(0,-.32,.14),type?0x88aa55:0x5a9260,sprays[1]|cut)
   }
  }
 }
 // A full stand can contain thousands of trees. Stream their far cards
 // into one contiguous allocation instead of calling WASM per vertex.
 function writeStand(list,count){
  if(!count)return
  const base=E.appendDistrict(count)
  if(!base)throw Error('Highland tree capacity')
  const out=new Float32Array(E.memory.buffer,base,count*22)
  const flags=new Int32Array(out.buffer,base,out.length)
  let i=0
  function vertex(u,h,v,s,t){
   out[i++]=u;out[i++]=h;out[i++]=v;out[i++]=s;out[i++]=t;out[i++]=0
  }
  function color(tint){
   out[i++]=tint>>16;out[i++]=tint>>8&255;out[i++]=tint&255;flags[i++]=atlas|cut
  }
  for(let k=0;k<list.length;k+=2){
   const p=list[k],n=list[k+1]
   const l=(min(p.type,2)*170+3)/512,r=l+164/512
   const t=p.type===3?.461:.004,d=p.type===2?.45:.6875
   const size=p.size,span=size*(p.type===3?.697:p.type===2?.33:.264)*(n===2?1:1.2)
   const u=U+p.u,v=Z+p.v,h=p.y-.9,top=h+size
   let a=cos(p.angle)*span,b=sin(p.angle)*span
   for(let j=0;j<n;j++){
    const tx=u+b*.14,tz=v-a*.14
    vertex(tx-a,top,tz-b,l,t);vertex(tx+a,top,tz+b,r,t)
    vertex(u+a,h,v+b,r,d);color(p.tint)
    vertex(tx-a,top,tz-b,l,t);vertex(u+a,h,v+b,r,d)
    vertex(u-a,h,v-b,l,d);color(p.tint)
    const c=a;a=-b;b=c
   }
  }
 }
 function forest(packet,quality,limit,hit){
  let cards=[],count=0
  const far=packet===coarse
  let radius=quality===0?576:quality===1?922:1216
  // Two cards per tree inside the roadside band. At longer range the
  // silhouette is enough for the dense patches on the far bank.
  if(!far){
   const near=[]
   const u=x-U,v=z-Z
   for(let X=max(lo+64,lo+64+128*floor((u-lo-radius)/128));X<min(hi+60,u+radius+128);X+=128){
    for(let V=max(south+64,south+64+128*floor((v-south-radius)/128));V<min(north+60,v+radius+128);V+=128){
     let d=distance(X,V)
     if(d>radius+94)continue
     let k=key(X,V)
     if(!packet.groves.has(k))packet.groves.set(k,grove(X,V))
     near.push({d,points:packet.groves.get(k).points})
    }
   }
   near.sort((a,b)=>a.d-b.d)
   let hero=quality===0?1:quality===1?4:8
   for(const g of near){
    const stride=g.d<(quality?412:271)?1:g.d<685?2:quality===2?2:3
    for(let i=0;i<g.points.length;i+=stride){
     const p=g.points[i],d=distance(p.u,p.v)
     if(d>radius)continue
     let mode=d<100?2:d<390?1:0
     if(mode===2&&hero&&d<47&&p.type!==2){mode=3;hero--}
     if(E.size()+count+(mode===3?480:mode===2?36:mode===1?4:2)>limit-(quality?6170:1540))break
     if(mode>1)tree(p,mode,hit)
     else{cards.push(p,mode+1);count+=2*(mode+1)}
    }
   }
  }
  let rate=min(1,(limit-E.size()-count)/(packet.canopy.length*2))
  let step=0
  for(const p of packet.canopy){
   if(E.size()+count+2>limit)break
   if(!far&&distance(p.u,p.v)<radius*.48)continue
   step+=rate
   if(step<1)continue
   step--;cards.push(p,1);count+=2
  }
  writeStand(cards,count)
 }
 // An observatory at the summit. Each curved shutter stops either side
 // of a real aperture. The instrument axis passes through that opening.
 function observatory(detail,hit){
  const u=8662,v=765,y=335,steel=0x40505d,light=0xf9e7d0
  hit(U+u,Z+v,25,25)
  const p=(r,h,d)=>local(u+.72*r-.694*d,y+h,v-.694*r-.72*d)
  const edge=(a,r,h)=>p(r*sin(a),h,r*cos(a))
  const n=detail?32:16,m=detail?10:5
  function band(r,R,h,H,c,tex=0){
   for(let j=0;j<n;j++){
    const a=tau*j/n,b=tau*(j+1)/n
    quad(edge(a,r,h),edge(b,r,h),edge(b,R,H),edge(a,R,H),shadeColor(c,.83+.16*sin(a-.85)),tex,1,2)
   }
  }
  band(13.5,13.5,-3,1.12,0xc6baa5,stone)
  band(13.5,11.86,1.12,1.48,0xd8c9af)
  band(11.86,11.86,1.48,8.62,light)
  band(12.52,12.52,8.62,9.46,steel)
  band(12.52,11.9,9.46,9.68,0xc3d0cb)
  function panel(a,t,r=12){
   return edge(a,cos(t)*r,9.63+r*sin(t))
  }
  for(let j=0;j<n;j++){
   const a=tau*j/n,b=tau*(j+1)/n
   if(detail){
    const q=(t,h)=>edge(mix(a,b,t),12.03,h)
    quad(q(.06,4.5),q(.94,4.5),q(.94,8.19),q(.06,8.19),steel)
    quad(q(.13,4.72),q(.87,4.72),q(.87,7.99),q(.13,7.99),j%5?0x7cacc0:0xffd892)
    rod(q(.51,4.5),q(.51,8.24),.053,.053,light,4)
   }
   const aperture=abs(j+.5-n*(j>n/2?1:0))<n/32+.25
   for(let i=0;i<m;i++){
    const s=PI*.5*i/m,t=PI*.5*(i+1)/m
    const r=aperture?11.24:12
    const col=aperture?0x172232:shadeColor(0xc7d8d7,.86+.112*sin(a-.95)+.118*sin(t)-(j%5===1?.093:0))
    quad(panel(a,s,r),panel(b,s,r),panel(b,t,r),panel(a,t,r),col)
    if((j===1||j===n-1)&&detail)rod(panel(a,s,12.12),panel(a,t,12.12),.26,.26,0xba6638,5)
   }
  }
  const scope=(d,r=0,t=0)=>p(r,9.74+d*.457+t*.889,d*.889-t*.457)
  rod(scope(10),scope(15.69),1.69,1.62,0xefe3c4,10)
  rod(scope(15.69),scope(16.55),1.87,1.87,steel,10)
  for(let j=0;j<12;j++){
   const end=a=>scope(16.55,1.54*sin(a),1.54*cos(a))
   tri(scope(16.16),end(tau*j/12),end(tau*(j+1)/12),j<4?0x305979:0x152d46)
  }
  if(!detail)return
  // Copper canopy, glazed vestibule and steps.
  const first=E.size()
  box(0,.08,12.55,6,4,5.77,steel)
  box(0,4.08,13.7,7.65,.38,6.26,0x945334)
  for(let k=-1;k<=1;k++)box(k*1.81,1.32,15.49,1.65,2.4,.1,0x9dbec7)
  for(let k=0;k<6;k++)box(0,-.02,16.89-k*.36,6,.23*(k+1),.365,0xd7cdb6)
  E.pose(first,U+u,y,Z+v,-.694,.72)
  // A pair of smaller radio dishes provide a scale cue from the air.
  for(const side of [-1,1]){
   const X=U+u+15,V=Z+v+side*19
   box(X,y-.66,V,4.3,1.2,4.3,0x8b8984)
   hit(X,V,4.3,4.3)
   rod([X,y,V],[X,y+4,V],.69,.42,steel,6)
   let center=[X,y+4,V],tip=[X-2.88,y+7.84,V]
   const rim=a=>[X-.69+cos(a)*2.88,y+4.86+cos(a)*2.16,V+sin(a)*3.6]
   for(let k=0;k<18;k++){
    tri(center,rim(k*tau/18),rim((k+1)*tau/18),shadeColor(light,.89+.11*cos(k*tau/18)))
    if(k%6===0)rod(rim(k*tau/18),tip,.046,.05,steel,4)
   }
   rod(tip,[X-3.12,y+8.16,V],.23,.23,light,5)
  }
 }
 // A timber lookout on the high trail, with an open stair and gallery.
 function watchtower(detail,hit){
  const X=U+7504,V=Z+1979,y=290,wood=0x9d6c3e
  const p=(a,b,h)=>[X+a,y+h,V+b]
  hit(X,V,11,11)
  for(const a of [-1,1])for(const b of [-1,1]){
   rod(p(5.3*a,5.3*b,-4),p(3.62*a,3.62*b,21),.37,.24,wood,5,bark)
   for(let j=0;j<3;j++){
    const h=j*6.65,r=5.05-j*.45,R=r-.45
    rod(p(r*a,r*b,h),p(-R*a,R*b,h+6.65),.14,.14,wood,4)
    rod(p(r*a,r*b,h),p(R*a,-R*b,h+6.65),.14,.14,wood,4)
   }
  }
  box(X,y+19.6,V,11.56,1.1,11.56,wood,cedar,5,1)
  box(X,y+20.7,V,8.62,4.24,8.62,0xe7b87a,cedar,4,2)
  for(const side of [-1,1]){
   for(const axis of [0,1]){
    const q=(a,b,h)=>axis?p(b*side,a,h):p(a,b*side,h)
    tri(q(0,0,28.06),q(6,6,25.14),q(-6,6,25.14),axis?0x9e3930:0xe26038)
    quad(q(-4.1,4.34,22),q(4.1,4.34,22),q(4.1,4.34,24.51),q(-4.1,4.34,24.51),0x95bdc3)
    if(!detail)continue
    rod(q(-5.7,5.57,21.69),q(5.7,5.57,21.69),.082,.082,ivory,4)
    for(let j=-3;j<=3;j++){
     rod(q(j*1.28,4.44,22),q(j*1.28,4.44,24.69),.07,.07,wood,4)
     rod(q(j*1.82,5.57,20.5),q(j*1.82,5.57,21.69),.067,.067,ivory,4)
    }
   }
  }
  if(!detail)return
  for(let j=0;j<4;j++){
   const dir=j%2?-1:1
   for(let k=0;k<18;k++)box(X+(k-8.5)*.36*dir,y+j*5.18+k*.288,V+dir*1.02,.38,.145,1.95,wood)
   box(X+dir*3.49,y+(j+1)*5.18,V,.86,.16,4.2,wood)
  }
  rod(p(0,0,28),p(0,0,32),.119,.065,iron,5)
  tri(p(0,0,32),p(2.4,0,31.43),p(0,0,30.88),ochre)
 }
 function cabin(u,v,y,scale,detail,hit){
  const X=U+u,V=Z+v,deck=E.size()
  const timber=0xbb7f48,pine=0x2d5045
  hit(X,V,scale*16,scale*13)
  box(0,-5.5,0,15.8,6.4,11.9,0x989081,stone,4.8,1.77)
  box(0,.88,0,15.58,4.27,11.76,timber,cedar,3.1,1)
  box(0,.54,-7,17.6,.45,3.44,0x83543e,cedar,5,2)
  for(const s of [-1,1]){
   tri([0,10.6,6*s],[-7.85,5.06,6*s],[7.85,5.06,6*s],0xa6663e,cedar,1.63,0,0,1,3.26,1)
   quad([0,10.85,-9.61],[0,10.85,7.08],[s*10.17,3.78,7.08],[s*10.17,3.78,-9.61],s===1?pine:0x385f54)
   quad([0,10.89,-9.63],[10.2*s,3.82,-9.63],[10.2*s,3.35,-9.63],[0,10.42,-9.63],0xf4d4a3)
   if(detail){
    for(let j=-4;j<=3;j++){
     rod([0,10.92,j*2.1],[s*10.16,3.81,j*2.1],.066,.066,0x50766b,4)
    }
    for(let j=1;j<=3;j++)box(2.73*s*j,.88,-8.33,.26,9.76-1.92*j,.29,0xa67240)
    box(4.36*s,2.22,-5.97,4.39,2.33,.2,0xffd98c)
    box(4.36*s,3.22,-6.11,4.42,.117,.13,pine)
    for(let j=-1;j<=1;j++)box(4.36*s+j,2.22,-6.11,.135,2.36,.124,pine)
    box(2.37*s,6.22,-6.09,2.11,1.76,.17,0x93b9c1)
   }
  }
  box(-4.2,6,2,1.3,4.75,1.32,0x996952,stone)
  box(-4.2,10.75,2,1.56,.24,1.56,0x513f3a)
  if(detail){
   box(0,.97,-5.98,2.36,3.29,.23,pine)
   box(0,2.18,-6.14,1.9,1.87,.08,0x87aab7)
   for(let i=0;i<4;i++)box(0,.22*i,-10+i*.39,4.7,.24,.41,0xb38359)
   rod([-8,.78,-8],[8,.78,-8],.135,.135,pine,5)
  }
  E.pose(deck,X,y,V,0,scale)
 }
 function wharf(detail,hit){
  cabin(7195,64,61,1.26,detail,hit)
  cabin(7257,68,61,.79,detail,hit)
  if(!detail)return
  const X=U+7222,V=Z+119
  box(X,55,V,5.28,.5,51,0xab805e,cedar,2.7,16)
  box(X-5.1,55,V+25,15.62,.5,3.82,0xb8945f,cedar,6,1)
  for(let j=0;j<10;j++){
   const v=V+24-j*5.4
   for(let k of [-1,1])box(X+2.52*k,52,v,.25,4.31,.25,0xad7b4f,bark)
   const h=55.47+j*.54
   box(X,h,Z+96-j*1.3,4.3,.35,1.3,0xa78159)
   for(let s of [-1,1])box(X+s*2.1,h,Z+96-j*1.3,.125,1.31,.125,0xcc9659)
  }
  for(let j=0;j<4;j++){
   const u=X-4.32,v=V+7*j-3
   oval(u,54.24,v,.89,.43,2.79,j%2?0xc13c2c:ochre,7,3)
   oval(u,54.51,v,.69,.29,2.29,0x493729,7,3)
   box(u,54.83,v,1.76,.061,.23,0xf2ca81)
  }
 }
 // A rope walkway clears the road between two old-growth red cedars.
 function canopyWalk(detail,hit){
  const u=6386,v=912,y=77
  const l=nearest(u,v).edge.b
  const p=(x,h,z)=>local(u+l.c*x+l.s*z,y+h,v-l.s*x+l.c*z)
  const wood=0xb3844e
  for(let s of [-1,1]){
   const a=13.2*s
   const [X,Y,V]=p(a,0,0)
   hit(X,V,5.25,5.25)
   rod(p(a,-2,0),p(a,7,0),2.75,1.41,0xc88757,9,bark)
   rod(p(a,7,0),p(a,35,0),1.41,.63,0xa16135,8,bark)
   for(let j=0;j<7;j++){
    const angle=j*2.4
    if(detail){
     rod(p(a+4.1*cos(angle),-.75,4.1*sin(angle)),p(a,3.4,0),.72,.8,0xa4633e,4,bark)
     rod(p(a,18+j*2.16,0),p(a+4.43*cos(angle),17+j*2.16,4.43*sin(angle)),.39,.105,0xb9793c,5,bark)
    }
    const [x,b,z]=p(a+4.43*cos(angle),15+j*2.16,4.43*sin(angle))
    tree({u:x-U,v:z-Z,y:b,size:23,type:0,angle,tint:0xa7c28b,crown:true},1,hit)
   }
  }
  if(detail){
   for(const side of [-1,1]){
    const q=(a,r,h)=>p(side*13.2+cos(a)*r,h,sin(a)*r)
    for(let j=0;j<14;j++){
     const a=j*tau/14,b=(j+1)*tau/14
     quad(q(a,1.08,12.77),q(b,1.08,12.77),q(b,3.62,12.77),q(a,3.62,12.77),wood,cedar)
     quad(q(a,3.62,12.77),q(b,3.62,12.77),q(b,3.62,12.36),q(a,3.62,12.36),0x79472e)
     if(j%2===0)rod(q(a,1.31,10.21),q(a,3.55,12.42),.099,.099,wood,4)
    }
    // Outer rope ladder, attached to the deck on both rails.
    for(const d of [-.57,.57])rod(p(side*16.6,.14,d),p(side*16.6,12.83,d),.056,.056,wood,4)
    for(let j=0;j<32;j++)rod(p(side*16.6,j*.39,-.57),p(side*16.6,j*.39,.57),.063,.063,wood,4)
   }
  }
  let n=detail?34:12
  const q=(f,r,h)=>p(26.4*(f-.5),10.3+10*(f-.5)**2+h,r)
  for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n
   quad(q(a,-1,0),q(a,1,0),q(b,1,0),q(b,-1,0),i%2?wood:0x93623b,cedar)
   for(let s of [-1,1]){
    quad(q(a,s,0),q(b,s,0),q(b,s,-.31),q(a,s,-.31),wood)
    quad(q(a,s,1.34),q(b,s,1.34),q(b,s,1.21),q(a,s,1.21),0xc19a70)
    if(detail){
     rod(q(a,s,0),q(a,s,1.32),.062,.062,wood,4)
     rod(q(a,s,1.32),q(b,s,.04),.037,.037,wood,4)
    }
   }
  }
 }
 function lookout(u,v,y,width,dir,hit){
  const X=U+u,V=Z+v
  const deck=V+dir*9
  box(X,y-1,deck,width,.93,18,0xa9784c,cedar,width*.44,7)
  hit(X,deck,width,18)
  const rail=V+dir*17.76
  for(const side of [-1,1]){
   for(const h of [.53,1.08]){
    box(X,y+h,rail,width,.133,.21,0xb99263)
    box(X+side*(width/2-.19),y+h,deck,.21,.133,18,0xb99263)
   }
   for(let k=0;k<=6;k++){
    const base=k%2===0?y-21:y-.1
    box(X+side*(width/2-.19),base,V+dir*k*2.96,.26,y+1.25-base,.26,0x855533)
   }
  }
  for(let j=0;j<=width-3;j+=2.91){
   const x=X-width*.5+j+.6
   const base=j%2<.69?y-21:y-.1
   box(x,base,rail,.25,y+1.22-base,.25,0x865335)
  }
  for(let k=-1;k<=1;k+=2){
   const a=X+width*.28*k
   box(a,y+.55,deck,4,.19,.68,0xbb753e)
   box(a,y+.88,deck-dir*.38,4,.65,.13,0x945835)
   for(let s of [-1,1])box(a+s*1.58,y-.16,deck,.27,.69,.51,iron)
  }
 }
 function campsite(hit){
  const R=randomStream(4049)
  const X=U+8281,V=Z+2692
  for(let i=0;i<11;i++)crag([X+1.43*cos(tau*i/11),255.89,V+1.43*sin(tau*i/11)],.54,.57,.6,0x9e9793,R,5)
  for(let s of [-1,1]){
   rod([X-1.8,256.24,V+s*3.2],[X+1.8,256.24,V+s*3.2],.36,.36,0xb89675,7,bark)
   hit(X,V+s*3.2,3.5,.68)
  }
  for(let j=0;j<4;j++){
   const u=U+8296+R()*11,v=Z+2676+j*6.84,y=ground(u-U,v-Z)-.28
   const tint=[0xac5b3e,0xe0ac49,0x4b705f,0xb34736][j]
   if(nearest(u-U,v-Z,13))continue
   hit(u,v,5.8,4.4)
   for(let s of [-1,1]){
    for(let i of [-1,1])rod([u+i*2.71,y+2.6,v],[u+i*3.52,y+.24,v+s*3.16],.03,.03,ivory,3)
    quad([u-2.77,y+2.6,v],[u+2.77,y+2.6,v],[u+2.77,y,v+s*2.34],[u-2.77,y,v+s*2.34],shadeColor(tint,s>0?1:.8))
    tri([u+2.72*s,y+2.6,v],[u+2.72*s,y,v-2.34],[u+2.72*s,y,v+2.34],tint)
    tri([u+2.74*s,y+2.27,v],[u+2.74*s,y,v-1.09],[u+2.74*s,y,v+1.09],0x334548)
   }
  }
 }

 // Young larches, scree and clusters of native plants occupy the cut
 // above the verge. Height comes from the same facet as the tires.
 function roadside(quality,limit,hit){
  limit=min(limit,E.size()+(quality===0?1060:quality===1?3120:5260))
  for(let i=0;i<links.length;i++){
   const {a,b,len,u,v}=links[i]
   const d=distance(u,v)
   if(d>135||a.junction||a.path===crossing)continue
   const R=randomStream(100111+i*7439)
   for(let s of [-1,1]){
    const r=a.width+2.4+R()*1.94
    const X=u+s*a.c*r,V=v-s*a.s*r
    const q=facet(X,V)
    if(!q||q.grade>.87||q.kind===4||nearest(X,V,a.width+1.88))continue
    const y=ground(X,V)
    if(R()>.77&&d<133){
     if(E.size()+18>limit)return
     const radius=.83+R()*1.12
     crag(local(X,y-.57,V),radius,radius*.88,radius*1.11,0xb3afa5,R)
     if(radius>1.07)hit(X+U,V+Z,radius*1.25,radius*1.13)
    }
    if(R()<.12){
     const size=2.75+R()*3.2
     if(E.size()+4>limit)return
     tree({u:X,v:V,y:y+.72,size,type:1,angle:R()*PI,tint:0xd3d583},1,hit)
    }
    for(let k=0;k<(d<58?15:6);k++){
     if(E.size()+4>limit)return
     const t=R(),off=a.width+1.4+R()*2.95
     const u=mix(a.u,b.u,t)+a.c*off*s,v=mix(a.v,b.v,t)-a.s*off*s
     if(nearest(u,v,a.width+1.05))continue
     const h=ground(u,v),size=.34+R()*.83
     const species=R()<.21?2:d<74&&R()<.35?1:3
     for(let j=0;j<2;j++){
      const turn=i*.618+k+j*PI/2
      const c=cos(turn)*size*.54,e=sin(turn)*size*.54
      const p=(s,t)=>local(u+s*c+.11*t,h-.13+t*size,v+s*e)
      card(p(-1,1),p(1,1),p(1,0),p(-1,0),species===2?0xffda8d:0x9fb573,planting|cut,(species%2)*256+4,floor(species/2)*256+4,248,248)
     }
    }
   }
  }
 }
 function landmarks(quality,hit,limit){
  // Give the player's own stop priority if sharing the stream with
  // another district on the lowest quality setting.
  if(distance(8662,765)<865&&E.size()<limit-2540)observatory(distance(8662,765)<340,hit)
  if(distance(8863,871)<1180&&E.size()<limit-1220)gondolaLine(hit,distance(8863,871)<542)
  if(distance(7504,1979)<672&&E.size()<limit-2140)watchtower(distance(7504,1979)<268,hit)
  if(distance(6386,912)<545&&E.size()<limit-3280)canopyWalk(distance(6386,912)<264,hit)
  if(distance(7222,64)<747&&E.size()<limit-2980)wharf(distance(7222,64)<303,hit)
  if(distance(6902,1228)<516&&E.size()<limit-680)lookout(6902,1228,78,28,-1,hit)
  if(distance(7976,1763)<427&&E.size()<limit-670)lookout(7976,1763,227,22,1,hit)
  if(distance(8281,2692)<360&&E.size()<limit-470)campsite(hit)
  for(let [i,[u,v,a]] of [[6762,1215,1.06],[8631,704,0],[7199,22,1.28],[6524,600,1.57],
    [7523,1708,-1.06],[8018,1740,-1.53],[8291,2675,-1.08],[6391,862,.16],[6242,-11,1.57]].entries()){
   if(distance(u,v)<227&&E.size()+30<limit)board(u,v,a,i,hit)
  }
 }
 function init(){
  if(!atlas)atlas=texture(9,paintAtlas)
 }
 function build(plane,limit,hit=()=>{}){
  liftVisible=false
  const budget=limit-E.size()
  if(budget<4750)return
  const far=budget<28600,quality=budget<45400?0:budget<68300?1:2
  if(far?!coarse:!fine)prepare(far)
  const packet=far?coarse:fine
  terrain(packet)
  const nearSpan=distance(clamp(x-U,6540,7660),590)<790
  if(E.size()+540<=limit)bridgeDeck(far||!nearSpan||E.size()+4690>limit)
  for(const w of spills){
   const d=distance(w.u,w.v)
   let mode=far||d>1210?0:d<456&&quality?2:1
   const cost=[540,2440,5340]
   while(mode&&E.size()+cost[mode]>limit)mode--
   if(E.size()+cost[mode]<=limit)waterfall(w,mode)
  }
  if(far&&budget>=11500){
   observatory(false,()=>{})
   watchtower(false,()=>{})
   wharf(false,()=>{})
   gondolaLine(()=>{},false)
  }
  if(!far){
   furniture(quality,limit)
   landmarks(quality,hit,limit)
   if(!plane)roadside(quality,limit-4550,hit)
  }
  forest(packet,quality,limit,hit)
 }
 // OUT
 return {contains,height,surface,roads,destinations,map,build,animate,barriers,init}
})()

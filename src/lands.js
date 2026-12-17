// Stream visible road tiles directly into the existing scene buffer.
const Lands=(()=>{
 const {P,U,H,Z,field,shops}=Transit
 const near=(u,v,r)=>abs(x-u)<r&&abs(z-v)<r
 const gold=0xffbe41,cream=0xffefce,navy=0x26384c,teal=0x15718a,brick=0xa75a45
 const sites=[],trafficBoxes=[],aircraft=[],dealers=Transit.locations.filter(p=>p.type==="Fleet")
 // Cars on streamed streets normally follow an analytic path. Once hit,
 // retain their physical pose separately so tile rebuilds cannot repair
 // them or draw a second copy continuing along the original route.
 const incidents=new Map()
 function trafficAhead(){
  const level=elevated(x,z)
  return trafficBoxes.filter(b=>!incidents.has(b.key)).concat([...incidents.values()])
   .filter(b=>(traffic||b.park)&&abs(level-b.deck)<2.2)
 }
 let board=0,margin=0
 const tags=['PACIFICA','AURELIA','FLIGHT SCHOOL','AIR CARGO','T1  DOMESTIC','T2  ARRIVALS','T3  INTERNATIONAL','T4  DEPARTURES','T5  CHARTER','FUEL  +  EV','OCEAN LINKS','SOLSTICE','09','27','SUNRIDE','METRO','PARKING','HANGARS','RENTALS','✧  THE MERIDIAN  •  HOTEL','HUDSON','SERVICE','CUSTOMS','AIRTRAIN','BRAVO','HOLD','BAGGAGE  •  ARRIVALS','↑   CHECK-IN  •  DEPARTURES']
 const inks=[0xa6332a,0x1c5053,0x422f2d,0x142533,0xca6429,0x653345,0x317558,0x322830,0x171f34,0x277799,0xa45229,0x264636,0x925338]
 const facades=[]
 const horizon=makeHorizon(()=>({U,Z,H,facades,glass,paving,lawn}))
 // Layered masonry and recessed sash windows. Draw once to a mipmapped atlas.
 function makeFacade(k){
  return texture(9,(b,n)=>{
   let seed=421+k*1021
   const dev=()=>((seed=seed*16807%2147483647)/2147483647)
   const fill=(x,y,w,h,c)=>{b.fillStyle=c;b.fillRect(x,y,w,h)}
   const plaster=k===2,base=['#ae6047','#78443b','#d6caaf','#874f38'][k]
   fill(0,0,n,n,base)
   surfaceScan(b,n,plaster?10:11,.68,3)
   for(let y=0;y<512;y+=8){
    for(let x=y%16?-16:0;x<512;x+=32){
     fill(x,y,31,7,'rgba('+(dev()>.5?'246,194,132':'42,18,25')+','+dev()*(plaster?.08:.31)+')')
    }
    fill(0,y,512,1,'#fbf4df2e')
   }
   for(let i=0;i<28000;i++)fill(dev()*512,dev()*512,1,1,dev()>.5?'#23071721':'#f4c8aa1b')
   for(let j=0;j<3;j++)for(let r=0;r<3;r++){
    // Centre each clear 86 by 109 opening exactly inside a third of
    // the atlas. The room ray must never draw over the stone surrounds.
    let x=(r+.5)*n/3-48,y=(j+.5)*n/3-58.5,t=dev()
    fill(x-7,y-8,109,139,'#32191975')
    fill(x-5,y-7,106,127,'#ead2ac')
    fill(x,y,96,119,'#2c2930')
    const g=b.createLinearGradient(x,y,x+36,y+120)
    g.addColorStop(0,t<.29?'#423d41':'#3b5163');g.addColorStop(.55,t<.29?'#59565b':'#455565');g.addColorStop(1,'#1e2d3b')
    fill(x+5,y+4,86,109,g)
    for(let a=0;a<10;a++)fill(x+6+8*a,y+89-dev()*20,8,20,'#15203425')
    for(let a=0;a<2;a++){
     let u=x+5+72*a
     fill(u,y+4,14,108,'#e8ecf116');fill(u+4,y+4,4,108,'#f6cfb10d')
    }
    fill(x+5,y+4,86,5,'#17181e68')
    fill(x+46,y+2,4,111,'#30292b');fill(x+3,y+55,90,4,'#30292b')
    fill(x-10,y-11,115,9,'#e1c5a4');fill(x-9,y-4,114,3,'#4a2a2777')
    fill(x-8,y+120,112,8,'#e6d3b6');fill(x-7,y+128,112,3,'#4a2a2766')
   }
   for(let i=0;i<6;i++)fill(0,i*3,n,3,['#b8a188','#5a3832','#61453d','#9c8271','#885a41','#42292a'][i])
  })
 }
 function streetscape(a,b,k,urban,rich){
  if(!near(a,b,265))return
  for(const s of [-1,1]){
   let X=a+69*s
   rect(X,b,4.5,141,H+.115,urban?0xaea093:0xe4dace,paving,1,22)
   rect(a,b+s*69,134,4,H+.115,0xd6c8b1,paving,22,1)
   box(a+s*71,H,b,.34,.154,142,0xb19f92)
   box(a,H,b+s*71,142,.154,.34,0xb19f92)
   for(let j=-2;j<=2;j++){
    const v=b+27*j+sin(70*k+j)*3
    if(urban){
     rect(a+s*73.3,v,3.1,.14,H+.099,cream)
     if(j%2===0&&!(abs(X-U-2411)<2&&abs(v-Z-190)<7||abs(X-U-2891)<2&&abs(v-Z-270)<7))treeAt(X-s*1.1,v,7+(j+3)%3)
    }else{
     if(j===0||abs(j)===2)treeAt(X-s*(6+abs(j)),v,8+3*sin(2*k+j))
     if(abs(j)===2){
      let P=X-s*8
      box(P,H,v,2.1,1.12,12,0x719351,hedging,4,1)
      box(P-8*s,H,v+6,18,1.22,1.8,0x517340,hedging,6,1)
      for(let d=0;d<4;d++)box(P-s*(5+d*3),H,v+4,2,1.8+.49*cos(d+k),3,0x4d6c36,hedging)
     }
    }
   }
   if(!near(a,b,160))continue
   for(const t of [-1,1]){
    let x=X-2*s,v=b+56*t
    box(x,H,v,.18,6.85,.18,navy)
    box(x,H+6.85,v,1,.16,.5,navy);box(x,H+6.62,v,1,.2,.5,0xffe5b5,solid)
    if(urban){
     box(x,H+3.7,v,3.6,.72,.095,0x265c56)
     sign(x,H+3.85,v-.05,3.5,.47,46)
     box(x,H,v-1,.77,1.33,.77,0x414f50)
     box(x,H+1.34,v-1,.86,.19,.86,navy)
    }else{
     const u=a+50*t,z=b+60*s
     box(u,H,z,1.2,1.14,15,0x628044,hedging)
     box(u,H,z,15,1.14,1.2,0x628044,hedging)
     if(rich)for(const q of [-1,1]){
      box(u+q*7,H,z,.89,1.63,.89,cream);box(u+q*7,H+1.63,z,.53,.29,.53,gold,solid)
     }
    }
   }
  }

 }

 const portal=makeApproach({hit,treeAt,carAt,structure,disc,sign,ribbon})
 function init(){
  portal.init()
  for(let j=0;j<4;j++)facades.push(makeFacade(j))
  const labels=[...shops.slice(0,26).map(a=>a.name),...tags]
  board=texture(9,(b,n)=>{
   labels.forEach((s,j)=>{
    const u=j%2*256,v=floor(j/2)*19
    b.fillStyle='#'+(j<26?inks[j%13]:navy).toString(16);b.fillRect(u,v,256,19)
    b.fillStyle=j<26?'#fff5dc':'#ffd578';b.textAlign='center';b.font='bold 16px Arial'
    b.fillText(s.toUpperCase(),u+128,v+16,235)
   })
  })
 }
 function sign(X,Y,V,width,height,id,along=false){
  const a=id%2*.5+.014,b=floor(id/2)*19/512+.001,c=a+.472,d=b+18/512
  const pt=(l,h)=>[X+(along?0:l),Y+h,V+(along?l:0)]
  const A=pt(-width/2,height),B=pt(width/2,height),C=pt(width/2,0),D=pt(-width/2,0)
  tri(A,B,C,W,board|solid,a,b,c,b,c,d);tri(A,C,D,W,board|solid,a,b,c,d,a,d)
 }
 function hit(X,V,w,d){
  if(near(X,V,max(w,d)+52))sites.push({x:X,z:V,w:w/2,d:d/2})
 }
 function structure(X,V,w,d,h,tint,mat=0,repeat=1,tall=1){
  box(X,H,V,w,h,d,tint,mat,repeat,tall);hit(X,V,w,d)
 }
 function extension(X,V){
  return X>U-2450||X>=1750&&V>Z-2150&&V<Z+2240||X>=1250&&abs(V-4080)<16
 }
 function height(X,V){
  if(!extension(X,V))return E.ground(V)
  if(X<1750)return portal.elevation(X,V)
  if(X>=U+6150&&typeof Aurelia!=="undefined")return Aurelia.alt(X,V)
  return H+elevated(X,V)
 }
 const air=(u,v)=>u>=-2350&&u<=2350&&v>=-2100&&v<=2205
 function surface(X,V){
  let u=X-U,v=V-Z
  if(abs(V-4080)<10&&X>1235&&X<2260)return true
  if(air(X-P,v)||air(u,v))return true
  if(u>6090&&typeof Aurelia!=='undefined')return Aurelia.onRoad(X,V)===1
  if(u>4809&&v< -2569&&v> -3191)return u>5920&&u<5971&&abs(v+2830)<84||Transit.onCourse(u,v)
  return u>=2300&&u<=6130&&abs(v)<=3250&&(abs(u-round(u/160)*160)<10||abs(v-round(v/160)*160)<10)
 }
 function barriers(solve,dt=0){
  if(x<1200)return
  if(x>U+5750&&typeof Aurelia!=='undefined')Aurelia.boundary(solve)
  for(let o of sites)solve(o,false)
  for(const [key,b] of incidents){
   if(!near(b.x+b.ox,b.z+b.oz,190)){incidents.delete(key);continue}
   if(!b.park&&!traffic)continue
   recoverTraffic(b,dt)
   if(abs(elevated(x,z)-b.deck)<2.2)solve(b,true)
  }
  for(const b of trafficBoxes){
   if(incidents.has(b.key)||!b.park&&!traffic)continue
   // Keep the body moving between rendered frames at the physics rate.
   b.x+=sin(b.a)*b.v*dt;b.z+=cos(b.a)*b.v*dt
   if(abs(elevated(x,z)-b.deck)>=2.2)continue
   solve(b,true)
   if(b.stun>0){
    b.stranded=true;b.braking=true
    incidents.set(b.key,b)
    if(b.park)invalidate()
   }
  }
  if(x<1480)return
  const wall=(X,V,w,d)=>solve({x:X,z:V,w,d},false)
  if(x<P-2350){wall(1625,4091,125,.8);wall(1625,4069,125,.8)}
  for(let i=0;i<2;i++){
   let X=field(i)
   if(abs(X-x)>7000)continue
   wall(X,Z-2100,2350,1);wall(X,Z+2205,2350,1)
   if(!i){wall(X+2350,Z,1,2250);wall(X-2350,Z-1000,1,1106);wall(X-2350,Z+1168,1,1042)}
   else{
    wall(X-2350,Z,1,2240)
    wall(U+4240,Z+3260,1910,1);wall(U+4240,Z-3260,1910,1)
    for(let s of [-1,1])wall(U+2320,Z+(s===1?2740:-2690),1,575)
   }
  }
 }
 function treeAt(X,V,h,palm=false){
  if(!near(X,V,low?124:210))return
  let k=E.size(),kind=palm?4:floor(abs(X+V))%3,o=specimens[kind][floor(abs(X))%3]
  let t=X*13+V*7,sc=h*.9
  if(E.size()+o.farEnd-o.farStart+10>margin)return
  const close=!low&&near(X,V,46)&&E.size()+o.end-o.start<margin-1300
  E.instance(close?o.start:o.farStart,close?o.end:o.farEnd,0,0,sin(t)*sc,cos(t)*sc)
  E.pose(k,X,H,V,0,1)
  // Soil around the root flare follows the planting radius.
  const r=clamp(sc*.114,.55,1.12),step=tau/10
  const edge=a=>[X+r*cos(a),H+.016,V+r*sin(a)]
  for(let i=0;i<10;i++){
   const a=t+step*i,b=a+step
   tri([X,H+.067,V],edge(a),edge(b),0x857450,bark,.5,.5,.5+.5*cos(a),.5+.5*sin(a),.5+.5*cos(b),.5+.5*sin(b))
  }
 }
 function roadBody(car){
  const k=E.size(),a=car.a+car.oa
  showTraffic(car,16,car.park)
  if(E.size()===k)return false
  E.pose(k,0,H+.075+car.deck,0,0,1)
  E.beam(car.x+car.ox,car.z+car.oz,sin(a),cos(a),car.deck>.001?3:car.park?0:1,+car.braking,+(climate>=2),car.spec.len)
  return true
 }
 function carAt(X,V,a,color=0,travel=0,braking=false,raised=false,serial,v=0,key=serial){
  if(!near(X,V,low?156:192)||E.size()>margin)return false
  const park=serial===undefined
  if(park)key='stall:'+X+','+V
  if(incidents.has(key))return false
  const car={a,x:X,z:V,v,serial,key,park,deck:raised?elevated(X,V):0,
   oa:0,ox:0,oz:0,vx:0,vz:0,spin:0,stun:0,modelSeed:streetHash(round(X*7+V*109)),color:color%8,braking}
  const model=streetVehicle(car,park),phase=travel/model.radius
  car.rolls=[phase,phase,phase,phase]
  if(!roadBody(car))return false
  if(near(X,V,90))trafficBoxes.push(car)
  return true
 }
 function roadLine(X,V,w,d,y=H){
  rect(X,V,w,d,y+.035,0xbfc1c6,road|asphalt,max(1,w/9),max(1,d/9))
  if(w>d)rect(X,V,w,.125,y+.057,gold,256)
  else rect(X,V,.125,d,y+.065,gold,256)
 }
 // Taxiway Bravo uses the same 54 m return curve as the aircraft.
 function bravo(X,V,len){
  for(let dir of [-1,1]){
   const edge=X+dir*len/2
   const nodes=[[edge-dir*521,V-108]]
   for(let k=0;k<=28;k++){
    let theta=k*PI/28
    nodes.push([edge+dir*54*sin(theta),V-54-54*cos(theta)])
   }
   nodes.push([edge-dir*74,V])
   ribbon(nodes,38,H+.049,0x989797,road|asphalt)
   ribbon(nodes,.45,H+.106,gold,solid)
   if(!near(edge,V,Dispatch.plane?2000:1020))continue
   rect(edge-dir*465,V-108,95,88,H+.045,0xcabeb3,paving|256,12,10)
   for(let q of [-1,1]){
    rect(edge-dir*256,V-108+q*18,521,.24,H+.11,cream,solid)
    for(let j=0;j<20;j++)box(edge-dir*j*26,H+.131,V-108+q*18.4,.45,.27,.4,0x659dff,solid)
   }
   for(let k=0;k<29;k+=2){
    const [a,b]=nodes[k+1]
    box(a,H+.127,b,.48,.08,.48,0x41efae,solid)
    const t=PI*k/28
    for(let r of [35,73]){
     box(edge+dir*r*sin(t),H+.11,V-54-r*cos(t),.61,.26,.61,0x629dff,solid)
    }
   }
   for(let k=0;k<12;k++){
    const a=edge-dir*(k*34+65)
    box(a,H+.124,V-108,.41,.09,.55,0x51e6a3,solid)
    for(let q of [-1,1])rect(a,V-108+q*16,.25,2.97,H+.123,gold,solid)
   }
   for(let k=0;k<4;k++){
    let u=edge-dir*(34+k*.93)
    if(k<2)for(let j=-6;j<7;j++)rect(u,V-108+j*2.69,.33,1.63,H+.136,gold,solid)
    else rect(u,V-108,.35,34.9,H+.136,gold,solid)
   }
   if(!near(edge,V,780))continue
   for(let q of [-1,1]){
    const b=V-108+q*22.5
    box(edge-dir*35,H+.05,b,.53,1.07,4.81,0xac2424)
    sign(edge-dir*35.31,H+.19,b,4.64,.88,51,true)
    sign(edge-dir*34.69,H+.19,b,4.64,.88,51,true)
    for(let j=-1;j<=1;j++)box(edge-dir*35,H+1.12,b+j*1.56,.35,.16,.37,0xff7337,solid)
   }
   for(let k=0;k<3;k++){
    const u=edge-dir*(492-k*23)
    box(u,H,V-160,4.7,1.7,2.1,k===1?0xffb612:cream,stone)
    box(u+1,H+1.72,V-160,1.38,.93,2.04,navy)
    for(let p of [-1,1])for(let t of [-1,1])oval(u+p*1.55,H+.44,V-160+t*1.01,.46,.46,.18,0x242735,7,3)
   }
  }
 }
 // The deck used to put grass, concrete and asphalt into the same depth
 // samples at altitude. Subtract the runway, parallel taxiways and ramps
 // first, then tessellate the remaining grass into mown plots.
 function airfieldGround(X,far){
  let grass=[[-2350,-2100,2350,2205]]
  function cut(a,b,c,d){
   const rest=[]
   for(const r of grass){
    const [u,v,U,V]=r
    if(a>=U||b>=V||c<=u||d<=v){rest.push(r);continue}
    if(b>v)rest.push([u,v,U,b])
    if(d<V)rest.push([u,d,U,V])
    if(a>u)rest.push([u,max(v,b),a,min(V,d)])
    if(c<U)rest.push([c,max(v,b),U,min(V,d)])
   }
   grass=rest
  }
  cut(-2105,101,2105,465)
  cut(-930,-732,930,-372)
  for(const [v,len,w] of Aviation.runways){
   const e=len/2,t=v+(v?108:68),r=w/2+9
   cut(-e,v-r,e,v+r)
   cut(-e,t-12.5,e,t+12.5)
   if(!far){
    cut(e-520,v-127,e,v-89)
    cut(-e,v-127,-e+520,v-89)
   }
  }
  for(let [a,b,c,d] of grass){
   let y=b
   while(y<d){
    const t=far?d:min(d,y+58)
    const m=[0x94a470,0x91a16e,0x8e9c69,0x8f9e6d][floor((y+2100)/58)%4]
    rect(X+(a+c)/2,Z+(t+y)/2,c-a,t-y,H-.05,m,lawn|256,(c-a)/11,(t-y)/11)
    y=t
   }
  }
  // Aprons are slabs in their own right, with taxi lanes inset, not a
  // sheet under the runway. Distinct aggregates help read the gate area.
  const slab=(u,v,w,d)=>rect(X+u,Z+v,w,d,H,0xc8c5bf,paving|256,w/7.5,d/7.5)
  if(far)slab(0,283,4210,364)
  else{
   slab(0,113.75,4210,25.5)
   slab(0,216.825,4210,110.65)
   slab(0,372.425,4210,185.15)
   for(const s of [-1,1]){
    slab(s*1895,144,420,35)
    slab(s*1777.5,276,655,7.7)
   }
  }
  slab(0,-552,1860,360)
 }
 function runway(X,v,len,index,i,far){
  const V=Z+v,width=Aviation.runways[index][2],r=width*.5,half=len*.5
  const left=X-half,parallel=index?108:68
  const tar=road|asphalt
  rect(X,V,len,width,H+.05,0x989998,tar,len/10,width/10)
  rect(X,V+parallel,len,25,H+.052,0xb8b9b9,tar,len/10,2.5)
  for(const s of [-1,1])rect(X,V+(r+4.5)*s,len,9,H+.024,0xaea9a1,paving|256,len/7,1.3)
  if(far)return
  bravo(X,V,len)
  rect(X,V+parallel,len,.28,H+.097,gold,solid)
  for(const s of [-1,1]){
   const edge=X+half*s,threshold=edge-30*s,close=near(edge,V,Dispatch.plane?1830:950)
   rect(X,V+(r-.7)*s,len,.46,H+.105,cream,solid)
   rect(X,V+parallel+11.67*s,len,.15,H+.111,gold,solid)
   rect(X,V+parallel+11.26*s,len,.15,H+.111,gold,solid)
   rect(edge+s*53,V,106,width-3,H+.031,0xc1bcb6,paving|256,14,7)
   rect(edge+s*53,V,106,.29,H+.106,gold,solid)
   for(const a of [-1,1]){
    rect(edge+28*s+a*1.2,V,.56,width-7,H+.111,gold,solid)
    if(close)for(let q=-3;q<=3;q++)box(edge+(50+14*q)*s,H+.105,V+(r-3)*a,.52,.28,.55,0x699aff,solid)
   }
   const n=width>48?8:6
   for(const a of [-1,1])for(let j=0;j<n;j++)rect(threshold,V+a*(2.49+j*3.57),30,1.78,H+.11,cream,solid)
   for(const a of [-1,1]){
    for(let j=1;j<=6;j++){
     const count=j===2?1:j===1?3:j<=4?2:1
     for(let k=0;k<count;k++)rect(edge-s*(150*j+12),V+a*(11.7+2.89*k),j===2?45:22.5,j===2?6:1.76,H+.116,cream,solid)
    }
    // Narrow tire passes of unequal length. Vary density around each
    // touchdown zone instead of two rectangular bars across the runway.
    if(close)for(let j=0;j<35;j++){
     const length=64+293*(.5+.5*sin(81*j)),u=edge-s*(201+j*7.9+length*.5)
     const z=V+a*(2.31+3.85*(.5+.5*sin(14*j+a)))
     rect(u,z,length,.068+.112*(.5+.5*cos(j*2)),H+.071+(j%5)*.002,0x777676-(j%6)*0x030303,tar,length/10,.018)
    }
   }
   if(!near(threshold,V,Dispatch.plane?4160:1050))continue
   for(let j=0;j<24&&half+7+j*25<2348;j++){
    const u=edge+s*(j*25+7)
    box(u,H+.1,V,.48,.25,j%5?1.8:13,0xffefbe,solid)
   }
   for(let j=0;j<2;j++){
    const u=threshold-s*48,digit=[s<0?0:2,s<0?9:7][j],center=V+(j-.5)*s*12
    for(let seg of ['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][digit]){
     let horiz='adg'.includes(seg),dx=seg==='a'?10:seg==='d'?-10:seg==='g'?0:'bf'.includes(seg)?5:-5
     rect(u-s*dx,center+(horiz?0:'bc'.includes(seg)?-4:4)*s,horiz?1.8:10,horiz?9:1.8,H+.11,W,solid)
    }
   }
   const suffix=Aviation.runwayName(index,+(s>0)).slice(-1)
   for(const seg of ({C:'adef',L:'def',R:'abefg',S:'acdfg'}[suffix]||'')){
    const horiz='adg'.includes(seg),dx=seg==='a'?8:seg==='d'?-8:seg==='g'?0:'bf'.includes(seg)?4:-4
    rect(threshold-s*(28+dx),V+(horiz?0:'bc'.includes(seg)?-3.4:3.4)*s,horiz?1.57:8,horiz?8.3:1.57,H+.118,W,solid)
   }
   if(suffix==='R')ribbon([[threshold-s*27,V],[threshold-s*20,V-4*s]],1.66,H+.118,W,solid)
   if(close)for(let k=-6;k<=6;k++)box(edge+s*.8,H+.12,V+k*(r-1)/6,.4,.17,.45,0x50fa97,solid)
  }
  for(let p=left+151;p<left+len-140;p+=60)rect(p,V,36,.82,H+.119,cream,solid)
  for(let p=left+7;p<left+len;p+=59){
   if(!near(p,V,Dispatch.plane?2000:790))continue
   for(let s of [-1,1]){
    box(p,H+.102,V+(r+.42)*s,.48,.17,.47,abs(p-X)>half-618?gold:W,solid)
    if(near(p,V,601))box(p,H+.091,V+parallel+s*12.76,.41,.18,.38,0x668dff,solid)
   }
  }
  // Cover the actual turning arcs followed by arriving AI traffic.
  for(let n=-2;n<=2;n++){
   const u=X+n*(len/4-40)
   const span=parallel-23
   rect(u,V+23+span/2,24,span,H+.073,0xb5b4b2,tar,2.5,span/10)
   rect(u,V+23+span/2,.29,span,H+.12,gold,solid)
  }
  if(index===1||index===2)for(const [u,s] of [[X+len/4-40,1],[left+340,-1]]){
   const arc=[]
   for(let k=0;k<=16;k++)arc.push([u+54*s*sin(k*PI/16),V+54-54*cos(k*PI/16)])
   ribbon(arc,26,H+.079,0xababac,tar)
   ribbon(arc,.35,H+.125,gold,solid)
  }
 }

 // Upper departures lane. Raised over the lower arrivals plaza, ramps at
 // both ends with their own guard rails and supports. Heights also drive
 // the road grade, camera, wheel contact and reflection origin.
 function elevated(X,V){
  const u=abs(X-field(X>(P+U)/2?1:0))
  return abs(V-Z-436)<=10&&u<=1650?6.9*clamp((1650-u)/210,0,1):0
 }
 function departures(X){
  const V=Z+436
  // Match the four lanes on both approach curves. Draw every stripe on
  // the actual ramp plane so paint and reflectors follow the grade.
  const deck=(a,b,u,v)=>{
   const pt=(t,d,y)=>[a+(b-a)*t,u+(v-u)*t+y,V+d]
   const band=(d,w,h,c,f=0,g=1)=>quad(pt(f,d-w,h),pt(f,d+w,h),pt(g,d+w,h),pt(g,d-w,h),c,256|1048576)
   const nearDeck=near((a+b)*.5,V,535)
   quad(pt(0,-9.2,0),pt(0,9.2,0),pt(1,9.2,0),pt(1,-9.2,0),0xb1b3b7,road|asphalt|1048576,2.36,abs(a-b)/8)
   for(let r of [-1,1]){
    const face=(d,e,h,j,col)=>quad(pt(0,d*r,h),pt(1,d*r,h),pt(1,e*r,j),pt(0,e*r,j),col)
    face(8.84,9.06,0,.38,0x969493)
    face(9.06,9.1,.38,.84,0xc4bfb9)
    face(9.1,9.49,.84,.84,0xe5dfd3)
    face(9.49,9.49,.84,-.58,0x8b8989)
    band(r*.15,.065,.052,gold)
    band(r*8.39,.081,.055,cream)
    if(!nearDeck)continue
    line(pt(0,9.29*r,1.14),pt(1,9.29*r,1.14),.068,0x50535a)
    let count=round(abs(b-a)/12)
    for(let j=0;j<count;j++){
     const t=j/count
     band(4.26*r,.079,.059,cream,t,t+.35/count)
     line(pt(t,9.29*r,.8),pt(t,9.29*r,1.14),.065,0x525761)
     box(...pt(t,9.02*r,.55),.21,.11,.047,0xffb141,solid)
     box(...pt(t,.15*r,.059),.114,.023,.107,0xffd467,solid)
    }
   }
   if(nearDeck)band(0,8.83,.018,0x49494c,0,.086/abs(b-a))
  }
  for(let k=-10;k<10;k++){
   const a=X+k*144,b=a+144
   deck(a,b,H+6.9,H+6.9)
   for(let j=0;j<4;j++)for(let r of [-1,1]){
    let x=a+36*j,z=V+r*9.2
    box(x,H,z,1.5,6.9,1.1,0xa29e92)
    if(near(x,z,500)){
     box(x,H+7,z,.13,5,.13,navy)
     box(x,H+12,z,.56,.12,1.8,cream,solid)
    }
   }
  }
  for(const k of [-1,1]){
   for(let j=0;j<7;j++){
    const a=X+(1440+j*30)*k,b=a+30*k,u=H+elevated(a,V),v=H+elevated(b,V)
    deck(a,b,u,v)
   }
   for(let r of [-1,1]){
    if(k<0)sites.push({x:X,z:V+r*9.45,w:1650,d:.18})
   }
   portal.boulevard(X+k*1714,V,128,18,true)
  }
 }
 // The infield concourses reuse two optimized terminal models. Radius is
 // measured from the camera to the actual ramp, independent of island.
 function satellites(X,i){
  const V=Z-548
  rect(X,V-154,3924,27,H+.069,0xa5a5a5,road|asphalt,355,3)
  rect(X,V-154,3924,.34,H+.095,gold,solid)
  rect(X,V+95,3924,11,H+.056,0xb5b6b7,road|asphalt,437,1.3)
  for(const s of [-1,1]){
   const u=X+436*s,regional=s===(i?1:-1)
   const close=near(u,V,450),w=regional?119:125
   if(near(u,V,1320)&&AirModels.structure(regional?16:15,u,H+.018,V)){
    hit(u,V-(regional?0:10),w,regional?40:68)
    if(regional)hit(u+74,V-10,16,14)
   }else{
    structure(u,V,w,regional?43:66,regional?15:23,0xb8c8cf,glass[6],4,1.33)
    box(u,H+(regional?15:23),V,w+6,1.5,regional?60:78,0xdddcd3)
    if(regional)box(u+74,H,V-10,14,37,14,0xa4b0bb)
   }
   rect(u,V+58,138,9,H+.074,0x999da2,road|asphalt,16,1)
   for(const side of [-1,1]){
    rect(u+side*68,V+76,9,38,H+.074,0x999da2,road|asphalt,1,5)
    if(!close)continue
    for(let j=0;j<8;j++)rect(u+side*16,V+46-1.06*j,4.24,.51,H+.124,cream,solid)
    for(let j=0;j<16;j++){
     const a=u+side*(j*3.24+8)
     rect(a,V+76,.12,5.37,H+.124,cream,solid)
     if(j%3===2&&near(a,V+76,120))carAt(a+1.61,V+76,PI,j)
    }
   }
   if(!near(u,V,1050))continue
   // Four stands, service crossings and inset floodlight masts.
   for(const k of [-3,-1,1,3]){
    const a=u+15*k,b=V-(regional?43:85)
    rect(a,(b+V-154)*.5,.22,b-(V-154),H+.091,gold,solid)
    rect(a,b,10,.34,H+.102,gold,solid)
    for(let t of [-1,1])rect(a+12*t,b-12,.15,35,H+.094,cream,solid)
    if(!close)continue
    const c=a+13
    box(c,H,V-119,.39,18,.36,navy)
    box(c,H+18,V-119,3.5,1.86,.52,navy)
    for(let n=-1;n<2;n++)box(c+n,H+18.3,V-118.7,.88,1.13,.12,0xffe9b9,solid)
   }
  }
 }
 function hangar(q,V,w,d,h,j){
  const distance=max(abs(x-q),abs(z-V)),nearby=distance<w+485,close=distance<w*.91+96
  const accent=[0x285675,0xa44732,0x50837e,0x3c4857,0x525f98][j%5]
  const steel=j%3?0xced0c9:0xb4bfc0
  structure(q,V,w,d,h,steel)
  if(!nearby){
   box(q,H+h,V,w+3,1.67,d+3,0xd2d1c5)
   front(q,H+.11,V-d*.5-.14,w*.89,h*.78,0x4a515a)
   return
  }
  // Shallow barrel-vaulted roof, clerestories and metal standing seams.
  const profile=x=>h+.86+(1-x*x)*h*.18
  const roof=(x,y,b)=>[q+(w+3)*x*.5,H+profile(x)+y,V+(d*.5+2)*b]
  for(let n=-5;n<5;n++){
   const a=n/5,b=a+.2
   quad(roof(a,0,-1),roof(a,0,1),roof(b,0,1),roof(b,0,-1),n%2?0xc7cbca:0xcfd2cc)
   if(close)line(roof(a,.07,-1),roof(a,.07,1),.085,0x737e88)
   if(abs(n)===3)quad(roof(a+.04,.14,-.8),roof(a+.04,.14,.8),roof(a+.16,.14,.8),roof(a+.16,.14,-.8),0x7895a3,glass[5],1,4)
   for(const s of [-1,1])quad(roof(a,0,s),roof(b,0,s),roof(b,h-profile(b)-.14,s),roof(a,h-profile(a)-.14,s),steel)
  }
  for(const s of [-1,1]){
   const b=V+s*d*.5
   box(q,H+h-.74,b,w+.14,.76,.69,accent)
   box(q,H+1.71,b,w+.26,.94,.48,accent)
   if(s===1&&w<150){
    // Roadside bays have a recessed glazed office and covered entrances.
    front(q,H+6,b+.11,w-4,5,0x7899a9,glass[4],5,.31)
    box(q,H+5.48,b+2.05,w-3,.49,4.83,0xe8e4d5)
    box(q,H+5.36,b+4.38,w-3,.27,.13,accent)
    for(let k=-3;k<=3;k++){
     const a=q+k*13.19
     box(a,H,b+4.21,.23,5.5,.24,0x46525c)
     box(a,H,b+.69,10,4.9,1.36,k%3?0xa1abac:navy)
     if(!close)continue
     for(let n=1;n<8;n++)front(a,H+.58*n,b+1.38,9.82,.052,0x5b646b)
     if(k%3===0)front(a,H+.31,b+1.41,6.4,3.64,0xb3cdd8,glass[4],.52,.3)
     box(a-4.6,H,b+2.02,.19,1.23,.19,gold)
     box(a+4.6,H,b+2.02,.19,1.23,.19,gold)
    }
    sign(q,H+h-5,b+.33,-34,3.27,j%2?43:29)
   }else{
    const N=w>150?3:1,span=(w-5)/N
    for(let n=0;n<N;n++){
     const a=q+(n-(N-1)*.5)*span
     front(a,H+.02,b+s*.63,span-3,h*.83,0x526678)
     for(let t=-3;t<=3;t++){
      const c=a+t*span*.131
      front(c,H+.16,b+s*.71,span*.128,h*.75,t%2?0xa2acb2:0xb2babe)
      front(c,H+h*.51,b+s*.77,span*.128,h*.13,0x60859a,glass[3],.57,.21)
      front(c,H+1.64,b+s*.77,span*.127,.62,accent)
      if(close){
       for(let m=1;m<=11;m++)front(c,H+h*m*.058,b+s*.8,span*.128,.039,0x798188)
       front(c,H+.1,b+s*.86,.13,h*.75,0x849090)
      }
     }
     box(a,H+h*.789,b+s*1.1,span-3,.84,2.55,0x445663)
     if(close)box(a,H+h*.774,b+s*1.86,span-4,.14,.19,0xffe4bb,solid)
     sign(a,H+h*.84,b+s*.26,-s*28,2.55,j%2?43:29)
    }
   }
   for(let l=-3;l<=3;l++){
    const a=V+l*d*.139
    side(q+s*(w*.5+.06),H+h*.46,a,d*.126,h*.23,0x7295a3,glass[6],1,.47)
    box(q+s*(w*.5+.06),H,a+d*.069,.45,h,.31,accent)
   }
   box(q+s*w*.5,H+1.65,V,.32,.77,d,accent)
  }
  if(close)for(let n=-3;n<=3;n++){
   const a=q+n*(w*.128)
   rect(a,V+d*.5+8,.117,5.75,H+.14,cream,solid)
   box(a,H+h-.94,V+d*.5+.53,.87,.27,.39,0xffe7bb,solid)
  }
 }
 function fieldServices(X){
  for(const s of [-1,1]){
   const u=X+s*1850
   for(let j=0;j<4;j++)hangar(u-s*(272+j*115),Z+187,96,49,17+2*(j%2),j)
   // Mark the service road on the public sides of the hangars, with
   // painted parking aprons clear of the main terminal access loop.
   portal.boulevard(X+s*1478,Z+233,668,10)
   if(near(u,Z+220,860)){
    for(let n=0;n<16;n++){
     let a=X+s*(1160+24*n)
     rect(a,Z+220,11.58,.16,H+.119,cream,solid)
     if(n%2===0)box(a,H,Z+220,.71,1.24,.72,0x4c5354)
    }
    for(const n of [1220,1390,1530,1684]){
     let a=X+s*n
     box(a,H,Z+227,.22,10,.24,0x4c5354)
     box(a,H+10,Z+227,4.61,.2,.58,cream,solid)
    }
   }
  }
  for(let j=0;j<12;j++){
   const u=X-1680+j*305,V=Z+810
   hangar(u,V,225,138,21+j%2*5,j)
   rect(u,V,272,231,H+.027,0xc2c2be,paving|256,29,25)
   roadLine(u+119,Z+778,9,250)
   if(!near(u,V,354))continue
   for(let n=-5;n<=5;n++){
    const a=u+18*n,b=V-97
    rect(a,b,.19,39,H+.081,cream,solid)
    if(n%3||!near(a,b,222))continue
    // Stacked intermodal containers and articulating truck trailers.
    for(let k=0;k<2;k++){
     const c=[0x9a4939,0xd0bc95,0x316175][abs(n+j+k)%3]
     box(a+3,H+.21+2.58*k,b,2.44,2.54,12.15,c)
     for(let side of [-1,1])for(let t=-5;t<6;t++)box(a+3+side*1.234,H+.28+2.58*k,b+t,.073,2.41,.068,shadeColor(c,.74))
    }
    hit(a+3,b,2.5,12.2)
   }
  }
  for(let [k,o] of [[29,-1330],[35,300],[44,1770],[45,1450]]){
   const u=X+o,V=Z+(o===1770?166:520),accent=k===35?teal:navy
   rect(u,V,117,84,H+.01,0xc0bcb1,paving|256,16,11)
   structure(u,V,92,51,14,0x719198,glass[2],3,1)
   box(u,H+14,V,94,.85,54,0xe4e5dd)
   if(!near(u,V,610))continue
   box(u+12,H+15,V+11,25,2.8,9,0x768187)
   for(let s of [-1,1]){
    const v=V+26*s
    box(u,H+6.5,v,93,.84,5.4,accent)
    sign(u,H+8,v,-s*38,4,k)
    box(u,H+6.21,v+2*s,91,.19,.55,0xfade92,solid)
    for(let n=-4;n<=4;n++){
     const a=u+n*10.6
     box(a,H,v,.54,13.99,.88,0xd1d2cb)
     box(a,H,v+2.28*s,.29,6.5,.24,accent)
     if(near(a,v,168))front(a+2.5,H+.12,v+.18*s,4.02,4.17,0xa7bbc9,glass[3],.29,.25)
    }
   }
  }
 }

 // One arrival, taxi-out and departure per loop on each parallel runway.
 function pattern(X,V,len,i,index){
  const t=(clock+index*163+i*57)%362
  let u,alt=0,side=0,yaw=PI/2,pitch=0
  const threshold=-len*.5+340,exit=len*.25-40
  if(t<74){u=threshold+(t-74)*67;alt=(74-t)*3.51;pitch=.035}
  else if(t<116){
   const a=(t-74)/42
   u=threshold+(exit-threshold)*(1-(1-a)**2)
  }else if(t<134){
   const a=(t-116)*PI/18
   u=exit+54*sin(a);side=54*(1-cos(a));yaw-=a
  }else if(t<288){u=exit+(threshold-exit)*(t-134)/154;side=108;yaw=-PI/2}
  else if(t<306){
   const a=(t-288)*PI/18
   u=threshold-54*sin(a);side=54*(1+cos(a));yaw-=PI+a
  }else{
   const a=t-306
   u=threshold+min(a,29)**2*1.23+max(0,a-29)*71.34
   alt=max(0,a-29)*8;pitch=clamp((a-26)*.04,0,.116)
  }
  if(near(X+u,V,3200))airframe({x:X+u,y:H+alt,z:V+side,yaw,roll:0,pitch,alt,gear:alt<145,id:index===1?4:5,lights:true},true)
 }
 // Gate rotation on the apron. Aircraft back out, turn into the one-way
 // lead-out lane and taxi to the next free gate. Staff traffic stays on
 // the service road. Runway arrivals use the separate outer taxi circuit.
 const gateTypes=[4,2,6,5,1]
 function jetBridge(stand,edge,id,extend){
  const m=Aviation.types[id],wide=m.length>49
  const offset=wide?7.08:5.72,base=stand-offset,hinge=edge+42
  const rise=wide?1.24:.97
  // Swivel and retract out of the pushback path before the tug moves.
  const distance=13+(42-m.length*.325-13)*extend
  const dock=base-5.55*(1-extend)
  if(near(stand,edge,low?247:467)&&AirModels.structure(14,dock,H+.046,hinge,1,rise,distance/31.157)){
   box((base+dock)*.5,H+3.58,hinge+3,abs(base-dock)+3.62,2.81,5.34,0x9ba6ab)
   box((base+dock)*.5,H+6.36,hinge+3,abs(base-dock)+3.94,.24,5.52,cream)
   if(extend>0&&extend<1&&clock%1.2<.6)box(dock,H+6.79,hinge,.32,.22,.31,0xffa748,solid)
  }else if(near(stand,edge,1420)){
   box(base,H+3.67,hinge-6,3.8,3.06,17,0xb9bfbc)
   box(base,H,hinge-12,.84,3.67,.84,0x738089)
  }
 }

 function gateTraffic(X,index){
  const edge=Z+222
  for(let gate=0;gate<5;gate++){
   const q=X+(gate-2)*480
   if(!near(q,edge,Dispatch.plane?1860:low?610:1160))continue
   const elapsed=(clock+gate*51+index*27)%210
   const s=elapsed<105?1:-1,t=elapsed%105
   const rad=32,span=120
   let u=q-s*span,v=edge,yaw=0
   if(t>=42&&t<60){
    const a=(t-42)/18
    v-=a*a*46
   }else if(t>=60&&t<70){
    const a=(t-60)*PI/20
    u-=s*rad*(1-cos(a));v-=46+rad*sin(a)
    yaw=a*s
   }else if(t>=70&&t<90){
    u+=s*(-rad+(t-70)*2*span/20);v-=46+rad;yaw=s*PI*.5
   }else if(t>=90&&t<96){
    const a=(t-90)*PI/12
    u=q+s*(span-rad+rad*sin(a));v-=46+rad*cos(a);yaw=s*(PI*.5-a)
   }else if(t>=96){u=q+s*span;v-=46*((105-t)/9)**2}
   const id=gateTypes[gate]
   if(near(q,edge,634)&&E.size()<1672000){
    const standby={id:[0,3,4,5,2][gate],x:q+13,y:H,z:edge+11,roll:0,pitch:0,yaw:.732,fan:0,gear:true,gearDown:1,ground:true,lights:false,alt:0}
    // Place the largest parked jet in a wider berth.
    if(gate===3){standby.x=q+6;standby.z=edge+4;standby.yaw=.25}
    airframe(standby,true)
   }
   const ext=clamp((38-t)/8,0,1)*clamp((t+3)/6,0,1)
   jetBridge(q-s*span,edge,id,ext)
   jetBridge(q+s*span,edge,id,clamp((t-102)/6,0,1))
   if(E.size()>1712000)break
   airframe({id,x:u,y:H,z:v,roll:0,pitch:0,yaw,gear:true,gearDown:1,ground:true,lights:t>26,alt:0},true)
   if(near(u,v,177)){
    // Tug nose wheels and amber safety beacons.
    if(t<60){
     const b=v+Aviation.types[id].length*.5+3.39
     box(u,H+.42,b,2.21,1.21,4.62,0xffcb62)
     box(u,H+1.62,b-1.09,1.9,.95,1.81,0x39516a)
     box(u,H+2.54,b-1.09,2,.17,1.94,cream)
     for(let side of [-1,1])box(u+side,H,b,.48,.92,3.18,0x282b32)
     if(clock%.86<.43)box(u,H+2.72,b-.87,.19,.24,.19,0xff8f21,solid)
    }
    if(t<38){
     let a=u+s*13
     box(a,H+1.1,v-8,2.53,1.56,2,cream)
     rod([a,H+1.86,v-7],[a,H+1.86,v+2],1.21,1.21,0xe6e2d7,14)
     box(a,H+1.01,v-4,2.32,.63,11.6,0x29333d)
     for(let n of [-7,-1,1])box(a,H,v+n,2.56,1.32,.99,0x24262a)
    }
   }
  }
 }
 // A remote stand between each pair of boarding bridges has its own
 // marshalling arc, striped keep-clear boxes and turning area for buses.
 function hardstand(q,gate){
  if(!near(q,Z+220,1190))return
  const color=[0x365662,0x467796,0x114c63,0x355887,0x864734][gate],red=0xc44633
  const lane=[[q,Z+144],[q,Z+209],[q+1,Z+216],[q+4,Z+222],[q+27,Z+248]]
  ribbon(lane,.89,H+.117,0x363638,256)
  ribbon(lane,.48,H+.127,gold,solid)
  for(const s of [-1,1]){
   const u=q+s*51
   rect(u,Z+226,.22,74,H+.115,red,solid)
   rect(u,Z+193,15,.21,H+.12,red,solid)
   rect(u,Z+262,15,.21,H+.12,red,solid)
   rect(u+s*8,Z+228,.22,68,H+.122,red,solid)
   for(let k=0;k<19;k++)ribbon([[u,Z+194+k*3.45],[u+s*8,Z+199+k*3.45]],.22,H+.112,red,solid)
   if(!near(q,Z+224,410))continue
   const a=q+s*30
   box(a,H,Z+262,1.41,1.7,1.41,0x777b75)
   box(a,H+1.7,Z+262,.42,23,.42,0x495358)
   box(a,H+24.67,Z+262,5.48,2.31,.93,navy)
   for(let k=-2;k<=2;k++){
    box(a+k,H+24.94,Z+261.5,.87,1.7,.12,0xffecc2,solid)
    box(a+k,H+24.94,Z+262.5,.87,1.7,.12,0xffecc2,solid)
   }
   box(a,H+6.31,Z+262,8.21,2.5,.55,color)
   sign(a,H+6.47,Z+261.68,7.89,2.16,30+gate)
   for(let j=0;j<8;j++){
    const b=Z+246-j*4
    rect(q+s*33,b,.17,2,H+.12,cream,solid)
    rect(q+s*45,b,.17,2,H+.12,cream,solid)
   }
   if(!near(q,Z+224,215))continue
   for(let j=0;j<6;j++){
    const r=PI*j/5,u=q+s*(12+16*sin(r)),v=Z+228+14*cos(r)
    box(u,H+.09,v,.61,.12,.61,0x3b3738)
    rod([u,H+.21,v],[u,H+.91,v],.236,.063,0xf26924,7)
    rod([u,H+.53,v],[u,H+.684,v],.174,.137,cream,7)
   }
  }
  if(!near(q,Z+226,293))return
  const arc=[]
  for(let j=0;j<=20;j++){
   const a=j*PI/20
   arc.push([q+33*cos(a),Z+227-32*sin(a)])
  }
  ribbon(arc,.26,H+.118,0xf1c254,solid)
  for(let k=-4;k<=4;k++)rect(q-36,Z+257+k*.83,5,.49,H+.14,cream,solid)
  // Passenger shuttle with glazed folding doors and rooftop HVAC.
  const u=q-27,v=Z+244
  if(!near(u,v,low?82:149)||!streetAsset('shuttle',u,H+.083,v,1)){
   box(u,H+.32,v,2.71,2.85,12.88,0xf2efe8)
   box(u,H+1.35,v,2.75,1.66,12.97,0x234055)
   box(u,H+.44,v,2.75,.59,12.97,color)
   box(u,H+3.17,v,2.31,.36,6.02,0xc0c7c4)
   box(u,H+2.77,v-6.52,2.34,.26,.12,gold,solid)
   for(let s of [-1,1]){
    box(u+1.02*s,H+.87,v-6.53,.44,.24,.13,W,solid)
    for(let k=-4;k<=4;k++)box(u+1.384*s,H+1.3,v+1.35*k,.074,1.8,.076,0x7a858d)
    for(let k of [-4,4]){
     const p=a=>[u+a*s,H+.56,v+k]
     rod(p(1),p(1.43),.54,.54,0x202329,11)
     rod(p(1.431),p(1.45),.36,.36,0xc8c9c2,11)
    }
   }
  }
  box(u,H+2.57,v-6.82,2.39,.33,.08,navy)
  sign(u,H+2.61,v-6.87,2.23,.23,30+gate)
  hit(u,v,3.04,13.55)
  for(let j=0;j<4;j++){
   const a=q+33+j*3.63,b=Z+221
   box(a,H+.3,b,3.31,.3,1.71,0x233345)
   box(a,H+.59,b,3.1,1.72,1.68,j%2?0x90a9b9:0xd6d7d3)
   box(a,H+.7,b-.88,2.64,1.39,.14,0x273541)
   for(let k of [-1,1])box(a+1.13*k,H,b,.41,.49,1.75,0x1c252d)
   box(a,H+2.32,b,3.28,.12,1.81,gold)
  }
  hit(q+38,Z+221,14.25,1.83)
 }
 function maintenance(X){
  const V=Z-282
  for(const s of [-1,1]){
   const a=X+1290*s
   rect(a,V,1034,169,H+.011,0xb8b9b4,paving|256,137,22)
   roadLine(a,V+61,1040,7)
   for(let k=-2;k<=2;k++){
    const u=a+k*199
    hangar(u,V-13,154,84,18+3*abs(k),k+3)
    if(near(u,V,724)){
     for(let d=-3;d<=3;d++){
      const t=u+d*20
      rect(t,V+45,15,.19,H+.052,cream,solid)
      if(d%2)box(t,H,V+43,3,2.67,9,d>0?0xd7d4bd:0x23607c)
     }
    }
   }
   roadLine(X+1885*s,V+61,159,7)
   const b=X+643*s
   box(b,H,V,17,24,14,0xa7b0b7)
   box(b,H+24,V,21,2,19,navy)
   oval(b,H+32,V,10,10,10,0xe5e7e7,16,10)
   hit(b,V,17,14)
   for(let j=0;j<13;j++)box(b+16*s,H+3*j,V,.74,3,.74,j%2?0xef513e:cream)
   box(b+16*s,H+39,V,.7,.5,.7,0xff4739,solid)
   for(let j=0;j<6;j++)box(b+s*32,H+.3,V+15*j,4.5,3.4,13,j%2?0xbeb9ac:0x93a7a8)
  }
 }

 function taxiEstate(X){
  // Long asphalt service lane surrounded by drainage grass, hold pads
  // and windsocks. Material changes continue through the runway strips.
  rect(X,Z+144,3370,35,H+.026,0xbab9b5,asphalt|road,379,4)
  rect(X,Z+144,3370,.37,H+.055,gold,solid)
  rect(X,Z+276,2900,7.7,H+.022,0xbdbbb6,road|asphalt,340,1)
  for(let n=-2;n<=2;n++){
   const q=X+480*n
   hardstand(q,n+2)
   for(let r of [-1,1]){
    const pos=q+120*r
    rect(pos,Z+183,.31,78,H+.093,gold,solid)
    for(let i=0;i<16;i++)rect(q-148+19*i,Z+273.05,5,.21,H+.046,cream,solid)
   }
  }
  for(let dir of [-1,1]){
   // Connect parallel taxiways without laying highway stripes on runways.
   const u=X+dir*1962
   rect(u,Z-1012,34,1840,H+.031,0xc3bab1,asphalt|road,3.7,198)
   rect(u,Z-1012,.35,1840,H+.056,gold,solid)
   for(let [v,len] of Aviation.runways.slice(1)){
    const left=X+dir*len*.5
    if(v>0){
     // South taxiway reaches the freight ramp without crossing a runway.
     rect(u,Z+902,34,732,H+.035,0xb9b8b3,asphalt|road,4,80)
     rect(u,Z+902,.33,732,H+.079,gold,solid)
     rect(X+dir*1876,Z+902,172,22,H+.035,0xb9b8b3,asphalt|road,18,2)
    }
    rect((left+u)*.5,Z+v+108,abs(left-u),25,H+.034,0xb9b8b3,asphalt|road,max(1,abs(left-u)/9),3)
    rect((left+u)*.5,Z+v+108,abs(left-u),.36,H+.064,gold,solid)
   }
   // Infield safety strips echo the actual runway lengths.
   for(let [v,len] of Aviation.runways){
    if(!near(X+dir*(len*.5-134),Z+v,1300))continue
    const a=X+dir*(len*.5-134),b=Z+v-174
    disc(a,b,10.62,10.62,H+.03,0xcec9bb,paving)
    rod([a,H,b],[a,H+6.63,b],.083,.053,0x85898a,6)
    for(let k=0;k<5;k++){
     const p=n=>[a+.58*n,H+6.63-.051*n*n,b+.15*n]
     rod(p(k),p(k+1),.39-.052*k,.338-.052*k,k%2?cream:0xf0792f,8)
    }
   }
  }
 }

 function airport(i){
  let X=field(i)
  const far=!near(X,Z,3170)
  airfieldGround(X,far)
  for(let s of [-1,1]){
   box(X+s*2349,-6,Z+52,2,H+6,4305,0x9a8771)
   box(X,-6,Z+(s>0?2204:-2099),4700,H+6,2,0x9a8771)


  }
  Aviation.runways.forEach(([v,len],j)=>runway(X,v,len,j,i,far))
  if(far){
   // Retain the footprint in the approach view without emitting lights,
   // street furniture and hundreds of articulated service vehicles.
   for(let j=0;j<5;j++){
    const u=X+(j-2)*480
    portal.terminal(u,j,true)
    box(u,H,Z+555,226,19.2,92,0x858780)
   }
   for(let j=0;j<12;j++)box(X-1680+j*305,H,Z+810,228,23+j%2*5,135,0xa4b0b5)
   for(const s of [-1,1]){
    portal.landmark(X,s,true)
    box(X+s*436,H,Z-548,142,18,57,0x97a7af)
   }
   portal.controlTower(X)
   return
  }
  taxiEstate(X)
  satellites(X,i);maintenance(X);departures(X);fieldServices(X)
  portal.boulevard(X,Z+465,3700,25,true)
  portal.boulevard(X,Z+655,3700,19,true)
  margin=min(1700000,E.size()+(low?24000:45000))
  portal.parkway(X,i)
  margin=min(1705000,E.size()+(low?14000:25000))
  for(let j=0;j<5;j++){
   const u=X+(j-2)*480
   portal.terminal(u,j)
   if(near(u,Z+555,203))margin=min(1685000,E.size()+(low?5500:9700))
   portal.garage(u,j)
  }
  portal.controlTower(X)
  // Keep separate room for hotel landscaping even after terminal decks
  // and the public garage have used their own scenery budget.
  margin=min(1695000,E.size()+(low?15000:27000))
  for(const s of [-1,1])portal.boulevardEdges(X,s,i)
  portal.rail(X)
 }
 // The glide indicator must track the current eye every frame, even
 // while the static runway mesh is cached. Share the flight director's
 // target so two white and two red lights agree with the instruments.
 function glideLights(plane){
  for(const X of [P,U])for(const [v,len,width] of Aviation.runways){
   const V=Z+v
   for(const s of [-1,1]){
    const aim=X+s*(len*.5-Aviation.aimOffset)
    if(!near(aim,V,plane?3800:790))continue
    const slope=plane?Math.atan2(plane.alt,abs(x-aim)):.052
    for(let j=0;j<4;j++)box(aim,H+.3,V+width*.5+8+j*3,.9,.85,1.65,slope>.046+.004*j?W:0xff391b,solid)
   }
  }
 }
 function airside(i){
  const X=field(i)
  if(!near(X,Z,3400))return
  for(let j=1;j<=2;j++){
   const [v,len]=Aviation.runways[j]
   if(Dispatch.plane?.lane!==j)pattern(X,Z+v,len,i,j)
  }
  portal.train(X)
  portal.airportLife(X,i)
  gateTraffic(X,i)
  for(let n=0;n<19;n++){
   let u=X-1740+(n*331+clock*9)%3480,V=Z+276
   if(near(u,V,326)){
    box(u,H+.4,V,5,1.8,2,n%2?0xf2ab37:0xfdf3e7);box(u+1,H+1.3,V,1.6,.7,2.05,navy)
    for(let s of [-1,1])box(u+1.7*s,H,V,.7,.69,2.16,0x252126)
    if(n%3===0)for(let w=0;w<3;w++)box(u-5-w*3.6,H+.26,V,3,1.24,1.6,0x508ab5)
   }
  }
 }


 const facade=[0xc9987c,0xad6452,0xdabfa1,0x945e56,0xac7762,0x83594b]
 // Recess the shop wall behind the window and leave real depth between
 // furniture, the display counter and the shelving texture.
 function shopfront(e,V,s,style,brand){
  const ink=inks[brand%13],deep=e-2.61*s,y=H+.16
  // Menu boards behind the display glass face the same way as the sign.
  const menu=brand===2||brand===15||brand===9||brand===22?0:brand===0||brand===10||brand===23?1:2
  side(deep,y,V,12.62*s,3.54,W,counterMaps[menu]|solid,1,1)
  rect(e-1.26*s,V,2.8,12.7,y,0x928071,paving|solid,2,4)
  rect(e-1.26*s,V,2.8,12.7,y+3.7,0xccb594,solid)
  box(e,y+3.07,V,.26,.69,12.75,ink)
  // Opposite shop windows face opposite directions along the street.
  sign(e+s*.138,y+3.12,V,9.13*s,.58,brand,true)
  box(e,y+.04,V,.16,.34,12.65,ink)
  box(e,y+3.02,V,.156,.039,12.65,0xffcd83,solid)
  for(let k=-3;k<=3;k++)box(e,y,V+2*k,.18,3.09,.094,0x252527)
  for(let k of [-1,1]){
   box(e-s*1.33,y,V+6.29*k,2.91,3.66,.116,0x694233)
   box(e+s*.096,y,V+k,.079,2.98,.09,0x322a26)
   box(e+s*.158,y+1.09,V+k*.16,.073,.52,.04,0xd9bd84)
  }
  if(!near(e,V,98))return
  if(style%2){
   for(let k=-6;k<=6;k++){
    const z=V+k*.93
    const col=abs(k)%2?ink:0xffeacc
    quad([e,y+3.09,z-.465],[e,y+3.09,z+.465],[e+1.71*s,y+2.62,z+.465],[e+1.71*s,y+2.62,z-.465],col)
    side(e+1.71*s,y+2.43,z,.93,.19,col)
   }
  }
  for(let k of [-2,-1,1,2]){
   let u=e-1.47*s,v=V+k*2.34
   line([u,y+3.66,v],[u,y+2.56,v],.018,navy)
   rod([u,y+2.58,v],[u,y+2.34,v],.083,.265,ink,7)
   rod([u,y+2.34,v],[u,y+2.29,v],.251,.183,0xffdea5,7,solid)
   if(style%3===1){
    box(u,y,v,.63,1.05,2.21,0x835b35,cedar|solid)
    for(let n=-3;n<=3;n++)box(u,y+1.05,v+n*.27,.2,.16+abs(n)*.042,.16,[0xb65541,cream,0xc69747,teal][abs(n)],solid)
   }else{
    box(u,y,v,.088,.95,.088,navy)
    box(u,y+.95,v,.82,.077,1.12,0xce996b,solid)
    for(let m of [-1,1]){
     box(u,y+.04,v+m*.76,.1,.45,.14,navy)
     box(u,y+.49,v+m*.76,.54,.07,.49,0x935945)
     box(u,y+.49,v+m*.95,.56,.5,.072,0x674231)
     box(u,y+1.025,v+m*.3,.12,.16,.12,cream,solid)
    }
   }
  }
  if(near(e,V,47)&&E.size()<margin-2100){
   let [first,end]=customers[brand%6]
   E.instance(first,end,e-1.97*s,V-1.08,s,0)
   E.pose(E.size()-(end-first),0,y,0,0,1)
  }
 }
 function bayWindow(e,V,s,style){
  const u=e+s*.41,trim=style%2?cream:0xc5b3a5
  side(u,H+1.15,V,2.75,2.28,W,glass[style%6]|suite|across,1/6,1/6)
  for(let j of [-1,0,1])side(u+s*.035,H+1.12,V+j*1.38,j?.115:.076,2.39,trim)
  side(u+s*.045,H+2.24,V,2.8,.085,trim)
  box(u,H+3.49,V,.29,.195,3.16,trim)
  box(u,H+1.04,V,.42,.143,3.04,trim)
  if(style%3===0){
   box(u+s*.21,H+.91,V,.41,.33,2.41,0x44342b)
   box(u+s*.21,H+1.23,V,.48,.28,2.34,0x789358,hedging)
  }
 }
 function stoop(e,V,s,m){
  box(e,H+.14,V,.55,3.88,12.65,facade[m],stone,3,1)
  const trim=m%2?0x392728:0x253936
  box(e+s*.33,H+1,V,.25,2.95,1.79,trim)
  side(e+s*.47,H+1.98,V,1.41,1.41,W,glass[(m+1)%6]|suite|across,1/6,1/6)
  box(e+s*.48,H+1.07,V,.15,2.64,.067,trim)
  box(e+s*.52,H+1.98,V+.16,.06,.28,.051,0xcfab78,solid)
  box(e,H+3.83,V,.96,.13,2.18,cream)
  for(let i=0;i<5;i++)box(e+s*(.35+.43*i),H,V,.46,1.15-i*.205,2.5,0xd4c2ae)
  for(let r of [-1,1]){
   line([e,H+2,V+r*1.16],[e+s*2.38,H+1,V+r*1.16],.053,0x201f21)
   for(let j=0;j<5;j++)box(e+s*j*.51,H,V+r*1.16,.067,2-.205*j,.067,0x201f21)
   bayWindow(e,V+r*3.81,s,m)
   box(e+s*.39,H+2.88,V+1.26*r,.25,.5,.19,0x262328)
   box(e+s*.48,H+2.91,V+1.26*r,.18,.35,.15,0xffdda1,solid)
  }
 }
 function parapet(X,V,h,s,m){
  const col=m%2?0x332f31:0x806951,e=X+s*12.71
  box(e,H+h-.17,V,.42,.34,12.78,col)
  box(e,H+h+.19,V,.92,.14,12.87,cream)
  for(let z=-5;z<6;z+=2)box(e,H+h-.51,V+z,.59,.41,.36,col)
  box(X+s*3,H+h,V,4.7,1.36,4.6,0x6e6860)
  if(m%3===0){
   box(X-s*5,H+h,V+2,2.65,2.79,1.72,brick)
   box(X-s*5,H+h+2.79,V+2,3,.34,2,cream)
  }
  if(m%3===2){
   for(let j=0;j<=1;j++){
    const b=V+3.82*(j?1:-1),l=H+4.12+j*3.54
    box(e+s*.41,l,b,.77,.65,1.44,0xbab5a8)
    side(e+s*.823,l+.092,b,1.18,.46,0x7b7e7d,vent,1,.51)
    box(e+s*.48,l-.089,b,.88,.09,1.52,col)
   }
  }
  if(m%3===1){
   for(let i=4.09;i<h-2;i+=3.7){
    box(e+s*.81,H+i,V,1.8,.136,6.3,0x33363b)
    for(let k=-3;k<=3;k++)box(e+1.67*s,H+i,V+k,.056,.97,.063,0x242124)
    line([e+1.68*s,H+i+.97,V-3.1],[e+1.68*s,H+i+.97,V+3.1],.047,0x242124)
    if(i<7)for(let t of [-1,1])line([e+1.39*s,H+i,V+t*.39-2.1],[e+1.39*s,H+i+3.7,V+t*.39+2.1],.087,0x26292e)
   }
  }
 }
 function office(a,b,k,dist){
  const h=32+6*(k%13),rise=round(h*.72),inset=3+2*(k%3)
  const skin=glass[k%9]|officeSuite,ink=[0x484f57,0x90745a,0x354658,0x364346][k%4]
  const limestone=k%2?0xe1d9c7:0xc0c4c1
  const close=dist<225,mid=dist<392
  hit(a,b,44,72)
  // Podium, street wall, stepped crown and parapet remain at the same
  // intervals on all presets, including the worker-generated skyline.
  const tier=(floor,height,w,d)=>{
   const count=round(height/3.57)
   for(let s of [-1,1]){
    const edge=b+s*d*.5,sidewall=a+s*w*.5
    front(a,H+floor,edge,w,height,W,skin,round(w/3.67)/6,count/6)
    side(sidewall,H+floor,b,d,height,W,skin|across,round(d/3.67)/6,count/6)
    if(mid){
     box(a,H+floor+height-.39,edge,w+.53,.43,1.05,limestone)
     box(sidewall,H+floor+height-.39,b,1.05,.43,d+.53,limestone)
     box(sidewall,H+floor,edge,1.29,height,.92,ink)
    }
    if(!close)continue
    const n=round(w/3.67),m=round(d/3.67)
    for(let j=1;j<n;j++)box(a+w*(j/n-.5),H+floor,edge,.21,height,.68,limestone)
    for(let j=1;j<m;j+=2)box(sidewall,H+floor,b+d*(j/m-.5),.68,height,.21,limestone)
    if(k%3===2)for(let j=1;j<count;j++)box(a,H+floor+j*height/count,edge,w,.18,.66,ink)
   }
   box(a,H+floor+height,b,w+.96,.56,d+.96,ink)
  }
  tier(5.28,rise-5.28,44,72)
  tier(rise+.43,h-rise-.43,44-2*inset,72-2*inset)
  box(a,H+h+.56,b,23,4.89,29,0x888787,vent,3,1.36)
  box(a,H+h+5.4,b,23.63,.38,29.63,limestone)
  if(dist<121&&E.size()<margin)streetAsset('hvac',a-1.62,H+h+5.78,b+4.91)
  box(a,H,b,43.8,5.35,70,0x465361,glass[5]|officeSuite,2,.35)
  box(a,H+4.83,b,45,.54,73,limestone,stone,8,.23)
  if(!mid)return
  for(let t of [-1,1]){
   const e=b+36*t
   front(a,H+.13,e-1.02*t,43.8,4.86,0xa69884,cedar,11,1)
   front(a,H+.19,e-.97*t,11.8,4.31,0xb8cecd,glass[1]|officeSuite,.68,.1667)
   box(a,H+4.06,e+1.72*t,16.72,.55,6.13,ink)
   box(a,H+3.92,e+4.8*t,16.68,.15,.18,0xffdfa5,solid)
   sign(a,H+4.07,e+4.88*t,-t*9.7,.52,46)
   if(!close)continue
   for(let n=-5;n<=5;n++){
    const x=a+n*4.2
    box(x,H,e,.36,5.07,.57,ink)
    if(abs(n)>=2){
     front(x-2.1*Math.sign(n),H+.36,e-.7*t,3.88,3.96,W,glass[6]|officeSuite,1/6,1/6)
     box(x-2.1*Math.sign(n),H+4.39,e-.62*t,3.11,.12,.33,0xffdea7,solid)
    }
   }
   for(let q of [-1,1]){
    const x=a+q*7.7
    box(x,H,e+t*4.53,.46,4.01,.46,ink)
    hit(x,e+t*4.53,.46,.46)
    box(a+q*11,H,e+t*4.73,4.51,.53,1.53,limestone,stone,1,.25)
    box(a+q*11,H+.51,e+t*4.73,4.12,.87,1.22,0x578047,hedging,2,.55)
    const y=H+h+5.83
    box(a+q*6.54,y,b+5.1*t,6.32,2.2,5.82,limestone)
    front(a+q*6.54,y+.42,b+8.06*t,5.53,1.56,0x90959b,vent)
    disc(a+q*6.54,b+5.1*t,2.13,2.13,y+2.22,navy,0,14)
   }
  }
  if(!close)return
  if(k%3===1){
   rod([a,H+h+5.44,b],[a,H+h+21.35,b],.48,.14,0x999894,8)
   box(a,H+h+21.27,b,.4,.38,.4,0xff5938,solid)
  }
  rect(a,b,5.43,136,H+.081,0xc3ac8d,paving|256,1,23)
 }
 function publicCourt(a,b,k,dist){
  rect(a,b,41,119,H+.08,0x89ab6e,lawn,5,13)
  if(dist>310)return
  rect(a,b,4.37,130,H+.098,0xe5d8c1,paving|256,1,21)
  rect(a,b,60,4.91,H+.099,0xe5d8c1,paving|256,11,1)
  for(let s of [-1,1]){
   box(a+20.43*s,H,b,1,.58,118,0xbfa48c,stone,20,1)
   box(a+20.43*s,H+.48,b,1.19,.14,118,cream)
   if(dist>195)continue
   for(let t of [-1,1]){
    box(a+s*12,H,b+t*57,14,1.17,1.42,W,hedging,5,1)
    for(let j=0;j<3;j++){
     const x=a+s*12,v=b+t*(13+j*16)
     if(!(j%2))treeAt(x,v,8.51+cos(k+j*3))
     box(x-6.5*s,H+.07,v,.76,.48,4,0x966446,cedar)
     box(x-6.21*s,H+.52,v,.14,.56,4,0x7a5641,cedar)
    }
   }
  }
  if(dist<145){
   const y=E.size()
   courtyardFountain(a,b)
   E.pose(y,0,H+.11,0,0,1)
   hit(a,b,5.42,5.42)
  }
 }
 function shelter(X,V,dir){
  if(!near(X,V,162))return
  const x=X+dir*11.42
  rect(x,V,3.28,10,H+.136,0xcfbeb0,paving|256,1,3)
  if(streetAsset('shelter',x,H+.141,V,-dir)){
   hit(x,V,1.8,4.5)
   box(x-dir*.93,H+2.37,V,.12,.27,4.36,teal)
   sign(x-dir*1.01,H+2.41,V,-dir*3.48,.19,41,true)
   rect(X+dir*8.35,V,.22,11,H+.145,0xefbd43,256)
  }
 }
 function buildingRow(a,b,k,dist){
  const detailed=dist<180,far=dist>390
  rect(a,b,142,142,H+.04,0xbdafa0,paving|256,19,19)
  for(let s of [-1,1])for(let t of [-1,1]){
   let u=a+s*47,v=b+t*36,j=(k+2+s+3*t+30)%6
   if(far){
    const h=11.89+j*.86
    box(u+s*6,H,v,25,h,64.4,0xfffaf1,facades[(j+k)%4],5,1)
    box(u+s*6,H+h,v,25.34,.4,64.8,0x70483b)
    continue
   }
   for(let q=-2;q<=2;q++){
    const X=u+s*6,V=v+q*12.9,m=(j+q+6)%6,h=11.3+m*.86
    const e=X+s*12.67,style=(m+k)%4,mat=facades[style]|sashSuite
    const street=abs(e-x)<100&&abs(V-z)<125
    const shop=street&&s<0?shops.find(p=>p.i&&abs(e-p.x)<12&&abs(V-p.z)<5):null
    const store=shop||a<U+2640&&m%4!==1||a<U+3000&&q===0
    if(detailed&&store){
     const start=H+3.82
     box(X,start,V,25,h-3.82,12.73,0xfffaf1,mat,1,1)
     box(X-s*1.5,H,V,22,3.86,12.7,0x7b6252,stone,4,1)
     hit(X,V,25,12.73)
     shopfront(e,V,s,m,shop?.n??(k+m+q+28)%26)
    }else{
     structure(X,V,25,12.73,h,0xfffaf1,mat,1,1)
     if(detailed&&street)stoop(e,V,s,m)
    }
    box(X,H+h,V,25.4,.56,13,0x59443a)
    if(detailed&&street)parapet(X,V,h,s,m)
    if(q===0&&dist<135){carAt(a+s*73.5,V+9,s<0?0:PI,m)}
   }
  }
  if(k%4===0||a<U+2580)office(a,b,k,dist)
  else publicCourt(a,b,k,dist)
 }
 function roof(X,Y,V,w,d,col){
  for(let s of [-1,1]){
   quad([X-w,Y,V+d*s],[X+w,Y,V+d*s],[X+w,Y+5,V],[X-w,Y+5,V],dark(col,s<0?.74:1),shingles,5,3)
   tri([X+s*w,Y,V-d],[X+s*w,Y,V+d],[X+s*w,Y+5,V],0xd1bea3)
  }
 }
 // Nine additional plans in local metres, facing the street (+Z). Each
 // pavilion is [east, north, width, depth, storeys]. The first six lots
 // share Pacifica's fully furnished manor meshes.
 const plans=[
  ['Glass court',0xe6e0cf,0,[[0,-3,26,17,2],[-20,3,14,22,1],[20,4,14,24,3],[0,-10,12,5,3]]],
  ['Normandy',0xded1bf,0x464655,[[0,0,22,18,3],[-18,-1,14,15,2],[17,-1,12,15,2],[10,8,7,8,3]]],
  ['Belvedere',0xfff4e3,0x984927,[[0,-2,30,18,2],[-22,2,14,22,2],[23,2,16,22,2]]],
  ['Headland',0x99877a,0,[[0,-4,26,14,3],[-20,1,14,21,1],[18,-1,10,20,2],[-7,4,7,8,2]]],
  ['Palisade',0xf5f1df,0,[[0,2,20,16,2],[-20,-2,20,17,2],[19,-3,18,14,2],[27,5,7,10,1]]],
  ['East lodge',0xba8d6c,0x53342c,[[0,-3,17,16,3],[-19,3,21,22,1],[18,2,19,18,1],[23,8,9,8,2]]],
  ['Laguna',0xe3e7e2,0,[[0,-1,27,17,1],[-21,1,15,18,2],[21,-2,15,20,3],[5,-5,12,7,3]]],
  ['Orangery',0xe3cbab,0x82563c,[[0,1,22,14,3],[-19,2,16,20,2],[18,-1,14,14,2],[19,8,10,9,1]]],
  ['Stone arch',0xc3bbb2,0x383942,[[0,-2,34,17,3],[-24,4,14,22,2],[24,4,14,22,2],[0,6,12,8,2]]]
 ]
 function villa(X,V,i,s,d){
  const first=E.size(),nearby=d<252&&first<margin,close=d<144&&first<margin
  if(i<6&&nearby&&first+estates[i].end-estates[i].start<margin+1800){
   let item=estates[i]
   E.instance(item.start,item.end,X,V,s*.91,0)
   E.pose(first,0,H+.064,0,0,1)
   hit(X,V,15.7,22)
   for(const q of [-1,1])hit(X+1.8*s,V+q*17.6,18.8,i>=3?14:10.8)
  }else{
   const [,wall,roof,layout]=plans[i<6?[0,2,4,5,6,7][i]:i-6]
   const trim=roof?0xfff3de:0x343739,open=roof?2.42:3.03
   for(let n=0;n<layout.length;n++){
    const [u,v,w,l,stories]=layout[n],h=stories*3.88,face=v+l*.5,columns=Math.round(w/3.55)
    box(u,0,v,w,h,l,wall,!roof&&n===1?cedar:stone,w/5,h/4)
    hit(X+v*s,V-u*s,l,w)
    if(roof)hipped(u,v,w+1.06,l+.94,h,n===1?2.2:3.2,roof)
    else{
     box(u,h,v,w+1.7,.39,l+1.6,trim)
     box(u,h+.4,v,w+.32,.16,l+.28,wall)
    }
    if(!nearby)continue
    for(let y=0;y<h-.5;y+=3.88){
     box(u,y+.13,v,w+.35,.19,l+.38,trim)
     for(let j=0;j<columns;j++){
      let a=u-w/2+w*(j+.5)/columns,b=y+(roof?.9:.51),r=w/columns*(roof?.62:.91)
      if(n===1&&y===0){
       front(a,.31,face+.022,w/columns-.19,3.21,0x998777,rollup)
       front(a,2.48,face+.057,w/columns-.56,.5,0x233241)
      }else{
       front(a,b,face+.026,r,open,W,glass[(i+j)%6]|suite,1/6,1/6)
       front(a,b-.1,face+.042,r+.19,.14,trim)
       front(a,b,face+.048,.082,open,trim)
       if(close&&roof)front(a,b+1.51,face+.046,r,.085,trim)
      }
      if(close)front(a,b,face-l-.045,r,open,W,glass[(j+1)%6]|suite,1/6,1/6)
     }
     if(n>0)for(let j=-1;j<=1;j++){
      let edge=u+Math.sign(u)*(w*.5+.026)
      side(edge,y+.57,v+l*.29*j,l*.216,2.91,W,glass[(i+1)%6]|suite|across,1/6,1/6)
     }
     if(!roof&&n!==1&&y>0){
      box(u,y,face+.88,w,.18,2.14,wall)
      box(u,y+1.21,face+1.84,w,.072,.095,trim)
      for(let k=-2;k<=2;k++)box(u+k*(w*.24),y+.13,face+1.84,.064,1.1,.064,trim)
     }
    }
   }
   if(nearby){
    const porch=layout[0][1]+layout[0][3]/2,top=roof?7.3:3.73
    box(0,top,porch+2.24,11,.55,5.9,trim)
    if(roof)hipped(0,porch+2.2,11.42,6.35,top+.55,1.92,roof)
    box(0,.18,porch+.2,3.6,3.33,.5,0x6f4932,cedar)
    for(let j=1;j<=3;j++)box(0,j*.155,porch+3.12-j,8.42,.15,4.1,0xd6c3aa,paving)
    for(let q of [-1,1]){
     front(q*.776,.64,porch+.49,1.33,2.7,0x1e343a)
     box(q*.21,1.33,porch+.55,.079,1.16,.09,gold)
     for(let t of [3.3,4.67]){
      if(roof)rod([q*t,0,porch+4.16],[q*t,top,porch+4.16],.38,.296,trim,10)
      else box(q*t,0,porch+4.16,.31,top,.31,trim)
      box(q*t,.18,porch+4.16,.85,.63,.85,wall,stone)
     }
     for(let t of [5.62,29.8]){
      box(q*t,0,30.02,1.2,1.97,1.2,wall,stone)
      box(q*t,1.93,30.02,1.31,.23,1.31,trim)
      box(q*t,2.17,30.02,.59,.42,.59,0xffd589,solid)
     }
     box(q*34,0,-1,1.12,1.59,63,W,hedging,18,1)
     box(q*6.3,0,19,1.1,.98,14,W,hedging,4,1)
    }
    box(16.94,0,29.99,21.4,1.52,1.08,W,hedging,6,1)
    rect(0,20,9.66,31,.014,W,paving|256,6,12)
    rect(layout[1][0],21,layout[1][2]+.4,28,.017,0xd5c7be,paving|256,7,10)
    rect(-9,18,13,6,.021,0xc4b7a9,paving|256,6,3)
    box(0,0,-33.4,65,1.97,1.2,W,hedging,18,1)
    rect(0,-21,51,19,.07,0xc4a383,cedar|256,8,4)
    swim(i%2?-8:8,-22,i%3?19:27,9)
    if(close)arbor(i%2?16:-16,-23,8.6,6.43)
    if(i%3===0){
     oval(18,.11,20,5.4,.39,4.54,wall,16,4)
     oval(18,.48,20,4.8,.093,4.05,0x3c9caa,16,3,lagoon)
     rod([18,.41,20],[18,1.77,20],.63,.36,trim,10)
     oval(18,1.76,20,1.31,.26,1.31,wall,12,4)
     for(let q=0;q<8;q++){
      let r=tau*q/8
      line([18,1.8,20],[18+sin(r)*1.37,2.6,20+cos(r)*1.37],.032,0x99d7d9)
      line([18+sin(r)*1.37,2.6,20+cos(r)*1.37],[18+sin(r)*3,.55,20+cos(r)*3],.029,0x99d7d9)
     }
    }else if(i%3===1){
     rect(18,20,19,10,.12,0x337865)
     for(let j of [-1,1]){
      rect(18,20+j*4.8,18.5,.11,.14,W)
      rect(18+j*9.2,20,.11,9.65,.14,W)
      rect(18+j*5.8,20,.093,9.65,.14,W)
     }
     box(18,.12,20,.089,.89,9.74,0xe9e9e9)
    }
   }
   E.pose(first,X,H+.091,V,s,0)
  }
  if(d<152){
   for(let t of [-1,1])treeAt(X+s*26,V+t*9,8+i%7,!plans[i%9][2])
   if(i%2===1)carAt(X+s*20,V+s*(i<6?17:plans[i-6][3][1][0]*-1),s*PI/2,i)
  }
 }
 // A third lot sits between the wide detached plots. A shared prototype
 // keeps its silhouette and walkways consistent all the way to the skyline.
 function infillLot(a,b,k,d,s){
  const type=(k+(s>0?1:0))%2,it=infill[type],u=a+36*s
  const first=E.size(),close=d<145
  const fine=close&&first+it.end-it.start<margin-1700
  E.instance(fine?it.start:it.farStart,fine?it.end:it.farEnd,u,b,s,0)
  E.pose(first,0,H+.038,0,0,1)
  hit(u,b,type?11.21:10.13,type?8.71:18.09)
  if(type)hit(u+1.35*s,b-7.69*s,8.77,5.81)
  const drive=b-(type?7.68:4)*s
  rect(u+28.51*s,drive,9.29,type?5.31:6.24,H+.077,0xcabfaf,paving|256,3,2)
  rect(u-14*s,b,14,20,H+.109,0xab8a71,cedar|256,4,6)
  if(d>280)return
  for(const t of [-1,1]){
   box(u-14*s,H,b+t*13,24,1.39,.52,0x94725a,cedar,7,.6)
   box(u+21*s,H,b+t*12.33,18,1.12,1.32,0x718f4f,hedging,6,.7)
  }
  box(u-26*s,H,b,.71,1.58,26,0x9c785d,cedar,8,1)
  box(u+27*s,H,b+6.62*s,2.61,.58,7.6,0x728946,hedging)
  if(!close)return
  if(k%3===0)swim(u-15*s,b,7,11,H+.14)
  else{
   const n=E.size()
   arbor(u-15*s,b,7,6)
   E.pose(n,0,H+.01,0,0,1)
  }
  if(k%4)carAt(u+16*s,drive,s*PI/2,k%8)
  treeAt(u+24*s,b+8.68*s,8+k%5)
  treeAt(u-15*s,b-10.29*s,8+k%3)
 }
 function verge(u,b,s,style){
  const start=E.size()
  for(let q of [-1,1]){
   const height=1.17+(style%3)*.14
   box(q*1.88,.08,0,3.72,height*.4,.58,0x968473,stone)
   box(q*1.88,.12,0,3.47,height*.52,.67,0xbca179,cedar,2,1)
   box(q*1.88,height*.53,0,3.26,.41,.75,0x85a84b,hedging)
   for(let k=0;k<7;k++){
    const a=q*(.51+.44*k),h=height*.61+.44+.27*sin(k*47.27+style)
    const color=[0xfea08b,0xeac250,0xc06d8b,0xfadcc6][(style+k)%4]
    line([a,height*.58,0],[a+.077,h,0],.026,0x517b45)
    tri([a-.119,h,0],[a+.098,h,.15],[a+.17,h+.157,0],color)
    tri([a-.119,h,0],[a+.098,h,-.15],[a+.146,h+.157,0],shadeColor(color,.81))
   }
  }
  E.pose(start,u,H,b,s,0)
 }
 function residence(X,V,i,s,rich,d){
  if(rich)return villa(X,V,i,s,d)
  const w=14+i%5,a=13+i%2*4,h=6+i%3
  let color=[0xefe8d6,0xbaa183,0xc9d2da,0xaa7860,0xf9e9d6][i%5],modern=i%3===0
  const skin=modern?stone:i%2?siding:stone
  structure(X,V,w,a,h,color,skin,w*.22,h*.36)
  if(modern){
   box(X,H+h,V,w+2,.42,a+2,navy)
   box(X,H+h+.42,V,w+1.93,.15,a+1.86,cream)
   box(X,H+h+.61,V,w*.72,.42,a*.65,0x726e6b)
  }else roof(X,H+h,V,w*.53,a*.54,[0x8e5045,0x635554,0x67584a,0x644738,0x485159][i%5])
  if(d>350)return
  for(let t of [-1,1]){
   let b=V+t*(a*.5+.03)
   for(let n=-1;n<=1;n++)for(let y=1;y<h-1.6;y+=3.5){
    let u=X+n*w*.28
    front(u,H+y-.16,b,3,2.4,cream)
    front(u,H+y,b+.026*t,2.71,2.1,W,glass[(i+n+6)%6]|suite,1/6,1/6)
    front(u,H+y,b+.043*t,.1,2.1,cream)
    front(u,H+y+1.2,b+.045*t,2.77,.095,cream)
    if(i%2&&d<152)for(let q of [-1,1])front(u+q*1.77,H+y,b+.068*t,.62,2.11,navy,cedar)
   }
   if(i%2===0)box(X+t*w*.3,H+h-1,V,1.32,5,1.33,brick)
  }
  let e=X+s*w/2
  const trim=modern?navy:0xe6d8be
  if(!modern){
   const edge=e+s*(w*.03+.03)
   side(edge,H+h+.66,V,2.14,1.79,trim)
   side(edge+s*.06,H+h+.76,V,1.92,1.57,W,glass[1]|suite|across,1/6,1/6)
   side(edge+s*.09,H+h+.76,V,.082,1.59,trim)
   for(const t of [-1,1]){
    line([edge,H+h+5,V],[edge,H+h,V+t*a*.54],.121,trim)
    box(X,H+h-.24,V+t*a*.538,w*1.07,.21,.21,0x745d54)
    box(e-s*.32,H,V+t*(a*.5+.08),.14,h,.139,0x776961)
   }
   box(edge,H+h-.06,V,.16,.23,a*1.08,trim)
  }else{
   box(e+s*.18,H,V-1.83,.49,h,3.69,0xbd8b67,cedar,1,2)
   box(e+s*.2,H+h-.36,V,.48,.19,a,navy)
  }
  box(e+s*.28,H,V,.35,3.66,1.87,navy)
  side(e+s*.47,H+.27,V,1.72,2.95,0x734732,cedar)
  side(e+s*.49,H+1.84,V,1.21,1.06,W,glass[1]|suite|across,1/6,1/6)
  box(e+s*.52,H+1.21,V-.57,.15,.23,.127,0xd4b480)
  box(e+s*2,H+3.87,V,4.55,.27,7,cream)
  for(let r of [-1,1]){
   box(e+s*3.64,H,V+2.8*r,.34,3.87,.34,cream)
   for(let y=1;y<h-1.7;y+=3.5){
    side(e+.018*s,H+y-.16,V+r*a*.3,4,2.34,cream)
    side(e+.039*s,H+y,V+r*a*.3,3.7,2,W,glass[(i+3)%6]|suite|across,1/6,1/6)
    side(e+.063*s,H+y,V+r*a*.3,.088,2,cream)
    side(e+.065*s,H+y+1,V+r*a*.3,3.69,.087,cream)
    box(e,H+y+2,V+r*a*.3,.45,.15,4,cream)
   }
  }
  box(e-s*4,H,V+a/2+4,10,4.3,9,color,skin,2.5,1)
  box(e-s*4,H+4.24,V+a/2+4,10.31,.29,9.49,trim)
  if(!modern&&i%2){
   hipped(e-s*4,V+a/2+4,10.48,9.56,H+4.49,1.9,0x785747)
  }
  for(let k=0;k<2;k++){
   let v=V+a/2+2+4*k
   side(e+s*1.023,H+.071,v,3.64,3.3,0xb5aaa3,rollup)
   side(e+s*1.05,H+2.45,v,3.22,.52,0x263743)
   for(let t of [-1,0,1])side(e+s*1.079,H+2.45,v+t*.8,.091,.52,cream)
  }
  if(d<198){
   rect(e+s*(32-w/2)*.5,V,32-w/2,2.7,H+.086,W,paving|256,10,1)
   rect(e+s*(32-w/2)*.5,V+a/2+4,32-w/2,9.2,H+.088,0xc7bcb1,paving|256,6,3)
   for(let t of [-1,1]){
    box(e+s*2,H,V+t*(a*.5-2),1.4,.96,3,0x719654,hedging)
    box(e+s*.295,H+1.63,V+1.57*t,.22,.68,.32,cream,solid)
    if(i%4!==1)box(e-s*2,H,V+t*24,50,1.34,.34,0xb59c81,cedar,16,1)
   }
   for(let k=0;k<3;k++)box(e+s*(1.77+.27*k),H,V,3.61-k*.26,.49-.15*k,4.34+k*.21,0xd8c8b4,paving)
   box(e+s*18,H,V-2.68,.18,1.23,.18,navy)
   box(e+s*18,H+1.22,V-2.68,.52,.31,.45,[0x7b4538,0x284451,0x385840][i%3])
   if(d<131)verge(e+s*2.97,V-a*.34,s,i)
   rect(e-s*18,V,13,13,H+.112,0xbf9876,cedar,4,4)
   if(i%3===2)swim(e-s*20,V,7,11,H+.19)
   if(i%3===1){let st=E.size();arbor(e-s*21,V,7,4);E.pose(st,0,H,0,0,1)}
   if(i%3===0){
    box(e-s*16,H,V+2.22,4,.26,1.7,0x935639,cedar)
    for(let t of [-1,1])box(e-s*16,H,V+2.22+t*1.77,4,.41,.63,0xb17d5b,cedar)
   }
   if(d<104&&i%5===1)treeAt(e-24*s,V-12,11)
  }
  if(d<136){
   treeAt(X+28*s,V-8,8+i%5,false)
   if(i%3)carAt(e+6*s,V+11,PI/2,i)
   if(i%2){
    let u=X+s*24,v=V+a/2+9.4
    box(u,H,v,.12,3.6,.12,navy);box(u,H+3.1,v,1.8,1.25,.17,W)
    for(let j=0;j<10;j++){
     let pt=t=>[u+sin(t)*.31,H+3.16,v-.49+.31*cos(t)]
     line(pt(j*tau/10),pt((j+1)*tau/10),.025,0xe44716)
     line(pt(j*tau/10),[u+sin((j+1)*tau/10)*.22,H+2.79,v-.49+.22*cos((j+1)*tau/10)],.013,W)
    }
   }
  }
 }
 function resort(){
  const X=U+5920,V=Z-2830,close=near(X,V,360),stoneTint=0xffedcc
  rect(X+116,V+15,204,532,H+.071,0xf0dfc0,paving,26,62)
  // Solstice. A sweeping drop-off lane passes below a glazed porte-cochère.
  const drive=[[0,-79],[8,-62],[22,-50],[33,-37],[37,-22],[37,22],[33,37],[22,50],[8,62],[0,79]].map(([u,v])=>[X+u,V+v])
  ribbon(drive,15,H+.091,0xdbd1c2,paving|256)
  ribbon(drive,13.7,H+.106,0x909498,road|asphalt)
  ribbon(drive,.13,H+.116,cream,256)
  disc(X+21,V,9.76,33,H+.117,0x84ad74,lawn)
  disc(X+21,V,7.44,19,H+.124,W,paving)
  disc(X+21,V,6.68,18,H+.135,0x42acbd,lagoon)
  for(let j=0;j<3;j++){
   const a=X+(j===1?114:94),b=V-118+j*118,h=49+16*j
   const w=j===1?57:52
   structure(a,b,w,85,h,0xd3e9ed,glass[5],3,h/17)
   for(let y=4;y<h;y+=4){
    box(a,H+y,b,w+3.69,.44,88,cream)
    if(close){
     side(a-w*.5-1.69,H+y+.43,b,85,.93,0x71a6ae,glass[4],7,.071)
     side(a-w*.5-1.71,H+y+1.38,b,85,.095,0x425970)
    }
   }
   if(close)for(let t=-39;t<=39;t+=7)box(a-w*.5-.68,H,b+t,1.77,h,.32,stoneTint)
   box(a,H+h,b,w+5,1.22,89,stoneTint)
   box(a,H+h+1,b,w*.81,4.5,65,0x607177,glass[6],4,.14)
   box(a,H+h+5,b,w*.89,.95,68,cream)
   for(let q of [-1,1])box(a,H+h+1.43,b+q*38,w*.73,2.52,5,0xe6e7e7)
  }
  // Lobby and open-air restaurant, assembled from stone, brass and glass.
  structure(X+71,V,38,106,12.93,0xe3c799,stone,7,3)
  for(let j=-6;j<=6;j++){
   side(X+51.96,H+.12,V+j*7.9,7.35,9.66,W,glass[(j+6)%5]|suite|across,1/6,1/6)
   box(X+51.85,H,V+j*7.9-3.9,.85,12.81,.74,stoneTint)
   side(X+51.89,H+4.44,V+j*7.9,7.82,.24,navy)
   side(X+51.88,H+.13,V+j*7.9,.17,9.88,gold)
  }
  box(X+50,H+12.4,V,8,.77,110,stoneTint)
  box(X+40,H+6.95,V,31,.98,53,0xb88751,cedar,9,13)
  box(X+40,H+7.91,V,31.52,.24,54,cream)
  box(X+40,H+6.77,V,31.42,.22,54,0xffcf8b,solid)
  sign(X+24.18,H+6.37,V,17.8,2.14,37,true)
  for(let s of [-1,1]){
   for(let t of [26.7,48.13]){
    rod([X+t,H,V+21*s],[X+t,H+7,V+21*s],.68,.44,stoneTint,12,stone)
    box(X+t,H,V+21*s,1.64,1.11,1.62,0xbeac92,stone)
    box(X+t,H+1.11,V+21*s,1.7,.14,1.67,gold)
    hit(X+t,V+21*s,1.4,1.4)
   }
   for(let j=0;j<7;j++){
    treeAt(X+15,V+s*(52+j*21),11+j%4,true)
    treeAt(X-16,V+s*(31+j*23),12+j%3,true)
   }
   for(let j=0;j<5;j++){
    const v=V+s*(88+j*9)
    rect(X+46,v,21,8.2,H+.124,0xc9bbae,paving,3,2)
    if(j%2)carAt(X+45,v,-PI/2,abs(j+2*s))
    box(X+46,H,v+s*4.2,21,.66,.85,W,hedging,6,1)
   }
  }
  if(close){
   for(let j=-3;j<=3;j++){
    const a=X+21,b=V+4.2*j
    rod([a,H+.05,b],[a,H+2.1-.27*abs(j),b],.11,.028,0xb2e1ec,7)
    for(let q of [-1,1])line([a,H+1.92-.27*abs(j),b],[a+q*1.12,H+.16,b+.75*q],.033,0x9eecfa)
   }
   for(let j=-3;j<=3;j++)for(let t of [33,42])box(X+t,H+6.62,V+j*5.7,3.1,.31,.66,0xffe2b9,solid)
   for(let q of [-1,1]){
    box(X+46,H,V+9*q,2.43,1.05,4.6,0x916347,cedar)
    box(X+46,H+1,V+9*q,2.69,.18,4.8,stoneTint)
   }
  }
  // Pool promenade with shaded cabanas and a tube ride.
  for(let j=0;j<10;j++){
   let v=V-193+42*j
   box(X+183,H,v,11,2.2,10,0xf7dfb5)
   hipped(X+183,v,12,11,H+2.2,2.2,j%2?0x498f93:0xa66942)
   for(let t of [-1,1])box(X+189,H,v+3.3*t,5,.6,1.44,W)
   treeAt(X+201,v+12,11+j%3,true)
  }
  for(let q of [-1,1]){
   const b=V+q*202
   disc(X+112,b,64,36,H+.141,0x287b98,lagoon)
   disc(X+112,b,61,34,H+.154,0x42b7d5,lagoon)
   disc(X+102,b,13,10,H+.168,0xecdaba,paving)
   for(let j=-2;j<=2;j++){
    treeAt(X+104+j*24,b+40*q,12,true)
    if(close){
     let a=X+122+22*j
     rod([a,H,b-34*q],[a,H+3.12,b-34*q],.085,.085,navy,8)
     rod([a,H+3.12,b-34*q],[a,H+4.12,b-34*q],3.26,.11,j%2?0x46a5aa:cream,12)
    }
   }
  }
  if(close){
   const pt=t=>[X+76+sin(8.2*t)*11,H+11-10*t,V+191+cos(8.2*t)*11+12*t]
   for(let j=0;j<40;j++){
    rod(pt(j/40),pt((j+1)/40),1.07,1.07,j%2?0x248ea4:0x49bfc4,10)
    if(j%7===0){let [u,y,v]=pt(j/40);box(u,H,v,.43,y-H,.43,0xb1bbc6)}
   }
  }
  rect(X+214,V,29,721,H+.083,0xf4d29a)
  // A raised marina basin behind the seawall. A stepped breakwater
  // ties the quay down to the open ocean 40 m below the airport.
  rect(X+301,V,148,341,H-.84,0x51a6b0,lagoon,18,34)
  for(let q of [-1,1])box(X+300,H-41,V+q*171,149,41,3,0xb3a998,stone,28,4)
  box(X+375,H-41,V,3,41,343,0xb3a998,stone,28,4)
  for(let k=0;k<5;k++){
   const zz=V-120+k*55
   box(X+284,H-1,zz,122,1.17,4,0xbba080,cedar,22,1)
   for(let j=0;j<3;j++){
    let u=X+251+j*33
    oval(u,H,zz+10,12,1.44,4.45,W,12,5)
    box(u,H+1.1,zz+10,14,1.52,5.7,0x32485a,glass[3],1,.1)
    box(u-1,H+2.66,zz+10,14,.57,5.9,cream)
    box(u-1,H+3.2,zz+10,6,1.73,4.05,W)
    line([u-1,H+4.62,zz+10],[u-1,H+8.7,zz+10],.093,W)
    for(let t of [-1,1])box(u+7*t,H-.2,zz+2,.43,1.72,.44,navy)
   }
  }
 }
 function disc(u,v,r,d,y,c,material=0,n=22){
  for(let j=0;j<n;j++){
   const a=j*tau/n,b=(j+1)*tau/n
   tri([u,y,v],[u+r*cos(a),y,v+d*sin(a)],[u+r*cos(b),y,v+d*sin(b)],c,material,0,0,cos(a)*r*.19,sin(a)*d*.19,cos(b)*r*.19,sin(b)*d*.19)
  }
 }
 // Miter-joined paths use a single center line, including their bends.
 function ribbon(points,width,y,c,mat,closed=false){
  let left,right
  const count=points.length
  const at=k=>points[closed?(k+count)%count:clamp(k,0,count-1)]
  function normal(i){
   let a=at(i-1),b=at(i),dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1
   return [dz/l,-dx/l]
  }
  for(let i=0;i<count+(closed?1:0);i++){
   let a=normal(i),b=normal(i+1),p=at(i),s=width*.5/max(.65,1+a[0]*b[0]+a[1]*b[1])
   let dx=(a[0]+b[0])*s,dz=(a[1]+b[1])*s
   let L=[p[0]+dx,y,p[1]+dz],R=[p[0]-dx,y,p[1]-dz]
   if(i)quad(left,right,R,L,c,mat,max(1,width/5),max(1,hypot(at(i-1)[0]-p[0],at(i-1)[1]-p[1])/6))
   left=L;right=R
  }
 }
 function pavilion(X,V,k){
  rect(X,V,14,10,H+.134,0xe9d8b1,paving,3,3)
  hipped(X,V,12,9,H+4.15,2.35,0x47605a)
  for(let q of [-1,1]){
   box(X+q*4,H,V,1.5,.91,5,0x885139,cedar)
   for(let s of [-1,1]){
    box(X+q*5,H,V+3*s,.36,4.22,.36,cream)
    box(X+q*5,H,V+3*s,.69,1,.69,0xcdb9a6,stone)
   }
  }
  sign(X,H+3.16,V+4.45,8,.77,36)
 }
 function links(){
  const X=U+5184,V=Z-2821
  const path=Transit.cartWay.map(([a,b])=>[U+a,Z+b])
  rect(U+5331,Z-2880,1044,620,H+.052,0x83a653,lawn,122,82)
  // Public drive and parking stay on hardscape even when the club mesh
  // is in the far view. Keep general GPS traffic out of the cart loop.
  rect(U+5120,Z-2690,16,260,H+.09,0xc3c4c2,road|asphalt,2,28)
  for(let s of [-1,1])rect(U+5120+s*7.44,Z-2692,.16,249,H+.106,cream)
  rect(X-14,V,128,125,H+.095,0xe9d9bd,paving|256,24,22)
  rect(X-39,V,39,108,H+.11,0xb7b6b6,road|asphalt,5,14)
  disc(X-51,V,23,24,H+.116,0xc0b8ad,road|asphalt)
  ribbon(path,6.39,H+.121,0xa88f78,paving|256)
  ribbon(path,5.79,H+.138,0xf5e8ca,paving|256)
  // Reserve a near green's windbreak before the first distant hole spends
  // the tree budget. Never allocate the extra instances on an overflight.
  if(!Dispatch.plane&&near(U+5330,Z-2880,604)){
   let grove=[]
   for(const [X,V,a,l,width] of Transit.fairways){
    for(let i=0;i<6;i++){
     const k=i%2?-1:1,r=k*(width*.637+6.9+sin(X+i)*4.24),t=(i%3-1)*l*.295
     const u=X+cos(a)*r+sin(a)*t,v=V-sin(a)*r+cos(a)*t
     const d=hypot(U+u-x,Z+v-z)
     if(d<(low?79:135)&&!Transit.onCourse(u,v))grove.push([d,U+u,Z+v,8.5+2.48*cos(X+i)])
    }
   }
   const prior=margin
   margin=min(1687000,E.size()+(low?4130:8650))
   grove.sort((a,b)=>a[0]-b[0])
   for(const [,u,v,h] of grove)treeAt(u,v,h)
   margin=max(prior,E.size())
  }
  for(let j=0;j<Transit.fairways.length;j++){
   const [x0,z0,a,length,width,bend,pond,sand]=Transit.fairways[j]
   const u=U+x0,v=Z+z0,nearby=near(u,v,330),first=E.size()
   const fair=t=>[sin(PI*t)*bend,(t-.5)*length]
   const N=nearby?12:6
   for(let n=0;n<N;n++){
    const t=n/N,r=(n+1)/N,A=fair(t),B=fair(r)
    const span=t=>width*(.26+.17*sin(t*PI)+.067*sin(t*PI*3+j))
    quad([A[0]-span(t),H+.073,A[1]],[A[0]+span(t),H+.073,A[1]],[B[0]+span(r),H+.073,B[1]],[B[0]-span(r),H+.073,B[1]],n%2?0xabc978:0x92b765,fieldTex,width*.1,length/(N*8))
   }
   const green=length*.426
   disc(0,green,23,15,H+.086,0x76a44e,fieldTex,nearby?26:10)
   disc(-2,green,19.2,12.2,H+.092,0xb5d986,fieldTex,nearby?24:10)
   disc(0,-length*.458,10,7,H+.084,0x9cc474,fieldTex,10)
   disc(sand*20,green-12,10,6,H+.098,0xf3d79c,beachSand,nearby?24:14)
   disc(sand*25,green-7,6,5,H+.101,0xffe3a7,beachSand,nearby?18:10)
   if(pond){
    disc(pond*36,-7,17.75,24.42,H+.084,0x5f8045,lawn,14)
    disc(pond*36,-7,16,23,H+.093,0x3e95b7,lagoon,18)
    disc(pond*36,-5,14.5,19,H+.096,0x43859e,lagoon,16)
   }
   if(nearby){
    oval(-sand*32,H-.5,green-24,11.8,2.08+j%3*.29,19,0x80a15a,12,5,fieldTex)
    const tee=-length*.458
    box(-6.31,H+.078,tee,.124,1.32,.135,0x674a34,cedar)
    box(-6.31,H+.697,tee,1.08,1.06,.13,0xd3b585)
    Peninsula.holePlate(j+1,-6.31,H+.733,tee-.077)
    if(!low&&near(u,v,152)){
     for(let k=0;k<5;k++){
      let t=k*1.43+j
      gardenCrown(-sand*(28+2.2*cos(t)),H+.098,green-9+sin(t)*3.6,1.11,t,true)
      if(pond)gardenCrown(pond*(31+sin(t)*4.7),H+.098,-31+cos(t)*.92,.93,t,true)
     }
     for(let k=0;k<3;k++)box(-10.6,H+.52,tee+k*.19,2.47,.075,.17,0x9e744c,cedar)
     for(let k of [-1,1])box(-10.6+k*.9,H+.08,tee+.19,.127,.45,.54,navy)
    }
    for(let t of [-1,1]){
     if(near(u,v,136)){
      oval(4*t,H+.183,-length*.45,.18,.147,.18,t===1?W:0xd68245,6,3)
      oval(3.4*t,H+.171,-length*.46,.14,.127,.14,0xfdfcdf,6,3)
     }
    }
   }
   disc(0,green,.16,.16,H+.108,0x232b22,0,9)
   box(0,H+.09,green,.064,2.91,.064,cream)
   const flag=(t,s)=>[t*1.01,H+2.91-.163*t-s*(.674-.38*t),green+.17*sin(5.9*t+j)]
   for(let i=0;i<4;i++)quad(flag(i/4,0),flag((i+1)/4,0),flag((i+1)/4,1),flag(i/4,1),j%3===2?0xffcb37:0xe64d36)
   E.pose(first,u,0,v,sin(a),cos(a))
   if(nearby){
    for(let k of [-1,1])treeAt(u+k*55,v+23*k,8+j%5,j%5===0)
    treeAt(u+55,v-32,10+j%4)
   }
  }
  structure(X,V,39,60,8.22,0xeadfc2,stone,8,3)
  hipped(X,V,41,62,H+8.2,4.9,0x485755)
  for(let q of [-1,1]){
   structure(X+1,V+q*31,44,16,9.18,0xe4c093,stone,9,4)
   hipped(X+1,V+q*31,46,18,H+9.13,4.9,0x425154)
   if(!near(X,V,340))continue
   for(let t of [-1,1]){
    const X0=X+1+t*22.05
    for(let j=-1;j<=1;j++)for(let i=0;i<2;i++){
     side(X0,H+i*4+.67,V+31*q+4.6*j,3.35,3.06,W,glass[5]|suite|across,1/6,1/6)
     side(X0+.047*t,H+i*4+.67,V+31*q+4.6*j,.16,3.06,cream)
    }
   }
  }
  sign(X-31.44,H+5.17,V,17.24,1.83,36,true)
  box(X-25,H+6.5,V,12.66,.69,23,cream)
  hipped(X-25,V,13,24,H+7.13,3.54,0x495855)
  if(near(X,V,340)){
   for(let j=-5;j<=5;j++){
    const v=V+j*4.11
    for(let k=0;k<2;k++){
     side(X-19.57,H+.39+k*3.9,v,3.66,3.39,W,glass[(j+6)%6]|suite|across,1/6,1/6)
     side(X-19.61,H+.39+k*3.9,v,.13,3.53,navy)
    }
    if(abs(j)>1){
     rod([X-28,H,v],[X-28,H+6.67,v],.31,.238,cream,10)
     box(X-28,H,v,.7,.83,.73,0xb8aa96,stone)
    }
    if(abs(j)<=4){
     for(let r of [-1,1])rect(X+3.51*j,V+52*r,.143,6.9,H+.12,W)
     if(j%2===0)carAt(X+3.51*j+1.73,V+52.5,PI,j+6)
    }
   }
   for(let r of [-1,1]){
    box(X-43,H,V+35*r,5,1,19,W,hedging,5,1)
    for(let j=0;j<5;j++)treeAt(X-73,V+22*j+65*r,8+j%3)
    for(let j=0;j<3;j++)treeAt(X-13+12*j,V+r*43,11,true)
   }
  }
  for(let j of [5,9,15,20]){
   const [u,v]=path[j]
   pavilion(u+(j===9?15:0),v+(j===9?0:j===15?10:-10),j)
  }
 }
 // North bank seen from Washington Street. These distant buildings are
 // scenery across the shipping channel, outside the street network.
 function northBank(){
  if(!Dispatch.plane&&!near(U+2950,Z+3200,low?907:2100))return
  if(E.size()>1692500)return
  const F=Z+3550
  for(let n=-5;n<=6;n++){
   let u=U+2910+n*184,v=F+cos(n*.8)*43
   box(u,-7,v+218,185,10,480,0x8f827b,paving,28,7)
   box(u,3,v+212,185,.7,470,0xb8ac95)
   for(let r=0;r<2;r++)for(let b=0;b<3;b++){
    let k=110+13*n+r*7+b*3,m=abs(k)%7
    let a=u+(b-1)*59+(r?13:0),q=v+24+r*87+sin(k*2)*17
    if(r&&(b===1||k%5===1))continue
    let h=(r?67:23)+(1+sin(k*3.61))*(r?44:18)+cos(n)*12
    if(!r&&b===2&&n%3===1)h+=62
    let c=[0x8c969d,0xb2a699,0x80909c,0x8195a8][k%4],w=32+(m%4)*3
    box(a,3.5,q,w,h,51,c,r?glass[m]:facades[k%4],4,h/13)
    box(a,h+3.51,q,w+1,1.7,52,0xcaaf99)
    box(a,h+5.2,q,w*.6,4+m*1.4,29,0x85939a,glass[m],3,1)
    if(m===4&&h>65){
     box(a,h+14.7,q,10,11,12,0x85888d)
     rod([a,h+24,q],[a,h+57,q],1.9,.27,0xaeb0af)
     box(a,h+57,q,.88,1.03,.88,0xeb272a,solid)
    }
   }
   // A finger pier with mooring posts and a compact ferry shed.
   box(u,-6,v-76,32,3.9,121,0x7f7266)
   for(let s of [-1,1]){
    for(let j=0;j<7;j++)box(u+s*15,-6,v-26-j*18,1.25,6.4,1.44,0x352e2b)
    box(u+s*14,-2.1,v-34,2,5.8,20,0xb8aa96)
   }
   box(u,3.6,v-34,32,1,23,0x607887)
  }
  // Three cantilevered overlooks and their piles below the promenade.
  for(let t=0;t<3;t++){
   const u=U+2560+320*t,v=Z+3260
   if(!near(u,v,690))continue
   rect(u,v-25,7,31,H+.053,0xbab0a5,paving,1.5,6)
   for(let s of [-1,1]){
    rect(u+4.55*s,v-25,2.05,31,H+.055,0xbb8f7d,paving,1,7)
    for(let j=0;j<3;j++){
     const X=u+s*5.85,q=v-16-j*11
     box(X,H,q,1.58,.54,2.07,0x706158,paving)
     box(X,H+.54,q,1.5,.8,1.96,0x75923d,hedging)
    }
   }
   box(u,H-1.6,v+44,16,1.63,88,0xbd9e7b,cedar,3,14)
   box(u,H-2.1,v+95,43,2.15,26,0x977652,cedar,8,4)
   for(let side of [-1,1]){
    box(u+side*7.8,H+1,v+41,.16,.13,82,navy)
    for(let i=0;i<11;i++)box(u+side*7.8,H,v+i*8,.13,1,.16,navy)
    for(let i=0;i<5;i++){
     const a=u+side*(i===4?17:6),b=v+15+21*i
     rod([a,-7,b],[a,H-1,b],1.25,1.16,0x6c6b66,7)
     box(a,H-3,b,4,1.49,3,0x897765)
    }
    box(u+side*13,H,v+89,.6,7.8,.63,cream)
   }
   box(u,H+7.6,v+89,32,.6,11,0xb9aa92)
   sign(u,H+4.85,v+88.61,18,2.3,40)
   for(let j=-5;j<=5;j++)box(u+j*3,H+7.98,v+89,.21,.23,12,navy)
  }
 }
 // Geometry follows the actual perimeter, leaving the roads and the airfield
 // connection open. Use an along-shore coordinate and an inland offset.
 function waterfront(){
  const over=!!Dispatch.plane
  const dark=0x29383a
  const edge=(across,dir,outer,a,b)=>{
   const cross=across?z-Z:x-U,here=across?x-U:z-Z
   if(!over&&(abs(outer-cross)>850||here<a-850||here>b+850))return
   const point=(t,d)=>across?[U+t,Z+outer-dir*d]:[U+outer-dir*d,Z+t]
   const block=(t,d,len,w,y,h,c,m=0)=>{
    const [A,B]=point(t,d)
    box(A,H+y,B,across?len:w,h,across?w:len,c,m,across?len/5:w/5,across?w/5:len/5)
   }
   let mid=(a+b)*.5,len=b-a
   // Terraced breakwater, retaining wall and pedestrian esplanade.
   block(mid,0,len,3,-43,42.96,0x807871,paving)
   block(mid,-3,len,6,-43,35,0x77716b,paving)
   block(mid,-10,len,11,-43,24,0x695f57,paving)
   block(mid,-21,len,15,-43,11,0x565759,paving)
   block(mid,6,len,11,-.14,.2,0xd9c6ad,paving)
   block(mid,1,len,1.1,0,.59,0x9b8980,paving)
   block(mid,1,len,1.26,.59,.1,0xeddcc7)
   block(mid,1,len,.085,1.12,.078,dark)
   if(abs(outer-cross)>680||here<a-680||here>b+680)return
   margin=min(1700000,E.size()+(low?12500:21800))
   // Interleave nearby details before distant ones at low settings.
   const center=round(here/32)
   for(let j=0;j<35&&E.size()<margin-450;j++){
    let k=center+(j%2?1:-1)*ceil(j/2),t=k*32
    if(t<a+15||t>b-15)continue
    const [A,B]=point(t,22)
    const close=near(A,B,157)
    let palm=across&&t>4740
    if(close||near(A,B,265)){
     treeAt(...point(t-7,15.4),palm?12:9+sin(k)*2,palm)
     treeAt(...point(t+10,29+cos(k)*5),10+cos(k*8)*3)
     if(close&&k%2)treeAt(...point(t-2,38),5.4)
    }
    if(abs(k)%5===1){
     // Open-sided waterfront shelters with masonry piers and a slatted roof.
     block(t,18,13.2,11.4,-.21,.36,0xc9baac,paving)
     for(let l of [-5,5])for(let q of [14,22]){
      block(t+l,q,.53,.53,.15,3.52,brick)
      hit(...point(t+l,q),.53,.53)
     }
     block(t,18,12,10,3.53,.19,dark)
     block(t,18,12.5,10.4,3.72,.105,0xad704b)
     if(close)for(let l=-5;l<=5;l++)block(t+l,18,.118,10.74,3.84,.14,0x503d2b)
    }
    if(!close)continue
    for(let h=-15;h<16;h+=2)block(t+h,1,.072,.072,.675,.48,dark)
    for(let d of [1.73,10.9])block(t,d,32,.22,.062,.016,0x896752)
    const [L,R]=point(t-12,10.4)
    rod([L,H,R],[L,H+4.4,R],.109,.062,dark,7)
    rod([L,H+4.4,R],[L,H+4.65,R],.32,.18,0xffdc98,8,solid)
    rod([L,H+4.65,R],[L,H+4.77,R],.36,.058,dark,8)
    for(let l of [-.82,.82])block(t+l,9.1,.073,.57,.08,.49,dark)
    for(let h=0;h<4;h++)block(t,8.9+h*.141,2.24,.128,.51,.075,0x945833)
    for(let h=0;h<3;h++)block(t,9.42,2.24,.09,.61+h*.136,.118,0x985934)
    block(t-7,15.4,6.6,3.66,.01,.32,0x7a715f,paving)
    block(t-7,15.4,6.27,3.32,.33,.35,0x536d3b,lawn)
   }
  }
  edge(true,1,3260,2320,6150)
  edge(true,-1,-3260,2320,6150)
  edge(false,-1,2320,-3260,-2100)
  edge(false,-1,2320,2205,3260)
 }
 // The west side of Washington Street used to be a bare strip from the
 // edge of the taxiways to the shops. Keep the approach lights and all
 // runway extensions clear. Larger trees stop before the threshold zones.
 function greenway(){
  if(abs(x-U-2375)>790)return
  const u=U+2375,center=clamp(round((z-Z-80)/160),-20,19)
  for(let k=max(-20,center-4);k<=min(19,center+4);k++){
   const v=Z+80+k*160
   const approach=Aviation.runways.some(([lane])=>abs(v-Z-lane)<151)
   // The airport access boulevard crosses only this block, at local +116.
   const end=k===0?Z+103:v+71,beg=v-71,mid=(end+beg)*.5
   rect(u+13.84,mid,5.41,end-beg,H+.122,0xd8c9b1,paving|256,.83,(end-beg)/7)
   rect(u+8.51,mid,4.86,end-beg,H+.098,0x8caa65,lawn,1,(end-beg)/6)
   box(u+16.46,H+.08,mid,.27,.117,end-beg,0xb5ac9d)
   if(k===0){
    rect(u+13.84,Z+138,5.41,21,H+.114,0xd8c9b1,paving|256,1,3)
    box(u,H+.1,Z+138,18,.88,3,W,hedging,4,1)
   }
   if(!near(u,v,486))continue
   const plaza=!approach&&k%3===1
   if(plaza){
    rect(u-3,v,27.56,72.93,H+.115,0xcbbeb0,paving|256,5,15)
    rect(u+7,v,14,5.21,H+.123,0xcbbeb0,paving|256,4,1)
    for(let s of [-1,1]){
     const b=v+s*16.3
     box(u-6,H,b,13,4.6,18.3,0xc8ac87,cedar,3,5)
     box(u-6,H+4.41,b,14.21,.32,19.56,navy)
     box(u-6,H+4.78,b,14.31,.18,19.65,cream)
     hit(u-6,b,13,18.3)
     side(u+.56,H+.39,b,16.95,3.19,0xeadbc4,counterMaps[abs(k+s)%3],2,1)
     box(u+2.17,H+3.53,b,3.92,.19,17.28,inks[abs(k+s)%13])
     sign(u+4.16,H+3.54,b,10.8,.68,(k+s+26)%26,true)
     if(near(u,b,158))for(let j=-3;j<=3;j++){
      box(u+.62,H+.15,b+j*2.68,.27,3.44,.16,navy)
      if(j%2)box(u+3.87,H,b+j*2.68,.16,3.61,.16,navy)
      box(u+2.71,H+3.39,b+j*2.68,1.21,.12,.18,0xffdc8c,solid)
     }
    }
   }else{
    rect(u-6,mid,3.7,end-beg,H+.089,0xcab79d,paving|256,.56,(end-beg)/5)
    rect(u+2,mid,18,3.73,H+.106,0xdac69a,paving|256,4,.86)
   }
   for(let r=beg+10;r<end-5;r+=21.27){
    if(abs(r-mid)<6)continue
    const y=approach?.45:.89
    box(u+8.51,H+.09,r,3.88,y,13.56,0x6c8a45,hedging,4,.65)
    if(!near(u,r,186))continue
    if(!approach){
     treeAt(u+8.51,r,7.81+.82*cos(r))
     if(!plaza&&floor(r)%2)treeAt(u-11.3,r-3.18,9.11+sin(k))
    }
    box(u+8.51,H+.03,r,4.33,.32,13.96,0xb8b0a6,stone,4,.3)
    box(u+11.16,H+.25,r,1.04,.31,4.36,0x976b45,cedar,2,.4)
    if(!approach&&floor(r/21)%2)portal.post(u+15.07,r+6.57,H,false,-1)
   }
  }
 }
 function island(){
  rect(U+4235,Z,3830,6520,H-.02,0x7b9864,lawn,383,650)
  const flying=!!Dispatch.plane,aerial=flying&&Dispatch.plane.alt>160
  const radius=aerial?417:low?438:ultra?781:620
  const done=typeof Aurelia==='undefined'?new Uint8Array(920):Aurelia.reserved.slice()
  if(typeof Aurelia!=='undefined'){
   Aurelia.build(Dispatch.plane,hit,(...a)=>{margin=min(1693000,E.size()+3100);treeAt(...a)})
  }
  margin=min(1682000,max(margin,E.size()+(aerial?12000:low?42500:74000)))
  for(let j=0;j<=23;j++)roadLine(U+2400+j*160,Z+(j>15?320:0),17,j>15?5776:6416)
  for(let j=-20;j<=20;j++){
   const short=j< -16&&j> -20
   const left=j>=-13&&j<=13?2300:2392,right=short?4800:6088
   roadLine(U+(left+right)*.5,Z+j*160,right-left,17)
  }
  for(const [u,v,a,b] of Transit.parkRoads)roadLine(U+(u+a)/2,Z+(v+b)/2,17,abs(v-b))
  if(!aerial){
   crossStreets(round((x-U)/160),round((z-Z)/160))
   greenway()
   shelter(U+2400,Z+190,1)
   shelter(U+2880,Z+270,1)
   shelter(U+5920,Z-2830,-1)
  }
  // Give the driver's block priority before any distant detail.
  const cells=[],cx=(x-U-2480)/160,cz=(z-Z-80)/160,r=radius/160
  for(let u=max(0,ceil(cx-r));u<=min(22,cx+r);u++)for(let v=max(-20,ceil(cz-r));v<=min(19,cz+r);v++){
   if(u>=15&&v<=-16||done[u*40+v+20])continue
   const d=hypot(cx-u,cz-v)*160
   if(d<=radius)cells.push({u,v,d})
  }
  cells.sort((a,b)=>a.d-b.d)
  for(const {u,v,d} of cells){
   const a=U+2480+u*160,b=Z+80+160*v,k=u*43+v+20
   if(E.size()>margin&&d>204)break
   done[u*40+v+20]=1
   streetscape(a,b,k,u<7,u>=16)
   if(u<7)buildingRow(a,b,k,d)
   else{
    if(u<16)for(const s of [-1,1])infillLot(a,b,k,d,s)
    for(let j=0;j<4;j++){
     let s=j%2===0?-1:1,V=b+(j<2?-40:40)
     residence(a+36*s,V,(k*7+j)%15,s,u>=16,d)
    }
   }
   if(d<140)for(let s of [-1,1]){
    box(a+s*70,H,b-70,.18,8,.18,navy)
    box(a+s*70,H+8,b-70,.31,.26,3,cream,solid)

   }
  }
  if(near(U+5330,Z-2820,1300))links()
  if(near(U+5910,Z-2800,1370))resort()
  waterfront()
  northBank()
  horizon.emit(done,flying?17600:low?859:superUltra?4450:ultra?3240:2080,1719000)
 }
 // One mast at each corner. Use the same light phases and lamp material
 // as Pacifica so the visible signal and the drivers agree at all times.
 function crossroads(I,J){
  const a=U+160*I,b=Z+160*J
  if(!near(a,b,202)||I>=30&&J<=-16)return
  const close=near(a,b,113)
  for(let axis=0;axis<2;axis++)for(let dir of [-1,1]){
   const first=E.size(),t=dir*(1-axis)
   const p=9.58,m=0x393d40
   box(p,H,10,.18,6.18,.18,m)
   box(6.16,H+6.12,10,7,.16,.16,m)
   box(3.24,H+4.77,10,.66,1.48,.39,0xdda13b)
   front(3.24,H+4.8,9.79,.58,1.39,0x202025)
   if(close){
    line([p,H+5.2,10],[6.9,H+6.14,10],.06,m)
    box(p,H+1.97,10,.44,.63,.5,0x1f2930)
    front(p,H+2.1,9.735,.23,.23,cream,solid)
    for(let j=0;j<6;j++)rect(2.15+j,-10.25,.62,2.45,H+.102,0xeee9d7)
    rect(4.09,-12.45,7.72,.36,H+.104,0xeee9d7)
   }
   for(let k=0;k<3;k++){
    let y=H+5.04+k*.451,mat=solid|262144|(k<<19)|(axis<<21)
    const pt=q=>[3.24+.162*sin(q),y+.162*cos(q),9.76]
    for(let j=0;j<8;j++)tri([3.24,y,9.76],pt(tau*j/8),pt(tau*(j+1)/8),[0x31ffae,0xffbb13,0xff2814][k],mat)
    if(close)rect(3.24,9.71,.39,.31,y+.18,m)
   }
   E.pose(first,a,0,b,axis*dir,t)
  }
 }
 function crossStreets(I,J){
  for(let i=max(15,I-1);i<=min(38,I+1);i++)for(let j=max(-20,J-1);j<=min(20,J+1);j++)crossroads(i,j)
 }
 // Analytic trajectories keyed by absolute street and signal cycle.
 // Keeping position independent of tile residency avoids jumps at seams.
 function trafficFlow(){
  const I=round((x-U)/160),J=round((z-Z)/160)
  const nearby=[]
  if(traffic)for(let axis=0;axis<2;axis++){
   const cycle=(clock+12*axis)/24,n=floor(cycle),t=(cycle-n)*24
   const v=160/11
   const progress=t<3?v*t*t/6:t<11?v*(t-1.5):t<14?160-v*(14-t)**2/6:160
   const travel=n*160+progress,braking=t>=11
   for(let dir of [-1,1])for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++){
    const road=(axis?J:I)+j,block=(axis?I:J)+i,p=block*160+dir*(progress-14)
    const u=axis?p:road*160+dir*3.22,w=axis?road*160-dir*3.22:p
    if(u<2390||u>6090||abs(w)>3208||u>4790&&w<-2390||!near(U+u,Z+w,low?154:188))continue
    let id=abs((block-dir*n)*19+road*37+dir*7+axis*61)
    if(u>3510&&id%3)continue
    const serial=10000+(block-dir*n)*37+road*139+dir*7+axis*61
    const velocity=v*clamp(min(t,14-t)/3,0,1)
    nearby.push([U+u,Z+w,axis?dir*PI/2:dir>0?0:PI,id%8,travel,braking,false,serial,velocity,
     'street:'+axis+','+road+','+dir+','+(block-dir*n)])
   }
  }
  const range=p=>(p[0]-x)**2+(p[1]-z)**2
  nearby.sort((a,b)=>range(a)-range(b))
  for(const car of nearby)carAt(...car)
  if(!walkers||!people.length||I<15||I>22)return
  const base=E.size(),maxPeople=base+(low?5500:18000)
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J;j++)for(let side of [-1,1]){
   if(i<15||i>22||j< -20||j>=20)continue
   const X=U+160*i+side*10.15
   if(abs(X-x)>78)continue
   for(let q=0;q<4;q++){
    const Z0=Z+160*j+52+56*(q%2)
    if(abs(Z0-z)>88||E.size()>maxPeople)continue
    let seed=abs(i*331+j*51+side*37+q*17),b=people[seed%people.length]
    let start=E.size()
    pedestrian({...b,cross:false,X:X+side*(q>1?.84:0),Z:Z0,h:false,s:side,outer:true,beach:true,pier:false,phase:(b.phase+seed)%112})
    E.pose(start,0,H+.189,0,0,1)
   }
  }
 }
 function kiosks(){
  for(let p of shops){
   if(!near(p.x,p.z,116))continue
   if(p.i){
    for(let j of [-1,1])rect(p.x,p.z+j*3.52,3,.14,H+.107,cream)
    const mast=p.x+3.72
    box(mast,H,p.z+3.72,.086,3.45,.084,navy)
    box(mast,H+2.28,p.z+3.72,.67,.95,.077,teal)
    box(mast,H+2.41,p.z+3.72,.68,.32,.086,cream)
    continue
   }
   let X=p.x+5.25,V=p.z,Y=.17,c=inks[p.n%13]
   box(X,Y,V,2.2,2.73,6,0x324554)
   box(X,Y+2.8,V,3.6,.53,7,c)
   box(X-1.1,Y+1,V,.53,.14,5.72,cream)
   for(let j of [-1,1])box(X-1.24,Y,V+2.93*j,.17,2.8,.17,c)
   for(let j=0;j<7;j++)box(X-1.15,Y+1.15,V-2.2+.71*j,.3,.46,.53,j%2?cream:c)
   sign(X-1.87,Y+2.76,V,6.89,.62,p.n,true)
   sign(X,Y+2.74,V-3.53,3.6,.62,p.n)
   for(let j of [-1,1])rect(p.x,V+j*4,3,.1,Y+.1,W)
  }
  for(const p of dealers){
   if(!near(p.x,p.z,98))continue
   const Y=height(p.x,p.z)+.12
   let u=p.x+12
   box(u,Y,p.z,.16,5,.16,navy)
   box(u,Y+3.9,p.z,.4,1.48,6,teal)
   sign(u-.22,Y+4,p.z,5.9,1.2,44,true)
   rect(p.x,p.z,3.5,7,Y,0x567681,paving,2,4)
  }
  for(let p of Transit.stations){
   if(!near(p.x,p.z,140)||Transit.parking.includes(p))continue
   let Y=p.i||p.x>1700?H:.17
   box(p.x+8,Y,p.z,1,4,1,navy);box(p.x+8,Y+4,p.z,5,.53,9,teal)
   sign(p.x+5.4,Y+3.6,p.z,8,1,35,true)
   for(let j of [-1,1])box(p.x+7,Y,p.z+j*2,.81,1.94,1.1,0xeac151)
  }
 }
 function zone(p,c){
  if(!p||!near(p.x,p.z,140))return
  let Y=height(p.x,p.z)+.23
  for(let j=0;j<32;j++){
   let a=tau*j/32,b=a+.15
   quad(...[[a,6],[b,6],[b,6.22],[a,6.22]].map(([t,r])=>[p.x+r*sin(t),Y,p.z+r*cos(t)]),c,solid)
  }
  let h=3.7+.34*sin(clock*3)
  for(let s of [-1,1])rod([p.x+s,Y+h,p.z],[p.x,Y+h-1,p.z],.14,.14,c,6,solid)
 }


 function airframe(s,ai=false){
  if(ai)aircraft.push(s)
  const m=Aviation.types[s.id],L=m.length,S=m.span,R=L*(s.id===0?.087:.062)
  const a=sin(s.yaw),b=cos(s.yaw),base=s.y+2.1*R
  AirModels.draw(s,ai)
  if(s.alt<32&&(s.alt<1||!ai||near(s.x,s.z,1600))){
   let first=E.size()
   const c=0x262935
   disc(0,0,R*.94,L*.48,H+.137,c,0,24)
   for(let j of [-1,1]){
    const tip=s.id<3?-.034:-.175
    quad([0,H+.14,L*.154],[S*.487*j,H+.14,(tip+.051)*L],[S*.488*j,H+.14,(tip-.027)*L],[0,H+.14,-.096*L],c)
    if(s.id>=4){
     disc(S*.159*j,L*.101,L*.028,L*.053,H+.143,c,0,12)
     if(s.id===6)disc(S*.327*j,0,L*.023,L*.046,H+.143,c,0,12)
    }
    disc(S*.08*j,-L*.402,S*.094,L*.042,H+.145,c,0,10)
   }
   const [sx,sz]=projectedSun()
   E.pose(first,s.x+sx*(base-H),0,s.z+sz*(base-H),a,b)
   if(s.alt<.25&&s.gear&&s.id>=4){
    first=E.size()
    const wr=clamp(L*.011,.28,.65)
    disc(0,s.id===5?25.5:.349*L,wr,wr*.86,H+.151,0x171822,0,12)
    for(let t of [-1,1])disc((s.id===5?4.78:.084*S)*t,-.043*L,wr*1.11,wr*(L>50?2.28:1),H+.151,0x171822,0,14)
    E.pose(first,s.x,0,s.z,a,b)
   }
  }
 }
 function passenger(u,v,y=0){
  oval(u,1.14+y,v,.103,.137,.115,0xb87a50,8,5)
  oval(u,1.22+y,v,.112,.075,.122,0x332522,8,3)
  oval(u,.91+y,v,.21,.22,.127,0x316481,9,4)
 }
 const cabEye=k=>[1.72,2.61,2.08,1.34][k-16]
 function rig(k,angle,doors,occupied,trailer,base){
  const cart=k===19,bus=k===18,truck=k===17,d=cart?2.45:bus?10.6:truck?5.9:5.6,w=cart?1.31:2.44,h=cart?1.84:bus?3.2:truck?3.73:2.61
  const body=bus?0xf4ba45:cart?0xeff2dd:paint
  function cabin(){
   const eye=cabEye(k),u=-.39,depth=cart?.87:1.1,slate=0x202733,tan=0x505767
   const y=eye-.34
   box(0,y-.62,depth+.09,w,.66,.39,slate)
   box(0,y-.011,depth+.11,w+.05,.045,.48,0x3c4147)
   box(0,y-.072,depth-.118,w,.036,.042,bus?gold:0x828b90)
   box(u,y-.222,depth-.177,.612,.35,.14,0x101820)
   box(u,y+.117,depth-.169,.65,.026,.19,tan)
   panel(u,y-.148,depth-.258,.535,.232,.003,.432)
   if(!cart){
    box(.3,y-.228,depth-.175,.514,.392,.13,0x0d1620)
    panel(.3,y-.189,depth-.253,.46,.288,.447,.989)
    for(let n=0;n<7;n++)box(.095+n*.066,y-.224,depth-.255,.045,.018,.018,n===4?0xff4e30:0xc5cbcb,solid)
    for(let j=-1;j<=1;j++)for(let h=0;h<5;h++)box(.883*j,y-.15+.029*h,depth-.139,.15,.014,.08,tan)
   }
   for(let s of [-1,1]){
    const x=(w*.5-.08)*s
    box(x,eye-1,.01,.092,1,1.98,slate)
    rod([x,eye-.34,depth],[x-.085*s,eye+.69,.76],.053,.046,tan,9)
    rod([x,y+.03,depth],[x+s*.29,y+.42,.69],.021,.023,slate,6)
    box(x+.26*s,y+.31,.69,.197,.31,.081,navy)
    box(x+.26*s,y+.32,.64,.183,.28,.01,0x788f99)
    if(!cart)rod([s*.5,y+.09,depth+.13],[s*.79,y+.1,depth+.13],.013,.013,slate,6)
   }
   const a=-steering*2.5
   function wheel(t,r=.212){return [u+sin(t+a)*r,eye-.409+cos(t+a)*r*.89,.658+cos(t+a)*r*.46]}
   const n=32
   for(let j=0;j<n;j++)rod(wheel(tau*j/n),wheel(tau*(j+1)/n),.021,.021,j===0||j===31?0x96968a:0x111318,8)
   for(let j=0;j<3;j++){
    let a=[PI*.5,PI,PI*1.5][j]
    rod(wheel(a,.045),wheel(a,.206),.033,.023,0x30343e,8)
    rod(wheel(a,.08),wheel(a,.148),.034,.026,0x8f98a0,8)
   }
   rod([u,eye-.489,.79],[u,eye-.406,.602],.086,.073,slate,16)
   rod([u,eye-.407,.603],[u,eye-.405,.598],.035,.032,bus?gold:0x95a5ad,16)
  }
  function trim(){
   if(cart)return
   const rear=-d*.5-.055,frontZ=d*.5+.041
   box(0,.33,rear,w,.18,.1,navy)
   box(0,.43,rear-.068,.66,.214,.044,cream)
   for(let i=-3;i<=3;i++)box(.065*i,.47,rear-.096,.026,.098,.012,navy)
   for(let j=0;j<5;j++)box(0,.62+.093*j,frontZ,w*.61,.048,.056,0x2b3641)
   for(let j of [-1,1]){
    for(let q of [-1,1]){
     let f=q<0?rear:frontZ
     box(j*.94,.64,f,.404,.234,.08,navy)
     for(let k=0;k<3;k++)box(j*(.81+k*.124),.69,f+.05*q,.111,.106,.055,q===1?0xf9f8e5:k===2?0xff9210:brakePressure>.06?0xff5e54:0xdf192b,solid)
    }
    box(j*1.24,h-.93,d*.5-.31,.33,.062,.09,navy)
    box(j*1.45,h-1.16,d*.5-.34,.17,.43,.14,0x171b22)
    box(j*1.45,h-1.128,d*.5-.42,.125,.35,.025,0x6d8494)
    box(j*.96,h-.18,rear,.215,.071,.054,0xff412d,solid)
    box(j*w*.5,.93,0,.024,.14,d,truck?navy:cream)
    if(!bus&&!truck){
     box(j*.53,1.34,rear,.89,.69,.045,0x344955)
     box(j*.19,1.06,rear,.25,.082,.073,navy)
     box(j*1.21,1.14,-.36,.035,1.25,.04,metal)
    }
    if(truck){
     rod([j*1.09,.77,.29],[j*1.09,h+.27,.29],.096,.096,0x94a0a5,10)
     rod([j*.993,.71,-1.15],[j*.993,.71,.31],.288,.288,0x858989,12)
    }
   }
   if(!bus&&!truck)box(0,.87,rear,.038,h-.98,.05,navy)
   if(bus){
    box(0,h+.032,.7,1.8,.16,4,0xbdc4c4)
   }
  }
  function wheelset(v,r=.48){
   for(let j of [-1,1]){
    let a=j*(w/2-.12)
    for(let [y,b,c] of [[.13,r,0x161a21],[.17,r*.65,0xb8c2cc],[.19,r*.3,0x323842]])rod([a,r,v],[a+j*y,r,v],b,b,c,14)
   }
  }
  function coach(){
   box(0,.41,0,w,.46,d,body);box(0,.28,0,w*.94,.16,d,metal)
   box(0,.83,truck?1.68:0,w,cart?.14:.47,truck?2.44:d,body)
   box(0,h-.13,truck?1.68:0,w,.18,truck?2.44:d,cart?cream:body)
   if(!cart){
    if(bus)box(0,1.28,0,w*.99,1.81,d-.04,0x2c4355)
    else box(0,1.18,truck?1.5:-.78,w,h-1.26,truck?1.94:d-1.56,body)
    box(0,1.26,d/2-.67,w*.985,h-1.43,1.28,0x2c4355)
    sign(0,h-.57,-d*.5-.014,w*.88,.241,bus?41:29)
   }
   for(let j of [-1,1]){
    box(j*w*.45,.84,d*.46,.077,h-.88,.079,body)
    box(j*w*.45,.84,truck?.47:-d*.46,.077,h-.88,.079,body)
    box(j*w*.38,.65,-d*.5-.02,w*.16,.14,.05,brakePressure>.05?0xff6741:0xbc2317,solid)
    box(j*w*.38,.65,d*.5+.02,w*.16,.14,.05,W,solid)
    if(bus)for(let i=0;i<7;i++)box(j*w*.5,1.2,i*1.36-4,.06,1.95,.09,body)
   }
   if(bus){
    box(0,1.405,-d/2-.019,2.14,.549,.046,0x131f2b)
    box(0,1.49,-d/2-.043,1.85,.42,.03,0x516272)
    box(0,2.315,-d*.5-.021,2.31,.105,.052,body)
    box(0,1.216,-d*.5-.048,2.44,.17,.056,body)
    for(let n=0;n<6;n++)box(0,1.465+n*.074,-d*.5-.082,1.83,.025,.037,0x152434)
    for(let j of [-1,1]){
     box(j*1.133,.784,-d*.5-.061,.154,.94,.042,navy)
     for(let n=0;n<3;n++)box(j*1.135,.861+n*.195,-d*.5-.105,.123,.131,.038,n===2?gold:brakePressure>.02?0xff4428:0xbc1f16,solid)
    }
   }
   if(bus)box(w*.51+(doors?.56:0),.34,d*.32,.17,2.53,1.54,doors?gold:teal)
   if(cart){box(0,.77,0,1,.16,.72,0x443e31);box(0,.79,-.34,1,.51,.12,0x443e31)}
   wheelset(d*.31,cart?.25:.47);wheelset(-d*.31,cart?.25:.47)
   if(truck)wheelset(-d*.16)
   if(occupied)passenger(.41,0,cart?.05:.68)
  }
  let start=E.size()
  if(k>=16&&(cam===2||cam===3)){
   if(cam===2){cabin();E.pose(start,x+sin(angle)*(d/2-1.05),base,z+cos(angle)*(d/2-1.05),sin(angle),cos(angle))}
   return
  }
  if(cart&&typeof Peninsula!=="undefined"){
   Peninsula.cart(occupied)
   E.pose(start,x,base,z,sin(angle),cos(angle))
   return
  }
  if(k>=16){
   coach();trim()
   if(cart){
    box(0,.45,-.96,1.24,.44,.56,0x1b3140)
    box(0,.73,-.94,1.28,.06,.58,0xe2b367)
    box(0,.57,-1.246,.62,.17,.02,cream)
    sign(0,.595,-1.265,.53,.12,36)
    box(0,1.06,-.18,1.17,.26,.19,0x995e42)
    box(0,1.07,.82,1.24,.15,.42,navy)
    rod([-.31,1.03,.76],[-.31,1.22,.48],.031,.031,navy)
    for(let j of [-1,1]){
     box(.57*j,.29,0,.11,.086,1.18,navy)
     box(.69*j,1.41,.71,.19,.105,.11,navy)
     box(.49*j,.56,-1.255,.18,.15,.024,0xdc3724,solid)
    }
   }
   if(bus)for(let n=0;n<4;n++)passenger(-.5,-3+n*1.29,.61)
   if(k===19&&occupied)passenger(.34,-.08,-.073)
  }
  else if(occupied){
   const t=clamp(Dispatch.boarding/1.65,0,1)
   passenger(.4+1.47*t*t*(3-2*t),-.14,.31*t)
  }
  E.pose(start,x,base,z,sin(angle),cos(angle))
  if(truck&&trailer){
   start=E.size()
   box(0,1.22,0,2.55,2.85,12.5,0xdbd8ca)
   box(0,1,0,2.55,.23,12.5,navy)
   for(let j=-5;j<=5;j++)for(let q of [-1,1])box(q*1.28,1.25,j,.048,2.75,.084,0xb5b7b4)
   box(0,1.18,-6.287,.033,2.83,.044,navy)
   for(let j of [-1,1]){
    box(j*.49,1.46,-6.314,.042,2.49,.057,metal)
    box(j*.866,1.005,-6.29,.53,.13,.08,brakePressure>.05?0xff7352:0xcf2c22,solid)
    for(let n=-4;n<=4;n++)box(j*1.296,1.1,1.37*n,.046,.077,.97,n%2?cream:0xd5322b,solid)
   }
   sign(0,2.4,-6.38,2.3,.72,29)
   for(let i=0;i<3;i++)wheelset(-5.32+i*1.04)
   E.pose(start,x-sin(angle)*1.65-sin(trailer.a)*5.96,base,z-cos(angle)*1.65-cos(trailer.a)*5.96,sin(trailer.a),cos(trailer.a))
  }
 }
 // The static prefix of the stream survives E.rewind until another producer
 // writes there. Vehicles, live flights and prompts occupy only the suffix.
 let cache=null,epoch=0,localFirst=0
 const invalidate=()=>{cache=null;E.clearStream()}
 function scene(s,plane){
  AirModels.begin();aircraft.length=0
  if(endless){invalidate();incidents.clear();sites.length=trafficBoxes.length=0;return}
  const canReuse=E.size()===dynamicStart&&(!race||race.c?.park)&&(plane||x>1540&&extension(x,z))
  // Open roads east of town have no parked traffic and use analytic
  // ground collisions. Reuse the cached mesh until we approach the
  // 52 m object collider margin. Protect a full vehicle length at speed.
  const radius=plane?(plane.alt>140?225:50):x>U+6280?38:23
  const mask=(plane?4+16*plane.lane:0)|(low?1:ultra?2:0)|(plane?.alt>160?8:0)
  margin=min(1730000,dynamicStart+(low?40000:70000))
  if(canReuse&&cache&&cache.mask===mask&&cache.start===dynamicStart&&near(cache.x,cache.z,radius)){
   E.rewind(cache.end)
   trafficBoxes.length=cache.parked
  }else{
   invalidate();sites.length=trafficBoxes.length=0
   if(plane||extension(x,z))rect(x,z,60000,60000,-6,0x214f70,2048)
   if(near(1500,4080,940))portal.access()
   for(let i=0;i<2;i++)if(near(field(i),Z,plane?11000:low?2760:3260))airport(i)
   if(plane&&x>U-11000)horizon.warm()
   if(x>U-(plane?11000:3050))island()
   if(canReuse){
    cache={x,z,mask,epoch:++epoch,start:dynamicStart,end:E.size(),parked:trafficBoxes.length}
    const [sx,sz]=projectedSun()
    E.indexStream(dynamicStart,cache.end,x,z,sx,sz,+(!hardware&&!plane&&climate<2&&!rain))
   }
  }
  if(typeof Aurelia!=='undefined'&&x>U+1700)Aurelia.motion(plane)
  if(!plane&&race?.c?.park)RacePark.objects(race)
  if(plane||x>1400)glideLights(plane)
  for(const [key,b] of incidents){
   if(!near(b.x+b.ox,b.z+b.oz,190)){incidents.delete(key);continue}
   if((traffic||b.park)&&near(b.x+b.ox,b.z+b.oz,low?156:190))roadBody(b)
  }
  for(let i=0;i<2;i++)if(near(field(i),Z,plane?3550:low?2760:3260)){margin=min(1720000,E.size()+(low?15000:23500));airside(i)}
  if(!plane&&!streetPending&&traffic&&!paused)closeTraffic()
  if(!plane&&x>U+2100&&x<U+6320){margin=min(1742000,E.size()+(low?23000:39000));trafficFlow()}
  if(!plane){
   kiosks()
   const job=s.job
   if(job)zone(Transit.locations[job.path[job.stage]],0x35ffc4)
   else for(const p of Transit.terminals)zone(p,gold)
   rig(s.car,yaw,Dispatch.doors,job&&[1,4,5,7].includes(job.kind)&&job.stage,Dispatch.trailer,height(x,z))
  }else{
   localFirst=E.size()
   if(plane.camera!==0&&plane.camera!==4)airframe({...plane,x:0,z:0})
  }
 }
 return {init,scene,get localFirst(){return localFirst},cabEye,invalidate,get cache(){return cache},barriers,trafficAhead,height,extension,surface,airframe,air,aircraft}
})()


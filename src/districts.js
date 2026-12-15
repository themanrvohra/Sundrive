// Shop shells are part of the buildings. Only glass, chairs, shoppers
// and tabletop details need a close pass. The street grid is in metres.
const shopsByBlock=new Map(),passages=new Set(),outlets=[],estates=[],yards=[]
const shopKey=(x,z)=>floor(x/168)+64*floor((z+588)/168)
const counterMaps=[shop,texture(9,(b,n)=>backbar(b,n,1)),texture(9,(b,n)=>backbar(b,n,2))]
function commercialBase(i){
 const trim=[0x26423d,0x472824,0x233343,0x533b28][i%4]
 box(0,-.23,0,34,.45,30,0x87786b,paving,5)
 rect(0,0,34,30,.235,0x9b8266,paving|solid,6,5)
 rect(0,0,34,30,4.58,0xb29474,solid)
 // Four metres of open floor in front of an inset core on every side.
 box(0,.23,0,25.5,4.37,21.5,W,counterMaps[i%3]|solid,3,1)
 for(let s of [-1,1]){
  front(0,3.03,15.04*s,34,1.51,trim)
  side(s*17.03,3.03,0,30,1.51,trim)
  front(0,.21,15.03*s,34,.28,0x342e2b)
  side(s*17.03,.21,0,30,.28,0x342e2b)
  for(let k=-4;k<=4;k++){
   side(s*17.04,.22,k*3.65,.145,3.38,0x292729)
   front(k*3.72,.23,s*15.043,.116,3.21,0x302e32)
  }
  front(0,2.98,15.055*s,34,.052,0xffda9b,solid)
  side(s*17.05,2.98,0,30,.052,0xffda9b,solid)
  for(let q of [-1,1]){
   box(s*12.68,.222,q*10.65,.32,4.41,.37,0x423327)
   box(s*9,1.05,q*12.76,8,.195,.95,0xbb8454,solid)
   box(s*14.62,.245,q*7.5,.95,.88,9,0x624739,solid)
  }
 }
}
function displayFurniture(style){
 pane([-14,.48,0],[14,.48,0],[14,3,0],[-14,3,0],[0,0,1])
 for(let s of [-1,1]){
  box(s*1.12,.245,.065,.083,2.79,.093,0x211d1e)
  rod([s*.16,1,.126],[s*.16,1.78,.126],.021,.021,0xc79954,7)
 }
 for(let i of [-3,-2,-1,1,2,3]){
  let X=i*3.56
  line([X,4.51,-1.68],[X,2.67,-1.68],.017,metal)
  rod([X,2.76,-1.68],[X,2.42,-1.68],.07,.345,style===1?0x3e5551:0x9a623a,9)
  rod([X,2.42,-1.68],[X,2.39,-1.68],.298,.26,0xffdfa1,9,solid)
  if(style===1){
   box(X,.235,-1.52,2.87,.86,.72,0x814c34,cedar|solid)
   for(let k=-4;k<=4;k++){
    let y=.115+.06*(k%3)
    oval(X+k*.273,1.084+y,-1.48,.13,y,.163,k%2?0xca8047:0xf1b96e,6,3,solid)
   }
  }else{
   box(X,1,-1.42,1.35,.09,.82,0xb98b62,solid)
   box(X,.23,-1.42,.12,.78,.12,metal)
   for(let s of [-1,1]){
    let u=X+s*.91
    box(u,.246,-1.4,.14,.48,.13,0x493022)
    box(u,.66,-1.4,.51,.094,.49,0x956142,solid)
    box(u+s*.23,.711,-1.4,.079,.57,.49,0x633d2b)
    rod([X+s*.38,1.09,-1.38],[X+s*.38,1.23,-1.38],.055,.08,0xf5eed8,7,solid)
   }
  }
 }
}
function registerShop(x,z,t,k,i){
 const id=shopKey(x,z)
 if(!shopsByBlock.has(id))shopsByBlock.set(id,[])
 shopsByBlock.get(id).push([x,z,t,k,i])
}
function nearbyShops(){
 const storeList=[]
 function visit(X,Z,t,k,i){
  if(abs(x-X)>105||abs(z-Z)>105)return
  for(let j=0;j<4;j++){
   let a=t+j*PI/2,A=sin(a),B=cos(a),u=X+A*k*(j%2?17:15),v=Z+B*k*(j%2?17:15)
   let l=(x-u)**2+(z-v)**2
   if(l>(low?38:superUltra?84:ultra?71:54)**2||(x-u)*A+(z-v)*B< -7)continue
   storeList.push({u,v,a,k,i,l,A,B})
  }
 }
 if(endless===1){
  for(let patch of horizon)if(patch&&abs(z-patch.base-216)<350)for(let [item,x,z,t,k] of patch.scenery)if(item.storeID!==undefined)visit(x,z,t,k,item.storeID)
 }else if(!endless){
  let h=shopKey(x,z)
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
   let block=shopsByBlock.get(h+j*64+k)
   if(block)for(let o of block)visit(...o)
  }
 }
 storeList.sort((a,b)=>a.l-b.l)
 for(let {u,v,a,k,i,l,A,B} of storeList.slice(0,low?5:ultra?18:10)){
  if(E.size()>1710000)break
  E.instance(...outlets[i%3],u,v,A*k,B*k)
  if(walkers&&l<34**2&&E.size()<1690000){
   let dx=(i%2?-1:1)*3.56+(i%3===1?0:.91),dz=i%3===1?-2.47:-1.4
   let r=a+(i%3===1?0:-PI/2)
   E.instance(...customers[i%3===1?4:i%4],u+k*(dx*B+dz*A),v+k*(dz*B-dx*A),sin(r)*k,cos(r)*k)
  }
 }
}
function serviceAlleys(){
 for(let axis=0;axis<2;axis++)orient(0,0,axis*PI/2,()=>{
  for(let s of [-1,1]){
   let u=22.5*s
   rect(u,0,6.65,154.5,.079+axis*.004,0xdde0e3,asphalt|road,.86,18)
   for(let sign of [-1,1]){
    for(let [p,d] of [[0,37],[-51,50.7],[51,50.7]]){
     rect(u+sign*3.29,p,.29,d,.092,0xd8cbb5,256)
     rect(u+sign*3,p,.13,d,.094,0xf8ce78,256)
    }
    rect(u,sign*70,6.31,.3,.102,0xebe7da,256)
    for(let i=-2;i<=2;i++)rect(u+i*1.166,sign*73,.57,1.91,.105,0xe6e0d1,256)
    for(let t of [12,34,54])rect(u,t*sign,.1,2.6,.094,0xf8e7c7,256)
   }
  }
 })
 // A landscaped court in the middle of the block.
 rect(0,0,32,31,.105,0xb69b7b,paving|256,8,8)
 for(let s of [-1,1]){
  box(s*11,.1,0,2.46,.58,23,0x928479)
  box(s*11,.68,0,2.31,.86,22.86,W,hedging,8)
  for(let t of [-1,1]){
   box(t*5,.11,s*9,4,.45,.72,0x7f573b,cedar)
   box(t*5,.55,s*9.31,4,.46,.12,0x9d6943,cedar)
  }
 }
}
function inAlley(x,z){
 if(!passages.has(shopKey(x,z)))return false
 return min(abs(abs(x-168*floor(x/168)-84)-22.5),abs(abs(z-168*floor((z+588)/168)+504)-22.5))<3.44
}
const pierStops=[-588,-1596,-2604]
function coastalRoutes(){
 for(let s of [-1,1]){
  highway('Harbor Drive',7.2,[[1344*s,-2772],[1466*s,-2772],[1466*s,146],[535*s,146],[504*s,168]])
  for(let j=0;j<17;j++){
   let z=84-168*j
   highway('Wharf Street',5.6,[[s*1344,z],[s*1466,z]])
  }
  for(let z of pierStops)highway('Ferry Pier',5.8,[[s*1466,z],[s*1497,z]])
  for(let x=672;x<=1344;x+=168)highway('Waterside',5.6,[[x*s,84],[x*s,146]])
  highway('Cliff Walk',6.3,[[1344*s,600],[1456*s,600],[1456*s,936],[1344*s,936]])
  highway('Yacht Club',6,[[1344*s,768],[1456*s,768]])
 }
}
function coastWall(s,a,b){
 if(s===-1&&a<3510&&b>509&&typeof Peninsula!=="undefined"){
  if(a<509)coastWall(s,a,509)
  if(b>3510)coastWall(s,3510,b)
  return
 }
 if(s===1&&a<4092&&b>4068){
  if(a<4068)coastWall(s,a,4068)
  if(b>4092)coastWall(s,4092,b)
  return
 }
 let start=a
 for(let z of pierStops){
  if(z+7<=start||z-7>=b)continue
  let end=min(b,z-7)
  if(end>start)seawall(1500*s,(start+end)/2,.78,end-start)
  start=max(start,z+7)
 }
 if(start<b)seawall(1500*s,(start+b)/2,.78,b-start)
}
function pierDeck(){
 // Let the lane cross on top of the raised promenade.
 rect(0,-61.6,11.62,25.26,.108,0xdad8d8,asphalt|road,1.21,2.61)
 for(let s of [-1,1]){
  rect(5.53*s,-61.6,.17,25.28,.117,0xfff5e2,256)
  rect(.16*s,-61.6,.13,25.28,.117,0xffdb62,256)
  for(let j=0;j<5;j++)rect(s*(.62+1.07*j),-63,.55,3.14,.126,0xe8dfcc,256)
 }
 box(0,-.66,0,16,.69,100,0x725242)
 rect(0,0,15.98,100,.056,0xcda981,cedar|256,3,22)
 for(let side of [-1,1]){
  for(let t=-49;t<50;t+=5){
   box(side*7.76,-7,t,.33,8.32,.33,0x70503a)
   box(side*7.76,1.32,t,.43,.11,.43,0xf2d9ac)
   if(t%20===-9||t%20===11)box(side*7.76,1.43,t,.24,.4,.24,bulb,solid)
  }
  for(let y of [.45,1.16])box(side*7.77,y,0,.084,.09,100,metal)
  rect(side*5.87,0,.16,98,.075,0xf4e4b6,256)
  for(let j=-4;j<=4;j++)rect(.12*side,j*10,.126,5,.078,0xffdf80,256)
 }
 box(0,.08,49.82,16,1.12,.25,0xd2cab9)
 for(let i=-5;i<=5;i++)front(i*1.32,.48,49.65,.68,.43,0x392a2c,solid)
}
function shoreline(install,deck,plaza,shops){
 const R=randomStream(23353)
 function put(x,z,t,n,k){
  install(towers[n],x,z,t,k)
  let side=abs(sin(t))>.5,w=k*(side?30:34),d=k*(side?34:30)
  wall(x,z,w,d);building(x,z,w,d,k*(towers[n].height*2-5),glass[n%9])
 }
 for(let s of [-1,1]){
  for(let z of pierStops){
   install(deck,1548*s,z,s*PI/2)
   wallContact(1597.8*s,z,.53,16)
   for(let k of [-1,1])wallContact(s*1548,z+k*7.75,100,.4)
  }
  for(let j=0;j<17;j++){
   let z=-2688+168*j
   install(plaza,1406*s,z,s>0?0:PI)
   for(let k of [-1,1]){
    for(let l of [-1,0,1]){
     let q=z+l*45
     if((j+2*k+3*l+41)%7===0){
      for(let u of [-8,0,8])tree(1405*s+k*24,q+u,7+R()*6,4)
      install(shops,1405*s+k*24,q,0)
     }else put(1405*s+k*24,q,k*PI/2,[0,1,3,6,9,11][floor(R()*6)],.88+R()*.15)
    }
    for(let l of [-58,-23,23,58]){
     let X=1486*s,Z=z+l
     if(k===1)tree(X,Z,8+R()*4,l>0?4:1)
     if(l>0&&k===1){install(cityProps[0],1478*s,Z,s>0?PI:0);recordLamp(1476*s,Z)}
    }
   }
   for(let k of [-1,1])parked(1451.3*s,z+k*26,pick(carColors),s)
  }
  for(let i=0;i<5;i++){
   let x=s*(588+168*i)
   for(let j of [-51,-10,37])put(x+j,115,0,[0,3,9,6][floor(R()*4)],.86)
   for(let k=0;k<7;k++)if(abs(x-72+24*k)>530)tree(x-72+24*k,165,7+R()*5,k%2?4:0)
  }
 }
}

// Crown Estates. Local +Z points out toward the street.
const gateLights=[]
const lagoon=texture(8,(b,n)=>{
 const [a,d]=grainFields(n,515,[8,22])
 noise(b,n,(x,y)=>{
  let v=1-abs(a(x,y)*.76+d(x,y)*.24-.5),l=52*v**17+22*d(x,y)-(x%16===0||y%16===0?10:0)
  return [11+l,159+l,174+l]
 })
})
function hipped(X,Z,w,d,h,rise,col){
 let x=w*.5,z=d*.5,v=max(.7,x-z*.72)
 for(let s of [-1,1]){
  quad([X-x,h,Z+z*s],[X+x,h,Z+z*s],[X+v,h+rise,Z],[X-v,h+rise,Z],shadeColor(col,s<0?.8:1),shingles,w/7,d/13)
  tri([X+x*s,h,Z-z],[X+x*s,h,Z+z],[X+v*s,h+rise,Z],shadeColor(col,s>0?.69:1.1),shingles,0,0,2,0,1,1)
 }
 box(X,h-.19,Z,w,.23,d,0xe3cdaf)
}
function arbor(X,Z,w,d){
 for(let s of [-1,1])for(let t of [-1,1])box(X+s*(w/2-.32),.11,Z+t*(d/2-.36),.23,3,.23,0x604232)
 for(let s of [-1,1])box(X,3,Z+s*(d/2-.37),w,.23,.18,0x764837)
 for(let i=-5;i<=5;i++)box(X+i*w/11,3.19,Z,.17,.15,d+.25,0x9b6243)
 box(X,.21,Z,3,.68,1.1,0xdacab4)
 for(let s of [-1,1])box(X,.2,Z+s*1.08,3,.45,.63,0x986543)
}
function swim(X,Z,w,d,y=.17){
 rect(X,Z,w+.86,d+.86,y,W,paving|256,w/2,d/2)
 rect(X,Z,w,d,y+.03,W,lagoon|256,w/4,d/4)
 for(let k of [-.33,.33]){
  let x=X+k*w,z=Z+d/2+1.8
  box(x,y,z,1.13,.24,2.22,0x745343)
  box(x,y+.24,z,1.05,.16,2.11,0xfff2dd)
  quad([x-.53,y+.4,z+.22],[x+.53,y+.4,z+.22],[x+.53,y+.94,z+1],[x-.53,y+.94,z+1],0xf6e8d6)
 }
}
// A small, tiered water garden on the open half of the mansion forecourt.
function courtyardFountain(X,Z){
 const limestone=0xdecfb5
 const lip=[[.05,2.92],[.34,2.92],[.37,3.027],[.48,3.027],[.48,2.68],[.234,2.68]]
 shell(lip.map(([y,r])=>[y,r,r,X,Z]),limestone,22)
 for(let i=0;i<22;i++){
  let pt=j=>[X+2.688*sin(tau*j/22),.377,Z+2.688*cos(tau*j/22)]
  tri([X,.377,Z],pt(i),pt(i+1),0x98c4c8,lagoon|256,.5,.5,.5+.5*sin(tau*i/22),.5+.5*cos(tau*i/22),.5+.5*sin(tau*(i+1)/22),.5+.5*cos(tau*(i+1)/22))
 }
 shell([[.35,.694],[.51,.53],[1.04,.19],[1.336,1.12],[1.395,1.12],[1.4,0]].map(([y,r])=>[y,r,r,X,Z]),limestone,16)
 for(let j=0;j<8;j++){
  let a=tau*j/8
  const p=t=>[X+sin(a)*1.97*(1-t),.396+t*(5.03-4.02*t),Z+cos(a)*1.97*(1-t)]
  for(let k=0;k<6;k++)line(p(k/6),p((k+1)/6),.017,0x9ae7ec)
 }
}
function manor(i){
 let modern=i%2===0,mega=i>=3,h=mega?11.7:7.8
 let wallColor=[0xfff4df,0xe5d5b8,0xbdb5ab,0xffeccb,0xe3dfd3,0xb9947c][i]
 let trim=modern?0x383939:0xfff4de,roof=[0,0x414050,0,0x9b4c33,0,0x3b424a][i]
 function wing(x,z,w,d,H,n,garage=false){
  box(x,-.22,z,w,H+.22,d,wallColor,modern&&x<0?cedar:stone,w/5,H/4)
  if(!modern)hipped(x,z,w+1.15,d+1,H,mega?3.4:2.35,roof)
  else{
   box(x,H,z,w+1.9,.42,d+1.62,trim)
   box(x,H+.39,z,w+1.96,.18,d+1.68,wallColor)
   box(x,H+.47,z,w*.74,.51,d*.76,0x625f5b)
  }
  for(let y=0;y<H-.5;y+=3.9){
   box(x,y+.08,z,w+.49,.32,d+.49,trim)
   for(let s of [-1,1]){
    let f=z+s*(d/2+.04)
    for(let j=0;j<n;j++){
     let X=x+w*((j+.5)/n-.5),width=w/n*(modern?.915:.61),Y=y+(modern?.44:.82)
     if(!y&&s>0&&garage){
      front(X,.21,f,w/n-.35,3.08,0x877261,rollup)
      front(X,2.53,f+.03,w/n-.7,.38,0x242c32)
     }else{
      front(X,Y,f,width,modern?3.03:2.47,W,glass[(j+i)%6]|suite,1/6,1/6)
      front(X,Y-.12,f+s*.035,width+.24,.12,trim)
      front(X,Y,f+s*.045,.092,modern?3.04:2.47,trim)
     }
    }
    if(s*x>=0)for(let j of [-1,0,1])side(x+s*(w/2+.035),y+.75,z+j*d*.31,d*.21,2.67,W,glass[i]|suite|across,1/6,1/6)
   }
  }
 }
 let left=mega?-20:-18,right=mega?20:18
 wing(0,0,24,17,h,7)
 wing(left,i===2?-2:2,mega?16:12,20,i===0?3.9:7.8,3,true)
 wing(right,i===1?-2:2,mega?16:12,19,i===2?3.9:i===5?h:7.8,4)
 let top=modern?3.8:7.54
 box(0,top,10.5,modern?20:12,.5,5.7,trim)
 if(!modern)hipped(0,10.5,12.64,6,top+.5,2,roof)
 for(let s of [-1,1])for(let v of [2.7,5.1]){
  let x=s*v,z=12.52
  if(modern)box(x,0,z,.35,top,.47,trim)
  else rod([x,0,z],[x,top,z],.39,.3,trim,12)
  box(x,0,z,.92,.71,.92,wallColor,stone)
  box(x,top-.39,z,.84,.4,.84,trim)
 }
 box(0,.36,8.72,3.61,3.39,.34,0x623c29,cedar)
 for(let s of [-1,1]){
  front(.75*s,.48,8.93,1.32,2.93,0x37424a)
  box(s*.18,1.38,9,.07,1,.04,0xffc76e)
  box(s*2.15,2.08,8.73,.22,.71,.19,bulb,solid)
  for(let j of (s<0?[0]:[0,1,2]))box(s*(8+j*6),-.05,34,5.92,1.12,1.28,W,hedging,3)
  for(let u of [5.2,27.8]){
   box(u*s,-.07,33.9,1.16,1.73,1.16,wallColor,stone)
   box(u*s,1.66,33.9,.61,.45,.61,bulb,solid)
  }
  box(33*s,-.19,-2,1.56,2,71,W,hedging,20)
  box(9*s,-.13,22,1.46,1.02,13,W,hedging,4)
 }
 for(let j=0;j<3;j++)box(0,.16*j,13-j,10-j,.17,4,0xe9dac5,paving)
 rect(0,25,9.4,27,.029,W,paving|256,5,13)
 rect(left,24,15,29,.03,0xbdb6ac,paving|256,8,14)
 rect(-9,18,12,6,.041,0xc4b7a9,paving|256,6,3)
 box(0,-.15,-37,67,1.92,1.54,W,hedging,23)
 rect(0,-20,51,23,.127,0xe0bd95,cedar|256,7,10)
 swim(i%2?4:-5,-22,mega?21:16,mega?10:8)
 arbor(i%2?-17:17,-20,9,7)
 if(i===3||i===5)courtyardFountain(19.26,23.91)
 // Set-back terraces have a continuous stone cap, piers and rails.
 if(mega||i===1){
  const y=4.22
  box(right,y-.17,12.26,12.23,.23,3.92,wallColor,stone)
  for(let u of [-5.72,5.72]){
   box(right+u,.01,13.784,.266,y-.131,.277,trim)
   line([right+u,y+1.19,10.66],[right+u,y+1.19,14.08],.04,trim)
  }
  for(let k=-9;k<=9;k++)line([right+.64*k,y,14.09],[right+.64*k,y+1.21,14.09],.034,trim)
  box(right,y+1.19,14.09,11.6,.098,.093,trim)
 }
 if(modern){
  // Three different roof profiles with set-back solar panels.
  for(let j=-2;j<=2;j++)for(let k of [-1,1]){
   const a=j*2.586,z=k*2.19
   quad([a-1.24,h+1.22,z-1.88],[a+1.24,h+1.22,z-1.88],[a+1.24,h+1.78,z+1.88],[a-1.24,h+1.78,z+1.88],0x233843)
   for(let q of [-1,0,1])line([a+q*1.24,h+1.236,z-1.89],[a+q*1.24,h+1.796,z+1.89],.023,0x918e8d)
   front(a,h+.914,z+1.88,2.48,.863,0x394748)
  }
 }
 for(let s of [-1,1]){
  box(26*s,-.05,-22,1.1,.85,18,W,hedging,6)
  box(19*s,-.1,-32,15,.83,1.33,W,hedging,4)
 }
}
function rearYard(i){
 box(0,-.17,-30,24,1.62,.52,0xb09172,cedar,5)
 for(let s of [-1,1])box(12*s,-.14,-14,1.1,1.47,32,W,hedging,10)
 rect(0,-14,16,16,.095,i?0xd5bfa9:W,(i?cedar:paving)|256,4,4)
 if(i===1)swim(-1,-16,9,5)
 else if(i===2)arbor(-2,-13,6,5)
 else{
  box(4,-.08,-18,5,2.72,4,0xadb9bd,siding)
  hipped(4,-18,5.4,4.5,2.65,1.27,0x59473b)
  front(4,.02,-15.94,2,2.3,0x59473b,cedar)
  for(let x of [-5,-2])for(let z of [-14,-19,-24]){
   box(x,-.05,z,2.49,.43,4.78,0x795338)
   box(x,.34,z,2,.46,4.33,W,hedging)
  }
 }
 box(-8,-.1,6,2,1,11,W,hedging,3)
 rect(4,21,6.3,8,.019,0xc8c1b3,paving|256,2,3)
}
function links(){
 function patch(X,Z,w,d,y,c){
  let point=t=>[X+w*cos(t),y,Z+d*sin(t)]
  for(let j=0;j<36;j++){
   let a=tau*j/36,b=tau*(j+1)/36
   tri([X,y,Z],point(a),point(b),c,fieldTex|256,0,0,w*cos(a)/8,d*sin(a)/8,w*cos(b)/8,d*sin(b)/8)
  }
 }
 for(let s of [-1,1]){
  let x=s*35
  for(let j=-8;j<=8;j++)rect(x+s*4*sin(j/4),j*7,42-abs(j)*1.54,7.01,.007,j%2?0x91bb6c:0x83ac60,fieldTex|256,4,1)
  patch(x,s*46,22,20,.021,0x659558)
  patch(x,s*46,20,18,.034,0x9fd67d)
  for(let j of [-1,1])patch(x+j*17,s*(34-j*13),6.8,10,.052,0xffde9f)
  rod([x,0,s*45],[x,4.7,s*45],.07,.05,W)
  front(x+1,3.65,s*45,2,1.06,0xff4224)
  for(let j of [-1,1])box(x+2*j,.14,-51*s,.53,.23,.46,W)
  rect(67*s,0,3.8,155,.031,0xdbc6a3,paving|256,1,38)
 }
 patch(0,0,10,33,.02,0xdac79c)
 patch(0,0,9.2,32,.045,0x47a5a6)
 rect(0,0,12,48,.061,W,lagoon|256,3,12)
}
function suburbKit(){
 for(let i=0;i<6;i++)estates.push(prototypeMesh(()=>manor(i),6,56,1230))
 for(let i=0;i<3;i++)yards.push(prototypeMesh(()=>rearYard(i),1,34,590))
 let garden=prototypeMesh(()=>{
  box(0,.16,0,21,1.23,.39,0xbda786,cedar,5)
  for(let s of [-1,1]){
   box(10.5,.16,s*6,.61,1,11,W,hedging,3)
   rect(0,s*6,9,6,.22,0xdbbc9a,cedar|256,2,2)
   box(-2,.23,s*5,3,.69,1,0xbd8c58)
   box(-2,.23,s*6.32,3,.41,.56,0xe1c299)
  }
 },1,17,390)
 let grove=prototypeMesh(()=>{
  let R=randomStream(226)
  for(let j=0;j<9;j++){
   let t=j*2.4,r=sqrt(j)*1.51,h=.56+1.34*R()
   oval(cos(t)*r,h*.29,sin(t)*r,1.56,h*.79,1.49,[0x97b974,0xdee5a4,W,0x879c68][j%4],6,3,hedging)
  }
 },1,8,345)
 return {garden,grove,course:prototypeMesh(links,2,110,910)}
}
function residences(install,kit,walk){
 let R=randomStream(47417),pickTree=()=>floor(R()*5)
 function copse(x,z,k=1){install(kit.grove,x,z,R()*tau,k)}
 function villa(x,z,a,i){
  install(estates[i],x,z,a<0?PI:0)
  gateLights.push([x,z,a])
  for(let j of [-1,1]){
   for(let k of [6.7,9.5,26.2])vergeBeds.push([x+j*k,z+35.44*a,R()*tau,.69+R()*.28])
   for(let k of [18,24,30])meadow.push([x+j*10.63,z+a*k,.06,.67])
   for(let k of [15,19,23])vergeBeds.push([x+a*k,z+13.62*a,R()*tau,.83])
  }
  let w=i>=3?16:12,u=12+w/2
  if(i===3||i===5)wallContact(x+19.26*a,z+23.91*a,5.4,5.4)
  wall(x,z,24,17);building(x,z,24,17,i>=3?12:8,glass[i])
  for(let s of [-1,1]){
   let X=x+s*u*a,Z=z+((s<0?i===2:i===1)?-2:2)*a
   wall(X,Z,w,s<0?20:19);building(X,Z,w,19,8,glass[i])
   tree(x+30*s,z+a*(18+R()*11),9+R()*6,4)
   tree(x+s*(22+R()*7),z-a*29,10+R()*8,pickTree())
   copse(x+s*28,z-a*16,.75)
   copse(x+s*29,z+a*15,.59)
  }
  for(let j of [13,23])tree(x+j*a,z+a*(20+8*R()),9+R()*5,i%2?1:4)
  for(let j of [-9,9])tree(x+j,z-a*34,7+R()*4,4)
  copse(x+18*a,z+30*a,.74)
  if(i>1)parked(x-u*a,z+20*a,pick(carColors),a)
 }
 for(let s of [-1,1])for(let i=0;i<6;i++){
  let x=s*(420+168*i)
  for(let z of [684,852]){
   walk(x,z-84,true,13);walk(x,z+84,true,13)
   if(s>0&&i>=2){
    for(let a of [-1,1])for(let j of [-1,1])villa(x+j*38,z+a*40,a,(i*5+(a+1)+(j+1)/2+(z===852?3:0))%6)
   }else if(s<0&&z===852&&(i===3||i===4)){
    install(kit.course,x,z,0)
    for(let j of [-1,1])for(let t=-68;t<=68;t+=14){
     tree(x+j*(57+R()*5),z+t,10+R()*8,pickTree());copse(x+j*61,z+t,.67)
     if(abs(t)>37)tree(x+j*9,z+t,7+R()*7,1)
    }
   }else{
    for(let a of [-1,1])for(let j=-2;j<=2;j++){
     if(s===1&&!i&&!j)continue
     let u=x+j*27,v=z+(53+R()*5)*a,q=floor(R()*6),turn=a<0?PI:0
     install(bungalows[q],u,v,turn)
     install(yards[floor(R()*3)],u,v,turn)
     wall(u,v+a,16,14);building(u,v+a,16,14,q%2?7:4,glass[q])
     tree(u-9*a,z+68*a,6+R()*6,pickTree())
     tree(u+6,z+21*a,8+R()*5,pickTree())
     copse(u-6,z+a*16,.69)
     if(R()<.55)parked(u+a*4,v+a*13,pick(carColors),a)
    }
    rectPath(x,z,i===0&&s===1)
   }
  }
  if(s>0&&!i)continue
  for(let j of [-1,1]){
   villa(x+j*37,562,1,3+(i+j+3)%3)
   villa(x+j*37,974,-1,(i+3+j)%6)
  }
 }
 function rectPath(x,z,split){
  for(let j=-6;j<=6;j++){
   if(split&&abs(j)<2)continue
   let X=x+j*11
   tree(X,z+R()*9-5,8+R()*9,pickTree())
   copse(X,z-5+R()*10,1.13)
  }
 }
 for(let s of [-1,1]){
  for(let a of [-1,1])for(let z of [684,852])villa(s*1400,z+40*a,a,3+floor(R()*3))
  for(let z=519;z<1022;z+=13){
   const height=9+R()*12
   if(s>0||abs(z-936)>13){tree(1481*s,z,height,4);copse(1483*s,z,1.5)}
   if(abs(z-600)>28&&abs(z-936)>28&&(z<585||z>945)){
    for(let X=1370;X<=1440;X+=20){tree(X*s,z,8+R()*10,pickTree());copse(X*s,z,1.5)}
   }
  }
 }
 for(let i=-4;i<4;i++)for(let j=0;j<6;j++)for(let u of [-22,0,22])install(kit.garden,i*84+42+u,558+j*84,0)
 for(let z of [556,976])for(let X of [364,474])for(let k=-2;k<=2;k++)for(let j of [-12,9]){
  tree(X+j,z+k*13,8+R()*9,pickTree());copse(X+j,z+k*13,1.4)
 }
 // Mixed stands on unbuilt rural ground. Preserve shoulders and town sites.
 for(let i=0;i<2300;i++){
  let x=R()*2860-1430,z=1068+R()*5380
  if(abs(z-3580)<99||closestRoad(x,z).d<68)continue
  let k=R()>.5?5:1
  place(kit.grove,x,z,R()*tau,1.13+R())
  for(let j=0;j<3;j++)tree(x+R()*24-12,z+R()*22-11,7+R()*17,k)
 }
}

// Worn aggregate shows through thermoplastic paint. A separate random stream
// keeps building placement, traffic and saved positions deterministic.
const striping=texture(8,(b,n)=>{
 const R=randomStream(9512),[wear,chips]=grainFields(n,848,[6,41])
 noise(b,n,(x,y)=>{
  let d=wear(x,y)*.42+chips(x,y)*.26+R()*.32
  let v=d<.29?65+R()*74:182+75*min(1,d*1.54)
  if(min(x,y,n-1-x,n-1-y)<R()*4)v*=.56
  return [v,v,v*.985]
 })
})
const drainageGrid=texture(7,(b,n)=>{
 const R=randomStream(2115)
 noise(b,n,(x,y)=>{
  let edge=min(x,y,n-1-x,n-1-y),v=55+R()*29
  if(edge<3)v=22
  else if(edge<5)v=109
  else if(edge>10&&y%39>2&&x%10>3)v=x%10===4?114:20
  return [v+5,v+2,v]
 })
 for(let x of [7,121])for(let y of [8,65,120]){
  b.fillStyle='#292624';b.beginPath();b.arc(x,y,2.6,0,tau);b.fill()
 }
})
const ironCover=texture(8,(b,n)=>{
 const R=randomStream(812)
 noise(b,n,(x,y)=>{
  let d=hypot(x-128,y-128),v=62+R()*17
  if(d<124)v=d>119||d>106&&d<111?23:d>98?91+R()*21:(x+y)%14<3||(x-y+280)%14<3?95:41
  return [v+4,v+1,v+1]
 })
 b.fillStyle='#544e48';b.fillRect(41,107,174,42)
 b.font='bold 26px Arial';b.textAlign='center';b.fillStyle='#211e1a';b.fillText('PACIFICA',128,139)
 b.fillStyle='#a39a8a';b.fillText('PACIFICA',128,137)
})
function cover(X,Z,y){
 let p=a=>[X+.43*cos(a),y,Z+.43*sin(a)]
 for(let j=0;j<24;j++){
  let a=j*tau/24,b=(j+1)*tau/24
  tri([X,y,Z],p(a),p(b),W,ironCover|256,.5,.5,.5+.5*cos(a),.5+.5*sin(a),.5+.5*cos(b),.5+.5*sin(b))
 }
}
function curbDetail(short,narrow){
 // +Z faces the carriageway. Leave both cross streets clear for cars.
 let edge=short?32:narrow?76.76:74.61,h=short?.17:.074
 let sections=short?[[0,63.8]]:[[-50.18,48.1],[0,37.78],[50.18,48.1]]
 for(let [u,length] of sections){
  if(narrow)rect(u,75.52,length,2.48,h-.006,0xb1aca4,paving|256,length/3.4,.73)
  rect(u,edge-.13,length,.31,h+.004,0xdbd5c9,paving|256,length/4.5,.25)
  front(u,-.09,edge+.028,length,h+.09,0xafa8a1,paving,length/4.5,.27)
  rect(u,edge+.19,length,.37,short?.008:.034,0xaba39a,asphalt|road,length/5,.086)
  for(let s of [-1,1]){
   let x=u+s*(length*.5-4.8)
   rect(x,edge+.22,1.02,.406,short?.014:.046,W,drainageGrid|256)
   rect(x,edge-.105,1.18,.24,h+.011,0x806f5c,paving|256,1,.25)
  }
 }
 let offset=short?15:39
 cover(offset,edge+3.86,short?.012:.044)
 for(let x of [-offset,offset]){
  rect(x,edge-.21,2.8,.24,h+.016,0xbf6553,striping|256,2,1)
 }
}
function curbKit(){
 return [prototypeMesh(()=>curbDetail(true,false),0,50,255),prototypeMesh(()=>curbDetail(false,false),0,116,710),prototypeMesh(()=>curbDetail(false,true),0,116,710)]
}
function fitCurbs(kit,x,z,short){
 for(let i=0;i<4;i++){
  let a=i*PI/2
  let width=short?10:closestRoad(x+84*sin(a),z+84*cos(a)).s?.half
  place(kit[short?0:width<8?2:1],x,z,a)
 }
}

// Moving silhouettes in the harbor. All paths stay below z=1120 where the
// terrain pass adds zero elevation, so the waterline is always at -6 m.
function coastalLife(){
 if(endless||z>2870)return
 let t=clock,night=climate>=6
 function frame(X,Y,Z,yaw,bank,pitch){
  let s=sin(yaw),c=cos(yaw),u=sin(bank),v=cos(bank),p=sin(pitch),q=cos(pitch)
  return (x,y,z)=>{
   let r=x*v+y*u,h=y*v-x*u,f=z*q-h*p
   return [X+r*c+f*s,Y+h*q+z*p,Z+f*c-r*s]
  }
 }
 function lampAt([x,y,z],r,c){
  // A tiny octahedron is visible from above or below.
  let a=[x-r,y,z],b=[x,y,z+r],d=[x+r,y,z],e=[x,y,z-r]
  for(let k of [-1,1]){
   let p=[x,y+k*r,z]
   tri(a,b,p,c,solid);tri(b,d,p,c,solid);tri(d,e,p,c,solid);tri(e,a,p,c,solid)
  }
 }
 // A regional twin on a shallow banked turn over South Beach and the bay.
 let phase=t*.041-.24,ax=1780*sin(phase),az=-1064+1780*cos(phase)
 let dist=hypot(ax-x,az-z)
 if(dist<(low?1090:2190)){
  let P=frame(ax,218-63*cos(phase),az,phase+PI*.5,.296,.019+.035*sin(phase))
  let fuselage=[[-17,.24,1.23],[-14,.71,.93],[-10,1.54,.24],[-7.3,1.81,0],[10.8,1.81,0],[13.1,1.6,-.05],[15,1.12,-.32],[16.1,.58,-.54],[16.55,.025,-.67]]
  function ring([z,r,y],i){return P(r*sin(i*tau/12),y+r*cos(i*tau/12),z)}
  for(let i=0;i<12;i++)for(let j=1;j<fuselage.length;j++){
   let a=fuselage[j-1],b=fuselage[j],k=min(i,11-i)
   let col=shadeColor(k>3?0x236783:k===3?0xeb9643:0xfffcf3,.84+.16*cos((i+.5)*tau/12))
   quad(ring(a,i),ring(b,i),ring(b,i+1),ring(a,i+1),col)
  }
  quad(P(0,1.13,-15.4),P(0,7.35,-17.4),P(0,7.35,-15.1),P(0,1.49,-8.65),0x236582)
  quad(P(.01,4.78,-16.6),P(.01,6.08,-17),P(.01,6.08,-13.9),P(.01,4.78,-12.65),0xf3a55d)
  let pulse=t%1.22,strobe=pulse<.069||pulse>.182&&pulse<.246
  let lightSize=clamp(dist*.00058,.22,.95)
  for(let side of [-1,1]){
   let p=(r,y,z)=>P(side*r,y,z)
   // Swept wing, raised tip fence, flap fairing and horizontal stabilizer.
   quad(p(1,-.54,4.45),p(7.6,-.29,1.21),p(7.6,-.29,-2.4),p(1,-.56,-3.62),0xa2b0bc)
   quad(p(7.6,-.29,1.21),p(16.65,.56,-3.38),p(16.65,.56,-4.77),p(7.6,-.29,-2.4),0xb9c3ce)
   quad(p(16.65,.56,-3.38),p(17.32,2.5,-4.64),p(17.32,2.5,-5.3),p(16.65,.56,-4.77),0x2e7898)
   quad(p(1,.91,-11.75),p(6.98,1.83,-15.38),p(6.98,1.83,-16.84),p(1,.91,-15.72),0xc8d3d7)
   line(p(3.6,-.76,-.25),p(3.6,-.67,-4.26),.12,0x838f9c)
   quad(p(0,1.35,13.69),p(1.11,1.01,13.48),p(.99,.54,14.57),p(0,.87,14.92),0x223345)
   if(dist<1020)for(let j=0;j<21;j++){
    let z=j*.84-6.77
    quad(p(1.81,.14,z),p(1.81,.14,z+.45),p(1.734,.59,z+.45),p(1.734,.59,z),night?0xffdf91:0x26394e,night?solid:0)
   }
   // Engine nacelle with a separate inlet ring and shaded fan face.
   quad(p(5.31,-.2,2.3),p(5.31,-.2,-.5),p(5.31,-2.04,.84),p(5.31,-2.04,3.14),0x818b96)
   let fan=(i,r,z)=>p(5.31+r*cos(i*tau/10),-2.17+r*sin(i*tau/10),z)
   for(let i=0;i<10;i++){
    let j=i+1
    quad(fan(i,1.03,4.29),fan(j,1.03,4.29),fan(j,.69,.54),fan(i,.69,.54),shadeColor(0x337897,.79+.18*sin(i*tau/10)))
    quad(fan(i,1.03,4.29),fan(j,1.03,4.29),fan(j,.88,4.33),fan(i,.88,4.33),0xe1dfda)
    tri(fan(i,.88,4.33),fan(j,.88,4.33),fan(i,0,4.03),0x202835)
    tri(fan(i,.69,.54),fan(j,.69,.54),fan(i,0,.26),0x293444)
   }
   lampAt(p(16.63,.56,-3.39),lightSize,side<0?0xff3424:0x22ff75)
   if(strobe)lampAt(p(16.66,.62,-4.78),lightSize*1.36,0xf5fcff)
  }
  lampAt(P(0,1.23,-17),lightSize,0xfff4e2)
  if((t+.6)%1.22<.13)for(let s of [-1,1])lampAt(P(0,s*1.87,1),lightSize*1.13,0xff2b12)
 }
 // A cutter tacks between the bridge and the eastern marina. Constant
 // speed turns keep the hull and sail clear of the fixed jetties.
 const radius=29,leg=247,half=leg+PI*radius
 function tack(d){
  let travel=(d+2*half)%(2*half),direction=travel<half?1:-1
  let a=travel%half,turn=max(0,(a-leg)/radius)
  return [323+direction*(min(leg,a)-leg*.5+radius*sin(turn)),341+direction*radius*cos(turn),turn+direction*PI*.5]
 }
 let course=t*4.45+38
 let [bx,bz,heading]=tack(course)
 if(hypot(x-bx,z-bz)<(low?438:798)){
  let wind=sin(heading+.43)
  let bob=.083*sin(t*1.48)+.036*sin(t*2.65)
  let P=frame(bx,-6+bob,bz,heading,wind*.124+.025*sin(t*1.17),.016*sin(t*1.82))
  let hull=(u,r,s)=>P(s*(1.76+.48*sin(u*PI)-1.76*u**5)*(.68+.32*r),-.79+2.07*r+.31*u**5,15*u-7.5)
  for(let s of [-1,1]){
   for(let j=0;j<10;j++){
    let u=j/10,v=(j+1)/10
    for(let [l,h,c] of [[0,.51,0x235a76],[.51,.55,0xffbd66],[.55,1,0xf3ecd8]])
     quad(hull(u,l,s),hull(v,l,s),hull(v,h,s),hull(u,h,s),c)
    quad(hull(u,1,s),hull(v,1,s),hull(v,1,0),hull(u,1,0),0xb28465)
   }
   line(P(0,18,.71),P(s*1.98,1.32,-.25),.026,0x687681)
   quad(P(s*1.52,1.23,-3.52),P(s*1.33,2.15,-2.6),P(s*1.33,2.07,1.3),P(s*1.52,1.31,2.8),0x254556)
   if(night)lampAt(P(s*1.8,1.53,1.73),.116,s<0?0xff322b:0x39f29c)
   // Follow the previous stern positions rather than drawing a rigid V.
   function foam(j,edge){
    let d=1+j*1.55,[X,Z,a]=tack(course-d)
    let width=s*(1.3+d*.27+edge*(.31+.28*sin(j*1.81-t*4))+.16*sin(j*2.17+t*2))
    return [X+width*cos(a),-5.962,Z-width*sin(a)]
   }
   for(let j=0;j<12;j++)quad(foam(j,0),foam(j+1,0),foam(j+1,1),foam(j,1),shadeColor(0xcde3df,1-j*.046))
  }
  quad(hull(0,0,-1),hull(0,0,1),hull(0,1,1),hull(0,1,-1),0xf5edda)
  quad(P(-1.33,2.15,-2.6),P(1.33,2.15,-2.6),P(1.33,2.07,1.3),P(-1.33,2.07,1.3),0xebe2cc)
  rod(P(0,1.18,.71),P(0,18.3,.71),.115,.061,0xede8da,6)
  line(P(0,18,.71),P(0,1.54,7.36),.035,0x778492)
  line(P(0,18,.71),P(0,1.42,-7.3),.032,0x778492)
  if(night)lampAt(P(0,18.3,.71),.146,0xffecce)
  for(let s of [-1,1]){
   function sail(u,v){
    let r=1-v,camber=sin(PI*u)*(.82+.082*sin(t*2.54+3*v))
    return P(wind*r*(camber+u*1.28),3.04+14.9*v+.12*u*r,.71+r*(s<0?-6.89*u:5.62-5.1*u))
   }
   line(sail(0,0),sail(1,0),s<0?.092:.035,0x536471)
   for(let i=0;i<4;i++)for(let j=0;j<7;j++){
    let u=i/4,v=(i+1)/4,m=j/7,n=(j+1)/7
    let color=s<0&&j===4?0xca5a38:s<0&&j===5?0x1e698a:0xfff9e7
    quad(sail(u,m),sail(v,m),sail(v,n),sail(u,n),shadeColor(color,.92-.135*cos(u*PI)))
   }
  }
 }
 if(night||climate===4)return
 // Gulls glide in loose banks, alternating slow wingbeats with a long coast.
 let flocks=0
 function gulls(X,Z,key){
  if(flocks>=2||abs(x-X)>310||abs(z-Z)>310)return
  flocks++
  for(let i=0;i<(low?4:7);i++){
   let q=key+i*1.71,a=key+t*.184+i*.114,r=42+8*sin(q)
   let u=X+r*sin(a)+3*cos(q),v=Z+r*cos(a)+2*sin(q)
   let flap=clamp(2*sin(t*1.22+q),0,1),stroke=t*17+q
   let P=frame(u,12+5*sin(q)+3*sin(a*2+q)+.08*flap*sin(stroke),v,a+PI*.5,.21+.12*sin(a+q),.06*cos(q+a))
   tri(P(-.16,.015,-.4),P(0,.07,.35),P(.16,.015,-.4),0xe2dfd9)
   for(let s of [-1,1]){
    let h=.105+.199*sin(stroke)*flap,k=h-.094+.26*sin(stroke-.66)*flap
    let shoulder=P(.34*s,h,.078),elbow=P(.33*s,h,-.104),tip=P(.77*s,k,-.179)
    quad(P(0,0,.16),shoulder,elbow,P(0,0,-.13),0xfff9ea)
    quad(shoulder,P(.64*s,k*.78+h*.22,-.081),P(.65*s,k*.78+h*.22,-.172),elbow,0xbcc4cc)
    tri(P(.64*s,k*.78+h*.22,-.081),tip,P(.65*s,k*.78+h*.22,-.172),0x394352)
   }
  }
 }
 for(let s of [-1,1]){
  gulls(99*s,333,s)
  gulls(692*s,337,2.5*s)
  for(let stop of pierStops)gulls(1579*s,stop,s*stop*.366)
 }
 if(z< -2520)for(let i=-3;i<=3;i++)gulls(i*400,-2875,i*3.2)
}

// Pack two tangent slopes, grain roughness and cavity occlusion into one
// texture sample. The Sobel kernel wraps so the mip edges meet on long roads.
function pavementRelief(source,stone){
 return texture(9,(b,n)=>{
  if(surfaceScan(b,n,stone?3:1))return
  const input=new Uint8Array(E.memory.buffer,E.surface(source),n*n*4)
  const out=b.createImageData(n,n),dest=out.data,mask=n-1
  const lum=(x,y)=>input[((y&mask)*n+(x&mask))*4+1]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let i=(n*y+x)*4,c=lum(x,y)
   let l=lum(x-1,y),r=lum(x+1,y),u=lum(x,y-1),d=lum(x,y+1)
   let a=lum(x-1,y-1),e=lum(x+1,y-1),f=lum(x-1,y+1),g=lum(x+1,y+1)
   let k=stone?.33:.88
   dest[i]=128+k*(a+2*l+f-e-2*r-g)
   dest[i+1]=128+k*(f+2*d+g-a-2*u-e)
   let bowl=(a+e+f+g+l+r+u+d)*.125-c
   dest[i+2]=clamp((stone?185:201)+bowl*1.18+(stone?173-c:68-c)*.45,119,244)
   dest[i+3]=255-clamp((bowl-3)*(stone?1.67:2.04),0,89)
  }
  b.putImageData(out,0,0)
 })
}
const tarRelief=pavementRelief(asphalt,false),slabRelief=pavementRelief(paving,true)
E.roadMaterials(asphalt,paving,tarRelief,slabRelief)

// Maintenance patches are part of the road rather than floating props.
// Seed by street position to keep them stable across all quality modes.
function repairPatch(x,z,horiz,sub){
 let R=randomStream(55037+113*x+487*z)
 if(R()>(sub?.29:.62))return
 let a=(R()<.5?-1:1)*(.9+R()*(sub?2.5:6)),b=R()*30-15
 let w=.81+.9*R(),h=1+R()*2.8
 let ub=R(),vb=R(),chipped=R()<.45
 function pt(u,v,y){
  let dx=a+u*w,dz=b+v*h
  return [x+(horiz?dz:dx),y,z+(horiz?dx:dz)]
 }
 let corners=[]
 for(let k=0;k<16;k++){
  let q=tau*k/16,ca=cos(q),sa=sin(q)
  let scale=(.92+.11*R())/(chipped?1:max(abs(ca),abs(sa)))
  corners.push([scale*ca,scale*sa])
 }
 for(let j=0;j<16;j++){
  let [u,v]=corners[j],[p,q]=corners[(j+1)%16]
  tri(pt(0,0,.002),pt(u,v,.002),pt(p,q,.002),chipped?0xd2ccbe:0xb8bcc5,road|asphalt,ub,vb,ub+u*w/6,vb+v*h/6,ub+p*w/6,vb+q*h/6)
  quad(pt(u,v,.003),pt(p,q,.003),pt(p*1.029,q*1.024,.003),pt(u*1.029,v*1.024,.003),0x353134,road|asphalt,.059,.019)
 }
}

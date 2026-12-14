// Stream visible road tiles directly into the existing scene buffer.
const Lands=(()=>{
 const {P,U,H,Z,field,shops}=Transit
 const near=(u,v,r)=>abs(x-u)<r&&abs(z-v)<r
 const gold=0xffbe41,cream=0xffefce,navy=0x26384c,teal=0x15718a,brick=0xa75a45
 const sites=[],trafficBoxes=[],aircraft=[],dealers=Transit.locations.filter(p=>p.type==="Fleet")
 let board=0,margin=0
 const tags=['PACIFICA','AURELIA','FLIGHT SCHOOL','AIR CARGO','T1  DOMESTIC','T2  ARRIVALS','T3  INTERNATIONAL','T4  DEPARTURES','T5  CHARTER','FUEL  +  EV','OCEAN LINKS','SOLSTICE','09','27','SUNRIDE','METRO','PARKING','HANGARS','RENTALS','HOTEL','HUDSON','SERVICE','CUSTOMS','AIRTRAIN']
 const inks=[0xa6332a,0x1c5053,0x422f2d,0x142533,0xca6429,0x653345,0x317558,0x322830,0x171f34,0x277799,0xa45229,0x264636,0x925338]
 const facades=[]
 // Layered masonry and recessed sash windows. Draw once to a mipmapped atlas.
 function makeFacade(k){
  return texture(9,(b,n)=>{
   let seed=421+k*1021
   const dev=()=>((seed=seed*16807%2147483647)/2147483647)
   const fill=(x,y,w,h,c)=>{b.fillStyle=c;b.fillRect(x,y,w,h)}
   const plaster=k===2,base=['#ae6047','#78443b','#d6caaf','#874f38'][k]
   fill(0,0,n,n,base)
   for(let y=0;y<512;y+=8){
    for(let x=y%16?-16:0;x<512;x+=32){
     fill(x,y,31,7,'rgba('+(dev()>.5?'246,194,132':'42,18,25')+','+dev()*(plaster?.08:.31)+')')
    }
    fill(0,y,512,1,'#fbf4df2e')
   }
   for(let i=0;i<28000;i++)fill(dev()*512,dev()*512,1,1,dev()>.5?'#23071721':'#f4c8aa1b')
   for(let j=0;j<3;j++)for(let r=0;r<3;r++){
    let x=35+173*r,y=33+j*168,t=dev()
    fill(x-7,y-8,109,139,'#32191975')
    fill(x-5,y-7,106,127,'#ead2ac')
    fill(x,y,96,119,'#2c2930')
    const g=b.createLinearGradient(x,y,x+36,y+120)
    g.addColorStop(0,t<.29?'#8c7365':'#597287');g.addColorStop(.47,t<.29?'#cca277':'#3a4858');g.addColorStop(1,t<.29?'#785045':'#132333')
    fill(x+5,y+4,86,109,g)
    if(t<.29){fill(x+46,y+4,1,25,'#472d22');fill(x+33,y+28,26,11,'#ffe7b4')}
    for(let a=0;a<10;a++)fill(x+6+8*a,y+89-dev()*20,8,20,'#15203452')
    for(let a=0;a<2;a++){
     let u=x+5+72*a
     fill(u,y+4,14,108,'#e8ecf134');fill(u+4,y+4,4,108,'#f6cfb12e')
    }
    for(let a=0;a<3+Math.floor(t*12);a++)fill(x+5,y+4+4*a,86,3,'#c5b4a6a1')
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
     if(j%2===0)treeAt(X-s*1.1,v,7+(j+3)%3)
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
  if(urban)for(let j=0;j<8;j++)rect(a+73,b-86+j*1.7,1.9,.71,H+.1,cream)
 }

 function init(){
  for(let j=0;j<4;j++)facades.push(makeFacade(j))
  const labels=[...shops.slice(0,26).map(a=>a.name),...tags]
  board=texture(9,(b,n)=>{
   labels.forEach((s,j)=>{
    const u=j%2*256,v=floor(j/2)*20
    b.fillStyle='#'+(j<26?inks[j%13]:navy).toString(16);b.fillRect(u,v,256,20)
    b.fillStyle=j<26?'#fff5dc':'#ffd578';b.textAlign='center';b.font='bold 16px Arial'
    b.fillText(s.toUpperCase(),u+128,v+16,235)
   })
  })
 }
 function sign(X,Y,V,width,height,id,along=false){
  const a=id%2*.5+.014,b=floor(id/2)*20/512+.001,c=a+.472,d=b+18/512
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
  if(X<1750)return E.ground(V)+(H-E.ground(V))*(X-1250)/500
  return H+elevated(X,V)
 }
 const air=(u,v)=>u>=-2350&&u<=2350&&v>=-2100&&v<=2205
 function surface(X,V){
  let u=X-U,v=V-Z
  if(abs(V-4080)<10&&X>1235&&X<2260)return true
  if(air(X-P,v)||air(u,v))return true
  return u>=2300&&u<=6130&&abs(v)<=3250&&(abs(u-round(u/160)*160)<10||abs(v-round(v/160)*160)<10)
 }
 function barriers(solve){
  if(x<1200)return
  for(let o of sites)solve(o,false)
  for(let o of trafficBoxes)solve(o,false)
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
    wall(U+6150,Z,1,3300);wall(U+4240,Z+3260,1910,1);wall(U+4240,Z-3260,1910,1)
    for(let s of [-1,1])wall(U+2320,Z+(s===1?2740:-2690),1,575)
   }
  }
 }
 function treeAt(X,V,h,palm=false){
  if(!near(X,V,low?98:195))return
  let k=E.size(),kind=palm?4:floor(abs(X+V))%3,o=specimens[kind][floor(abs(X))%3]
  let t=X*13+V*7,sc=h*.9
  if(E.size()+o.farEnd-o.farStart>margin)return
  E.instance(o.farStart,o.farEnd,0,0,sin(t)*sc,cos(t)*sc)
  E.pose(k,X,H,V,0,1)
  rect(X,V,3,3,H+.013,0x42563e,lawn)
 }
 function carAt(X,V,a,color=0){
  if(!near(X,V,145)||E.size()>margin)return
  const k=E.size(),range=fleet[16+2*(color%8)]
  E.instance(...range,X,V,sin(a),cos(a));E.pose(k,0,H,0,0,1)
  if(near(X,V,60))trafficBoxes.push({x:X,z:V,a,w:1,d:2.3})
 }
 function roadLine(X,V,w,d,y=H){
  rect(X,V,w,d,y+.035,0xbfc1c6,road|asphalt,max(1,w/9),max(1,d/9))
  if(w>d)rect(X,V,w,.125,y+.057,gold,256)
  else rect(X,V,.125,d,y+.065,gold,256)
 }
 function access(){
  for(let k=0;k<20;k++){
   let X=1250+k*50,A=height(X,4080)+.16,B=height(X+50,4080)+.16
   const ribbon=(offset,w,c,m)=>quad([X,A,4080+offset-w],[X+50,B,4080+offset-w],[X+50,B,4080+offset+w],[X,A,4080+offset+w],c,m,7,1)
   ribbon(0,10,0xc0c0c0,asphalt|road)
   for(let s of [-1,1]){
    line([X,A+.03,4080+s*.14],[X+50,B+.03,4080+s*.14],.065,gold)
    box(X+25,A-.7,4080+s*10,50,1.5,.34,0xc9c1b7)
    if(near(X,4080,400)){
     box(X,A,4080+s*9,.18,9,.18,navy)
     box(X,A+9,4080+s*8,1, .18,2,cream,solid)
    }
   }
  }
  sign(1390,H+7,4080,15,2,26,true)
 }
 function runway(X,v,len,index,i){
  const V=Z+v
  if(abs(V-z)>2500&&!Dispatch.plane)return
  const left=X-len/2
  for(const k of [-1,1]){
   rect(X+(len*.5+52)*k,V,108,57,H+.03,0xc8c4be,paving|256,14,8)
   rect(X+(len*.5+52)*k,V,108,.29,H+.084,gold,solid)
   for(let a of [-1,1])rect(X+(len*.5+28)*k+a*1.2,V,.55,46,H+.081,gold,solid)
   for(let q=-3;q<4;q++)for(let a of [-1,1])box(X+(len*.5+50+14*q)*k,H+.1,V+26*a,.52,.28,.55,0x699aff,solid)
  }
  rect(X,V,len+35,82,H+.018,0xaaa9a6,paving|256,len/10,9)
  rect(X,V,len,60,H+.05,0x959595,road|asphalt,len/9,7)
  rect(X,V+108,len,25,H+.052,0xded8d0,asphalt|road,len/9,3)
  rect(X,V+108,len,.28,H+.08,gold,solid)
  for(let s of [-1,1]){
   rect(X,V+29*s,len,.45,H+.083,cream,solid)
   const threshold=X+(len/2-45)*s
   for(let j=-7;j<=7;j++)if(j)rect(threshold,V+3.2*j,34,1.72,H+.078,cream,solid)
   for(let a of [-1,1]){
    for(let j=0;j<8;j++){
     rect(threshold-s*(190+120*j),V+14*a,32,j===1?7:1.75,H+.076,W,solid)
     rect(threshold-s*(406+j*22),V+a*(3+.33*j),340,.43,H+.071,0x434343,256)
    }
   }
   for(let j=0;j<24;j++)box(threshold+s*(j*25+52),H+.08,V,1,.2,j%5?2:13,0xffeea8,solid)
   for(let j=0;j<4;j++){
    let slope=Dispatch.plane?Math.atan2(Dispatch.plane.alt,abs(x-threshold+230*s)):.05
    box(threshold-s*230,H+.3,V+38+j*3,.9,.85,1.65,slope>.046+.004*j?W:0xff391b,solid)
   }
   for(let j=0;j<2;j++){
    const u=threshold-s*108, digit=[s<0?0:2,s<0?9:7][j],center=V+(j-.5)*s*12
    for(let seg of ['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][digit]){
     let horiz='adg'.includes(seg),dx=seg==='a'?10:seg==='d'?-10:seg==='g'?0:'bf'.includes(seg)?5:-5
     rect(u-s*dx,center+(horiz?0:'bc'.includes(seg)?-4:4)*s,horiz?1.8:10,horiz?9:1.8,H+.09,W,solid)
    }
   }
  }
  for(let p=left+24;p<left+len;p+=48){
   rect(p,V,24,.68,H+.09,cream,solid)
   if(abs(p-x)<1600||Dispatch.plane)for(let s of [-1,1])box(p,H+.09,V+30*s,.58,.22,.5,abs(p-X)>len*.4?gold:W,solid)
  }
  for(let n=-2;n<=2;n++){
   let u=X+n*(len/4-40)
   rect(u,V+70,18,90,H+.04,0xaaaaaa,paving,2,10);rect(u,V+70,.25,80,H+.09,gold)
  }

 }
 // Upper departures lane. Raised over the lower arrivals plaza, ramps at
 // both ends with their own guard rails and supports. Heights also drive
 // the road grade, camera, wheel contact and reflection origin.
 function elevated(X,V){
  const u=abs(X-field(X>U-3000?1:0))
  return abs(V-Z-436)<=10&&u<=1650?6.9*clamp((1650-u)/210,0,1):0
 }
 function departures(X){
  const V=Z+436
  for(let k=-11;k<=11;k++){
   const a=X+k*144,b=a+144,u=H+elevated(a,V),v=H+elevated(b,V)
   if(k===11||k===-11)continue
   for(let side of [-1,1]){
    const z=V+side*9.2
    quad([a,u,z],[a,u+.93,z],[b,v+.93,z],[b,v,z],0xd5c6b7)
   }
   quad([a,u,V-9.2],[a,u,V+9.2],[b,v,V+9.2],[b,v,V-9.2],0xcecece,road|asphalt,2,14)
   for(let j=0;j<8;j++){
    const x=a+18*j,h=u+(v-u)*j/8
    quad([x,h+.049,V-.12],[x+9,h+(v-u)/16+.049,V-.12],[x+9,h+(v-u)/16+.049,V+.12],[x,h+.049,V+.12],cream,solid)
   }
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
    quad([a,u,V-9.2],[a,u,V+9.2],[b,v,V+9.2],[b,v,V-9.2],0xcecece,road|asphalt,2,3)
    for(let r of [-1,1]){
     const z=V+9.2*r
     quad([a,u,z],[a,u+.92,z],[b,v+.92,z],[b,v,z],cream)
    }
    line([a,u+.056,V],[b,v+.056,V],.081,gold,solid)
   }
   for(let r of [-1,1]){
    if(k<0)sites.push({x:X,z:V+r*9.45,w:1650,d:.18})
   }
   roadLine(X+k*1745,V,214,18)
  }
  for(let t=-2;t<=2;t++){
   const u=X+480*t
   box(u,H+6.4,V-12.8,287,.48,7,0xdcd0c1)
   for(let n=-4;n<=4;n++){
    box(u+n*34,H+10,V-12,31,.28,9,0xf9ead8)
    box(u+n*34,H,V-12,.38,10,.38,navy)
    box(u+n*34,H+9.7,V-9,14,.13,.51,0xffebba,solid)
   }
   sign(u,H+10.4,V-8,18,2.5,30+t+2)
  }
 }
 function fieldServices(X){
  const V=Z+92
  for(const s of [-1,1]){
   const u=X+s*1850
   if(!near(u,V,900))continue
   for(let r of [-1,1]){
    let a=u+r*15
    box(a,H,V,1,8,1,navy);box(a,H+7.92,V,1.3,.38,1.3,cream,solid)
    for(let j=0;j<7;j++)rect(u+r*23,V-19+5*j,11,.14,H+.079,W,solid)
    for(let j of [-1,1])carAt(u+23*r,V-6+j*6,PI*.5,j+4)
   }
   box(u,H+6,V,30,.28,8,0x475361)
   box(u,H+5.7,V+3.76,29,.29,.39,0xffd792,solid)
   box(u,H+5.7,V-3.76,29,.29,.39,0xffd792,solid)
   for(let r of [-1,1])sign(u,H+6.4,V+r*4,24,2.36,28)
   for(let j=0;j<4;j++){
    const q=u-s*(202+j*115)
    structure(q,V+80,96,59,18,0x87979e,glass[1],4,.67)
    box(q,H+18,V+80,99,1,61,cream)
    box(q,H,V+50,79,14,.4,0x39444d)
    for(let k=-4;k<=4;k++)box(q+8*k,H,V+49,.2,14,.16,0xc3bbad)
    sign(q,H+14.8,V+48,30,2.6,j%2?43:29)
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
  if(near(X+u,V,3200))airframe({x:X+u,y:H+alt,z:V+side,yaw,roll:0,pitch,alt,gear:alt<145,id:index===1?6:4,lights:true},true)
 }
 function airport(i){
  let X=field(i)
  rect(X,Z+52.5,4700,4305,H-.03,0x82936a,lawn|256,470,430)
  for(let s of [-1,1]){
   box(X+s*2349,-6,Z+52,2,H+6,4305,0x9a8771)
   box(X,-6,Z+(s>0?2204:-2099),4700,H+6,2,0x9a8771)
   roadLine(X+s*1850,Z+462,25,928)
   roadLine(X+s*1560,Z-965,20,1880)
  }
  Aviation.runways.forEach(([v,len],j)=>runway(X,v,len,j,i))
  rect(X,Z+283,4210,364,H,0xcecdcf,paving|256,370,40)
  departures(X);fieldServices(X)
  roadLine(X,Z+465,4660,30)
  roadLine(X,Z+655,4200,19)
  roadLine(X,Z+116,4698,20)
  if(i)roadLine(X+2150,Z+116,500,18)
  for(let j=0;j<5;j++){
   let u=X+(j-2)*480,V=Z+365
   const tint=[0x9bafbf,0x829cac,0xbcbfb8,0x91bcc5,0x99a3b1][j],h=17+(j%3)*3
   structure(u,V,340,108,h,tint,glass[1+j],15,h/18)
   box(u,H+h,V,351,1.3,123,0xe6e4df)
   structure(u,V-87,53,72,12,tint,glass[7],3,1)
   if(!near(u,V,1350))continue
   for(let b=-5;b<=5;b++){
    const q=u+b*30
    box(q,H+h+1.4,V,25,1+abs(b)*.45,124,0xd3d9de)
    box(q,H,V+56,1.3,h,1.2,0xe9e0d2)
    box(q,H+6,V+63,30.03,.57,18,cream)
    if(b%2===0){
     box(q,H+5,V-78,5,3.3,51,0xc8d6dc)
     box(q,H+4,V-103,10,5,7,0x576875)
     box(q,H,V-103,1.7,4,1.7,metal)
    }
    if(near(q,V,360)){
     box(q,H+9,V+54.5,25,6,1,navy)
     sign(q,H+10,V+55.1,23,4,30+j)
     for(let n=-1;n<2;n++)box(q+8*n,H,V+54,5,4,.87,0x36455a)
     box(q,H+2.4,V+107,2,.35,2,0xffba50,solid)
     if(b%2===0)carAt(q,V+71,PI/2,j)
    }
   }
   structure(u,Z+555,232,90,16,0x5c656e)
   for(let a=1;a<=5;a++)box(u,H+a*3.45,Z+555,234,.8,92,0xe4dac5)
   if(near(u,V,680))for(let n=-9;n<=9;n++)box(u+n*12,H,Z+509,.8,18,1,cream)
   sign(u,H+12,Z+508,18,3,42)
  }
  for(let j=0;j<12;j++){
   const u=X-1680+j*305,V=Z+810
   structure(u,V,225,138,21+j%2*5,0xb5c4cd,glass[j%7],9,1)
   box(u,H+22+j%2*5,V,232,1,144,0xd3dbe0)
   for(let n=-1;n<=1;n++)box(u+n*70,H,V-70,60,17,1,navy)
   sign(u,H+17,V-71,48,4,j%2?43:29)
  }
  for(let [k,o] of [[28,-1850],[29,-1330],[35,300],[44,1850],[45,1450]]){
   const u=X+o-(abs(o)===1850?Math.sign(o)*80:0),V=Z+(abs(o)===1850?160:520)
   structure(u,V,92,51,14,0x719198,glass[2],3,1)
   sign(u,H+8,V-26,38,4,k)
  }
  let tower=X-230
  structure(tower,Z+615,18,18,80,0xc1c6be)
  for(let j=0;j<3;j++)box(tower,H+80+j*4,Z+615,30+j*4,4,30+j*4,j===1?0x295776:cream)
  box(tower,H+92,Z+615,.45,19,.45,navy);box(tower,H+111,Z+615,1,1,1,0xff3c28,solid)
  box(X,H+10,Z+495,3830,1,6,0xe5dac5)
  for(let j=-22;j<=22;j++)box(X+j*86,H,Z+495,1.7,10,3,0xc3b7ae)
 }
 function airside(i){
  const X=field(i)
  for(let j=1;j<=2;j++){
   const [v,len]=Aviation.runways[j]
   if(Dispatch.plane?.lane!==j)pattern(X,Z+v,len,i,j)
  }
  for(let j=0;j<4;j++){
   let u=X+sin(clock*.018)*1760+j*20
   box(u,H+11,Z+495,19.7,3,3.8,cream)
   box(u,H+12,Z+495,19.8,1.18,3.88,teal)
  }
  for(let n=0;n<38;n++){
   let u=X-1740+(n*331+clock*(n%2?14:9))%3480,V=Z+(n%2?460:235)
   if(near(u,V,440)){
    box(u,H+.4,V,5,1.8,2,n%2?0xf2ab37:0xfdf3e7);box(u+1,H+1.3,V,1.6,.7,2.05,navy)
    for(let s of [-1,1])box(u+1.7*s,H,V,.7,.69,2.16,0x252126)
    if(n%3===0)for(let w=0;w<3;w++)box(u-5-w*3.6,H+.26,V,3,1.24,1.6,0x508ab5)
   }
  }
 }


 const facade=[0xc9987c,0xad6452,0xdabfa1,0x945e56,0xac7762,0x83594b]
 function buildingRow(a,b,k,dist){
  const detailed=dist<180,far=dist>390
  rect(a,b,142,142,H+.04,0xbdafa0,paving|256,19,19)
  for(let s of [-1,1])for(let t of [-1,1]){
   let u=a+s*47,v=b+t*36,j=(k+2+s+3*t+30)%6
   if(far){box(u,H,v,39,16+j*1.7,66,facade[j],glass[1+j],2,1);continue}
   for(let q=-2;q<=2;q++){
    const X=u+s*6,V=v+q*12.9,m=(j+q+6)%6,h=11.3+m*.86
    structure(X,V,25,12.73,h,0xfffaf1,facades[(m+(k%3))%4],1,1)
    box(X,H+h,V,25.4,.56,13,0x59443a)
    if(!detailed)continue
    let e=X+s*12.67
    box(e,H+.18,V,.55,3.8,12.55,facade[m])
    box(e+s*.33,H+1,V, .25,2.95,1.65,navy)
    for(let i=0;i<5;i++)box(e+s*(.35+.43*i),H,V,.46,1.15-i*.205,2.5,0xd4c2ae)
    for(let r of [-1,1]){
     line([e,H+2,V+r*1.16],[e+s*2.38,H+1,V+r*1.16],.053,0x201f21)
     for(let j=0;j<4;j++)box(e+s*j*.59,H,V+r*1.16,.067,2-.24*j,.067,0x201f21)
     box(e+s*.37,H+1.24,V+r*3.7,.12,2.21,2.66,0x26394b)
     box(e+s*.39,H+3.52,V+r*3.7,.28,.24,3.17,cream)
     for(let y=4.5;y<h-1.6;y+=3.05)box(e,H+y,V+r*3,.72,.25,3.8,0xc6b4a0)
    }
    if(q===0&&dist<135){carAt(a+s*73.5,V+9,s<0?0:PI,m)}
   }
  }
  if(k%4===0||a<U+2580){
   let h=32+6*(k%13)
   structure(a,b,44,72,h,0xd2d9d9,glass[k%9],2.4,h/21)
   box(a,H+h,b,46,1.65,74,cream)
   box(a,H+h+1,b,24,6,38,0x615e5a)
   if(!far)for(let i=5;i<h;i+=6)box(a,H+i,b,45.5,.38,73,0xeee1d0)
  }else rect(a,b,41,119,H+.08,0x89ab6e,lawn,5,13)
 }
 function roof(X,Y,V,w,d,col){
  for(let s of [-1,1]){
   quad([X-w,Y,V+d*s],[X+w,Y,V+d*s],[X+w,Y+5,V],[X-w,Y+5,V],dark(col,s<0?.74:1),shingles,5,3)
   tri([X+s*w,Y,V-d],[X+s*w,Y,V+d],[X+s*w,Y+5,V],0xd1bea3)
  }
 }
 function residence(X,V,i,s,rich,d){
  let w=rich?29+i%5*3:14+i%5,a=rich?22+i%3*4:13+i%2*4,h=rich?9+i%3*2:6+i%3
  let color=[0xefe8d6,0xbaa183,0xc9d2da,0xaa7860,0xf9e9d6][i%5],modern=i%3===0
  structure(X,V,w,a,h,color,modern?glass[5]:siding,modern?1.6:3,modern?.68:2)
  if(modern)box(X,H+h,V,w+2,.5,a+2,cream)
  else roof(X,H+h,V,w*.53,a*.54,0x785747)
  if(d>350)return
  for(let t of [-1,1]){
   let b=V+t*(a*.5+.03)
   for(let n=-1;n<=1;n++)for(let y=1;y<h-1.6;y+=3.5){
    let u=X+n*w*.28
    front(u,H+y-.16,b,3,2.4,cream)
    front(u,H+y,b+.026*t,2.71,2.1,0x35475b)
    front(u,H+y,b+.043*t,.1,2.1,cream)
    front(u,H+y+1.2,b+.045*t,2.77,.095,cream)
    if(n===0&&rich)box(u,H+y+2.24,b,3.78,.23,.75,cream)
   }
   if(i%2===0)box(X+t*w*.3,H+h-1,V,1.32,5,1.33,brick)
  }
  let e=X+s*w/2
  rect(X+s*21,V+9,36,8,H+.09,0xbaaf9e,paving,5,2)
  box(e,H,V,.35,3.66,1.87,navy)
  box(e+s*2,H+3.87,V,4.55,.27,7,cream)
  for(let r of [-1,1]){
   box(e+s*3.64,H,V+2.8*r,.34,3.87,.34,cream)
   for(let y=1;y<h-1.7;y+=3.5){
    box(e,H+y,V+r*a*.3,.25,2,3.6,0x2c445b)
    box(e,H+y+2,V+r*a*.3,.45,.15,4,cream)
   }
  }
  box(e-s*4,H,V+a/2+4,10,4.3,9,color)
  for(let k=0;k<2;k++)box(e+s*1.1,H+.07,V+a/2+2+4*k,.12,3.2,3.55,0x565150)
  if(rich){
   let q=X-s*26
   box(X-s*6,H,V-a/2-4,w*.79,h*.83,10,0xbeb5a6,glass[i%9],1.43,.42)
   box(X-s*6,H+h*.83,V-a/2-4,w*.8,.6,10.8,cream)
   rect(q,V,15,26,H+.097,cream,paving)
   rect(q,V,11,22,H+.12,0x46b7b8,lagoon,2,3)
   box(X+s*26,H,V-18-a/4,1.1,1.9,16,0x436542,hedging)
   for(let k of [-1,1]){
    box(X+s*26,H,V+6*k,1.3,2.62,1.3,color)
    box(X+s*26,H+2.62,V+6*k,1.03,.45,1.03,cream,solid)
   }
   if(i%2===0){
    rect(q,V+24,12,20,H+.12,0x3a8367)
    for(let u of [-1,1])rect(q+u*5.55,V+24,.12,19,H+.14,W)
    box(q,H+.13,V+24,11,.8,.09,W)
   }
  }
  if(d<136){
   treeAt(X+28*s,V-8,8+i%5,rich&&i%2===0)
   if(i%3)carAt(e+6*s,V+11,PI/2,i)
   if(!rich){box(X+s*24,H,V+12,.12,3.6,.12,navy);box(X+s*24,H+3.1,V+12,.17,1.25,1.8,W)}
  }
 }
 function resort(){
  const X=U+5910,V=Z-2800
  for(let j=0;j<3;j++){
   const a=X+92+j*40,b=V-105+j*92,h=50+18*j
   structure(a,b,48,78,h,0xd5e4e9,glass[5],3,h/17)
   for(let y=4;y<h;y+=4)box(a,H+y,b,51,.42,80,cream)
  }
  box(X+57,H+6,V,58,.9,64,cream);sign(X+27,H+4,V,28,3,37,true)
  for(let i of [-1,1])box(X+32,H,V+24*i,1,6,1,cream)
  for(let k=0;k<10;k++){
   if(k<6)treeAt(X+23,V+39*k-115,12,true)
   box(X+185,H,V-140+34*k,11,2.2,10,0xf7dfb5)
   box(X+185,H+2.2,V-140+34*k,12,.45,11,0x4b99ad)
  }
  rect(X+126,V+190,75,56,H+.13,0x50b5de,lagoon,5,4)
  rect(X+214,V,38,670,H+.08,0xf4d29a)
  for(let k=0;k<4;k++){
   const zz=V+k*48
   box(X+271,H-1,zz,80,1.1,4,0xbba080)
   for(let j=0;j<3;j++){
    let u=X+250+j*21
    oval(u,H,zz+9,8,1.6,3.35,W,10,4)
    box(u,H+1.3,zz+9,6,2,4,0x6b899e)
   }
  }
 }
 function links(){
  const X=U+5160,V=Z-2830
  rect(X+134,V,885,612,H+.07,0x76924c,lawn,80,61)
  structure(X,V,54,31,9,0xf0e9c3,glass[4],3,.42)
  roof(X,H+9,V,28,17,0x895c45)
  sign(X-28,H+5,V,24,3,36,true)
  for(let j=0;j<18;j++){
   let u=X-245+(j%6)*144,b=V-197+floor(j/6)*198,a=sin(j*3.73)*.3,first=E.size()
   let length=117+j*13%43
   if(j===8){u+=32;a=.01;length=133}
   rect(0,0,53,length,H+.112,0x91b467,lawn,4,11)
   rect(-34,0,4,193,H+.133,0xe2d3b6)
   oval(0,H+.09,length*.45,24,.31,20,0x95bf59,12,3)
   oval(20,H+.08,length*.3,12,.24,5,0xffe09c,10,3)
   if(j%3===0)oval(-13,H+.1,-16,13,.19,17,0x428eaa,12,3)
   box(0,H,length*.45,.16,4,.16,cream)
   tri([0,H+4,length*.45],[0,H+3,length*.45],[1.7,H+3.5,length*.45],0xf64f32,solid)
   E.pose(first,u,0,b,sin(a),cos(a))
  }
 }
 function island(){
  rect(U+4235,Z,3830,6520,H-.02,0x7b9864,lawn,383,650)
  const aerial=Dispatch.plane&&Dispatch.plane.alt>160
  let radius=aerial?2800:low?505:ultra?1190:835
  for(let j=0;j<=23;j++)roadLine(U+2400+j*160,Z,17,6416)
  for(let j=-20;j<=20;j++)roadLine(U+4200,Z+j*160,3800,17)
  // Give the driver's block priority before any distant detail.
  const cells=[],cx=(x-U-2480)/160,cz=(z-Z-80)/160,r=radius/160
  for(let u=max(0,ceil(cx-r));u<=min(22,cx+r);u++)for(let v=max(-20,ceil(cz-r));v<=min(19,cz+r);v++){
   if(u>=15&&v<=-16)continue
   const d=hypot(cx-u,cz-v)*160
   if(d<=radius)cells.push({u,v,d})
  }
  cells.sort((a,b)=>a.d-b.d)
  for(const {u,v,d} of cells){
   const a=U+2480+u*160,b=Z+80+160*v,k=u*43+v+20
   if(E.size()>margin&&d>204)break
   streetscape(a,b,k,u<7,u>=16)
   if(u<7)buildingRow(a,b,k,d)
   else{
    for(let j=0;j<4;j++){
     let s=j%2===0?-1:1,V=b+(j<2?-40:40)
     residence(a+36*s,V,(k*7+j)%15,s,u>=16,d)
    }
   }
   if(d<140)for(let s of [-1,1]){
    box(a+s*70,H,b-70,.18,8,.18,navy)
    box(a+s*70,H+8,b-70,.31,.26,3,cream,solid)
    for(let j=0;j<9;j++)rect(a-70,b-86+j*1.5,2.8,.63,H+.093,cream)
   }
  }
  if(near(U+5330,Z-2820,1300))links()
  if(near(U+5910,Z-2800,1370))resort()
 }
 function trafficFlow(){
  if(traffic&&x>U+2100){
   for(let j=-3;j<=3;j++){
    let a=U+clamp(round((x-U)/160)+j,15,38)*160
    for(let n=0;n<2;n++){
     let s=n?1:-1,V=Z+160*round((z-Z)/160)+s*((clock*10+j*33+500)%320-160)
     carAt(a+s*3,V,s>0?0:PI,abs(j+4*n))
    }
   }
  }
 }
 function kiosks(){
  for(let p of shops){
   if(!near(p.x,p.z,116))continue
   let X=p.x+5.25,V=p.z,Y=p.i?H:.17,c=inks[p.n%13]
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
   if(!near(p.x,p.z,140))continue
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
  const m=Aviation.types[s.id],L=m.length,S=m.span,R=L*(s.id===10?.056:s.id<2?.087:.062)
  const sp=sin(s.pitch),cp=cos(s.pitch),sr=sin(s.roll),cr=cos(s.roll),a=sin(s.yaw),b=cos(s.yaw)
  const base=s.y+R*(2.32-(s.gearLoad||0)*.35)
  function pt(u,y,z){
   const h=y*cr-u*sr,r=u*cr+y*sr,d=z*cp-h*sp
   return [s.x+b*r+a*d,base+y*0+h*cp+z*sp,s.z-a*r+b*d]
  }
  function tube(u,y,r,list,c,N){
   let last
   for(let [d,k,o=0] of list){
    const now=Array.from({length:N},(_,j)=>pt(u+r*k*cos(tau*j/N),y+o+r*k*sin(tau*j/N),d))
    if(last)for(let j=0;j<N;j++)quad(last[j],now[j],now[(j+1)%N],last[(j+1)%N],shadeColor(c,.83+.18*sin(tau*(j+.5)/N)))
    last=now
   }
  }
  const accent=[teal,brick,0xd3a233,0x224f66,0xd4ae64,0x393b4a,0x1764a6,teal,navy,0x115b60,0x893649][s.id]
  tube(0,0,R,[[-.51*L,.03,R*.65],[-.41*L,.4,R*.38],[-.27*L,.84],[-.14*L,1],[.26*L,1],[.36*L,.96],[.42*L,.78,-.12*R],[.46*L,.55,-.22*R],[.49*L,.31,-.31*R],[.5*L,0,-.34*R]],0xf7f6f0,ai?10:24)
  for(let k of [-1,1]){
   const w=S*k*.5,sweep=m.prop?.05:.23
   const wing=[[.42*R*k,0,.14*L],[w,.97*R,(.06-sweep)*L],[w,1.01*R,(-.013-sweep)*L],[.5*R*k,0,-.15*L]]
   quad(...wing.map(([u,h,d])=>pt(u,h-.3*R,d)),0xd3dce0)
   quad(...wing.map(([u,h,d])=>pt(u,h-.39*R,d)),0x7c8b96)
   quad(pt(w,R*.63,(.06-sweep)*L),pt(w,R*1.68,(-.01-sweep)*L),pt(w,R*1.65,(-.05-sweep)*L),pt(w,R*.6,(-.015-sweep)*L),accent)
   quad(pt(0,R*.32,-L*.32),pt(w*.38,R*.52,-L*.435),pt(w*.37,R*.52,-L*.49),pt(0,R*.31,-L*.448),0xe9e4df)
   quad(pt(0,R*.49,L*.43),pt(R*k*.87,R*.47,L*.39),pt(R*k*.61,R*.85,L*.32),pt(0,R*1.02,L*.36),0x173345)
   quad(pt(k*R*1.005,-R*.22,L*.31),pt(k*R*1.005,-R*.26,-L*.18),pt(k*R*1.005,-R*.06,-L*.18),pt(k*R*1.005,-R*.09,L*.31),accent)
   if(!ai){
    let count=s.id>=6?floor(L*.78):s.id<2?2:7
    for(let j=0;j<count;j++){
     let d=L*(.289-.44*j/count)
     quad(pt(R*k,R*.06,d),pt(R*k,R*.06,d-.24*L/count),pt(.978*R*k,R*.31,d-.24*L/count),pt(.978*R*k,R*.31,d),0x1b3449)
    }
    if(s.lights)box(...pt(w,R*.74,-sweep*L),.18,.18,.18,k<0?0xf9331c:0x27fa79,solid)
    for(const f of [0,1]){
     const inner=.08+.39*f,outer=inner+.35,drop=f?(s.aileron||0)*k*.25:-(s.flaps||0)*.19
     const tail=(t,d)=>pt(w*t,R*(-.31+t+d*drop+(s.spoilers?.38*d:0)),L*(-.15+(.137-sweep)*t-.034*d))
     quad(tail(inner,0),tail(outer,0),tail(outer,1),tail(inner,1),0x8294a1)
    }
   }
   if(s.gear){
    const u=R*k*1.36
    rod(pt(u,0,-L*.07),pt(u,-R*1.97,-L*.07),R*.077,R*.087,0x53555b)
    oval(...pt(u,-R*2,-L*.07),R*.19,R*.32,R*.32,0x191a1e,9,4)
   }
  }
  quad(pt(0,.4*R,-L*.31),pt(0,.1*L+1.18*R,-L*.451),pt(0,.1*L+R*1.18,-L*.505),pt(0,0,-L*.475),accent)
  quad(pt(-.12*R,.13*R,-L*.43),pt(0,.1*L+R*1.18,-L*.505),pt(.12*R,.13*R,-L*.43),pt(0,.1*L+1.18*R,-L*.45),accent)
  if(s.gear){
   rod(pt(0,0,L*.335),pt(0,-R*2,L*.335),.074*R,.07*R,metal)
   oval(...pt(0,-2.04*R,L*.335),.17*R,.27*R,.27*R,0x21232a,9,4)
  }
  const engines=s.id<3?[0]:s.id===10?[-.31,-.17,.17,.31]:[-.17,.17]
  for(let k of engines){
   let d=k===0?.48*L:(m.prop?.1:.045)*L,h=k===0?-.26*R:-.69*R,u=k*S
   tube(u,h,.48*R,[[d-L*.119,.62],[d-.083*L,1],[d,1],[d+.005*L,.87]],accent,14)
   tube(u,h,.422*R,[[d+.006*L,1],[d+.007*L,0]],0x171e27,14)
   if(m.prop)for(let j=0;j<3;j++){
    let t=tau*j/3+clock*(s.spool||0)*42
    rod(pt(u,h,d+.01*L),pt(u+sin(t)*R*1.5,h+cos(t)*R*1.5,d+.01*L),R*.1,R*.046,navy)
   }
  }
  if(s.alt<80)oval(s.x,H+.135,s.z,S*.26,.015,L*.29,0x53555b,12,2)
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
 let cache=null,epoch=0
 const invalidate=()=>{cache=null}
 function scene(s,plane){
  aircraft.length=0
  if(endless){invalidate();sites.length=trafficBoxes.length=0;return}
  const canReuse=E.size()===dynamicStart&&!race&&(plane||x>1540&&extension(x,z))
  const radius=plane?(plane.alt>140?225:50):23
  const mask=(plane?4+16*plane.lane:0)|(low?1:ultra?2:0)|(plane?.alt>160?8:0)
  margin=min(1730000,dynamicStart+(low?40000:70000))
  if(canReuse&&cache&&cache.mask===mask&&cache.start===dynamicStart&&near(cache.x,cache.z,radius)){
   E.rewind(cache.end)
   trafficBoxes.length=cache.parked
  }else{
   cache=null;sites.length=trafficBoxes.length=0
   if(plane||extension(x,z))rect(x,z,60000,60000,-6,0x214f70,2048)
   if(near(1680,4080,1200))access()
   for(let i=0;i<2;i++)if(near(field(i),Z,plane?12200:low?2760:3260))airport(i)
   if(x>U-4000)island()
   if(canReuse)cache={x,z,mask,epoch:++epoch,start:dynamicStart,end:E.size(),parked:trafficBoxes.length}
  }
  for(let i=0;i<2;i++)if(near(field(i),Z,plane?6000:low?2760:3260))airside(i)
  if(!plane&&x>U+2100){margin+=11000;trafficFlow()}
  if(!plane){
   kiosks()
   const job=s.job
   if(job)zone(Transit.locations[job.path[job.stage]],0x35ffc4)
   else for(const p of Transit.terminals)zone(p,gold)
   rig(s.car,yaw,Dispatch.doors,job&&[1,4,5].includes(job.kind)&&job.stage,Dispatch.trailer,height(x,z))
  }else if(plane.camera!==0&&plane.camera!==4)airframe(plane)
 }
 return {init,scene,cabEye,invalidate,get cache(){return cache},barriers,height,extension,surface,airframe,air,aircraft}
})()


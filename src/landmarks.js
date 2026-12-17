// The four civic squares use the same 160 m survey grid as Lands. Coordinates
// in each model are metres east, up and north from its block centre.
const AureliaSights=(()=>{
 const {U,Z,H}=Transit
 const lots=[
  [0,0,'Wavecrest Hall','Music'],
  [4,16,'North Quay Wheel','Amusement'],
  [12,-10,'Orchid Gardens','Botanical'],
  [18,8,'Meridian Spire','Lookout']
 ].map(([i,j,name,type])=>({i,j,name,type,x:U+2400+160*i,z:Z+80+160*j}))
 const ivory=0xf4eee0,tile=0xe5d6bd,steel=0x303c45,bronze=0xbd8555,rust=0xcf6b3d
 const amber=0xffd28c,deep=0x112c38,cool=0xb4e8ec
 const hubY=46.2
 const cache=lots.map(()=>[])
 let spinning=false
 // Keep templates in the engine's interleaved triangle layout. The driver
 // can cross several road tiles without rebuilding arches or glazing.
 function atelier(id,lod){
  const detail=lod===2,mid=lod!==0,lot=lots[id]
  const X=lot.x+80,V=lot.z
  let data=new Float32Array((detail?9600:mid?2650:560)*22),flags=new Int32Array(data.buffer),ptr=0
  const blocks=[]
  function vert(v,u,t){
   data[ptr++]=X+v[0];data[ptr++]=H+v[1];data[ptr++]=V+v[2]
   data[ptr++]=u;data[ptr++]=t;ptr++
  }
  function face(a,b,c,color,mat=0,shade=1,u=1,v=1,last=false,inset=0){
   if(ptr+22>data.length){
    const next=new Float32Array(data.length+22*2048)
    next.set(data);data=next;flags=new Int32Array(data.buffer)
   }
   vert(a,inset,inset);vert(b,u,last?v:inset);vert(c,last?inset:u,v)
   data[ptr++]=(color>>16)*shade
   data[ptr++]=(color>>8&255)*shade
   data[ptr++]=(color&255)*shade
   flags[ptr++]=mat
  }
  function panel(a,b,c,d,col,mat=0,shade=1,u=1,v=1){
   face(a,b,c,col,mat,shade,u,v);face(a,c,d,col,mat,shade,u,v,true)
  }
  // A column is specified by the centre of its foot and its full spans.
  function block(x,y,z,w,h,d,c,m=0,u=1,v=1){
   const a=x-w/2,b=x+w/2,t=y+h,l=z-d/2,r=z+d/2
   if(h){
    panel([a,t,l],[a,t,r],[a,y,r],[a,y,l],c,m,.97,u,v)
    panel([b,t,l],[b,t,r],[b,y,r],[b,y,l],c,m,.75,u,v)
    panel([a,t,l],[b,t,l],[b,y,l],[a,y,l],c,m,.83,u,v)
    panel([a,t,r],[b,t,r],[b,y,r],[a,y,r],c,m,.91,u,v)
   }
   panel([a,t,r],[b,t,r],[b,t,l],[a,t,l],c,h?m&solid:m,1,u,v)
  }
  function obstacle(x,z,w,d){blocks.push([X+x,V+z,w,d])}
  function cylinder(x,y,z,dx,dz,h,topX,topZ,col,m=0,n=16,cap=true){
   const pt=(a,t)=>[x+(t?topX:dx)*cos(a),y+(t?h:0),z+(t?topZ:dz)*sin(a)]
   let a=pt(0,1),b=pt(0,0)
   for(let k=1;k<=n;k++){
    const t=tau*k/n,c=pt(t,1),d=pt(t,0)
    if(h)panel(a,c,d,b,col,m,.84-.14*cos(t),1,1)
    if(cap)face([x,y+h,z],a,c,col,h?m&solid:m)
    a=c;b=d
   }
  }
  function ring(x,y,z,rx,rz,w,c,m=0,n=24,from=0,to=tau){
   const p=(a,l)=>[x+(rx-l)*cos(a),y,z+(rz-l)*sin(a)]
   let a=p(from,0),b=p(from,w)
   for(let k=1;k<=n;k++){
    const t=from+(to-from)*k/n,d=p(t,0),e=p(t,w)
    panel(a,d,e,b,c,m)
    a=d;b=e
   }
  }
  // Crossed strips are enough for steel wires. Reserve round sections for
  // members that actually change silhouette viewed from a passing car.
  function cable(a,b,w,c,m=0,axis=1,both=false){
   function offset(p,l,t){const q=p.slice();q[l]+=t;return q}
   panel(offset(a,axis,-w),offset(b,axis,-w),offset(b,axis,w),offset(a,axis,w),c,m)
   if(!both)return
   const i=(axis+1)%3,j=(axis+2)%3,l=abs(a[i]-b[i])<abs(a[j]-b[j])?i:j
   panel(offset(a,l,-w),offset(b,l,-w),offset(b,l,w),offset(a,l,w),c,m)
  }
  function tube(a,b,r,R,color,m=0,n=6){
   let i=b[0]-a[0],j=b[1]-a[1],k=b[2]-a[2]
   const length=hypot(i,j,k)
   if(length<.0001)return
   i/=length;j/=length;k/=length
   const side=hypot(i,k),p=side>1e-5?k/side:1,q=side>1e-5?-i/side:0
   const v=(t,s,o)=>{
    const A=cos(t)*s,B=sin(t)*s
    return [o[0]+p*A+q*j*B,o[1]+(k*p-i*q)*B,o[2]+q*A-p*j*B]
   }
   let A=v(0,r,a),B=v(0,R,b)
   for(let j=1;j<=n;j++){
    const t=j*tau/n,C=v(t,R,b),D=v(t,r,a)
    panel(A,B,C,D,color,m,m===solid?1:.84+.15*sin(t))
    A=D;B=C
   }
  }
  // Each planting uses the existing leaf and bark textures. The branches
  // fan out with the crown, so the parkland is visible from above as well.
  function tree(x,z,h,kind=0){
   if(!detail)return
   const pine=kind===5,a=x*13+z*.7
   const point=(u,v,t)=>[x+u*h*cos(t),.2+h*v,z+u*h*sin(t)]
   const color=pine?0x49705b:[0x80a452,0x698341,0xce96cf][kind]
   const w=.021*h
   tube(point(0,0,a),point(.017,pine?.85:.61,a),w,w*.37,0xb1835a,bark,4)
   for(let i=0;i<5;i++){
    const k=a+i*2.4,m=pine?.26+i*.12:.37+.04*i
    const base=point(.017,m,a),top=point(pine?.11:.17,m+(pine?.034:.18),k)
    if(!pine)cable(base,top,w*.48,0x735438,0,2)
    for(let j=0;j<5;j++){
     const t=k+j*1.29,c=cos(t),s=sin(t)
     const r=pine?.215-.021*i:.214+.043*sin(a+3*j+i)
     const d=pine?r*.83:.20
     const o=pine?point(.015,m+.22,k):top
     const e=pine?-.19:.12+.14*cos(t+.8)
     const corner=(u,v)=>[o[0]+h*(c*r*u-s*d*v),o[1]+h*(e*u+.067*v),o[2]+h*(s*r*u+c*d*v)]
     panel(corner(1,-1),corner(1,1),corner(-.56,1),corner(-.56,-1),color,sprays[pine?1:0]|cut,.85+.074*i+.11*c)
    }
   }
  }
  function seat(x,z){
   block(x,.15,z,.92,.39,4.5,steel)
   for(let i=-1;i<=1;i++)block(x+i*.32,.55,z,.3,.09,4.7,0xcf9266,cedar,1,4)
   block(x+.41,.64,z,.12,.52,4.69,0xbd754d,cedar,1,4)
  }
  function beacon(x,z,h=5.5){
   block(x,.16,z,.39,.56,.39,steel)
   block(x,.7,z,.14,h-.7,.14,steel)
   block(x,h,z,.52,.27,.52,amber,solid)
   block(x,h+.27,z,.8,.12,.8,steel)
  }
  function bed(x,z,a,b){
   block(x,.15,z,a,.42,b,tile,stone,2)
   block(x,.57,z,a-.4,.48,b-.4,0xbacc83,hedging,3,1)
  }
  function basin(x,z,w,d){
   block(x,.15,z,w,.43,d,0xa19481,stone,w/6,.2)
   block(x,.59,z,w-.82,0,d-.82,0x85bac4,lagoon,w/7,d/7)
   obstacle(x,z,w,d)
   if(detail)for(let s of [-1,1])block(x+s*(w/2-.33),.58,z,.11,.026,d-.42,cool,solid)
  }
  function civicSquare(){
   // A running curb at the same height as the adjoining footway. Leave
   // the road, four corner crossings and every job approach unobstructed.
   block(0,.128,0,140,0,140,0xd2cab9,paving,23,23)
   block(0,.151,0,128,0,128,0xefe8d6,paving,18,18)
   if(!mid)return
   for(let s of [-1,1]){
    block(69.8*s,.04,0,.4,.13,140,ivory)
    block(0,.04,69.8*s,139.2,.13,.4,ivory)
    block(62*s,.165,0,.27,0,124,steel)
    block(0,.166,62*s,124,0,.27,steel)
    for(let t of [-1,1]){
     block(53*s,.168,48*t,12,0,25,0xd1dfad,lawn,2,4)
     tree(54*s,53*t,8.9,id===2?5:0)
     tree(54*s,42*t,7.5,id===2?5:1)
     if(!detail)continue
     seat(47*s,47*t)
     for(let j of [28,57])beacon(s*58,j*t)
     bed(s*52,t*33,10,2.5)
     for(let k=0;k<3;k++){
      const u=s*54,v=t*(37.5+10*k)
      block(u,.176,v,8,.042,.3,0xb5ae9f)
     }
    }
   }
  }
  // Physical letters face the west approach. This is a compact monoline
  // alphabet for the four names, independent of the sign texture atlas.
  function nameplate(str,color){
   const glyph={
    A:['002640','1232'],C:['4536160501103041'],D:['00062645412000'],E:['46060040','0323'],
    H:['0006','4046','0343'],I:['062646','2620','0040'],L:['060040'],M:['0006234640'],
    N:['00064046'],O:['103041453616050110'],P:['00063645443303'],Q:['103041453616050110','2240'],
    R:['00063645443303','2340'],S:['46160504133342413000'],T:['0646','2620'],U:['060110304146'],
    V:['062046'],W:['0610233046'],Y:['062346','2320']
   }
   const y=.9,u=-54.4,z=-10,s=.23,span=(str.length*6-2)*s
   block(u+.42,.16,z,.84,2.68,span+2.7,deep)
   block(u+.42,2.84,z,.99,.098,span+2.88,bronze)
   block(u-.04,.53,z,.05,.071,span+.86,color,solid)
   for(let n=0;n<str.length;n++){
    const rows=glyph[str[n]]
    if(!rows)continue
    for(const row of rows)for(let j=2;j<row.length;j+=2){
     const a=+row[j-2],b=+row[j-1],c=+row[j],d=+row[j+1]
     const k=.086/hypot(c-a,d-b),v=(d-b)*k,h=(c-a)*k
     const p=(i,r,e)=>[u-.056,y+s*r+h*e,z+span/2-(6*n+i)*s+v*e]
     panel(p(a,b,1),p(c,d,1),p(c,d,-1),p(a,b,-1),ivory,solid)
    }
   }
   obstacle(u+.42,z,.84,span+2.7)
  }
  function concert(){
   // Three fluted ceramic roofs sweep back to a common foyer. Each front
   // glass wall follows the changing overhang of its own leading rib.
   const n=detail?20:mid?14:8,m=detail?9:mid?6:3
   block(4,.15,0,81,2.32,76,0xc8b69f,stone,12,.5)
   obstacle(4,0,81,76)
   block(5,2.48,0,72,6,70,0xb9d2d6,glass[8],3,.34)
   block(5,8.47,0,74,.76,72,steel)
   block(5,9.22,0,75,.32,73,ivory)
   for(let s of [-1,1,0]){
    const w=s?10.7:13.1,offset=s*24.9,height=s?18.7:28.6,front=s?-20:-26.5
    const roof=(k,j,dy=0)=>{
     const u=k*2/n-1,t=j/m,arch=cos(PI*.5*u),flare=1-t
     return [front+(40-front)*t-arch*flare*(s?9.7:12.1),
      9.6+arch*height*(.12+.88*flare**.86)+1.3*sin(PI*t)+dy,offset+w*u*(1-.14*t)+s*1.35*t]
    }
    for(let k=0;k<n;k++){
     const A=roof(k,0),B=roof(k+1,0),C=[front+1,9.42,B[2]],D=[front+1,9.42,A[2]]
     panel(A,B,C,D,0xbcd6da,glass[1],.97,.2,.89)
     if(mid){
      tube(A,D,.17,.29,bronze,0,3)
      tube(A,B,.61,.61,ivory,0,5)
     }
     if(detail){
      for(let i=1;i<5;i++){
       const point=(a,b)=>a.map((v,j)=>v+(b[j]-v)*i/5)
       cable(point(A,D),point(B,C),.095,steel,0,1,true)
      }
      const edge=p=>[p[0]-.61,p[1]-.18,p[2]]
      tube(edge(A),edge(B),.127,.127,amber,solid,4)
     }
     for(let j=0;j<m;j++){
      const a=roof(k,j),b=roof(k+1,j),c=roof(k+1,j+1),d=roof(k,j+1)
      const ratio=.71+.24*sin(PI*(k+.5)/n)+.045*cos(k*3.14)
      panel(a,b,c,d,0xfff7e9,0,ratio)
      if(detail&&k%2===0)cable([a[0],a[1]+.09,a[2]],[d[0],d[1]+.09,d[2]],.096,0xc1b5a2,0,2,true)
      if((!j&&mid)||(detail&&j%4===0))cable(a,b,.063,0xcabca9,0,1,true)
     }
     const u=roof(k,m),v=roof(k+1,m)
     panel(u,v,[40,9.5,v[2]],[40,9.5,u[2]],0xd0d8d4,glass[1],1,.21,.29)
    }
    for(let k of [0,n])for(let j=0;j<m;j++){
     const a=roof(k,j),b=roof(k,j+1)
     panel(a,b,[b[0],9.4,b[2]],[a[0],9.4,a[2]],bronze)
    }
   }
   if(!mid)return
   for(let i=0;i<12;i++)block(-42.45+i*.51,.15+i*.19,0,.536,.19,60,0xd7c6b5)
   obstacle(-39.5,0,6.5,60)
   for(let s of [-1,1]){
    basin(-50,s*26,11,13)
    for(let i=0;i<8;i++){
     const z=s*(1.95+i*4.35)
     block(-31.13,2.47,z,.64,5.96,.39,0xd4d7d1)
     block(41.03,2.47,z,.35,5.91,.23,steel)
    }
    block(-34,6.89,s*16,6.5,.37,28,0xb8774c)
    for(let q of [-1,1])block(-36.73,2.45,s*16+q*12,.21,4.47,.21,steel)
    block(3,.19,s*46,67,0,12,0xc6deb1,lawn,11,2)
    for(let i=-2;i<=2;i++)tree(3+i*14,46*s,6.83+.9*cos(i),2)
    if(detail){
     block(-37.28,7.12,s*16,.12,.105,28,amber,solid)
     block(-31.37,5.57,s*16,.1,.164,28,0xf4c889,solid)
     // Add a handrail to each stair flight at the four foyer entrances.
     for(let z of [8,23]){
      tube([-42.46,1.36,z*s],[-36.56,3.49,z*s],.069,.069,steel,0,4)
      for(let j of [0,5,11]){
       const y=.34+j*.19
       tube([-42.4+.51*j,y,z*s],[-42.4+.51*j,y+1.05,z*s],.055,.055,steel,0,3)
      }
      block(-31.28,2.48,z*s,.17,3,3.51,0x849ca9,glass[0],.29,.15)
      block(-31.4,3.64,z*s,.063,.101,3.53,bronze)
     }
     for(let k=-4;k<=4;k++)block(5+k*7.5,2.48,s*35,.69,5.97,.77,bronze)
     for(let k=0;k<5;k++){
      const y=1+2.45*cos(k*PI/4)**2
      tube([-50,.6,26*s+2*k-4],[-50,y,26*s+2*k-4],.14,.036,0x84b9bb,solid,5)
     }
    }
   }
   if(detail)nameplate('WAVECREST',amber)
  }
  function wheel(){
   // A pair of triangulated steel rims encloses the spokes. Cabin axes
   // sit between the rims and the counterweighted floors stay level.
   const n=detail?72:mid?48:32
   const pt=(a,r,q)=>[5+q,hubY+cos(a)*r,sin(a)*r]
   for(let s of [-1,1]){
    const t=3.2*s
    for(let i=0;i<n;i++){
     const a=tau*i/n,b=tau*(i+1)/n
     if(detail){
      for(let k of [41,38.7])tube(pt(a,k,t),pt(b,k,t),.41,.41,ivory,0,4)
      const A=pt(a,41,t),B=pt((a+b)/2,38.7,t),C=pt(b,41,t)
      cable(A,B,.14,0xdde3e6,0,0,true);cable(B,C,.14,0xdde3e6,0,0,true)
      const p=3.64*s
      panel(pt(a,40.78,p),pt(b,40.78,p),pt(b,41.22,p),pt(a,41.22,p),s<0?cool:amber,solid)
      if(!(i%3)){
       tube(pt(a,41,0),pt(a,41,t),.23,.23,steel,0,4)
       tube(pt(a,38.7,t),pt(b,41,-t),.096,.096,0xc7d0d8,0,3)
      }
     }else{
      panel(pt(a,38.7,t),pt(a,41,t),pt(b,41,t),pt(b,38.7,t),ivory)
      if(mid){
       panel(pt(a,41.15,t),pt(a,41.15,0),pt(b,41.15,0),pt(b,41.15,t),0xbbcbc7)
       panel(pt(a,40.65,t*1.02),pt(a,41,t*1.02),pt(b,41,t*1.02),pt(b,40.65,t*1.02),cool,solid)
      }
     }
    }
    for(let k of [-1,1]){
     const toe=[5+12*s,1.25,23*k],top=[5+5.8*s,hubY,0]
     tube(toe,top,2.18,1.19,0xf6f2e8,0,mid?9:4)
     block(toe[0],.14,toe[2],6,1.62,6,0xb5b3a9)
     obstacle(toe[0],toe[2],6,6)
     if(mid){
      tube([toe[0]+2.16*s,2,toe[2]],[5+7.05*s,hubY,0],.171,.142,amber,solid,4)
      tube([toe[0],2,toe[2]],[toe[0],5,6*k],.54,.45,0x9ba3ae)
     }
    }
    tube([5,hubY,0],[5+s*7.4,hubY,0],1.87,3.46,steel,0,mid?20:6)
    if(mid){
     tube([5+s*7.41,hubY,0],[5+s*8.26,hubY,0],3.54,2.56,bronze,0,20)
     tube([5+s*8.26,hubY,0],[5+s*8.64,hubY,0],2.57,.004,cool,solid,20)
     tube([5+s*12,2,-23],[5+s*12,2,23],.91,.91,ivory,0,6)
    }
   }
   // Loading platform, glass ticket pavilion and striped sun shades.
   block(5,.13,0,26,2.6,36,steel)
   block(5,2.73,0,26.33,.45,36.45,ivory)
   obstacle(5,0,26.33,36.45)
   if(!mid)return
   block(-20,.15,0,14,4,20,0xdbe7f3,glass[1],1,.17)
   block(-20,4.15,0,16,.36,22,0xb15534)
   block(-20,4.52,0,16,.17,22,ivory)
   obstacle(-20,0,14,20)
   for(let s of [-1,1]){
    for(let k=0;k<7;k++)block(5,.18+.42*k,22*s-k*.56*s,13,.44,.67,tile)
    block(-30,.18,31*s,19,0,25,0xccd6a4,lawn,2,3)
    block(35,.18,31*s,17,0,22,0xccd6a4,lawn,2,3)
    if(s===-1)ring(5,.184,0,45,50,2.6,0xb6a18b,paving)
    for(let t of [-1,1]){
     tree(t*29,49*s,9.5,1)
     tree(t*37,43*s,10.1)
     tree(t*40,29*s,7.3,2)
    }
   }
   if(!detail)return
   for(let i=-3;i<=3;i++){
    const z=i*2.84
    block(-27.2,.16,z,.33,4.04,.26,steel)
    for(let s of [-1,1]){
     block(5+s*6,3.17,z,.16,1.38,.18,steel)
     block(5+s*6,4.56,z,.16,.13,2.85,steel)
    }
    block(-27.7,3.56,z,1.74,.13,2.81,i%2?ivory:rust)
   }
   for(let s of [-1,1])for(let k=-2;k<=2;k++){
    const x=5+k*6,v=39*s
    block(x,.19,v,5.4,2.53,5,0x21353a,cedar,2,1)
    block(x,2.72,v,5.7,.22,5.4,ivory)
    obstacle(x,v,5.7,5.4)
    for(let q=-3;q<=3;q++){
     const f=k+s+6
     const c=q%2?ivory:[0x9c4338,0x29a48c,0x33738d][f%3]
     panel([x+q*.8-.4,3.26,v+2.7],[x+q*.8+.4,3.26,v+2.7],[x+q*.8+.4,5,v],[x+q*.8-.4,5,v],c)
     panel([x+q*.8-.4,3.26,v-2.7],[x+q*.8+.4,3.26,v-2.7],[x+q*.8+.4,5,v],[x+q*.8-.4,5,v],c)
    }
    block(x,2.94,v,5.63,.38,5.02,0x542716)
    block(x,2.68,v-2.52*s,4.72,.13,.1,amber,solid)
   }
   nameplate('NORTH QUAY',cool)
  }
  // The rotor is authored at zero phase and rotated in motion() without
  // new geometry or a changing collision footprint on the loading apron.
  function rotor(){
   const pivots=[],n=mid?24:12
   for(let k=0;k<n;k++){
    const t=tau*k/n,y=40*cos(t),z=40*sin(t)
    const x=5
    for(let s of (mid?[-1,1]:[-1])){
     const a=[x+s*2.63,hubY,0],b=[x+s*2.92,hubY+y,z]
     if(detail)tube(a,b,.158,.139,0xc3cbd3,0,3)
     else{
      const pt=(v,d)=>[v[0],v[1]-sin(t)*d,v[2]+cos(t)*d]
      panel(pt(a,-.2),pt(b,-.2),pt(b,.2),pt(a,.2),ivory)
     }
    }
    pivots.push({at:ptr,y,z})
    const c=k%3===0?rust:k%3===1?0xeaa237:0x357d8e
    if(mid){
     block(x,hubY+y-2.95,z,4.55,.42,3.23,c)
     block(x,hubY+y-2.95,z,4.55,0,3.23,steel)
     block(x,hubY+y-2.53,z,4.36,1.85,3.1,0x223d52)
     block(x,hubY+y-.68,z,4.55,.42,3.23,c)
     if(detail){
      block(x,hubY+y-.26,z,6.4,.35,.64,steel)
      for(let side of [-1,1]){
       const onscreen=x+2.21*side
       cable([onscreen,hubY+y-2.5,z],[onscreen,hubY+y-.66,z],.1,0xc6d4d9,0,2)
       cable([onscreen,hubY+y-.89,z-1.5],[onscreen,hubY+y-.89,z+1.5],.12,amber,solid)
       // Exposed axle lamps travel with the cabin, outside the truss.
       const pin=r=>[x+3.7*side,hubY+y+.46*sin(r),z+.46*cos(r)]
       for(let i=0;i<6;i++)
        face([x+3.7*side,hubY+y,z],pin(tau*i/6),pin(tau*(i+1)/6),k%3?amber:cool,solid)
      }
     }
    }else block(x,hubY+y-2.95,z,4.4,2.7,3.5,c)
    pivots[k].end=ptr
   }
   return pivots
  }
  function conservatory(){
   block(0,.171,0,121,0,121,0xc5d5a0,lawn,14,14)
   block(-2,.188,0,114,0,9,0xe9dac1,paving,19,1.5)
   block(-27,.196,0,6,0,57,tile,paving,1,9)
   function geode(cx,cz,r,large){
    const n=detail?(large?24:15):mid?14:9
    const bands=detail?(large?6:5):mid?4:3
    const h=large?5.71:3.14
    const bottom=.214
    cylinder(cx,bottom,cz,r+1.4,r+1.4,1,r+1.4,r+1.4,0xb6a489,stone,n)
    cylinder(cx,bottom+1,cz,r,r,h-1,r,r,0xb3dccf,glass[8],n,false)
    if(mid){
     ring(cx,.221,cz,r+3.76,r+3.76,2.85,0xd5bca4,paving,n)
     cylinder(cx,bottom+h-.13,cz,r+.39,r+.39,.46,r+.39,r+.39,ivory,0,n,false)
     for(let i=0;i<n;i++){
      const a=tau*i/n
      block(cx+r*cos(a),bottom+1,cz+r*sin(a),.57,h-1,.57,ivory)
     }
    }
    // Collision bands approximate the circular plinth instead of blocking
    // the entire bounding square and the path beside the botanical hall.
    for(let j=-4;j<=4;j++){
     const R=r+1.3,step=2*R/9
     obstacle(cx,cz+j*step,2*sqrt(R*R-(j*step)**2),step)
    }
    // Alternating rotated latitudes form a triangular steel and glass grid.
    function node(i,k){
     const a=tau*(i+(k%2)*.5)/n,t=PI*k*.5/bands
     return [cx+r*cos(a)*cos(t),bottom+h+.91*r*sin(t),cz+r*sin(a)*cos(t)]
    }
    function pane(a,b,c,col,s){
     if(!detail){face(a,b,c,col,0,s);return}
     const center=a.map((p,j)=>(p+b[j]+c[j])/3)
     const interior=p=>p.map((q,j)=>q+(center[j]-q)*.064)
     const A=interior(a),B=interior(b),C=interior(c)
     // Sample just one pane of solar glass. The shader reflects the sky
     // across the faceted dome without repeating rectangular frames on it.
     face(A,B,C,col,glass[8],s,.125,.126,false,.03)
     panel(a,b,B,A,ivory);panel(b,c,C,B,0xb8d0d5);panel(c,a,A,C,ivory)
    }
    for(let k=0;k<bands;k++){
     for(let i=0;i<n;i++){
      const t=tau*i/n,v=sin(i*153.7+k*41)
      const a=node(i,k),b=node(i+1,k),c=node(i+(k%2),k+1),d=node(i+1+(k%2),k+1)
      const side=.8-.14*cos(t)+v*.11
      const C=!detail?(k===0?0x417467:k<bands*.45?0x518b87:k<bands*.73?0x72a3aa:0xa4ced6):
       k===0?0x88efca:k<bands*.45?0xa3eed8:k<bands*.73?0xbefaff:0xe9feff
      pane(a,b,c,C,side)
      if(k<bands-1)pane(c,b,d,C,.91*side)
      if(detail&&i%(large?6:5)===0)tube(a,c,.145,.14,0x97c6c3,solid,4)
      if(mid&&k===0){
       const out=p=>[p[0]+(p[0]-cx)*.01,p[1]+.47,p[2]+(p[2]-cz)*.01]
       cable(out(a),out(b),.126,0xffddad,solid)
      }
     }
    }
   }
   geode(12,0,26.35,true)
   for(let s of [-1,1]){
    geode(-21.5,32*s,16.6,false)
    block(-13,.22,14*s,9,3.2,10,0xb3dce2,glass[1],.44,.2)
    block(-13,3.42,14*s,9.32,.22,10.3,ivory)
    obstacle(-13,14*s,9,10)
    if(!mid)continue
    tree(13,51*s,11,5)
    tree(29,49*s,9.1,0)
    tree(38,41*s,8.2,1)
    tree(-40,18*s,9.7,2)
    tree(47,7*s,11,5)
    // Tiered, elliptical beds flanking the visitors' court.
    cylinder(13,.19,40*s,19,8,.78,19,8,0xd8bfaa,stone,22)
    cylinder(13,.97,40*s,18.53,7.54,.36,17.9,7.09,0x4d874c,0,22)
    ring(13,1.35,40*s,17.61,6.94,2.15,s>0?0xe87f63:0xbe7799,0,24)
    ring(13,1.37,40*s,14.3,3.72,2.21,s>0?0xf2ce7a:0xd8c2b3,0,24)
    obstacle(13,40*s,35,14)
    if(!detail)continue
    for(let j=0;j<18;j++){
     const a=tau*j/18,k=sin(a*7)
     cylinder(13+15.8*cos(a),1.36,40*s+5.4*sin(a),1.24,1.01,.73+.22*k,.57,.61,j%3?0x4f7b45:0xcb7968,0,4)
    }
    for(let j=0;j<5;j++){
     block(27+j*4.4,.19,28*s,4.04,0,1.84,0xd5baa6)
     block(-43,.193,(4+j*4.4)*s,2.3,0,3.9,0xe0c69e)
    }
    bed(-49,20*s,4.66,9)
    seat(-36,6*s)
   }
   // The entry canopy is a physical arcade that connects the domes.
   block(-17,.18,0,14,5.35,10,0xb3e3e1,glass[8],.88,.19)
   block(-17,5.53,0,16,.43,12,0xc6914e)
   obstacle(-17,0,14,10)
   if(detail){
    block(-25,4.43,0,7.5,.25,10,0xfff3cd)
    for(let s of [-1,1]){
     block(-28.54,.2,4.81*s,.22,4.32,.22,steel)
     for(let j=0;j<=4;j++)block(-24.11,.2,1.1*j*s,.24,5.34,.09,bronze)
    }
    nameplate('ORCHID',0xf0b6d9)
   }
  }
  function tower(){
   // Triple helical buttresses lift a stepped, copper-edged sky deck.
   const x=6,n=detail?38:mid?24:12
   const shaft=(y,w,h,r,c,m=0,cap=false)=>cylinder(x,y,0,w,w,h,r,r,c,m,n,cap)
   shaft(.17,32,.74,32,tile,stone,true)
   shaft(.91,25,9.3,23,0xc2cfe9,glass[0])
   shaft(10.21,26,.7,26,ivory,0,true)
   shaft(10.91,10.61,58,5.51,0xa0c7dc,glass[1])
   shaft(68.91,5.51,37.63,6.64,steel)
   shaft(98,6.45,12,22.64,0xb7a496)
   shaft(110,22.64,1.5,24,bronze)
   shaft(111.5,24,6,25.4,0xd0e3ef,glass[8])
   shaft(117.5,25.4,.9,26,ivory)
   shaft(118.4,26,1.7,19,0xcda371)
   shaft(120.1,19,4.75,17.8,0xc4d4dc,glass[1])
   shaft(124.85,18.49,2.1,5.8,0xdabfa1,0,true)
   shaft(126.95,5.35,10.11,3.18,ivory)
   shaft(137.06,3.18,23,.43,steel)
   shaft(160.06,.43,13,.13,rust,0,true)
   obstacle(x,0,51,41)
   obstacle(x,0,40,56)
   const flights=detail?21:mid?10:4
   for(let k=0;k<3;k++){
    function position(j,offset=0){
     const t=j/flights,r=8.2+14*(1-t)**3+8.2*t**6,a=tau*(k/3+t*.279)+offset
     return [x+cos(a)*r,10.9+t*96.9,r*sin(a)]
    }
    for(let j=0;j<flights;j++){
     const a=position(j),b=position(j+1),r=2.56-1.19*j/flights
     tube(a,b,r,r-1.19/flights,ivory,0,detail?8:4)
     if(detail){
      const p=position(j,.17),q=position(j+1,.17)
      tube(p,q,.32,.32,bronze,0,4)
      tube(position(j,-.185),position(j+1,-.185),.15,.15,amber,solid,4)
      if(j%3===0)tube(a,[x,a[1],0],.39,.47,steel,0,5)
     }
    }
   }
   const horizon=(y,r,h,c)=>shaft(y,r,h,r,c,solid)
   if(!mid){
    horizon(111.5,24.27,.87,amber)
    horizon(173.06,.96,.96,0xfa5b31)
    return
   }
   horizon(111.13,23.99,.23,amber);horizon(117.92,25.94,.24,cool)
   horizon(173.06,.48,.96,0xfa5b31)
   for(let j=0;j<6;j++)horizon(138+j*3.58,3.24-.42*j,.39,j%2?amber:0xf15439)
   for(let s of [-1,1]){
    for(let k of [-1,1]){
     tree(31*s,44*k,8.1,0);tree(45*s,31*k,7.8,2)
    }
    basin(-34,s*24,12,19)
    block(5,.17,49*s,35,0,17,0xb1d593,lawn,6,3)
    if(detail)for(let j=-1;j<=1;j++)tree(5+j*12,49*s,12,5)
   }
   for(let i=0;i<4;i++)ring(x,.172+i*.002,0,33.8+i*2.21,33.8+i*2.21,.43,0xb7906e)
   if(!detail)return
   for(let i=0;i<n;i++){
    const a=tau*i/n
    const p=(r,y)=>[x+r*cos(a),y,r*sin(a)]
    tube(p(24,111.5),p(25.45,117.55),.14,.14,ivory,0,4)
    tube(p(25,.92),p(23,10.2),.29,.23,bronze,0,5)
    tube(p(18.97,120),p(17.87,124.85),.147,.143,steel,0,4)
    tube(p(22.61,110),p(6.38,98.56),.23,.07,ivory,0,4)
    tube(p(5.35,126.95),p(3.18,137.06),.13,.11,bronze,0,4)
   }
   for(let s of [-1,1]){
    for(let j=-2;j<=2;j++){
     const a=[-34,.64,s*24+j*3.29],b=[-34,j===0?3.97:2.24,s*24+j*3.29]
     tube(a,b,.145,.084,0xb6e4e3,0,4)
    }
    for(let j=0;j<7;j++){
     block(-27.46+.66*j,.16+.104*j,4.66*s,.72,.112,9.25,ivory)
     block(38+s*3,.2,j*4-12,.22,3.13,.19,steel)
    }
   }
   block(-22.5,5.45,0,11,.29,15,ivory)
   block(-22.5,5.25,0,11,.19,15,amber,solid)
   for(let s of [-1,1])block(-27.8,.2,s*7,.33,5.25,.33,steel)
   nameplate('MERIDIAN',amber)
  }
  civicSquare()
  ;[concert,wheel,conservatory,tower][id]()
  const mark=ptr,pivots=id===1?rotor():null
  const model={count:mark/22,data:data.slice(0,mark),blocks}
  if(pivots)model.rotor={pieces:pivots.map(p=>({...p,at:p.at-mark,end:p.end-mark})),data:data.slice(mark,ptr),count:(ptr-mark)/22}
  return model
 }
 function template(i,lod){return cache[i][lod]||(cache[i][lod]=atelier(i,lod))}
 function append(model,limit){
  if(E.size()+model.count>limit)return
  const p=E.appendDistrict(model.count)
  if(!p)return
  const out=new Float32Array(E.memory.buffer,p,model.count*22)
  out.set(model.data)
  return out
 }
 function poseRotor(rotor,limit){
  for(let i=1;i>=0&&E.size()+rotor.count>limit;i--)rotor=template(1,i).rotor
  const output=append(rotor,limit)
  if(!output)return
  const a=clock*tau/372,A=cos(a),B=sin(a)
  const h=H+hubY,v=lots[1].z
  // Rotate the cables as a single unit but translate the cabins about
  // their suspension pins. Their floors stay horizontal throughout.
  let start=0
  for(const p of rotor.pieces){
   for(let j=start;j<p.end;j+=22){
    for(let i=j;i<j+15;i+=6){
     const y=j<p.at?output[i+1]-h:p.y,z=j<p.at?output[i+2]-v:p.z
     output[i+1]+=y*(A-1)-z*B;output[i+2]+=y*B+z*(A-1)
    }
   }
   start=p.end
  }
 }
 function motion(plane,limit){
  if(spinning)poseRotor(spinning,limit)
 }
 function build(plane,limit,hit){
  spinning=false
  const sites=[]
  for(let id=0;id<lots.length;id++){
   const lot=lots[id],distance=hypot(lot.x+80-x,lot.z-z,plane?.alt||0)
   if(plane||distance<(id===3?4950:2450))sites.push({id,distance})
  }
  sites.sort((a,b)=>a.distance-b.distance)
  for(const {id,distance} of sites){
   const target=distance<320?2:distance<850?1:0
   for(let lod=target;lod>=0;lod--){
    const model=template(id,lod)
    const rotate=!!model.rotor&&distance<375
    const count=model.count+(model.rotor&&!rotate?model.rotor.count:0)
    if(E.size()+count>limit)continue
    if(!append(model,limit))break
    if(rotate)spinning=model.rotor
    // Sample the same phase in the distant mesh at each scenery rebuild,
    // so the cabins don't jump to the noon position on a detail change.
    else if(model.rotor)poseRotor(model.rotor,limit)
    if(!plane&&distance<195)for(const b of model.blocks)hit(...b)
    break
   }
  }
 }
 return {lots,build,motion}
})()

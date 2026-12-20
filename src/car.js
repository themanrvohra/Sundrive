const paintMat=4096,tintMat=4096|8192,carbon=4096|16384,ink=0x10101a,black=0x090913,silver=0xc6bac0,led=32768,plastic=65536
const plate=texture(8,(b,n)=>{
 b.fillStyle='#fff2ce';b.fillRect(0,0,n,n);b.strokeStyle='#483e41';b.lineWidth=8;b.strokeRect(3,4,250,248)
 b.textAlign='center';b.fillStyle='#cb452b';b.font='italic 900 35px serif';b.fillText('Pacifica',128,48)
 b.scale(1,2.66);b.fillStyle='#141834';b.font='900 58px Arial';b.fillText('SUNDRV',128,78,232)
})
const brand=label('A  E  R  A','#12101a','#fff8dd')
function sub(a,b){return a.map((v,i)=>v-b[i])}
function unit(v){let l=hypot(...v)||1;return v.map(x=>x/l)}
function cross([a,b,c],[x,y,z]){return unit([b*z-c*y,c*x-a*z,a*y-b*x])}
function mesh(rows,mat,tint=W){
 let n=rows.length,m=rows[0].length
 function vertex(i,j){
  let p=rows[i][j],a=sub(rows[min(i+1,n-1)][j],rows[max(i-1,0)][j]),b=sub(rows[i][min(j+1,m-1)],rows[i][max(j-1,0)])
  let t=cross(a,b);if(t[0]*p[0]+t[1]*(p[1]-.6)+t[2]*p[2]<0)t=t.map(x=>-x)
  return [...p,...t]
 }
 function face(a,b,c){E.tri(...a.slice(0,5),...b.slice(0,5),...c.slice(0,5),tint,mat,a[5],b[5],c[5])}
 let points=rows.map((r,i)=>r.map((_,j)=>vertex(i,j)))
 for(let i=1;i<n;i++)for(let j=1;j<m;j++){
  let a=points[i-1][j-1],b=points[i-1][j],c=points[i][j],d=points[i][j-1]
  face(a,b,c);face(a,c,d)
 }
}
const polished=paintMat|131072
function subdivide(rows,n=4){
 let out=[]
 for(let i=0;i<rows.length-1;i++){
  for(let j=0;j<n;j++){
   let t=j/n
   out.push(rows[i].map((b,k)=>{
    let a=rows[max(i-1,0)][k],c=rows[i+1][k],d=rows[min(rows.length-1,i+2)][k]
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
   }))
  }
 }
 out.push(rows.at(-1));return out
}
let upholstery=0,alloy=0,buildID=0
const hides=[0,0x333845,0x9b2836,0xe9dfcd,0x94582b]
const seams=[0xf19359,0x86d7f2,0xffb0a2,0xb59777,0xfacd9b]
const inlays=[0xe49054,0x66def5,0xff5c55,0xf9eac6,0xffca65]
const alloys=[0x9fa6b0,0x242730,0x213650,0xe2e5e8]
// Shared millimetre sections from tools/forge_wheels.py. Each face stores
// three vertex indices and a bevel finish. No model parsing during a drive.
const wheelForgings=[[5,1,[-20,1,53,-4,1,53,2,5,53,2,9,52,-4,17,50,-1,22,48,-20,22,48,-11,2,95,5,2,95,11,6,95,10,12,94,3,23,92,6,29,91,-13,29,91,-3,20,149,13,20,149,18,23,148,17,29,147,8,38,145,10,43,144,-9,43,144,-1,60,220,15,60,220,20,62,219,19,66,218,12,73,216,14,77,215,-5,77,215,-8,90,265,8,90,265,14,93,264,14,99,262,8,108,258,11,114,256,-8,114,256],[1,7,0,1,2,8,1,4,2,10,9,3,3,11,10,2,4,12,11,3,5,13,12,0,0,13,6,0,8,14,7,1,9,15,8,4,10,16,9,3,11,17,10,2,12,18,11,3,12,20,19,0,13,14,20,0,15,21,14,1,16,22,15,4,17,23,16,3,18,24,17,2,19,25,18,3,19,27,26,0,20,21,27,0,21,29,28,1,23,29,22,4,24,30,23,3,25,31,24,2,26,32,25,3,27,33,26,0,27,28,34,0,1,0,4,0,29,31,32,0,1,8,7,1,2,9,8,4,2,3,10,3,3,4,11,2,4,5,12,3,5,6,13,0,0,7,13,0,8,15,14,1,9,16,15,4,10,17,16,3,11,18,17,2,12,19,18,3,12,13,20,0,13,7,14,0,15,22,21,1,16,23,22,4,17,24,23,3,18,25,24,2,19,26,25,3,19,20,27,0,20,14,21,0,21,22,29,1,23,30,29,4,24,31,30,3,25,32,31,2,26,33,32,3,27,34,33,0,27,21,28,0,0,6,4,0,6,5,4,0,4,3,1,0,3,2,1,0,34,28,32,0,28,29,32,0,29,30,31,0,32,33,34,0]],[9,0,[-20,-13,51,-4,-13,51,2,-9,52,1,-3,53,-6,7,52,-3,13,51,-22,13,51,-12,-17,92,4,-17,92,9,-10,93,8,1,94,-1,19,92,1,29,89,-18,29,89,-3,-2,156,13,-2,156,18,8,156,15,24,154,5,49,148,6,63,143,-13,63,143,0,42,228,16,42,228,21,52,226,18,68,222,8,94,212,9,108,205,-10,108,205,-6,73,270,10,73,270,15,82,268,14,97,263,7,121,253,9,135,246,-10,135,246],[1,7,0,1,2,8,1,4,3,9,2,3,4,10,3,1,5,11,4,2,5,13,12,0,6,7,13,0,8,14,7,1,9,15,8,4,10,16,9,3,11,17,10,1,12,18,11,2,12,20,19,0,13,14,20,0,15,21,14,1,16,22,15,4,17,23,16,3,18,24,17,1,19,25,18,2,19,27,26,0,20,21,27,0,21,29,28,1,23,29,22,4,24,30,23,3,25,31,24,1,26,32,25,2,27,33,26,0,27,28,34,0,1,0,4,0,32,33,34,0,1,8,7,1,2,9,8,4,3,10,9,3,4,11,10,1,5,12,11,2,5,6,13,0,6,0,7,0,8,15,14,1,9,16,15,4,10,17,16,3,11,18,17,1,12,19,18,2,12,13,20,0,13,7,14,0,15,22,21,1,16,23,22,4,17,24,23,3,18,25,24,1,19,26,25,2,19,20,27,0,20,14,21,0,21,22,29,1,23,30,29,4,24,31,30,3,25,32,31,1,26,33,32,2,27,34,33,0,27,21,28,0,0,6,4,0,6,5,4,0,4,3,1,0,3,2,1,0,34,28,32,0,28,29,30,0,32,28,31,0,30,31,28,0]]]
function wheel(x,z,s,r=.363,rival=null){
 const rig=rival||edition,vehicleBase=rival?.base??buildID,rimChoice=rival?0:alloy,ceramicFinish=rival?-1:ceramicPaint
 let y=r,M=plastic|4194304,k=r/.363
 function pt(q,u,v){return [x+u*s,y+k*v*sin(q),z+k*v*cos(q)]}
 let rings=[[-.27,.28],[-.259,.344],[-.233,.362],[-.16,.363],[-.095,.363],[-.031,.36],[-.004,.347],[.009,.326],[.01,.302],[.008,.292],[.015,.289],[.011,.274],[-.015,.267],[-.066,.265],[-.084,.003]]
 let colors=[0x151519,0x202126,0x191920,0x242429,0x1f1f25,0x222329,0x15151b,0x101016,0x26252c,0x434347,alloys[rimChoice],0x3a373e,0x14131b,0x0c0c10]
 for(let i=0;i<48;i++){
  let a=i*tau/48,b=(i+1)*tau/48
  for(let j=1;j<rings.length;j++){
   let A=rings[j-1],B=rings[j]
   quad(pt(a,...A),pt(b,...A),pt(b,...B),pt(a,...B),shadeColor(colors[j-1],.78+.36*sin(a)+.14*cos(a*2)),M)
  }
  quad(pt(a,-.054,.219),pt(b,-.054,.219),pt(b,-.054,.093),pt(a,-.054,.093),shadeColor(0x8c8981,.7+.21*cos(a)),M)
  if(i%2)quad(pt(a,-.055,.362),pt(a+.038,-.055,.362),pt(a+.078,-.204,.364),pt(a+.038,-.204,.364),black,M)
  // Machined rotor lip and two staggered rings of drilled recesses.
  quad(pt(a,-.054,.219),pt(b,-.054,.219),pt(b,-.059,.227),pt(a,-.059,.227),0x454445,M)
  if(i%2===0)for(let j=0;j<2;j++){
   let q=a+j*.104,d=.16+j*.035
   quad(pt(q,-.052,d),pt(q+.043,-.052,d+.003),pt(q+.03,-.052,d+.011),pt(q-.013,-.052,d+.008),0x29282d,M)
  }
 }
 // Period steel dishes and utility wheels have deeper tire shoulders.
 const key=rig?.id,steel=['bus','defender','volvo','sprinter','gullwing','cinque','ke80','ae86','riviera','duster','beetle','stepside','stella','tanga','ducato'].includes(key)
 const truck=['cyber','raptor','defender','bronco','hilux','fortuner','ranger','ext','f150','silverado','baja'].includes(key)
 const aero=key==='cyber'||key==='model3'||key==='modelx'
 if(truck||steel||aero){
  const edge=truck?.209:.235,depth=truck?.311:.295
  const rimColor=rimChoice?alloys[rimChoice]:key==='defender'?0xd7ccb3:key==='bus'?0xe9ded2:truck?0x383941:0xa8abb6
  const segments=60
  for(let j=0;j<segments;j++){
   const a=j*tau/segments,b=(j+1)*tau/segments
   const factor=.84+.16*sin(a)
   function band(inner,outer,h0,h1,c){
    quad(pt(a,h0,inner),pt(b,h0,inner),pt(b,h1,outer),pt(a,h1,outer),shadeColor(c,factor),M)
   }
   band(edge,depth-.038,.022,.025,0x141518)
   band(depth-.038,depth,.025,.019,0x25272c)
   band(depth-.034,depth-.031,.0255,.026,0x393a3e)
   band(edge-.016,edge,.026,.023,rimColor)
   band(edge-.022,edge-.016,.015,.026,0x6f7177)
   if(truck){
    for(const off of [-.005,-.141]){
     quad(pt(a,off,.345),pt(a+.074,off,.345),pt(a+.104,off-.106,.368),pt(a+.028,off-.106,.368),j%2?0x27292a:0x1f2225,M)
    }
   }
   if(steel||aero){
    band(.035,.111,.041,.03,rimColor)
    band(.111,edge-.022,.03,.024,rimColor)
    if(steel&&!aero&&key!=='bus'&&key!=='gullwing'&&j%5<3){
     quad(pt(a,.032,.147),pt(b,.032,.147),pt(b,.031,.175),pt(a,.031,.175),0x12141a,M)
    }
    if(key==='bus'||key==='gullwing'||key==='beetle'||key==='stepside'||key==='stella'||key==='tanga'){
     band(.096,.138,.061,.031,shadeColor(0xb8c3ce,.62+.63*abs(sin(a*1.4))))
     band(.034,.096,.072,.061,shadeColor(0xbcc5cd,.81+.14*sin(a*3)))
    }
   }
  }
  if(aero){
   for(let i=0;i<7;i++){
    let t=i*tau/7
    const l=pt(t-.29,.043,.071),r=pt(t+.29,.043,.071),q=pt(t+.14,.049,.227),p=pt(t-.14,.049,.227)
    quad(l,r,q,p,0x262830,M)
    tri(l,pt(t,.063,.095),p,0x434853,M)
    tri(q,pt(t,.063,.095),p,0x353941,M)
   }
  }
  if(steel||aero){
   const h=key==='bus'||key==='gullwing'||key==='beetle'||key==='stepside'||key==='stella'||key==='tanga'?.074:.044
   crestFace(rig.make,[x+h*s,y,z],.081*k,0,M,s)
   return
  }
 }

 // Separate stationary caliper behind the machined spokes.
 const clampMat=M|1048576
 const ceramic=rig&&ceramicFinish>=0?ceramicFinish:rig&&vintageIDs.has(rig.id)?0x676970:vehicleBase===3||vehicleBase===12?0xe9b73d:0xba2c24
 for(let j=0;j<10;j++){
  let a=2.73+.085*j,b=a+.085
  quad(pt(a,-.043,.155),pt(b,-.043,.155),pt(b,-.043,.232),pt(a,-.043,.232),shadeColor(ceramic,.83+.19*sin(a*3)),clampMat)
  quad(pt(a,-.043,.232),pt(b,-.043,.232),pt(b,-.093,.232),pt(a,-.093,.232),shadeColor(ceramic,.51),clampMat)
 }
 for(let a of [2.87,3.42])oval(...pt(a,-.042,.195),.003,.01,.01,0x2b2b2e,7,4,clampMat)
 const vintage=rig&&vintageIDs.has(rig.id)
 const [n,split,v,faces]=wheelForgings[models[vehicleBase].ev||vintage||rig&&['Audi','Mercedes-Benz','Ford','Nissan'].includes(rig.make)?1:0]
 const count=rig?({bus:5,kenmeri:8,integra:10,volvo:8,quattro:12,gullwing:10,defender:6,raptor:6,rx7:6,zproto:5,gtr:6,sclass:12,sls:7,cyber:7,a8:10,micra:6,nsx:5,
  miura:8,fastback:5,q7:7,escalade:12,ext:6,continental:10,roadster:6,'quattro-s1':12,countach:5,cayman:10,cts:7,c6:5,q3:5,rs5:6,veyron:9,r8lms:10,procar:8,m8:6,mirage:7,ranger:6,ek9:7,focus:5,
  enzo:5,gto250:13,laferrari:5,fusion:7,mazda6:7,'300zx':5,slr:9,r32:5,'240z':8,stagea:5,mazda3:9,
  chevelle:5,bravo:8,lp500:5,murano:6,f150:6,i30:7,silverado:6,charger:5,baja:8}[rig.id]||n):n
 const finishes=[.16,.35,.62,.93,1.23].map(g=>shadeColor(alloys[rimChoice],g))
 for(let j=0;j<count;j++){
  let a=tau*j/count+.24,A=cos(a),B=sin(a)
  for(let sign of split?[-1,1]:[1]){
   let vertices=[]
   for(let i=0;i<v.length;i+=3){
    let u=v[i+1]*sign,d=v[i+2]
    vertices.push([x+.001*s*v[i],y+.001*k*(A*u+B*d),z+.001*k*(A*d-B*u)])
   }
   for(let i=0;i<faces.length;i+=4){
    tri(vertices[faces[i]],vertices[faces[i+1]],vertices[faces[i+2]],finishes[faces[i+3]],M)
   }
  }
 }
 for(let j=0;j<24;j++){
  let a=tau*j/24,b=a+tau/24
  quad(pt(a,-.054,.094),pt(b,-.054,.094),pt(b,-.028,.071),pt(a,-.028,.071),shadeColor(0x41424a,.76+.21*sin(a)),M)
  quad(pt(a,.006,.073),pt(b,.006,.073),pt(b,.025,.047),pt(a,.025,.047),dark(silver,.46+.23*sin(a)),M)
  tri(pt(a,.026,.047),pt(b,.026,.047),pt(a,.03,0),0x14161e,M)
 }
 if(rig)crestFace(rig.make,[x+.031*s,y,z],.064*k,0,M,s)
 for(let j=0;j<5;j++){let a=tau*j/5;oval(...pt(a,.017,.057),.008,.008,.008,silver,5,2,M)}
}
function faceDetail(x,y,z,skin,hair,style=0,M=0,n=9){
 oval(x,y,z,.099,.134,.107,skin,n,6,M)
 oval(x,y+.071,z-.017,.11,.082,.115,hair,n,5,M)
 oval(x,y+.008,z-.062,.105,.103,.065,hair,n,4,M)
 if(style===1)oval(x,y+.137,z-.087,.067,.061,.061,hair,n,4,M)
 if(style===2)oval(x,y+.091,z+.086,.113,.015,.097,0x293246,n,3,M)
 for(let s of [-1,1]){
  oval(x+s*.099,y-.01,z-.003,.015,.03,.017,skin,5,3,M)
  oval(x+s*.041,y+.014,z+.099,.015,.007,.006,ink,5,3,M)
  line([x+.021*s,y+.034,z+.098],[x+.064*s,y+.04,z+.082],.005,hair,M)
 }
 oval(x,y-.011,z+.104,.016,.023,.017,skin,6,3,M)
 line([x-.026,y-.06,z+.096],[x+.024,y-.06,z+.096],.004,0x783f35,M)
}
const seatDrop=[-.044,0,0,-.057,0,0,0,0,-.058,0,0,0,-.127,-.112,-.14,-.094]
function interior(model,ev=false){
 // Fit headrests, driver and mirror below the actual roofline of each shell.
 let dy=([0,.427,-.05][model])+(seatDrop[buildID]||0),leather=hides[upholstery]||(ev?0xabaaa4:model===1?0x5c352a:0x95472d),stitch=seams[upholstery],skin=0xc88c64
 let start=E.size()
 box(0,.642,-.071,1.532,.082,1.33,0x141720,plastic)
 for(let i of [-1,1]){
  let x=i*.392
  for(let j=0;j<9;j++){
   let X=x+(j-4)*.038
   oval(X,.884,-.361,.026,.144,.029,shadeColor(leather,.66+.032*j),9,6,plastic|hideGrain)
  }
  for(let j of [-1,1]){
   rod([x+j*.169,.747,-.348],[x+j*.157,1.038,-.335],.002,.002,stitch,6,plastic)
   rod([x+j*.134,1.132,-.35],[x+j*.114,1.218,-.341],.0018,.0019,stitch,6,plastic)
   oval(x+j*.208,.895,-.301,.058,.184,.088,0x272229,10,8,plastic|hideGrain)
  }
  shell([[.72,.251,.112,x,-.223],[.95,.251,.096,x,-.26],[1.064,.179,.072,x,-.276],[1.125,.089,.05,x,-.288]],leather,20,plastic|hideGrain)
  for(let s of [-1,1]){
   oval(x+s*.201,.919,-.167,.055,.151,.092,0x422625,9,6,plastic)
   rod([x+s*.07,1.037,-.268],[x+s*.07,1.149,-.285],.012,.012,silver,7,plastic)
   rod([x+s*.158,.848,-.318],[x+s*.152,1.08,-.304],.004,.004,stitch,5,plastic)
  }
  shell([[1.092,.076,.056,x,-.28],[1.121,.146,.078,x,-.28],[1.227,.131,.083,x,-.275],[1.253,.107,.062,x,-.27],[1.26,0,0,x,-.27]],leather,21,plastic|hideGrain)
  box(x,.794,.666,.72,.047,.22,0x1c2028,plastic)
  box(x,.792,.564,.72,.007,.042,0xe0784c,plastic)
 }
 let x=-.39
 oval(x,.941,-.117,.215,.176,.112,0x262b37,12,8,plastic)
 rod([x,1,-.107],[x,1.126,-.1],.072,.062,skin,9,plastic)
 faceDetail(x,1.166,-.089,skin,0x301e17,0,plastic,14)
 for(let s of [-1,1])rod([x+s*.164,.991,-.103],[x+s*.245,.844,.068],.077,.061,0x2a3242,14,plastic)
 cockpit(x,skin,ev);rearview()
 E.pose(start,0,dy,0,0,1)
}
function fascia(z,w,h){
 let xvals=[-1,-.97,-.92,-.86,-.76,-.6,-.39,-.2,0,.2,.39,.6,.76,.86,.92,.97,1]
 function face(shape,m){
  mesh(xvals.map(u=>shape.map(([scale,y,k])=>[u*scale*w,y*h,z+k-.18*u**6])),m)
 }
 face([[.925,.26,-.048],[.968,.42,-.015],[.969,.84,-.023],[.96,.933,-.049],[.816,1,-.08],[.69,1.028,-.11]],paintMat)
 face([[.934,.22,-.043],[.984,.247,.013],[.997,.31,.021],[.968,.379,-.017]],carbon)
 face([[.51,.337,.005],[.49,.721,.006],[.4,.778,.007]],carbon)
 for(let j=0;j<5;j++)front(0,h*(.37+j*.07),z+.013,.86*w,.009,0x393840,plastic)
 front(0,.397*h,z+.029,.416,.162,W,plate|plastic)
 for(let s of [-1,1]){
  function pt(u,v,d=0){return [s*w*u,v*h+.094*(u-.47),z+.013-.18*u**6+d]}
  for(let j=0;j<18;j++){
   let i=.436+.491*j/18,b=i+.491/18
   quad(pt(i,.684),pt(b,.684),pt(b,.904),pt(i,.904),0x101321,plastic)
   for(let k of [.695,.865])quad(pt(i,k,.006),pt(b,k,.006),pt(b,k+.026,.006),pt(i,k+.026,.006),0xfffbe7,plastic)
   if(j>3&&j<16&&j%3!==0)quad(pt(i,.745,.006),pt(b,.745,.006),pt(b,.834,.006),pt(i,.834,.006),0xc1e8ff,plastic)
   if(j>5)quad(pt(i,.332),pt(b,.332),pt(b,.556),pt(i,.556),ink,plastic)
  }
  for(let j=0;j<3;j++)line(pt(.596,.389+j*.062,.009),pt(.919,.389+j*.062,.015),.006,0x535259,plastic)
 }
}
const roadsterPlate=label('T  E  S  L  A','#14141b','#e7eaf0','bold',59)
function roadsterTail(rear){
 rear([[.956,.944,-2.149],[.937,.968,-2.25],[.912,.952,-2.313],[.966,.915,-2.339],[1.01,.871,-2.32],[1.036,.817,-2.311],[1.031,.646,-2.33],[1.023,.494,-2.329],[1,.386,-2.311],[.957,.267,-2.227]],paintMat)
 rear([[.912,.954,-2.295],[.931,.967,-2.328],[.931,.955,-2.35],[.924,.939,-2.348]],carbon)
 rear([[.997,.454,-2.337],[1,.381,-2.331],[.988,.225,-2.29],[.952,.124,-2.317],[.89,.113,-2.24]],carbon)
 rear([[.983,.869,-2.341],[1.009,.832,-2.354],[1.012,.707,-2.346]],carbon)
 rear([[.952,.697,-2.348],[.952,.691,-2.358],[.952,.684,-2.348]],polished)
 for(let s of [-1,1]){
  function pt(u,y){return [s*u,y+.076*u**3,-2.375+.15*u**6+.029*u*u]}
  for(let j=0;j<39;j++){
   let u=.974*j/39,v=u+.0249
   for(let [Y,H,col,m] of [[.79,.017,0xff231d,led],[.808,.006,0xff936e,plastic]]){
    quad(pt(u,Y),pt(v,Y),pt(v,Y+H),pt(u,Y+H),col,m)
   }
   if(j>15)quad(pt(u,.731),pt(v,.731),pt(v,.74+.04*(v-.42)),pt(u,.74+.04*(u-.42)),0xff1016,led)
  }
  line(pt(.948,.75),pt(.973,.805),.012,0xff151d,led)
  front(s*.801,.459,-2.314,.196,.029,0xd3211c,led)
  mesh([[.61,.31,-2.346],[.72,.288,-2.364],[.863,.248,-2.346],[.959,.269,-2.267]].map(([a,b,z])=>[[a*s,b,z],[a*s,b+.115,z],[a*s,b+.132,z+.01]]),carbon)
  for(let j=0;j<4;j++){
   let x=s*(.58+j*.082)
   front(x,.298,-2.372,.063,.085,0x090c11,plastic)
   front(x,.369,-2.375,.058,.006,0x8b959f,plastic)
   front(x,.304,-2.375,.058,.004,0x515861,plastic)
  }
  for(let i=0;i<3;i++){
   let X=s*(.094+.156*i)
   box(X,.086,-2.27,.024,.174,.283,0x171921,plastic)
   line([X,.094,-2.411],[X,.251,-2.394],.005,0x4c5257,plastic)
  }
 }
 front(0,.709,-2.385,.473,.081,W,roadsterPlate|plastic)
 box(0,.42,-2.35,.516,.236,.042,0x0b0d10,plastic)
 front(0,.437,-2.375,.473,.205,W,plate|plastic)
}
function carModel(ev=false){
 interior(0,ev)
 // Recessed parcel shelf and dash cap just beneath the glass
 mesh([[-1.72,.919,.47],[-1.48,.925,.606],[-.88,.91,.693],[-.29,.89,.69]].map(([p,h,w])=>[[-w,h-.017,p],[0,h,p],[w,h-.017,p]]),carbon)
 for(let j=0;j<9;j++)line([-.451,.933,-1.434+j*.041],[.451,.933,-1.434+j*.041],.009,0x20232b,plastic)
 fascia(2.31,1,.58)
 // Loft the body over both wheel arches.
 let sections=[
 [-2.28,.87,.84,.86],[-2.25,.952,.91,.9],[-2.16,1.014,.916,.924],[-2,1.059,.895,.949],[-1.79,1.084,.881,.97],[-1.46,1.09,.874,.986],[-1.18,1.073,.869,.941],[-.84,1.021,.867,.887],[-.44,.985,.85,.853],[.12,.98,.83,.81],[.66,1,.78,.816],[1.04,1.034,.746,.874],[1.4,1.045,.711,.88],[1.76,1.02,.67,.78],[2.04,.967,.625,.695],[2.23,.856,.573,.612],[2.29,.725,.53,.548]]
 if(ev)sections=sections.map(([q,w,h,b])=>[q,w*(1-.025*cos(q*1.68)),h+.052*max(0,-q/2.32)-.016,b+.024*sin(2*q)])
 sections=subdivide(sections,5)
 for(let s of [-1,1]){
  mesh(sections.map(([z,w,h,f])=>{
   let u=abs(abs(z)-1.445),arch=.19+clamp((.418-u)*12,0,1)*(.18+sqrt(max(0,.157-u*u)))
   let edge=max(f-.129,arch+.015)
   function pt(k,v){return [s*w*k,arch+(edge-arch)*v,z]}
   // Stop the exterior shell at the window sill, clear of the instrument panel.
   let sill=z> -1.73&&z<1.13?.773:0
   return [[w*s*sill,h,z],[w*max(sill+.008,.32)*s,h-.005,z],[w*max(sill+.014,.58)*s,h-.003,z],[w*max(sill+.022,.69)*s,.45*h+.55*f,z],[w*.81*s,f,z],[w*.92*s,f-.027,z],[w*.98*s,f-.078,z],[w*s,edge,z],pt(.993,.927),pt(.982,.62),pt(.951,.264),pt(.936,0),pt(.865,0)]
  }),paintMat)
  mesh(sections.map(([z,w,h,f])=>[[w*.718*s,.204,z],[w*.727*s,.142,z],[0,.119,z]]),carbon)
  mesh([-.998,-.91,-.652,.22,.79,1.01].map(z=>[[s*.912,.271,z],[s*1.002,.166,z],[s*.995,.129,z],[s*.755,.129,z]]),carbon)
  mesh([-.975,-.85,-.5,.25,.81,1].map(z=>[[s*.967,.254,z],[s*.993,.204,z],[s*1.007,.179,z]]),paintMat)
  for(let z of [-1.445,1.445]){
   wheel((z<0?1.091:1.048)*s,z,s)
   let arch=Array.from({length:39},(_,j)=>{
    let a=j/38*3.84-.35,q=z+.398*cos(a),w=sections.reduce((p,t)=>abs(t[0]-q)<abs(p[0]-q)?t:p)[1]
    return [[s*w*.969,.369+.4*sin(a),q],[s*w*1.005,.369+.398*sin(a),q],[s*w*1.009,.369+.379*sin(a),z+.381*cos(a)]]
   })
   mesh(arch,paintMat)
  }
  for(let pts of [[[.98,.79,.74],[.981,.62,.851],[.958,.33,.854],[.971,.246,.69]],[[.99,.83,-.707],[.998,.682,-.75],[.98,.481,-.735],[.97,.247,-.6]]]){
   for(let i=1;i<pts.length;i++)rod(pts[i-1].map((v,j)=>j?v:v*s),pts[i].map((v,j)=>j?v:v*s),.005,.005,0x191922,5,plastic)
  }
  mesh([[-.907,1.016],[-.751,1.01],[-.57,.987],[-.23,.968],[.625,.967]].map(([p,w])=>[[s*w,.543,p],[s*(w+.019),.42,p],[s*(w-.008),.307,p]]),carbon)
  mesh([[-.854,1.03],[-.51,1],[-.215,.996],[.7,.999]].map(([p,w])=>[[s*w,.413,p],[s*(w+.007),.396,p],[s*(w-.012),.357,p]]),paintMat)
  line([s*.96,.86,.56],[s*1.12,.956,.58],.035,ink,plastic)
  function mirror(t,k,z){return [s*(1.122+k*.123*cos(t)),.965+k*(.058*sin(t)+.02*cos(t)),z]}
  for(let j=0;j<24;j++){
   let a=tau*j/24,b=tau*(j+1)/24
   tri(mirror(a,.79,.413),mirror(b,.79,.413),mirror(a,0,.413),0x826f70,plastic)
   quad(mirror(a,.79,.413),mirror(b,.79,.413),mirror(b,1,.434),mirror(a,1,.434),ink,plastic)
   quad(mirror(a,1,.434),mirror(b,1,.434),mirror(b,.81,.596),mirror(a,.81,.596),j<11?0x413847:ink,plastic)
   tri(mirror(a,.81,.596),mirror(b,.81,.596),mirror(a,0,.64),ink,plastic)
  }
  line([s*.99,.764,-.34],[s*1.01,.755,-.52],.012,ink,plastic)
  mesh(Array.from({length:25},(_,j)=>[mirror(j*tau/24,.81,.592),mirror(j*tau/24,1,.444),mirror(j*tau/24,.987,.431)]),paintMat)
  mesh(Array.from({length:25},(_,j)=>[mirror(j*tau/24,.91,.412),mirror(j*tau/24,.004,.409)]),polished)
 }
 // Pillars, rear glass and roof.
 let canopy=[[-1.8,.74,.903,.904],[-1.57,.784,.992,.915],[-1.24,.831,1.133,.925],[-.87,.852,1.286,.885],[-.57,.85,1.357,.855],[-.26,.84,1.38,.84],[.11,.835,1.367,.823],[.34,.852,1.327,.81],[.56,.87,1.231,.787],[.98,.875,.925,.756],[1.16,.868,.766,.748]]
 for(let s of [-1,1]){
  if(ev&&s<0)canopy=canopy.map(([z,w,h,b])=>[z*1.076,w*1.044,h-.024+.07*max(0,-z-.966),b+.026])
  const top=canopy.map(([z,w,h,l])=>[[0,h,z],[w*.45*s,h-.012,z],[w*.82*s,h-.074,z],[w*.843*s,h-.09,z],[w*.878*s,h-.103,z],[w*s,l,z]])
  mesh(top.slice(0,5).map(r=>r.slice(0,3)),tintMat)
  mesh(top.slice(4,7).map(r=>r.slice(0,3)),carbon)
  mesh(top.slice(6).map(r=>r.slice(0,3)),tintMat)
  mesh(top.map(r=>r.slice(2,5)),(ev?carbon:paintMat)|1048576)
  mesh(top.slice(7).map(r=>r.slice(2,5).map(([x,y,z])=>[x*.992,y-.008,z-.009])),carbon)
  mesh(top.slice(0,4).map(r=>r.slice(4)),paintMat)
  mesh(top.slice(3).map(r=>r.slice(4)),tintMat)
  for(let i=1;i<top.length;i++){
   rod(top[i-1][2],top[i][2],.005,.005,ink,6,plastic)
   if(i>=4){
    rod(top[i-1][4],top[i][4],.006,.006,ink,6,plastic)
    rod(top[i-1][5],top[i][5],.012,.012,ink,6,plastic)
   }
  }
  rod(top[5][4],top[5][5],.029,.031,ink,7,plastic)
  rod(top[7][4],top[10][5],.013,.02,ink,12,plastic)
  mesh(top.slice(3).map(r=>[r[5],[r[5][0]+s*.046,r[5][1]-.016,r[5][2]]]),polished)
 }
 // Rear fascia, inset tail lights, integrated spoiler and underbody.
 function rear(curve,m){
  let xs=Array.from({length:53},(_,i)=>i/26-1)
  mesh(xs.map(x=>subdivide(curve,3).map(([w,y,z,dy=0])=>[x*w,y+dy*x*x,z+.156*x**6+.035*x*x])),m)
 }
 if(ev){roadsterTail(rear);return}
 rear([[1.02,.83,-2.174],[1.013,.921,-2.24],[.99,.947,-2.284],[.98,.928,-2.331],[.99,.88,-2.352],[1,.824,-2.349]],paintMat)
 rear([[1,.835,-2.353],[1.016,.765,-2.39],[1,.623,-2.381]],carbon)
 rear([[1.01,.648,-2.359],[1.025,.615,-2.37],[1.038,.548,-2.374],[1.027,.446,-2.35],[1.006,.368,-2.345],[.963,.264,-2.311]],paintMat)
 rear([[.969,.363,-2.38],[.977,.258,-2.39],[1,.17,-2.394],[.95,.106,-2.349]],carbon)
 rear([[.968,.937,-2.317],[.989,.959,-2.361],[.976,.944,-2.393],[.97,.922,-2.365]],carbon)
 // Close the front.
 rear([[.94,.83,-2.357],[.949,.824,-2.367],[.943,.818,-2.364]],polished)
 for(let s of [-1,1]){
  // A single inset lens follows the fascia. Leave a black perimeter on
  // both ends and close the quarter panel between the bumper and fender.
  function lens(u,v,offset=0){
   return [s*u,v+.015*u*u,-2.402+.148*u**6+.035*u*u-offset]
  }
  mesh(Array.from({length:49},(_,j)=>{
   let u=.964*j/48
   return [lens(u,.639,-.048),lens(u,.653),lens(u,.796),lens(u,.813,-.051)]
  }),carbon)
  for(let j=0;j<46;j++){
   let u=j*.02,v=u+.02
   quad(lens(u,.744,.004),lens(v,.744,.004),lens(v,.777,.004),lens(u,.777,.004),0xff1927,led)
   quad(lens(u,.777,.004),lens(v,.777,.004),lens(v,.784,.004),lens(u,.784,.004),0xff8a78,plastic)
  }
  quad(lens(.92,.744,.004),lens(.92,.777,.004),lens(.942,.771,.004),lens(.931,.744,.004),0xff1927,led)
  mesh([[.18,.92,-2.26],[.25,.97,-2.24],[.4,1.012,-2.214],[.58,1.028,-2.2],[.671,1.009,-2.199],[.808,1,-2.19],[.89,.97,-2.177]].map(([y,u,z])=>[[s*.776,y,z-.085],[s*u,y,z],[s*(u+.004),y,-2.121],[s*.931,y,-2.076]]),paintMat)
  for(let j=0;j<12;j++){
   let p=(v,y,d)=>[s*v,y,-2.368+.151*v**6+.034*v*v-d],u=.656+j*.017,v=u+.017
   quad(p(u,.443,0),p(v,.443,0),p(v,.51,0),p(u,.51,0),ink,plastic)
   if(j>0&&j<11)quad(p(u,.463,.003),p(v,.463,.003),p(v,.483,.003),p(u,.483,.003),0xe53332,plastic)
  }
  for(let k of [.602,.789]){
   let x=k*s
   mesh(Array.from({length:33},(_,i)=>{
    let a=i*tau/32;return [[.096,-2.428],[.088,-2.438],[.073,-2.434],[.07,-2.413]].map(([r,z])=>[x+r*cos(a),.249+r*sin(a),z+.033*k])
   }),polished)
   for(let i=0;i<32;i++){
    let a=tau*i/32,b=tau*(i+1)/32
    function circle(t,r){return [x+cos(t)*r,.249+sin(t)*r,-2.43+.033*k]}
    quad(circle(a,.095),circle(b,.095),circle(b,.07),circle(a,.07),dark(silver,.68+.31*sin(a)),plastic)
    tri(circle(a,.071),circle(b,.071),circle(b,0),black,plastic)
   }
  }
  for(let i=0;i<3;i++)box(s*(.071+i*.159),.083,-2.35,.025,.159,.217,0x18161c,plastic)
 }
 front(0,.636,-2.415,.37,.078,W,brand|plastic)
 box(0,.355,-2.385,.539,.257,.064,ink,plastic)
 front(0,.373,-2.42,.487,.218,W,plate|plastic)
}
// Two additional chassis, with their own cabin, lighting and wheelbase.
function alternative(suv){
 let L=suv?1.53:1.285,w=suv?1.04:.974,z=suv?2.5:2.06,h=suv?1.13:.795
 interior(suv?1:2);fascia(z+.022,w,h*.863)
 let shape=[[-z,.88,.92],[-z+.08,.96,.99],[-z+.28,1,1.02],[-L,1,1.05],[-.65,.98,.985],[.44,.98,.975],[L,.997,1],[z-.23,.99,.92],[z,.88,.81]]
 for(let a of [-1,1]){
  mesh(subdivide(shape,5).map(([p,k,y])=>[[a*(p>-.87&&p<.81?.78:0),h*y,p],[a*w*k*.83,h*y,p],[a*w*k*.97,h*y-.07,p],[a*w*k,h*y-.14,p],[a*w*k,.36,p],[a*w*k*.97,.235,p],[0,.2,p]]),paintMat)
  for(let t of [-1,1])wheel(a*(w+.014),L*t,a,suv?.414:.363)
  line([a*w,h-.09,.46],[a*1.135,h+.087,.61],.041,ink,plastic)
  oval(a*1.12,h+.104,.61,.133,.068,.101,ink,12,6,plastic)
  mesh(Array.from({length:23},(_,j)=>{
   let t=j*tau/22
   return [[a*1.12+.115*cos(t),h+.11+.054*sin(t),.561],[a*1.12+.102*cos(t),h+.11+.048*sin(t),.509],[a*1.12,h+.11,.505]]
  }),polished)
  for(let q of [-1,1]){
   let r=suv?.451:.404
   mesh(Array.from({length:35},(_,i)=>{
    let t=i/34*3.74-.30
    return [[w-.023,r+.02],[w+.023,r],[w+.022,r-.032],[w-.048,r-.034]].map(([b,u])=>[a*b,r-.028+u*sin(t),q*L+u*cos(t)])
   }),suv?carbon:paintMat)
  }
  mesh([-.832,-.76,-.51,.63,.759,.831].map(q=>[[w*a,.264,q],[w*a*1.026,.194,q],[w*a*1.031,.147,q],[w*a*.821,.143,q]]),carbon)
  line([a*w*.992,h-.16,-.23],[a*w*.992,h-.16,-.43],.017,silver,plastic)
  if(suv){
   rod([a*.972,1.121,-2.382],[a*.865,1.774,-2.249],.054,.072,ink,9,plastic)
   rod([a*.964,1.121,-2.374],[a*.977,1.125,.93],.017,.013,silver,8,plastic)
   rod([a*.99,.971,-1.236],[a*.988,.96,-1.404],.018,.018,silver,7,plastic)
   let sideTop=[[-2.39,1.12,.98],[-2.22,1.73,.9],[-2.095,1.852,.87],[-1.9,1.89,.86],[.31,1.885,.862],[.56,1.795,.887],[1.21,1.114,.975]]
   mesh(sideTop.slice(1,-1).map(([q,y,b])=>[[0,y,q],[a*b*.93,y-.018,q],[a*b,y-.056,q]]),carbon)
   mesh(sideTop.slice(1,-1).map(([q,y,b])=>[[a*b,y-.056,q],[a*.968,1.093,q+.01]]),tintMat)
   for(let p of [-2.22,-1.35,-.39,.5])line([a*.889,1.805,p],[a*.969,1.069,p],.048,ink,plastic)
   line([a*.89,1.8,.52],[a*.969,1.09,1.235],.062,ink,plastic)
   mesh([[[a*.89,1.77,.55],[a*.966,1.077,.55]],[[a*.974,1.106,1.21],[a*.963,1.105,1.203]]],tintMat)
   line([a*.64,1.911,-2],[a*.64,1.911,.23],.024,silver,plastic)
  }else{
   box(.421*a,.64,-.18,.535,.37,.261,ink,plastic)

   line([a*.72,1.25,.36],[a*.875,.758,.93],.047,ink,plastic)
   line([a*.81,.702,-.53],[a*.69,1.13,-.56],.048,ink,plastic)
   line([a*.69,1.13,-.56],[a*.215,1.13,-.56],.046,ink,plastic)
   line([a*.215,1.13,-.56],[a*.145,.69,-.56],.046,ink,plastic)
  }
 }
 if(suv){
  mesh([[-2.43,1.091,.975],[-2.392,1.225,.951],[-2.24,1.771,.855]].map(([p,y,b])=>[[-b,y,p],[0,y+.009,p-.018],[b,y,p]]),tintMat)
  box(0,1.117,-1.529,1.728,.101,1.506,0x151821,plastic)
  for(let x of [-.521,0,.521]){
   shell([[1.14,.258,.091,x,-1.31],[1.38,.262,.1,x,-1.398],[1.434,.173,.096,x,-1.405],[1.445,0,0,x,-1.411]],0x352c2b,10,plastic)
   for(let i of [-1,1])rod([x+.063*i,1.419,-1.395],[x+.063*i,1.496,-1.395],.009,.009,silver,6,plastic)
   oval(x,1.513,-1.408,.147,.11,.08,0x663425,12,6,plastic)
  }
  for(let j=0;j<9;j++){
   let t=.076+j*.095
   line([-.821,1.225+t*.546,-2.396+t*.152],[.821,1.225+t*.546,-2.396+t*.152],.002,0x44393b,plastic)
  }
  rod([-.585,1.192,-2.43],[.332,1.201,-2.43],.012,.012,0x242632,7,plastic)
  box(0,1.756,-2.21,1.81,.096,.438,ink,plastic)
  front(0,1.763,-2.44,.891,.031,0xf32121,led)
 }else{
  box(0,.567,-.019,1.472,.108,1.01,ink,plastic)
  mesh(Array.from({length:25},(_,i)=>{
   let a=i/12-1
   return [[.868,-1.73],[.912,-1.802],[.948,-1.96],[.906,-1.98],[.862,-1.731]].map(([h,p])=>[.966*a,h+.042*a*a,p+.07*a*a])
  }),carbon)
  mesh(Array.from({length:23},(_,i)=>{
   let a=i/11-1
   return [[.733,-1.39],[.746,-1.115],[.745,-.8]].map(([h,p])=>[.519*a,h+.124-.029*a*a,p])
  }),carbon)
  for(let j=0;j<7;j++)line([-.453,.868,-1.344+j*.071],[.453,.868,-1.344+j*.071],.008,ink,plastic)
  for(let a of [-1,1])box(.89*a,.86,-1.86,.055,.116,.232,ink,plastic)
  for(let a of [-1,1])box(a*.627,.753,-1.86,.067,.164,.076,ink,plastic)
 }
 let wind=suv?[[.505,1.814,.875],[1.25,1.089,.951]]:[[.36,1.253,.725],[.96,.76,.873]]
 mesh(wind.map(([p,y,b])=>[[-b,y,p],[0,y,p+.062],[b,y,p]]),tintMat)
 line([wind[0][2],wind[0][1],wind[0][0]],[-wind[0][2],wind[0][1],wind[0][0]],.03,ink,plastic)
 let rows=[[.94*w,.169,.052],[.983*w,.265,.006],[w,.34,-.006],[1.005*w,h*.585,.011],[.99*w,h*.792,.002],[.994*w,h*.863,.001],[.977*w,h*.918,.017],[w*.899,h*.968,.072]]
 mesh(subdivide(rows,3).map(([b,y,p])=>Array.from({length:35},(_,j)=>{let a=j/17-1;return [b*a,y,-z+p-.058+.151*a**8]})),paintMat)
 function tail(u,v,d=0){return [u*w,v+.02*u*u,-z-.094+.096*u**6+d]}
 function strip(y,height,width,m){
  mesh(Array.from({length:41},(_,i)=>{let u=width*(i/20-1);return [tail(u,y,.009),tail(u,y+.012,0),tail(u,y+height-.012,0),tail(u,y+height,.009)]}),m)
 }
 strip(.13,.168,.975,carbon);strip(h*.622,.169,.942,carbon)
 for(let i=0;i<48;i++){
  let u=i*.038-.912,v=u+.038
  quad(tail(u,h*.676,-.003),tail(v,h*.676,-.003),tail(v,h*.676+.022,-.003),tail(u,h*.676+.022,-.003),0xff1624,led)
  if(abs(u)>.45&&abs(u)<.862){
   quad(tail(u,h*.681+.031,-.004),tail(v-.01,h*.681+.031,-.004),tail(v-.017,h*.681+.079,-.004),tail(u-.007,h*.681+.079,-.004),0xff2332,led)
  }
 }
 front(0,suv?.372:.296,-z-.108,.432,suv?.212:.178,W,plate|plastic)
 front(0,h*.685+.029,-z-.099,.365,.061,W,brand|plastic)
 if(suv)strip(.308,.033,.924,polished)
 front(0,.222,z,1.806,h*.62,ink,plastic)
 for(let a of [-1,1]){
  if(suv){
   for(let j=0;j<12;j++){
    let y=.64+j*.034
    line([a*.856,y,-z-.068],[a*.94,y,-z-.055],.012,0xff2130,led)
   }
  }else{
   for(let j=0;j<3;j++)box(a*(.092+j*.116),.093,-z-.047,.024,.143,.194,ink,plastic)
  }
  let cx=a*.711*w
  function port(t,k){
   let u=cos(t),v=sin(t)
   return [cx+.15*k*Math.sign(u)*sqrt(abs(u)),.23+.065*k*Math.sign(v)*sqrt(abs(v)),-z-.114]
  }
  for(let j=0;j<32;j++){
   let u=j*tau/32,v=(j+1)*tau/32
   quad(port(u,1),port(v,1),port(v,.832),port(u,.832),dark(silver,.673+.295*sin(u)),plastic)
   tri(port(u,.832),port(v,.832),port(u,0),black,plastic)
  }
 }
}
const hideGrain=texture(8,(b,n)=>{
 if(finishTile(b,n,2))return
 // Fine pebbled leather with a shaded leading edge on each perforation.
 let R=randomStream(484),[fine,lump]=grainFields(n,385,[84,23])
 noise(b,n,(x,y)=>{
  let t=(x+4*((y>>3)&1))%8-4,u=(y%8)-4,d=t*t+u*u
  let v=203+R()*17+14*lump(x,y)+29*(fine(x,y)-fine((x+1)&255,(y+1)&255))
  if(d<3)v*=.37
  else if(d<7)v+=u>0?23:-29
  return [v,v,v]
 })
})
const dashWalnut=texture(8,(b,n)=>{
 if(finishTile(b,n,1))return
 let R=randomStream(91)
 noise(b,n,(x,y)=>{
  let p=y+sin(x*tau/n)*.91+sin(2*x*tau/n+y*.11)*.37
  let light=sin(p*2.18)+.8*cos(p*1.04)+.58*sin(p*.23)+.3*sin(p*9)+R()
  return [139+light*12,87+light*10,52+light*7]
 })
})
// Rounded metal lips, recesses and switch surrounds. Use a ring, leaving
// the center open for the live display or the actual switch hardware.
function cabinLip(x,y,z,w,h,r,d,c,m=plastic){
 function corner(j,k){
  let t=floor(j/6)%4,a=t*PI/2+(j%6)*PI/10
  return [x+(t===0||t===3?1:-1)*(w/2-r)+(r-k)*cos(a),
          y+(t<2?1:-1)*(h/2-r)+(r-k)*sin(a),z-k*.46]
 }
 for(let j=0;j<24;j++){
  let k=(j+1)%24
  quad(corner(j,0),corner(k,0),corner(k,d),corner(j,d),shadeColor(c,.68+.26*sin(j*PI/12)+.16*sin(j*PI/3)),m)
 }
}
// One live 512 px instrument texture split into the binnacle and nav display.
const panelTex=texture(9,(b,n)=>{b.fillStyle='#111722';b.fillRect(0,0,n,n)},true)
let panelStamp=-9,panelSerial=0
function panel(x,y,z,w,h,t,b){
 let a=[x-w/2,y+h,z],c=[x+w/2,y,z],M=panelTex|plastic|2097152
 tri(a,[x+w/2,y+h,z],c,W,M,.002,t,.998,t,.998,b)
 tri(a,c,[x-w/2,y,z],W,M,.002,t,.998,b,.002,b)
}
// The upper half of the live atlas is the instrument cluster. Use a real
// needle angle, individual graduations and a dimmable glass layer.
function clusterFace(b,mph,gear,load,accent,ev){
 let v=models[vehicle],classic=edition?edition.make==='Porsche'||vintageIDs.has(edition.id):v.style==='classic'
 let track=edition?['Lamborghini','McLaren','Bugatti','Koenigsegg'].includes(edition.make)||edition.wing:v.style==='hyper'||v.style==='track'
 let dark=climate>=5||interiorZone(x,z)
 let muted=dark?'#8b9aa9':'#acbcc7',white=dark?'#e0e8f4':'#f5fbff'
 const text=(str,x,y,color,size,maxWidth=500)=>{
  b.font='bold '+size+'px Arial';b.textAlign='center';b.fillStyle=color;b.fillText(str,x,y,maxWidth)
 }
 const arc=(x,y,r,a,d,c,w)=>{
  b.strokeStyle=c;b.lineWidth=w;b.beginPath();b.arc(x,y,r,a,d);b.stroke()
 }
 const gauge=(x,y,r,fill,units,span,divisions,hand)=>{
  let start=.776*PI,sweep=1.448*PI
  let face=b.createRadialGradient(x,y,r*.15,x,y,r)
  face.addColorStop(0,'#17222b');face.addColorStop(.77,'#090e14');face.addColorStop(1,'#253443')
  b.fillStyle=face;b.beginPath();b.arc(x,y,r,0,tau);b.fill()
  arc(x,y,r+4,0,tau,'#0b0d10',7)
  arc(x,y,r+3,0,tau,classic?'#a29c8f':'#53616e',3)
  arc(x,y,r+3,3.23,5.4,'#dfdfdb',2)
  arc(x,y,r-5,start,start+sweep,'#404b54',5)
  arc(x,y,r-5,start,start+sweep*fill,accent,5)
  if(units==='RPM')arc(x,y,r-5,start+sweep*.825,start+sweep,'#fa5242',5)
  for(let j=0;j<=divisions*5;j++){
   let a=start+sweep*j/(divisions*5),main=j%5===0
   arc(x,y,r-(main?16:13),a-.012,a+.012,white,main?13:6)
   if(main)text(round(j*span/(divisions*5)),x+cos(a)*(r-32),y+sin(a)*(r-32)+5,muted,14)
  }
  if(hand){
   b.save();b.translate(x,y);b.rotate(start+fill*sweep)
   b.beginPath();b.moveTo(-13,-3.1);b.lineTo(r-9,0);b.lineTo(-13,3.1);b.fillStyle='#ff614e';b.fill();b.restore()
   arc(x,y,6,0,tau,'#807c73',4)
  }
  text(units,x,y+r*.68,muted,14)
 }
 let vel=km?round(abs(speed)*3.6):mph,unit=km?'KM/H':'MPH'
 let bg=b.createLinearGradient(0,0,0,222)
 bg.addColorStop(0,'#040608');bg.addColorStop(.44,dark?'#0a151e':'#1a2631');bg.addColorStop(1,'#04070b')
 b.fillStyle=bg;b.fillRect(0,0,512,225)
 if(classic){
  gauge(121,113,91,load,'RPM',8,8,true)
  gauge(391,113,91,min(1,vel/(km?300:180)),unit,km?300:180,6,true)
  text(gear,256,84,accent,30)
  text(vel,256,133,white,40)
  text(unit,256,159,muted,15)
 }else{
  if(ev||track){
   let gas=keys.w?1:pad.acc
   let power=ev?launch?1:clamp(gas*(.95-.28*min(1,abs(speed)/105)),0,1):load
   let regen=ev?min(1,brakePressure+.09*(1-gas)*min(1,mph/20)):0
   let first=ev?7:0
   for(let i=0;i<40;i++){
    let y=27+14*((i-20)/20)**2
    b.fillStyle=i<first?i>=first-round(first*regen)?'#68f0a3':'#304344':
     i-first<(40-first)*power?i>34&&!ev?'#ff6041':accent:'#374349'
    b.fillRect(56+i*10,y,8,13)
   }
   text(ev?'REGEN':'RPM',86,23,muted,14)
   text(ev?'POWER':'× 1000',414,23,muted,14)
   text(vel,256,133,white,83)
   text(unit,256,162,muted,19)
  }else{
   gauge(256,113,99,load,'RPM',8,8,false)
   text(vel,256,133,white,59)
   text(unit,256,153,muted,15)
  }
  text(gear,104,125,accent,46)
  text(manual&&!ev?'MANUAL':ev?'DRIVE':'AUTO',104,149,muted,14)
  text(['STREET','SPORT','DRIFT'][handling],407,108,accent,19,107)
  text(launch?'BOOST':brakeCycle?'ABS':gasBrake?'BRAKE':rain&&!interiorZone(x,z)?'WET':'READY',407,134,brakeCycle?'#ffbe69':muted,16)
  // Real tire utilization and remaining gas pressure.
  for(let j=0;j<10;j++){
   b.fillStyle=j<wheelUse*10?(j>7?'#ff9463':accent):'#2b3640'
   b.fillRect(365+8.75*j,151,7,4)
  }
  if(boostMode)text('GAS  '+round(pressure*100)+'%',106,194,gasBrake?'#ff9867':muted,15)
  if(damage>.01)text('BODY  '+round(100*(1-damage))+'%',405,194,'#efa36e',15)
  else if(headlight()){
   arc(402,188,7,-PI/2,PI/2,'#83ecaf',2)
   b.fillStyle='#83ecaf';b.fillRect(401,181,2,14)
   for(let j=-1;j<=1;j++)b.fillRect(389,187+j*4,9,1.6)
  }
 }
 if(edition)text(edition.name.toUpperCase(),256,classic?195:203,accent,15,182)
 if(turnSwitch&&clock%.72<.36)text(turnSwitch===1?'▶':'◀',turnSwitch===1?478:34,115,'#72ff9f',21)
 let sheen=b.createLinearGradient(0,0,212,191)
 sheen.addColorStop(0,'#dbedf11c');sheen.addColorStop(.56,'#bfdfea05');sheen.addColorStop(.57,'#b3d0ef00')
 b.fillStyle=sheen;b.fillRect(0,0,512,224)
}
function dashUpdate(){
 if(cam!==2||!dirty&&clock-panelStamp<.032)return
 panelStamp=clock
 let b=images[panelTex].getContext('2d'),mph=round(abs(speed)*2.237),v=models[vehicle],ev=vehicle===3||v.ev
 let gear=speed<-.2?'R':mph===0?'N':ev?'D':manual?selectedGear:gearFor(abs(speed))
 let load=ev?min(1,abs(speed)/95+(launch?.55:.04)):mph===0?.09:gear==='R'?.15+mph/29:gearRPM(abs(speed))
 let accent=edition?'#'+edition.accent.toString(16).padStart(6,'0'):ev?'#66ecff':handling===2?'#ff7051':'#ffc16d'
 b.setTransform(1,0,0,1,0,0)
 clusterFace(b,mph,gear,load,accent,ev)
 const text=(str,x,y,color,size,width=500)=>{b.font='bold '+size+'px Arial';b.textAlign='center';b.fillStyle=color;b.fillText(str,x,y,width)}
 b.save();b.beginPath();b.rect(0,225,512,287);b.clip()
 b.fillStyle='#142737';b.fillRect(0,220,512,292)
 b.translate(262,390);b.rotate(-yaw);b.scale(.96,-.96);b.translate(-x,-z)
 islandMapLayer(b)
 b.fillStyle='#202932';b.fillRect(-514,-598,1028,776);b.fillRect(-343,509,686,518);b.fillRect(-10,168,20,348)
 regionMap(b,true)
 b.lineWidth=9;b.strokeStyle='#81929f';b.beginPath()
 for(let [X,Z,H] of streets){
  if(abs(x-X)>265||abs(z-Z)>265)continue
  b.moveTo(X-(H?42:0),Z-(H?0:42));b.lineTo(X+(H?42:0),Z+(H?0:42))
 }
 b.stroke()
 if(typeof Dispatch!=='undefined')Dispatch.map(b,.96,false)
 // Draw real building footprints around the current block.
 if(!endless&&z<178&&z> -598&&abs(x)<514){
  b.fillStyle='#35404b'
  for(let i=-6;i<6;i++)for(let j=-7;j<2;j++){
   let u=84*i+42,r=84*j+42
   if(abs(x-u)>297||abs(z-r)>235)continue
   if(parks.some(k=>k[0]===u&&k[1]===r)){
    b.fillStyle='#375b52';b.fillRect(u-31,r-31,62,62);b.fillStyle='#35404b';continue
   }
   for(let f of [-1,1])for(let l of [-1,1])b.fillRect(u+f*15-13,r+l*15-13,26,26)
  }
 }
 pathMap(b,.56)
 b.restore()
 b.fillStyle='#0e151eee';b.fillRect(0,225,512,48);b.fillRect(0,470,512,42)
 text((onHighway(x,z)?district(x,z):$('district').textContent).toUpperCase(),142,257,'#f4f5ff',21,248)
 text(destination?$('remaining').textContent:conditions[climate].toUpperCase(),401,257,accent,21,190)
 text('22.0°',61,499,'#dae1ec',20)
 text('AUTO    •    A/C',256,499,'#a5bfcd',17)
 text('22.0°',449,499,'#dae1ec',20)
 b.fillStyle='#111a24db';b.beginPath();b.arc(466,310,24,0,tau);b.fill()
 text(['N','NE','E','SE','S','SW','W','NW'][(round(yaw*4/PI)%8+8)%8],466,317,'#f0f9ff',18)
 b.beginPath();b.moveTo(262,359);b.lineTo(282,402);b.lineTo(262,394);b.lineTo(242,402);b.closePath()
 b.lineWidth=4;b.strokeStyle='white';b.stroke();b.fillStyle='#ff9225';b.fill()
 if(!hardware){new Uint8Array(E.memory.buffer,E.surface(panelTex),512*512*4).set(b.getImageData(0,0,512,512).data);E.mip(panelTex)}
 panelSerial++
}
function rearview(){
 const X=-.233,Y=1.266,Z=.242
 // Laminated glass, bright edge and rubber outer seal.
 for(let [w,h,d,c] of [[.149,.047,.007,0x0a0b0e],[.145,.044,.005,0x43434b],[.143,.042,.003,0x161821]]){
  box(X,Y-h/2,Z+d,w,h,.003,c,plastic)
  for(let i of [-1,1])oval(X+i*w*.483,Y,Z+d,.006,h*.5,.003,c,12,6,plastic)
 }
 rod([X,Y+.022,Z+.017],[X,1.413,.156],.007,.009,ink,12,plastic)
 front(X,Y-.0186,Z,.139,.0372,W,plastic|524288)
}
const buttons=texture(8,(b,n)=>{
 let g=b.createLinearGradient(0,0,0,n)
 g.addColorStop(0,'#252932');g.addColorStop(.35,'#090a0d');g.addColorStop(.57,'#191c20');g.addColorStop(1,'#08090c')
 b.fillStyle=g;b.fillRect(0,0,n,n)
 b.fillStyle='#d6d7d4';b.font='bold 37px Arial';b.textAlign='center'
 b.fillText('−      +',128,58);b.font='bold 31px Arial';b.fillText('◀     ▶',128,222)
 b.fillStyle='#040508';b.fillRect(5,82,246,87)
 b.fillStyle='#66686d';b.fillRect(5,82,246,3)
 b.fillStyle='#e2dfd6';b.fillRect(52,120,15,6);b.fillRect(187,120,15,6)
})
const weave=texture(8,(b,n)=>{
 const R=randomStream(268)
 noise(b,n,(x,y)=>{
  let u=(x+y)&15,v=(x-y)&15
  let k=(((x+y)>>4)^((x-y)>>4))&1,t=k?u:v
  let l=123+54*sin(PI*t/16)+R()*19+(t%3)*8
  return [l,l+4,l+11]
 })
})
const hub=texture(9,(b,n)=>{
 const R=randomStream(211)
 noise(b,n,(x,y)=>{
  let k=31+R()*11+12*cos((x-180)/160)+13*cos((y-45)/171)
  return [k,k+1,k+7]
 })
 b.lineWidth=5;b.strokeStyle='#181920';b.beginPath();b.arc(256,256,225,0,tau);b.stroke()
 b.strokeStyle='#88858d';b.lineWidth=2;b.setLineDash([9,10]);b.stroke()
 b.font='bold 27px Arial';b.textAlign='center';b.fillStyle='#171823';b.fillText('AIRBAG',256,395)
})
// Dedicated center stack layouts share the live navigation texture.
function cabinType(car){
 if(!car)return 'standard'
 if(car.spec.ev)return 'electric'
 if(['bus','volvo','gullwing','defender','kenmeri','quattro','riviera','cobra','cinque','ke80','ae86'].includes(car.id))return 'heritage'
 if(utilityIDs.has(car.id))return 'utility'
 if(['Mercedes-Benz','Lexus','Jaguar','Aston Martin','Audi','Cadillac','Rolls-Royce'].includes(car.make))return 'touring'
 if(['Bugatti','Koenigsegg','McLaren','Ferrari','Lamborghini'].includes(car.make))return 'race'
 return 'standard'
}
function cabinConsole(family,accent,bright){
 const col=0x16191f
 function knob(X,Y,r){
  rod([X,Y,.445],[X,Y,.418],r,r*.94,bright,28,plastic)
  oval(X,Y,.417,r*.91,r*.91,.003,0x20242c,20,7,plastic)
  line([X,Y+r*.39,.413],[X,Y+r*.86,.413],.00085,accent,plastic)
  for(let j=0;j<22;j++){
   let a=tau*j/22
   line([X+r*.99*cos(a),Y+r*.99*sin(a),.441],[X+r*.95*cos(a),Y+r*.95*sin(a),.419],.0005,0x606066,plastic)
  }
 }
 function screen(x,y,w,h,rim){
  box(x,y-h*.5-.008,.470,w+.022,h+.016,.044,col,plastic)
  front(x,y-h*.5-.008,.447,w+.019,h+.016,0x080c12,plastic)
  panel(x,y-h*.5,.442,w,h,.442,.998)
  cabinLip(x,y,.441,w+.02,h+.018,.008,.0024,rim)
 }
 function jet(x,y,r){
  oval(x,y,.448,r,r,.009,bright,32,10,plastic)
  oval(x,y,.442,r*.89,r*.89,.007,0x090c11,32,10,plastic)
  for(let j=0;j<9;j++){
   const a=tau*j/9,p=(t,l)=>[x+r*l*cos(t),y+r*l*sin(t),.433+.004*l]
   quad(p(a,.18),p(a+.25,.18),p(a+.57,.84),p(a+.39,.84),shadeColor(bright,.44+.24*sin(a)),plastic)
  }
  knob(x,y,.008)
 }
 if(family==='heritage'){
  front(.024,.717,.466,.365,.256,W,plastic|dashWalnut,2.3,1.5)
  cabinLip(.024,.845,.463,.371,.26,.009,.0028,bright)
  for(let i=0;i<13;i++)front(.02,.91+i*.004,.458,.146,.002,0x101219,plastic)
  for(let s of [-1,1])jet(.022+s*.126,.936,.0365)
  screen(.021,.829,.218,.119,0xd6cab0)
  for(let s of [-1,1])knob(.022+s*.147,.835,.016)
  for(let i=-3;i<=3;i++){
   let X=.023+.038*i
   rod([X,.736,.452],[X,.726,.42],.005,.004,bright,10,plastic)
   oval(X,.726,.417,.008,.007,.011,i===0?0x9b3328:0x2a2527,12,6,plastic)
  }
 }else if(family==='electric'){
  screen(.058,.895,.391,.217,0x343c47)
  front(.058,.773,.442,.315,.002,accent,plastic)
 }else if(family==='utility'){
  screen(.024,.89,.258,.147,bright)
  for(let s of [-1,1]){
   let X=.024+s*.158
   front(X,.804,.448,.038,.165,0x10151b,plastic)
   cabinLip(X,.887,.446,.041,.17,.007,.004,bright)
   for(let j=0;j<4;j++)front(X-.012+j*.008,.815,.443,.003,.14,0x515963,plastic)
   knob(.024+s*.11,.767,.018)
  }
  for(let j=-2;j<=2;j++){
   front(.024+j*.033,.754,.437,.03,.026,0x363945,plastic)
   front(.024+j*.033,.775,.435,.015,.002,j===0?0xf15f32:accent,plastic)
  }
 }else if(family==='touring'){
  screen(.026,.907,.332,.148,0x676d7b)
  for(let j=-1;j<=1;j++)jet(.024+j*.092,.78,.039)
 }else{
  screen(.029,.896,.221,.168,0x3f4855)
  for(let s of [-1,1]){
   let X=.029+s*.146
   for(let i=0;i<8;i++)front(X,.828+.019*i,.439,.038,.004,0x595e66,plastic)
   cabinLip(X,.896,.435,.045,.169,.011,.002,bright)
   knob(X,.779,.016)
  }
  for(let j=-3;j<=3;j++){
   let X=.029+j*.032
   front(X,.76,.441,.023,.03,0x22252b,plastic)
   front(X,.774,.438,.013,.004,j?0x8996a2:accent,plastic)
   rod([X,.768,.436],[X,.762,.424],.003,.003,bright,10,plastic)
  }
 }
}

function cockpit(x,skin,ev){
 skin=0x393942
 const spinMat=plastic|8388608
 const classic=edition?edition.make==='Porsche'||vintageIDs.has(edition.id):buildID===6
 const family=cabinType(edition),period=family==='heritage',silent=family==='electric'
 const performanceCar=edition?edition.group==='Sport'||edition.group==='Tuned':[8,11,12,13,14,15].includes(buildID)
 const fasciaTex=period||family==='touring'||(!edition&&classic)||upholstery===4?dashWalnut:weave
 const bright=classic?0xc4b395:0xb6bdc2
 const strip=upholstery?shadeColor(hides[upholstery],.54):edition?.trim||0x242832,accent=upholstery?inlays[upholstery]:edition?.accent|| (ev?0x64d9fa:0xffb34f)
 const badge=buildID>=4?badges[buildID-4]:ev?roadsterPlate:brand
 // Curved, double-stitched dash and stitched steering wheel.
 let row=[[-.826,.882],[-.79,.916],[-.725,.93],[-.662,.941],[-.61,.987],[-.556,1.006],[-.494,1.014],[-.39,1.019],[-.276,1.012],[-.218,.997],[-.185,.972],[-.152,.949],[-.075,.931],[.23,.924],[.56,.928],[.769,.913],[.838,.856]]
 row=subdivide(row,4)
 for(let i=1;i<row.length;i++){
  function ribbon(y1,y2,z1,z2,c,m=plastic){
   let [a,h]=row[i-1],[d,k]=row[i]
   quad([a,h+y1,z1],[d,k+y1,z1],[d,k+y2,z2],[a,h+y2,z2],c,m)
  }
  ribbon(-.043,-.012,.88,.587,0x222833,plastic|hideGrain)
  ribbon(-.012,0,.587,.524,strip||0x454852,plastic|hideGrain)
  ribbon(0,-.003,.524,.496,strip?shadeColor(strip,.8):0x353943,plastic|hideGrain)
  ribbon(-.003,-.014,.496,.486,0x191a21)
  ribbon(-.014,-.15,.486,.498,0x0a0b10)
  ribbon(-.15,-.157,.498,.497,seams[upholstery])
  ribbon(-.157,-.19,.497,.522,fasciaTex===dashWalnut?0xeeeeee:0x474955,plastic|fasciaTex)
  ribbon(-.149,-.146,.495,.496,accent)
  ribbon(-.142,-.139,.495,.495,shadeColor(accent,.29))
  let [u,H]=row[i-1],[v,J]=row[i]
  if(i%2)line([u,H-.001,.514],[v,J-.001,.514],.00089,seams[upholstery],plastic)
  ribbon(-.004,-.005,.502,.502,seams[upholstery])
 }
 // The instrument hood and climate vents share a continuous recessed fascia.
 box(x,.822,.488,.373,.182,.042,0x10131c,plastic)
 front(x,.84,.463,.343,.159,0x626976,plastic)
 front(x,.842,.461,.34,.155,0x05080c,plastic)
 panel(x,.845,.459,.334,.149,.002,.43)
 cabinLip(x,.9195,.458,.35,.166,.017,.005,bright)
 cabinLip(x,.9195,.455,.34,.156,.013,.003,0x343b42)
 // Small hood, line of stitching and deep overhang above the instruments.
 for(let i=0;i<36;i++){
  let q=j=>[x+(j-18)*.0098,.999+.011*(1-((j-18)/18)**4),.448-.021*sin(j*PI/36)]
  let l=q(i),r=q(i+1)
  quad(l,r,[r[0],r[1]-.009,r[2]+.002],[l[0],l[1]-.009,l[2]+.002],0x141820,plastic)
  quad(l,r,[r[0],r[1]+.003,.52],[l[0],l[1]+.003,.52],0x262934,plastic|hideGrain)
  if(i%2)line(l,r,.00064,seams[upholstery],plastic)
 }
 for(let s of [-1,1]){
  let a=x+s*.211
  front(a,.805,.446,.068,.113,0x4a505a,plastic)
  front(a,.808,.444,.064,.107,0x090a0e,plastic)
  for(let i=0;i<7;i++){
   box(a,.823+i*.013,.441,.056,.005,.009,0x333842,plastic)
   front(a,.823+i*.013,.436,.056,.001,0x828794,plastic)
  }
  front(a,.862,.43,.023,.006,0xb8aa91,plastic)
  cabinLip(a,.861,.433,.071,.116,.009,.003,bright)
  let edge=x+s*.173
  rod([edge,.843,.47],[edge,.989,.47],.003,.003,0xb0b4b9,12,plastic)

 }
 if(family!=='standard')cabinConsole(family,accent,bright)
 else{
 // Cantilevered nav display, recessed switches and milled surround.
 box(.018,.786,.464,.315,.22,.026,0x0a0b11,plastic)
 for(let [x1,y1,y2,c] of [[.315,.785,.219,0xa9afb9],[.313,.786,.217,0x131620],[.307,.789,.211,0x03060d]]){
  front(.018,y1,.442+.1*(x1-.307),x1,y2,c,plastic)
 }
 panel(.018,.814,.44,.295,.18,.442,.998)
 cabinLip(.018,.895,.439,.316,.222,.013,.0039,bright)
 cabinLip(.018,.904,.439,.302,.187,.009,.003,0x1f252e)
 for(let j=0;j<7;j++){
  let u=-.082+j*.033
  front(u,.791,.437,.031,.018,0x303640,plastic)
  front(u,.792,.436,.03,.014,0x161b22,plastic)
  if(j===3){
   let t=[u,.805,.435],a=[u-.006,.795,.435],c=[u+.006,.795,.435]
   line(t,a,.0009,0xff5239,plastic);line(a,c,.0009,0xff5239,plastic);line(c,t,.0009,0xff5239,plastic)
  }else front(u,.8,.435,.012,.0019,0xd2d5db,plastic)
 }
 for(let j of [-1,1]){
  let a=.018+.134*j
  oval(a,.8,.438,.011,.011,.006,0x8d919c,16,9,plastic)
  oval(a,.8,.435,.009,.009,.006,0x232732,16,9,plastic)
  line([a,.804,.428],[a,.808,.428],.0006,0xffde86,plastic)
 }
 }
 if(period||family==='touring'||silent){
  front(.486,.825,.47,.436,.08,silent?0x626575:W,plastic|fasciaTex,3,1)
  front(.486,.896,.465,.433,.002,bright,plastic)
 }else for(let k=0;k<7;k++)front(.487,.85+.007*k,.473,.44,.003,0x414450,plastic)
 front(.483,.907,.475,.478,.004,accent,plastic)
 if(edition){
  const index=collection.indexOf(edition),u=(index%4)*.25,t=floor(index/4)/40
  const a=[.286,.839,.455],b=[.516,.839,.455],c=[.516,.809,.455],d=[.286,.809,.455]
  tri(a,b,c,W,scriptPlate|plastic,u,t,u+.25,t,u+.25,t+.025)
  tri(a,c,d,W,scriptPlate|plastic,u,t,u+.25,t+.025,u,t+.025)
  if(family==='utility'){
   rod([.297,.867,.459],[.62,.867,.459],.009,.009,0x191d23,16,plastic)
   for(const o of [.305,.611])rod([o,.867,.481],[o,.867,.452],.014,.015,bright,12,plastic)
  }
  if(edition.make==='BMW')for(let i=0;i<3;i++)front(.31+i*.009,.846,.468,.008,.047,[0x60b9fa,0x194dbb,0xcf2c32][i],plastic)
  if(edition.make==='Lamborghini')for(let i=0;i<4;i++)for(let s of [-1,1])line([.304+i*.099,.875+s*.029,.461],[.33+i*.099,.875,.461],.002,accent,plastic)
  if(edition.make==='Porsche')for(let i=0;i<3;i++)cabinLip(.349+.125*i,.873,.47,.105,.07,.028,.004,bright)
  if(edition.make==='Ferrari')for(let i=0;i<3;i++)cabinLip(.354+.125*i,.873,.47,.09,.09,.041,.005,bright)
  if(edition.make==='McLaren')for(let i=0;i<7;i++)line([.313+i*.05,.843,.463],[.342+i*.05,.903,.463],.003,bright,plastic)
 }
 box(0,.346,.543,1.756,.465,.218,0x171c23,plastic|hideGrain)
 // Close the cowl and the doors at both windshield corners. A satin rail
 // sits below the screens, so the dashboard never crosses the map.
 rect(0,.843,1.707,.614,.856,0x191e25,plastic|hideGrain,6,2)
 for(let s of [-1,1]){
  box(s*.822,.43,.27,.162,.48,.75,0x21262c,plastic|hideGrain)
  box(s*.824,.72,.745,.137,.172,.275,0x191d25,plastic)
  for(let j=0;j<8;j++)box(.797*s,.907,.474+j*.018,.076,.005,.008,0x101319,plastic)
  line([s*.752,.866,-.092],[s*.752,.885,.536],.003,accent,plastic)
 }
 for(let j=0;j<15;j++){
  let t=j/14
  front(0,.742+j*.0011,.413,1.57,.0012,shadeColor(0xb3b9c3,.28+.64*sin(t*PI)**3),plastic)
 }
 box(.045,.557,.235,.36,.18,.46,0x10141b,plastic|weave)
 for(let k of [-1,1]){
  let u=.01+.114*k
  rod([u,.733,.401],[u,.733,.366],.027,.027,0x878a90,28,plastic)
  rod([u,.733,.364],[u,.733,.358],.024,.023,0x10121a,28,plastic)
  front(u,.745,.355,.002,.009,accent,plastic)
 }
 front(0,.76,.426,1.661,.024,fasciaTex===dashWalnut?W:0x292934,plastic|fasciaTex,7,1)
 for(let s of [-1,1]){
  let p=s*.753
  // Door pockets, window seal, inset pulls, brushed upper edge and armrest.
  side(p,.599,.194,.706,.262,strip,plastic|hideGrain,3.4,1)
  side(p-s*.002,.79,.216,.659,.042,classic?W:0x565d68,plastic|fasciaTex,5,1)
  side(p-s*.004,.831,.217,.66,.004,bright,plastic)
  side(p-s*.005,.783,.215,.66,.003,accent,plastic)
  box(p-s*.017,.697,.247,.034,.061,.171,0x10131c,plastic)
  rod([p-.034*s,.715,.173],[p-.055*s,.748,.294],.009,.012,bright,12,plastic)
  rod([p-.055*s,.748,.294],[p-.013*s,.75,.331],.012,.013,bright,12,plastic)
  oval(p-.031*s,.614,.155,.068,.044,.295,strip,14,7,plastic|hideGrain)
  box(p-.039*s,.646,.24,.056,.014,.143,0x171921,plastic)
  for(let i of [-1,1])front(p-s*.039,.654,.24+i*.024,.042,.006,bright,plastic)
 }
 front(-.43,.786,.425,.539,.002,accent,plastic)
 for(let s of [-1,1]){
  box(.833*s,.559,.265,.13,.341,.493,strip||0x1b1d27,plastic|hideGrain)
  rod([s*.779,.859,.083],[s*.779,.856,.459],.012,.013,0x8a7a6a,14,plastic)
 }
 let helmStart=E.size()
 for(let s of [-1,1]){
  let a=x+s*.146
  if(performanceCar&&!ev)oval(a,.922,.437,.027,.068,.011,0x9f9c93,15,9,plastic)
  rod([x+s*.041,.917,.382],[a,.914,.391],.033,.019,0x37383c,12,spinMat)
  if(edition?.make==='Ferrari'){
   oval(x+s*.116,.877,.354,.014,.014,.009,s===1?0xe33120:0x303340,16,8,spinMat)
   for(let i=0;i<5;i++)oval(x+s*(.011+i*.013),1.068-i*i*.00051,.403,.004,.003,.003,i<3?0xe42a23:0xf5bd4d,8,5,spinMat)
  }
  if(period){
   for(let k=0;k<3;k++)oval(x+s*(.079+.022*k),.916,.348,.006,.006,.003,0x25242a,12,4,spinMat)
   quad([x+s*.06,.935,.353],[x+s*.156,.929,.358],[x+s*.156,.901,.354],[x+s*.06,.898,.353],bright,spinMat)
   continue
  }
  let k=x+s*.094
  front(k,.89,.359,.066,.053,W,buttons|spinMat)
  cabinLip(k,.9165,.357,.073,.059,.008,.0038,bright,spinMat)
  rod([k-.014,.917,.357],[k+.014,.917,.357],.006,.006,0xa4a6ad,14,spinMat)
  for(let i=-6;i<=6;i++)front(k+i*.002,.913,.3506,.0008,.008,0x494a50,spinMat)
  if(!performanceCar||ev)continue
  let rear=x+s*.126
  front(rear,.949,.424,.017,.021,0x32363c,plastic)
  front(rear,.959,.423,.01,.0015,0xdbdbdc,plastic)
  if(s>0)front(rear,.955,.423,.0015,.01,0xdbdbdc,plastic)
 }
 let tube=(a,q)=>{
  let v=sin(a),u=cos(a),rr=(period?.0135:.018)+.004*(abs(u)**6),r=.166+rr*cos(q)
  let y=r*v*(1-(classic?0:performanceCar?.179:.104)*max(0,-v)**7)
  if(edition?.id==='cyber'){y*=1-.19*abs(v)**4;u*=1+.12*abs(v)**2}
  if(edition?.make==='Bugatti'||edition?.make==='Koenigsegg')y*=1-.12*max(0,v)**3
  if(family==='utility'){y*=1.05;u*=1.04}
  if(edition?.make==='Lamborghini')y*=1-.083*max(0,v)**6
  if(edition?.make==='McLaren')y*=.93+.07*abs(u)
  return [x+r*u,.919+y,.382+.26*y+rr*sin(q)]
 }
 for(let j=0;j<160;j++){
  let a=j*tau/160,b=(j+1)*tau/160
  for(let k=0;k<22;k++){
   let u=k*tau/22,v=(k+1)*tau/22
   let c=j>=39&&j<42&&!classic&&performanceCar?accent:period?0x834326:family==='touring'&&abs(sin(a))>.6?strip:0x303239
   let bright=.64+.34*cos(u)*sin(a)-.28*sin(u)+.16*sin(2*u)+.54*max(0,cos(u+1.1))**16*(.6+.4*sin(a))
   quad(tube(a,u),tube(b,u),tube(b,v),tube(a,v),shadeColor(c,bright),spinMat|hideGrain,.236,.152)
  }
  if(j%2===0&&!period){
   let st=classic?0xd6b992:seams[upholstery]
   line(tube(a,4.05),tube(b,4.24),.00071,st,spinMat)
   line(tube(a,3.88),tube(b,3.74),.0006,st,spinMat)
  }
 }
 oval(x,.911,.359,.073,.063,.032,0x28292d,44,22,spinMat)
 for(let j=0;j<96;j++){
  let a=j*tau/96,b=(j+1)*tau/96
  function p(u,r,z){return [x+.069*r*cos(u),.914+.059*r*sin(u),z]}
  quad(p(a,1.03,.343),p(b,1.03,.343),p(b,.948,.329),p(a,.948,.329),shadeColor(0xc2c1bc,.68+.29*cos(a*3)),spinMat)
  tri(p(a,.953,.327),p(b,.953,.327),p(0,0,.325),W,hub|spinMat,.5+.494*cos(a),.5-.494*sin(a),.5+.494*cos(b),.5-.494*sin(b),.5,.5)
 }
 for(let s of [-1,1]){
  if(period){
   for(let k=0;k<3;k++)oval(x+s*(.079+.022*k),.916,.348,.006,.006,.003,0x25242a,12,4,spinMat)
   quad([x+s*.06,.935,.353],[x+s*.156,.929,.358],[x+s*.156,.901,.354],[x+s*.06,.898,.353],bright,spinMat)
   continue
  }
  let k=x+s*.094
  front(k,.887,.361,.074,.059,0xbfc1c6,spinMat)
  quad([x+.011*s,.86,.351],[x+.043*s,.868,.357],[x+.07*s,.776,.338],[x+.032*s,.767,.334],0x717584,spinMat|weave)
  line([x+.042*s,.867,.348],[x+.067*s,.776,.33],.0022,silver,spinMat)
 }
 if(!edition)cabinLip(x,.9135,.324,.075,.018,.004,.0015,bright,spinMat)
 if(edition)crestFace(edition.make,[x,.913,.321],.055,0,spinMat)
 else front(x,.907,.324,.07,.013,W,badge|spinMat)
 // Fingers wrap the rim. Hands stay locked to it during turn-in.
 for(let s of [-1,1]){
  let u=x+s*.163
  rod([x+.245*s,.844,.068],[u+.049*s,.889,.321],.061,.041,0x353c46,24,spinMat|weave|1048576)
  rod([u+.053*s,.887,.296],[u+.044*s,.895,.332],.046,.043,0x181c27,24,spinMat|hideGrain)
  oval(u+s*.025,.913,.347,.044,.058,.04,0x282b31,28,16,spinMat|hideGrain)
  oval(u+s*.026,.913,.314,.033,.041,.009,0x171b24,16,9,spinMat|weave)
  for(let j=0;j<4;j++){
   let y=.884+j*.018
   oval(u+s*.032,y,.313+.004*abs(j-2),.025,.011,.008,0x1c1f28,16,7,spinMat|weave)
  }
  for(let j=0;j<14;j++){
   let a=j*PI/14,b=a+.145
   line([u+s*(.007+.049*sin(a)),.91+.04*cos(a),.305],[u+s*(.007+.049*sin(b)),.91+.04*cos(b),.305],.00081,accent,spinMat)
  }
  for(let k=0;k<4;k++){
   let y=.883+k*.022
   oval(u+s*.017,y,.388+(y-.91)*.26,.029,.013,.029,shadeColor(skin,.78+k*.067),14,8,spinMat)
   oval(u-.008*s,y,.405+(y-.91)*.26,.021,.011,.014,skin,12,7,spinMat)
  }
  let A=[u+s*.011,.927,.332],B=[u-s*.029,.945,.347]
  rod(A,B,.022,.016,skin,18,spinMat)
  oval(...B,.018,.017,.018,skin,24,15,spinMat)
  oval(B[0],B[1]+.005,B[2]-.014,.01,.006,.003,0x20232c,18,8,spinMat|weave)
 }
 E.pose(helmStart,0,-.037,0,0,1)
}
// Longitudinal stations control the plan view, rocker, shoulder and hood.
// A different quarter light, roofline and tail assembly for each body.
const badges=['RIDGE','COMET','FALCON','ARC','CORSA','TERRA','SOLSTICE','KYOTO','ION','STRADA','KESTREL','FLUX'].map(t=>label([...t].join(' '),'#12161a','#fcf3d9','bold',64))
function coachwork(i){
 let cfg=models[i],badge=badges[i-4],S=cfg.style,Wd=cfg.width,L=cfg.len,F=cfg.wb/2
 const hyper=i>=12,ion=i===12,strada=i===13,kestrel=i===14,flux=i===15
 const pickup=i===4,rally=i===5,classic=i===6,volt=i===7,track=i===8,safari=i===9,estate=i===10,drifter=i===11
 const truck=pickup||safari,hatch=estate||rally||safari,sloped=track||volt||hyper
 const R=truck?.414:.363,H=[1.18,.912,.91,.959,.853,1.219,.986,.876,.837,.871,.819,.861][i-4]
 const roofH=[1.944,1.52,1.416,1.477,1.354,2.046,1.548,1.416,1.278,1.294,1.268,1.316][i-4]
 const tail=hyper?(strada?-1.25:ion?-1.93:-1.52):pickup?-1.028:hatch?-L+.038:track?-1.611:volt?-2.26:-1.689
 const cabinRear=hyper?(ion?-.785:-.655):pickup?-.93:safari?-1.98:estate?-2.01:rally?-1.64:classic?-.81:sloped?-1:-.857
 const windshield=hyper?(flux?1.26:1.42):truck?1.172:classic?.951:1.121,roofFront=hyper?.265:safari?.845:truck?.65:classic?.365:.332
 const T=H+(truck?.004:track?.036:0),width=Wd*(hyper?(kestrel?.613:.662):safari?.92:truck?.866:sloped?.741:.812)
 interior(truck?1:0,!!cfg.ev)
 // Recessed cabin tub, rear deck, inner door panels and window seals.
 box(0,H-.246,(tail+windshield)*.5,1.69,.076,windshield-tail+.03,0x181a20,plastic|hideGrain)
 box(0,H-.159,tail+.224,1.654,.195,.705,0x1b2029,plastic|hideGrain)
 for(let s of [-1,1]){
  box(s*.841,H-.255,(tail+windshield)*.5,.098,.292,windshield-tail,0x232732,plastic|hideGrain)
  line([s*.806,H+.039,tail],[s*.806,H+.039,windshield],.011,silver,plastic)
  box(s*.64,H+.033,tail+.19,.252,.02,.21,ink,plastic|weave)
 }
 if(estate||rally||safari||volt){
  for(let s of [-1,1]){
   let back=truck?1.315:1.034
   shell([[H-.19,.254,.119,s*.39,-.937],[back+.064,.237,.087,s*.39,-.978],[back+.128,.167,.049,s*.39,-1]],hides[upholstery]||0x422d29,16,plastic|hideGrain)
   oval(s*.39,back+.188,-1,.134,.094,.067,hides[upholstery]||0x693d2d,14,7,plastic|hideGrain)
  }
 }
 const squareness=hyper?(strada?.351:.297):truck||classic?.048:track?.26:.156
 let sh=subdivide([[-L,.935,H,H],[-L+.126,.988,H+.029,H+.006],[-F,hyper?1.045:1.018,H+.017,H+(hyper?.099:.059)],[-F+.46,1,H,H+.008],[-.308,hyper?.939:.976,H-.022,H-.007],[.496,.978,H-.029,H-.018],[F-.25,1,H-.037,H+.017],[F,1.008,H-.054,H+.024],[L-.33,.984,H-.045-squareness*.67,H-.018-squareness*.32],[L-.112,.935,H-.04-squareness,H-.053-squareness*.84],[L-.05,.866,H-.067-squareness,H-.077-squareness]],7)
 fascia(L,Wd,H-.045-squareness)
 for(let s of [-1,1]){
  const a=s*Wd
  mesh(sh.map(([z,w,v,f])=>{
   let d=abs(abs(z)-F),arch=.185+clamp((R+.073-d)*18,0,1)*(R-.185+sqrt(max(0,(R+.048)**2-d*d)))
   let b=max(arch+.018,f-.117)
   const p=(u,y)=>[a*w*u,y,z],q=(u,t)=>p(u,arch+(b-arch)*t)
   let bed=pickup&&z< -1.31,open=z>tail-.085&&z<windshield-.09
   return [p(bed?.851:open?.789:0,v),p(bed?.864:open?.795:.562,v+.004),p(.796,f),p(.931,f-.015),p(.974,f-.042),p(.995,b),q(1,.94),q(.991,.88),q(.98,.87),q(.98,.8),q(.961,.35),q(.967,.16),q(.964,0),q(.825,0)]
  }),paintMat)
  mesh(sh.map(([z,w,v,f])=>[[a*w*.79,.19,z],[a*w*.82,.159,z],[0,.141,z]]),carbon)
  for(let q of [-1,1]){
   wheel(s*Wd*1.008,q*F,s,R)
   mesh(Array.from({length:56},(_,j)=>{
    let ang=j/55*3.856-.362,y=sin(ang),z=cos(ang)
    return [[.96,.075],[1.022,.059],[1.03,.041],[1.017,.018],[.925,.019]].map(([k,d])=>[a*k,R+(R+d)*y,q*F+(R+d)*z])
   }),truck||rally?carbon:paintMat)
  }
  const skirt=F-R-.055
  mesh([-skirt,-skirt+.06,0,skirt-.1,skirt].map(z=>[[a*.935,.315,z],[a*.976,.21,z],[a*(truck?1.107:1.024),.188,z],[a*(truck?1.104:1.03),.151,z],[a*.768,.138,z]]),truck||track||drifter?carbon:paintMat)
  let backp=tail+.084,yr=roofH-.064
  let pillars=[ [tail,H-.039,Wd*.926],[backp,T+.097,Wd*.929],[cabinRear-.14,yr-.09,width+.046],[cabinRear,yr+.012,width],[cabinRear+.139,yr+.033,width-.006],[roofFront-.18,yr+.029,width],[roofFront,yr,width+.012],[roofFront+.067,yr-.071,width+.033],[windshield,T-.044,Wd*.936]]
  function profile([p,y,w]){
   return [[0,y+.042,p],[w*.611*s,y+.033,p],[w*.87*s,y+.018,p],[w*.952*s,y,p],[w*s,y-.031,p]]
  }
  mesh(subdivide(pillars.slice(0,4),6).map(profile),tintMat)
  mesh(subdivide(pillars.slice(3,7),5).map(profile),volt||track||rally||hyper?carbon:paintMat)
  mesh(subdivide(pillars.slice(6),7).map(profile),tintMat)
  const edge=subdivide(pillars,6)
  mesh(edge.map(([p,y,w])=>[[w*.92*s,y+.009,p],[w*.975*s,y,p],[w*1.005*s,y-.018,p],[w*1.013*s,y-.039,p]]),paintMat|1048576)
  mesh(edge.map(([p,y,w])=>[[w*1.007*s,y-.032,p],[w*1.007*s,y-.067,p],[Wd*.944*s,H-.022,p]]),tintMat)
  mesh(pillars.slice(0,5).map(([p,y,w])=>[[w*.982*s,y,p],[w*1.012*s,y-.043,p],[Wd*.948*s,H-.05,p-.07]]),paintMat)
  rod([s*(width+.019),yr-.016,roofFront],[a*.934,T-.009,windshield],truck?.027:.019,.027,ink,12,plastic)
  for(let p of truck||hatch||volt?[-.43,cabinRear+.22]:[-.54])rod([s*width,yr,p],[a*.952,T-.053,p],.029,.04,ink,10,plastic)
  line([a*.949,T-.022,tail],[a*.949,T-.022,windshield],.012,silver,plastic)
  if(estate||safari){
   for(let z of [-1.73,-.12,.32])rod([.73*a,roofH-.012,z],[.73*a,roofH+.073,z],.031,.025,ink,9,plastic)
   rod([.73*a,roofH+.076,-1.75],[.73*a,roofH+.076,.36],.024,.024,silver,12,plastic)
  }
  for(let z of hatch||volt?[-1.034,-.26]:[-.26]){
   let d=z<-.7?1:.965
   oval(a*d,T-.134,z,.024,.025,.104,0x151620,14,6,plastic)
   rod([a*(d+.016),T-.128,z-.084],[a*(d+.018),T-.128,z+.084],.014,.014,classic?silver:0x49494c,10,plastic)
  }
  for(let p of [-.483,.786]){
   line([a*.957,T-.066,p],[a*.952,.369,p+.045],.0035,0x27232c,plastic)
  }
  rod([a*.935,T,.75],[s*(Wd+.107),T+.085,.635],.032,.024,ink,11,plastic)
  oval(s*(Wd+.094),T+.117,.646,.137,.061,.084,ink,20,9,plastic)
  oval(s*(Wd+.095),T+.117,.595,.118,.046,.044,0x758190,16,8,plastic)
  line([s*(Wd+.049),T+.119,.72],[s*(Wd+.17),T+.124,.704],.006,0xfde9c9,plastic)
  if(classic||drifter){
   for(let p of [-1.05,1.23]){
    let end=p<0?-L+.069:L-.17
    mesh([[p,H+.019],[p+(end-p)*.5,H+(p<0?.02:-.034)],[end,p<0?H+.018:H-squareness-.01]].map(([z,y])=>[[.055*s,y,z],[.332*s,y,z]]),carbon)
   }
  }
  if(safari||classic){
   for(let v of [.51,.778]){
    let z=L+.042-.115*v**6
    for(let k=0;k<32;k++){
     let p=(j,r)=>[a*v+r*sin(j*tau/32),H*.69+r*cos(j*tau/32),z]
     tri(p(k,.126),p(k+1,.126),p(k,0),0x272635,plastic)
     quad(p(k,.104),p(k+1,.104),p(k+1,.079),p(k,.079),0xfff4d6,solid)
    }
   }
  }
 }
 // Trunk, frame, diffuser, lights, tailpipes.
 function rear(t,y,d=0){return [Wd*t,y,-L-.027+.096*t**8+.017*(y-.55)**2+d]}
 function across(y,h,u,m,d){
  mesh(Array.from({length:53},(_,j)=>{let t=(j/26-1)*u;return [rear(t,y,.011+d),rear(t,y+.013,d),rear(t,y+h-.011,d),rear(t,y+h,.012+d)]}),m)
 }
 mesh(Array.from({length:55},(_,j)=>{
  let a=j/27-1
  return [[.93,.158,.059],[.978,.229,0],[.981,.363,-.009],[.966,H*.48,.008],[.976,H*.68,.009],[.977,H-.098,.005],[.964,H-.006,.019],[.936,H+.004,.052]].map(([w,y,z])=>rear(a*w,y,z))
 }),paintMat)
 across(.121,.177,.982,carbon,-.037)
 across(.29,.027,.924,classic||truck?polished:carbon,-.03)
 let y=H-.224
 if(!truck)across(y-.051,.187,.935,carbon,-.03)
 box(0,.324,-L-.061,.495,.212,.044,ink,plastic)
 front(0,.337,-L-.086,.462,.184,W,plate|plastic)
 if(!pickup)front(0,y+.016,-L-.077,.424,.073,W,badge|plastic)
 for(let s of [-1,1]){
  if(hyper){
   superBody(i,s,Wd,L,H,F,rear)
  }else if(truck){
   box(s*.865,.54,-L-.045,.198,.552,.09,ink,plastic)
   for(let j=0;j<7;j++)front(s*.865,.57+j*.068,-L-.093,.161,.054,j===2?0xfff3bc:0xfa1727,j===2?plastic:led)
   if(pickup){
    box(aSafe(s),1.19,-1.94,.173,.068,1.94,ink,plastic)
    box(aSafe(s),1.026,-1.98,.07,.18,1.9,metal,plastic)
   }
  }else if(classic||drifter){
   for(let r of [.494,.765]){
    let rad=drifter?.096:.108
    for(let j=0;j<48;j++){
     let p=(k,b,d)=>rear(s*r+rad*b*cos(k*tau/48),y+.041+rad*b*sin(k*tau/48),d)
     for(let [u,v,c,m] of [[1.11,.99,0xa49da3,plastic],[.99,.821,0x540b0f,plastic],[.821,.601,0xff2023,led],[.601,.42,0x8a090d,led],[.42,0,drifter?0xff966a:0xfb2c1a,led]])quad(p(j,u,-.066),p(j+1,u,-.066),p(j+1,v,-.069),p(j,v,-.069),c,m)
    }
   }
  }else{
   for(let k=0;k<38;k++){
    let u=.22+.0186*k
    let p=(a,b)=>rear(s*a,y+b+.091*(a**4)*(track?-1:1),-.055)
    for(let v of track?[.012,.071]:[.035])quad(p(u,v),p(u+.01865,v),p(u+.01865,v+.025),p(u,v+.025),0xff1426,led)
    if(u>.505&&!track)quad(p(u,-.016),p(u+.011,-.016),p(u+.028,.022),p(u+.013,.022),0xff3339,led)
   }
  }
  if(!volt&&!hyper){
   for(let u of truck||rally||classic?[.77]:[.637,.781]){
    for(let j=0;j<36;j++){
     let p=(k,r,d)=>[Wd*s*u+cos(k*tau/36)*r,.204+sin(k*tau/36)*r,-L+d]
     quad(p(j,.074,-.108),p(j+1,.074,-.108),p(j+1,.059,-.109),p(j,.059,-.109),shadeColor(silver,.777+.22*cos(j*.37)),plastic)
     tri(p(j,.059,-.105),p(j+1,.059,-.105),p(0,0,-.105),black,plastic)
    }
   }
  }
  if(track||drifter||rally||estate||hyper){
   for(let j=0;j<4;j++)box(s*(.12+j*.112),.071,-L-.043,.023,.156,.243,ink,plastic)
  }
 }
 function aSafe(s){return s*.936*Wd}
 if(pickup){
  box(0,.832,-1.079,1.95,.4,.28,0x161822,plastic|weave)
  box(0,.864,-2,1.965,.076,1.791,0x222635,plastic|weave)
  for(let j=-10;j<=10;j++)box(j*.085,.936,-2,.045,.028,1.75,0x343944,plastic)
  box(0,.86,-L+.061,2.016,.302,.08,0x242931,plastic)
  box(0,1.17,-L+.057,2,.061,.15,metal,plastic)
  front(0,.706,-L-.055,.896,.148,W,badge|plastic)
 }
 if(safari){
  let x=.24
  rod([x,1.064,-L],[x,1.064,-L-.299],.435,.436,0x161920,48,plastic)
  for(let j=0;j<56;j++){
   let p=(r,k,d)=>[x+r*cos(k*tau/56),1.064+r*sin(k*tau/56),-L-d]
   tri(p(.438,j,.3),p(.438,j+1,.3),p(0,0,.3),0x262a31,plastic)
   quad(p(.299,j,.306),p(.299,j+1,.306),p(.256,j+1,.306),p(.256,j,.306),silver,plastic)
   if(j%2===0)quad(p(.449,j,.004),p(.449,j+1,.004),p(.449,j+1,.28),p(.449,j,.28),0x101219,plastic)
  }
  front(x,1.016,-L-.31,.425,.095,W,badge|plastic)
 }
 if(track||kestrel||drifter||hatch&&!safari){
  let y=hatch?roofH-.015:kestrel?1.13:track?1.215:1.139,z=hatch?cabinRear-.182:-L+.148
  for(let s of [-1,1]){
   if(!hatch){
    rod([s*.551,T,z+.27],[s*.583,y,z],.035,.026,ink,12,plastic)
    rod([s*.57,T,z],[s*.583,y,z],.025,.027,ink,12,plastic)
   }
   if(!estate)box(s*.925,y-.09,z,.019,.18,.372,ink,plastic|weave)
  }
  mesh(Array.from({length:24},(_,k)=>{
   let u=k/11.5-1
   return [[-.19,.053],[-.141,.009],[.03,0],[.135,.006],[.163,.029],[.042,.035],[-.182,.058]].map(([v,h])=>[u*.935,y+h+u*u*.028,z+v])
  }),track||kestrel||hatch?carbon:paintMat)
  front(0,y+.021,z-.193,.651,.018,0xff1932,led)
 }
}

// Half-body details for the four mid-cabin exotics, mirrored around the spine.
function superBody(i,s,w,L,H,F,rear){
 const ion=i===12,strada=i===13,track=i===14,flux=i===15
 const y=H-.224
 const path=(n,fn)=>Array.from({length:n+1},(_,k)=>fn(k/n))
 // Sculpted intake, scoop rim and rising carbon rocker.
 const blade=subdivide([[-.941,1.009,.327,.777],[-.806,1.007,.263,.745],[-.48,.981,.231,.617],[.02,.963,.202,.348],[.64,.985,.194,.225],[.907,1.014,.201,.22]],5)
 mesh(blade.map(([z,r,b,t])=>[[s*w*r,b,z],[s*w*(r+.003),t,z]]),carbon)
 mesh(blade.map(([z,r,b,t])=>[[s*w*(r-.008),t+.031,z],[s*w*(r+.022),t+.003,z],[s*w*(r+.025),t-.018,z],[s*w*(r-.005),t-.045,z]]),ion||track?carbon:paintMat)
 mesh(blade.map(([z,r,b,t])=>[[s*w*.87,.17,z],[s*w*1.025,.124,z],[s*w*1.034,.163,z],[s*w*r,b,z]]),carbon)
 // Buttresses and vented engine covers.
 mesh(subdivide([[-L+.036,.645,H+.001],[-L+.32,.744,H+.069],[-1.47,.766,H+.116],[-1.12,.731,1.047],[-.72,.679,1.195],[-.528,.636,1.208]],6).map(([z,u,v])=>[[s*w*(u-.102),v-.084,z],[s*w*(u-.046),v,z],[s*w*u,v+.012,z],[s*w*(u+.053),v-.023,z],[s*w*.908,H-.015,z]]),paintMat)
 if(!ion)for(let j=0;j<(strada?8:5);j++){
  let z=-L+.226+j*.112
  mesh([.042,.49,.574].map(u=>[[u*s,H+.017,z],[u*s,H+.068,z+.074],[u*s,H+.047,z+.09]]),carbon)
 }
 if(!track)mesh(path(32,t=>{
  let a=s*t,b=H+.048+.025*t*t
  return [[a*w*.95,b-.046,-L+.129],[a*w*.963,b,-L-.042],[a*w*.973,b+.021,-L-.077],[a*w*.973,b-.012,-L-.073],[a*w*.93,H-.018,-L+.038]]
 }),flux?paintMat:carbon)
 // Double-height diffuser tunnels and vertical strakes.
 mesh(path(22,t=>{
  let a=s*(.255+t*.687),h=.272+.139*Math.sin(t*PI)
  return [rear(a,.102,-.098),rear(a,h,-.096),rear(a,h+.034,-.059)]
 }),carbon)
 for(let a of [.304,.489,.81,.89])box(s*w*a,.079,-L-.055,.018,.177,.154,ink,plastic|weave)
 if(strada||track){
  for(let a of track?[.345]:[.568,.727]){
   let r=track?.091:.067
   for(let k=0;k<36;k++){
    const p=(u,v,d)=>[s*w*a+v*r*cos(u*tau/36),.378+v*r*sin(u*tau/36),-L-d]
    quad(p(k,1,.122),p(k+1,1,.122),p(k+1,.85,.126),p(k,.85,.126),shadeColor(silver,.72+.26*sin(tau*k/36)),plastic)
    tri(p(k,.86,.125),p(k+1,.86,.125),p(0,0,.123),black,plastic)
   }
  }
 }
 if(strada){
  for(let a of [.57,.791])for(let k=0;k<56;k++){
   let p=(u,v)=>rear(s*a+.088*v*cos(u*tau/56),y+.043+.092*v*sin(u*tau/56),-.07)
   for(let [u,v,c,m] of [[1.14,1,0x201a20,plastic],[1,.72,0xff1e13,led],[.72,.56,0x91101a,plastic],[.56,0,0x2b1418,plastic]])
    quad(p(k,u),p(k+1,u),p(k+1,v),p(k,v),c,m)
  }
 }else{
  // Wraparound arch, split boomerangs or stacked segmented lights.
  let point=(t,b)=>rear(s*((ion?0:.225)+(ion?.896:.666)*t),y+b+(ion?.106-.093*t**5:track?.028+.073*t*t:.019+.091*abs(2*t-1)),-.068)
  for(let b of ion?[0]:track?[.017,-.031]:[0,.036])for(let j=0;j<60;j++){
   let t=j/60,r=t+(track?.013:.01668),h=b+(ion?.023:.021)
   quad(point(t,b),point(r,b),point(r,h),point(t,h),0xff1822,led)
  }
 }
}

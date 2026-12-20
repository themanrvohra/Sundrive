// All simulation distances are metres. East is +X. North is +Z.
const Transit=(()=>{
 const mile=1609.344, gap=8*mile,P=4100,U=P+gap,Z=3964,H=34.8
 const centers=[P,U],field=i=>centers[i],code=i=>i?'AUR':'PCA'
 const levels=[[1,'Rookie','Food delivery'],[3,'Delivery Driver','Parcel routes & stacked orders'],[5,'Professional Driver','SunRide & taxi company'],[8,'Courier','Cargo vans & priority work'],[10,'Racer','Race events & sports cars'],[12,'Chauffeur','Private transfers'],[15,'Commercial Driver','Trucks, trailers & buses'],[18,'Student Pilot','Flight school'],[20,'Licensed Pilot','Independent flights & airline'],[25,'Commercial Pilot','Passenger & cargo flights'],[30,'Private Jet Pilot','Luxury charter'],[40,'Transportation Executive','Fleet contracts'],[50,'Tycoon','Hypercars & private hangars']]
 const names=['Bun District','Pearl Pizza','Elm Coffee','Mori Sushi','Sol Taqueria','Saffron Kitchen','Jade Wok','Green Room','Le Jardin','Soft Swirl','Seven Grain','Harbor Market','Quick Mart','Broad Burgers','Bravo Slice','East Roast','Nori Bar','Casa Verde','Bombay Chaat','Red Bowl','Roots','Côte d’Or','Gelato Bay','Rye House','Grove Foods','On the Go']
 const locations=[],shops=[],homes=[],yards=[],terminals=[],stops=[],stations=[]
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function place(i,type,name,x,z,n=0){
  const p={i,type,name,x,z,n,id:locations.length};locations.push(p);return p
 }
 for(let i=0;i<2;i++){
  let X=field(i)
  for(let j=0;j<26;j++){
   let x=i?U+2400+(j%6)*160:-336+84*(j%9)
   let z=i?Z+Math.floor(j/6)*160+45:-420+Math.floor(j/9)*168+30
   if(!i&&j===22)z=52
   shops.push(place(i,'Food',names[(j+13*i)%26],x+6,z,(j+13*i)%26))
  }
  if(!i){
   for(let u=-3;u<=3;u++)for(let v=0;v<=5;v++)
    homes.push(place(0,'Home', (128+u*13+v)+' '+['Bay','Acorn','Mill','Beech','Hill','Pearl'][v]+' Lane',84*u+21,516+84*v+3))
   for(let j=0;j<18;j++)homes.push(place(0,'Home','Pier Apartments · '+(j+2)+'B',-336+j%9*84+22,-252+Math.floor(j/9)*168-4))
   homes.push(place(0,'Estate','Crown Estates',942,765),place(0,'Resort','Fairway Club',-1010,933))
   stations.push(place(0,'Service','Downtown fuel & charge',3,18),place(0,'Service','Oakwood Motors',3,551))
   yards.push(place(0,'Cargo','Harbor Distribution',-335,-384))
   stops.push(place(0,'Bus','Central Station',4,-26),place(0,'Bus','Museum Ave',-164,-207),place(0,'Bus','Oakwood Station',-80,705))
  }else{
   for(let u=0;u<23;u++)for(let v=-20;v<20;v++)for(let j=0;j<4;j++){
    if(u>=15&&v<=-16)continue
    const type=u>=16?'Estate':'Home', name=['Washington','Hudson','Bloomfield','Willow','Garden','River','Clinton','Court','Madison','Linden','Valley','Spring','Oak','Chestnut','Cedar','Fox','Laurel','Aspen','Alpine','Cypress','Palm','Ridge','Ocean'][u]
    homes.push(place(i,type,(1000+(v+20)*10+j)+' '+name+(u<7?' Street':u<16?' Drive':' Heights'),U+2400+160*u+(j%2?155:5),Z+160*v+(j<2?40:120)))
   }
   homes.push(place(i,'Resort','Solstice Resort',U+5920,Z-2830),place(i,'Resort','Ocean Links Club',U+5120,Z-2820))
   stations.push(place(i,'Service','Hudson Motors',U+2563,Z+22),place(i,'Service','Ridge Service',U+5123,Z+80))
   yards.push(place(i,'Cargo','Hudson Distribution',U+2723,Z-125))
   stops.push(place(i,'Bus','Washington Station',U+2404,Z+190),place(i,'Bus','Willow Station',U+2883,Z+270),place(i,'Bus','Solstice Shuttle',U+5923,Z-2830))
  }
  terminals.push(place(i,'Airport',code(i)+' · Flight school & hangars',X+(i?2010:-2010),Z+268))
  for(let j=0;j<5;j++)place(i,'Airport',code(i)+' · Terminal '+(j+1),X-960+j*480,Z+465)
  stations.push(place(i,'Service',code(i)+' · Rental & fuel',X+300,Z+465))
  yards.push(place(i,'Cargo',code(i)+' · Air freight',X-1330,Z+465))
 }
 for(let i=0;i<2;i++){
  const X=field(i)
  for(let j=0;j<5;j++)place(i,'Airport',code(i)+' · T'+(j+1)+' departures',X-960+j*480,Z+436)
  place(i,'Hangar',code(i)+' · Private hangar',X+960,Z+655)
  place(i,'Fleet',code(i)+' · Fleet sales',X+470,Z+465)
  place(i,'Fleet',i?'Washington Motorworks':'Broadway Motors',i?U+2560:84,i?Z+120:22)
 }
 place(0,'Racing','Summit Ascent',-887,3240)
 place(0,'Racing','Runway Mile',2110,3964)
 place(0,'Racing','Downtown Circuit',0,-315)
 place(0,'Golf','Fairway Club',-1010,933)
 place(1,'Golf','Ocean Links',U+5120,Z-2820)
 // A single path supplies the road surface, cart stops, GPS and minimap.
 // Its only connection to a public road is the club forecourt.
 const cartWay=[[5120,-2820],[5120,-2895],[5146,-2940],[5226,-2954],[5339,-2965],[5460,-2950],[5570,-2965],[5714,-2953],[5780,-2960],[5833,-2935],[5841,-2855],[5831,-2806],[5807,-2770],[5709,-2760],[5626,-2777],[5512,-2759],[5431,-2769],[5340,-2760],[5277,-2775],[5234,-2820],[5230,-2893],[5164,-2893],[5120,-2895]]
 const tour=[locations.find(p=>p.name==='Ocean Links Club')]
 for(const [k,name] of [[5,'Willow Pond'],[9,'Ocean Pavilion'],[15,'North Green'],[20,'Practice Terrace']]){
  const [u,v]=cartWay[k]
  tour.push(place(1,'Golf',name,U+u,Z+v))
 }
 tour.push(tour[0])
 const parkRoads=[[5120,-2560,5120,-2820],[5920,-2560,5920,-2830],[5920,-2830,5920,-3200]]
 // Keep these addresses at the end so older saves retain their order IDs.
 const fairways=[
  // local center, heading, length, width, dogleg, pond side, bunker side
  [4894,-3076,.19,154,48,11,1,-1],[5034,-3069,2.95,148,41,-13,0,1],
  [5178,-3075,.07,165,46,-8,-1,1],[5326,-3070,3.28,156,53,10,0,1],
  [5474,-3069,-.22,162,47,12,1,-1],[5619,-3076,3.12,149,43,-18,0,-1],
  [5766,-3078,.31,137,52,-11,1,1],[4892,-2862,3.2,134,52,9,1,-1],
  [5335,-2860,-.17,133,45,-12,-1,1],[5472,-2858,3.35,128,47,12,1,-1],
  [5615,-2866,-.23,135,53,14,0,-1],[5741,-2860,3.08,133,51,10,-1,1],
  [4896,-2669,.15,128,49,-12,0,1],[5030,-2664,2.98,116,41,11,1,-1],
  [5328,-2666,.28,124,46,8,1,1],[5478,-2664,3.05,118,55,-18,0,1],
  [5618,-2665,.07,135,45,10,-1,-1],[5761,-2662,3.24,120,58,-8,1,-1]
 ]
 function onCourse(u,v){
  if(u<4800||v> -2560||v<=-3200)return false
  if(Math.abs(u-5920)<9||Math.abs(u-5120)<9&&v>=-2820)return true
  if(u>5098&&u<5244&&v> -2902&&v< -2770)return true
  for(let i=1;i<cartWay.length;i++){
   let [a,b]=cartWay[i-1],[c,d]=cartWay[i],du=c-a,dv=d-b
   if(Math.abs(u-a)>Math.abs(du)+4||Math.abs(v-b)>Math.abs(dv)+4)continue
   const k=Math.max(0,Math.min(1,((u-a)*du+(v-b)*dv)/(du*du+dv*dv)))
   if((a+k*du-u)**2+(b+k*dv-v)**2<10)return true
  }
  return false
 }
 // Keep addresses appended so imported job IDs remain stable.
 const parking=[],curbs=[[],[]],upper=[[],[]]
 for(let i=0;i<2;i++)for(let j=0;j<5;j++){
  const p=place(i,'Service',code(i)+' · T'+(j+1)+' parking & charge',field(i)+480*(j-2),Z+555)
  stations.push(p);parking.push(p)
  curbs[i].push(locations.find(q=>q.i===i&&q.name===code(i)+' · Terminal '+(j+1)))
  upper[i].push(locations.find(q=>q.i===i&&q.name===code(i)+' · T'+(j+1)+' departures'))
 }
 // The actual centerlines feed surface meshes, moving traffic and the
 // router. The first turn sweeps off the bridge, the second peels off
 // toward upper departures while arrivals stay on the lower lane.
 function turnNodes(i,s,upper=false){
  const R=upper?72:83,run=upper?1850-R:1850+R
  const pts=[]
  for(let k=0;k<=16;k++){
   const t=k*Math.PI/32
   const u=upper?run+R*Math.cos(t):run-R*Math.sin(t)
   const v=upper?436-R+R*Math.sin(t):116+R*(1-Math.cos(t))
   pts.push([field(i)+s*u,Z+v])
  }
  return pts
 }
 function express(i){
  const s=i?1:-1,X=field(i)
  const pts=[[X+2345*s,Z+116],[X+2010*s,Z+116],...turnNodes(i,s),[X+1850*s,Z+268],...turnNodes(i,s,true),[X+1650*s,Z+436],[X+1440*s,Z+436],[X-1440*s,Z+436],[X-1650*s,Z+436],...turnNodes(i,-s,true).reverse(),[X-1850*s,Z+268]]
  const segments=[]
  let length=0
  for(let k=1;k<pts.length;k++){
   const [x,z]=pts[k-1],dx=pts[k][0]-x,dz=pts[k][1]-z,d=Math.hypot(dx,dz)
   segments.push({x,z,u:dx/d,v:dz/d,length,d})
   length+=d
  }
  function sample(distance,offset=0){
   const s=segments.find(a=>distance<=a.length+a.d)||segments.at(-1),t=distance-s.length
   return {x:s.x+t*s.u+offset*s.v,z:s.z+t*s.v-offset*s.u,a:Math.atan2(s.u,s.v)}
  }
  return {pts,length,sample}
 }
 const connectors=[express(0),express(1)]
 const prices=[78000,13700,41500,198000,52000,8500,11500,72000,162000,69000,92000,46000,1050000,680000,625000,830000,42000,135000,154000,6200]
 const limits=[10,1,10,30,3,1,1,12,10,5,12,10,50,50,50,50,8,15,15,1]
 const extra=['Harbor Parcel Van','Atlas Semi','Metro Shuttle','Links Cart']
 const services=['SunDash','SunRide','Parcel','Freight','Bus','Chauffeur','Valet','Links shuttle']
 const requirements=[1,5,3,15,15,12,5,1]
 const rides=[['Economy',[1,5,6,7,9,10]],['Comfort',[1,7,9,10]],['XL',[1,9]],['Black',[7]],['Black SUV',[9]],['Executive',[7,10]],['Airport',[1,7,9,10]]]
 const downtown=[2.57,31,0]
 function fresh(free=false){
  return {format:1,gapMiles:gap/mile,fleet29:true,free,fast:true,cash:15000,xp:0,owned:[],planes:[],garages:[],hangars:[],car:5,paint:0xf4b443,island:0,unlocked:false,trained:false,position:[...downtown],miles:0,airMiles:0,earn:0,costs:0,hours:0,onlineTime:0,stars:5,airStars:5,flights:0,jobs:0,offers:0,accepts:0,completed:0,dashEarn:0,history:[],fuel:{},wear:{},insurance:false,plan:null,upgrades:{},expenses:!free,series:[],planeFuel:{},job:null}
 }
 const level=s=>s.free?50:Math.min(50,1+Math.floor(s.xp/100)),rank=s=>levels.filter(a=>a[0]<=level(s)).at(-1)
 function spend(s,cost){
  if(s.free)return true
  if(cost>s.cash+.0001)return false
  s.cash=+(s.cash-cost).toFixed(2);s.costs+=cost;return true
 }
 function award(s,title,pay,xp,stars=5,air=false){
  const key=air?'airStars':'stars',num=air?'flights':'jobs'
  const amount=+(pay*(s.fast&&!s.free?12:1)).toFixed(2)
  s[key]=(s[key]*(s[num]+1)+stars)/(s[num]+2);s[num]++
  s.cash=+(s.cash+amount).toFixed(2);s.earn+=amount
  const points=Math.round(xp*(s.fast&&!s.free?5:1));s.xp+=points
  s.history.unshift({title,amount,points,stars,at:Date.now()});s.history.length=Math.min(s.history.length,100)
  return s.history[0]
 }
 const cap=(a,l,h)=>Math.min(h,Math.max(l,a))
 const rush=h=>h>=11&&h<14||h>=17&&h<20,late=h=>h>=22||h<6
 function demand(p,h,rain){return (rush(h)?1.35:late(h)?1.22:1)*(rain?1.24:1)*(1+.13*Math.sin(p.n+h*.6))}
 function createOffer(s,kind,at,h,rain,choice=0,rng=Math.random){
  const i=s.island,local=p=>p.i===i,pick=a=>a[Math.floor(rng()*a.length)]
  const near=a=>a.filter(local).sort((a,b)=>dist(a,at)-dist(b,at))
  const randomLocal=(a,org,range)=>{let all=a.filter(local),close=all.filter(p=>dist(p,org)<range);return pick(close.length?close:all)}
  const home=homes.filter(local),lux=home.filter(p=>['Estate','Resort'].includes(p.type)),bay=terminals[i]
  let origin=pick(near(shops).slice(0,4)),dest=randomLocal(home,origin,i?1350:1250),items=1+Math.floor(rng()*6)
  let type=['Food','Ride','Parcel','Freight','Bus','Private transfer','Valet'][kind],note='Use the curbside bay',base=7,tip=3,prep=0,other=[],wait=0,cargo=0
  if(kind===0){
   let n=origin.n%13
   if(level(s)>=3&&choice===1){type='Stacked';other=[randomLocal(home.filter(p=>p!==dest),dest,850)];base=17;tip=8}
   else if(level(s)>=3&&choice===2){type='Grocery';origin=near(shops).find(p=>p.n%13===11);base=19;tip=9;items+=10}
   else if(level(s)>=8&&choice===3){type='Priority';base=15;tip=6}
   else if(level(s)>=12&&choice===4){type='Catering';items+=16;dest=pick(lux);base=52;tip=28}
   else if(n===8){type='Fine dining';base=29;tip=9}
   else if(n===11){type='Grocery';base=18;tip=8;items+=10}
   else if(rng()<.16){type='Long distance';dest=home.slice().sort((a,b)=>dist(b,origin)-dist(a,origin))[0];base=15;tip=6}
   else if(dist(origin,dest)<650){base=5;tip=2.5}
   prep=Math.ceil(3+10*rng()+items*.43)
   note=dest.type==='Estate'?'Meet security at the gate':dest.name.includes('Apartments')?'Call on arrival at the lobby':pick(['Park at the mailbox','Leave at the front gate','Use the side entrance','Hand to customer at curb'])
  }
  if(kind===1||kind===5){
   type=kind===5?'VIP airport':rides[choice][0]
   origin=kind===5?pick(lux):choice===6?pick(curbs[i]):randomLocal(home,at,750)
   dest=kind===5?(i?home.at(-2):bay):choice===6?pick(lux):randomLocal(home.filter(p=>p!==origin),origin,1900)
   if(origin===dest)dest=bay
   if(kind===1&&rng()<.27)other=[randomLocal(home.filter(p=>p!==dest&&p!==origin),dest,900)]
   wait=choice===6?18:kind===5?15:rng()<.2?10:0
   note=choice===6?'Airport queue · wait for passenger':kind===5?'VIP · smooth corners and precise stops':'Keep acceleration and braking gentle'
   base=kind===5?115:13+6*choice;tip=kind===5?34:6
  }
  if(kind===2){
   origin=near(yards)[0];let count=[5,10,20,30][choice],pool=near(homes).slice(0,Math.min(80,count*3))
   let path=[],q=origin
   while(path.length<count){pool.sort((a,b)=>dist(a,q)-dist(b,q));q=pool.shift();path.push(q)}
   dest=path.shift();other=path;base=count*11;tip=count*2;note='Optimized parcel circuit · '+count+' drops';items=count
  }
  if(kind===3){
   origin=near(yards)[0];dest=near(yards).at(-1)
   const k=Math.floor(rng()*3);cargo=[5800,11200,18500][k];type=['Produce','Machinery','Steel'][k]
   base=350+cargo*.025;tip=90;note='Attach with T after loading. Reverse into the final bay.'
  }
  if(kind===4&&choice>0){
   let path=choice===1?[...curbs[i]]:[...upper[i]]
   if(i)path.reverse()
   type=choice===1?'Arrivals shuttle':'Departures shuttle'
   origin=bay;dest=path.shift();other=path;base=142;tip=38;items=6
   note='Open doors at the academy and all five terminals. Aim for '+(choice===1?'55':'60')+' seconds per stop.'
   wait=4
  }else if(kind===4){
   let path=near(stops);origin=path.shift();dest=path.shift();other=[...path,bay];base=188;tip=48;note='Stop and open the doors at each station'
  }
  if(kind===6){origin=pick(lux);dest=near(stations)[0];base=32;tip=12;note='Deliver the vehicle without scratches'}
  if(kind===7){
   const course=!i&&Transit.meridianTour||tour
   type='Club circuit';origin=course[0];dest=course[1];other=course.slice(2)
   base=46;tip=14;items=1;note='Pick up at the clubhouse. Follow the cart path and stop at each marker.'
  }
  const path=[origin,dest,...other],distance=path.reduce((m,p,j)=>m+dist(j?path[j-1]:at,p)*1.22,0)
  let mult=(kind<2?demand(origin,h,rain):1)*(level(s)>=40?1.3:1)
  base=+((base+distance/mile*(kind===0?1.3:3))*mult).toFixed(2);tip=+(tip*mult).toFixed(2)
  return {kind,type,base,tip,prep,wait,note,items,cargo,distance,path:path.map(p=>p.id),interval:kind===4&&choice>0?choice===1?55:60:0,eta:Math.ceil(distance/(kind===3?15:kind===7?5:11)+35*path.length+prep+wait),surge:mult,expires:30,stage:0,elapsed:0,quality:5,travel:0,ready:null,cancel:kind===0&&rng()<.045?20+Math.floor(40*rng()):0}
 }
 function settle(s,j){
  const time=Math.max(0,j.elapsed-j.eta)/(j.eta||1),detour=Math.max(0,j.travel/(j.distance+200)-1.25)
  let stars=cap(j.quality-time-detour*.8,1,5)
  const result=award(s,services[j.kind]+' · '+j.type,j.base+j.tip*cap((stars-2)/3,0,1),Math.round(26+stars*6+j.path.length*6),stars)
  s.completed++;if(j.kind===0)s.dashEarn+=result.amount
  return result
 }
 return {connectors,turnNodes,curbs,upper,parking,cartWay,tour,parkRoads,fairways,onCourse,mile,gap,P,U,Z,H,field,code,dist,locations,shops,homes,terminals,stations,stops,yards,prices,limits,extra,services,requirements,rides,downtown,fresh,levels,level,rank,spend,award,createOffer,settle,demand,rush,late}
})()

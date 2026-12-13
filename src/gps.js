// Graph edges follow physical streets, including both water crossings.
const crossings=new Map()
let nodes=[],edges=[],destination=null,route=[],routeLength=0,lastNav=-1,gpsScale=1
const metric=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
function node(X,Z){
 // Snap segment endpoints sharing a junction without scanning the graph.
 const a=floor(X),b=floor(Z)
 let p
 for(let i=a-1;i<=a+1&&!p;i++)for(let j=b-1;j<=b+1&&!p;j++)
  p=crossings.get(i+4096*j)?.find(n=>abs(n[0]-X)<.035&&abs(n[1]-Z)<.035)
 if(!p){p=[X,Z];p.next=[];nodes.push(p)
  let key=a+4096*b
  if(!crossings.has(key))crossings.set(key,[])
  crossings.get(key).push(p)}
 return p
}
function connect(a,b){if(a===b||a.next.includes(b))return;edges.push([a,b]);a.next.push(b);b.next.push(a)}
function createMap(){
 for(let [X,Z,h] of streets)connect(node(X-(h?42:0),Z-(h?0:42)),node(X+(h?42:0),Z+(h?0:42)))
 connect(node(0,168),node(0,516))
 // Cut polylines at true intersections so navigation never shortcuts
 // across the valley. The two grids end at the first highway points.
 for(let s of segments){
  let points=[0,s.len]
  for(let t of lanes.get(cellLane((s.x+s.X)*.5,(s.z+s.Z)*.5))||[]){
   if(s.path===t.path)continue
   let d=s.A*t.B-s.B*t.A
   if(abs(d)<.00001)continue
   let dx=t.x-s.x,dz=t.z-s.z,u=(dx*t.B-dz*t.A)/d,v=(dx*s.B-dz*s.A)/d
   if(u>.035&&u<s.len-.035&&v>=-.001&&v<t.len+.001)points.push(u)
  }
  points.sort((a,b)=>a-b)
  let last=node(s.x,s.z)
  for(let u of points.slice(1)){
   let next=node(s.x+s.A*u,s.z+s.B*u);connect(last,next);last=next
  }
 }
 // Split the nearest street edge and take the route into the right-hand bay.
 for(let d of depots){
  const g=snap(d.x+5,d.z-29),[a,b]=g.ends
  let p=node(...g)
  if(p!==a&&p!==b){
   edges.splice(edges.findIndex(q=>q[0]===a&&q[1]===b),1)
   a.next.splice(a.next.indexOf(b),1);b.next.splice(b.next.indexOf(a),1)
   connect(a,p);connect(p,b)
  }
  connect(p,node(d.x+5,d.z+5))
 }
}
function snap(x,z){
 if(endless){let {s}=trailNearest(x,z);return [s.x,s.z]}
 let point=null,dist=Infinity
 for(let [a,b] of edges){
  let dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1)
  let pt=[a[0]+dx*t,a[1]+dz*t],d=metric(pt,[x,z])
  if(d<dist){point=pt;dist=d;pt.ends=[a,b]}
 }
 return point
}
function navigation(force=false,nearestBay=false){
 if(!destination&&!nearestBay||!force&&clock-lastNav<.21)return
 lastNav=clock
 if(endless){
  if(!destination)return
  let dz=destination[1]-z,n=max(1,min(600,ceil(abs(dz)/12)))
  route=[[x,z]];routeLength=0
  for(let j=1;j<=n;j++){
   let t=z+j*dz/n,p=[trailX(t),t]
   routeLength+=metric(route[j-1],p);route.push(p)
  }
  if(routeLength<15){destination=null;route=[];$('directions').hidden=true;return}
  $('direction').textContent=cos(yaw)*dz<0?'Turn around':'Continue ahead'
  $('remaining').textContent=routeLength>=1000?(routeLength/1000).toFixed(1)+' km':round(routeLength)+' m'
  $('directions').hidden=false;return
 }
 let src=snap(x,z),dst=destination
 let queue=new Set(src.ends),best=new Map(),prev=new Map()
 for(let p of src.ends)best.set(p,metric(p,src))
 while(queue.size){
  let curr=null,d=Infinity
  for(let p of queue)if(best.get(p)<d){d=best.get(p);curr=p}
  if(!curr)break;queue.delete(curr)
  for(let n of curr.next){
   let score=d+metric(n,curr)
   if((best.get(n)??Infinity)>score){best.set(n,score);prev.set(n,curr);queue.add(n)}
  }
 }
 if(nearestBay){
  let goal=null,dist=Infinity
  for(let d of depots){
   let candidate=snap(d.x+5,d.z+5)
   let score=min(...candidate.ends.map(p=>best.get(p)+metric(p,candidate)))
   if(score<dist){goal=candidate;dist=score}
  }
  destination=dst=goal
 }
 let end=dst.ends.reduce((a,b)=>best.get(a)+metric(a,dst)<best.get(b)+metric(b,dst)?a:b)
 route=[dst]
 for(let p=end;p;p=prev.get(p))route.unshift(p)
 route.unshift(src)
 if(dst.ends.every(a=>src.ends.includes(a)))route=[src,dst]
 routeLength=route.reduce((sum,p,i)=>sum+(i?metric(p,route[i-1]):0),0)
 if(routeLength<7&&metric([x,z],dst)<15&&!paused){clearNav();flash('Destination reached');return}
 let dir='Continue',dist=0
 for(let i=1;i<route.length;i++){
  let a=route[i-1],b=route[i],c=route[i+1],length=metric(a,b)
  if(length<.05)continue
  let dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
  if(dist===0&&dx*sin(yaw)+dz*cos(yaw)<-.45){dir='Turn around';break}
  dist+=length
  if(c){
   let turn=dz*(c[0]-b[0])-dx*(c[1]-b[1])
   if(abs(turn)>metric(b,c)*.52){dir=(turn>0?'Right':'Left')+' in '+round(dist)+' m';break}
  }
 }
 $('direction').textContent=dir;$('remaining').textContent=routeLength>=1000?(routeLength/1000).toFixed(1)+' km':round(routeLength)+' m'
 $('directions').hidden=false
}
function pathMap(c,k){
 if(!destination)return
 c.lineJoin='round';c.lineCap='round';c.beginPath()
 for(let p of route)c.lineTo(p[0],p[1])
 c.strokeStyle='#121b2e';c.lineWidth=8/k;c.stroke();c.strokeStyle='#ffb12e';c.lineWidth=4.7/k;c.stroke()
 c.beginPath();c.arc(...destination,6/k,0,tau);c.fillStyle='#ff8a32';c.fill();c.strokeStyle='white';c.lineWidth=2/k;c.stroke()
}
let mapX=0,mapZ=1515,mapZoom=1,terrainLayer=null
function terrainMapLayer(){
 if(terrainLayer)return terrainLayer
 let cv=terrainLayer=document.createElement('canvas')
 cv.width=1800;cv.height=3290
 let b=cv.getContext('2d')
 b.setTransform(.6,0,0,.6,900,-1027*.6)
 b.fillStyle='#324943';b.fillRect(-1500,1027,3000,5482)
 for(let t of forest){
  if(t.z<1027)continue
  b.fillStyle=t.a===5?'#0526255e':'#71976840'
  b.beginPath();b.arc(t.x,t.z,t.h+.8,0,tau);b.fill()
 }
 for(let [a,c,r] of rockSites){
  for(let l=0;l<5;l++){
   b.fillStyle='#9d9d711c';b.strokeStyle='#bfca9448';b.lineWidth=3
   b.beginPath()
   for(let j=0;j<64;j++){
    let t=j*tau/64,d=r*(1-l*.17)*(1+.064*sin(5*t+a)+.065*cos(7*t+c)+.02*cos(13*t+l))
    b.lineTo(a+cos(t)*d+l*r*.025,c+sin(t)*d)
   }
   b.closePath();b.fill();b.stroke()
  }
 }
 for(let t of obstacles){
  if(t.z<=1027||t.w<2||t.d<2||t.w*t.d>1400)continue
  b.fillStyle='#1e323cbb';b.fillRect(t.x-t.w,t.z-t.d,2*t.w,2*t.d)
 }
 return cv
}
function islandMapLayer(b){
 b.fillStyle='#263442';b.fillRect(-1500,-2822,3000,3000);b.fillStyle='#826d52';b.fillRect(-1500,-2934,3000,112)
 b.fillStyle='#364d43';b.fillRect(-1500,509,3000,3000)
 b.fillStyle='#2c433e';b.fillRect(-1500,3509,3000,3000)
}
function regionMap(b,near=false){
 if(endless){
  let mid=near?z:mapZ,n=near?272:5400
  b.fillStyle=['','#273141','#364e46','#30443c'][endless];b.fillRect(-5000,mid-n,10000,2*n)
  b.lineCap='round';b.lineJoin='round'
  if(endless===1){
   b.fillStyle='#74808a'
   for(let k=-1;k<2;k+=2)b.fillRect(k*99-9,mid-n,18,n*2)
   for(let i=floor((mid-n-trailOrigin)/144);i<(mid+n-trailOrigin)/144;i++)b.fillRect(-112,trailOrigin+i*144,224,18)
  }
  b.beginPath();b.lineWidth=max(near?0:4/gpsScale,19);b.strokeStyle='#ebd9ae'
  for(let t=mid-n;t<=mid+n;t+=10)b.lineTo(trailX(t),t)
  b.stroke();return
 }
 if(!near)b.drawImage(terrainMapLayer(),-1500,1027,3000,5482)
 else {b.fillStyle='#35493f';b.fillRect(-1500,1027,3000,5482)}
 for(let [a,c] of trailheads){b.fillStyle='#588358';b.fillRect(a-68,c-68,136,136)}
 if(near)for(let [a,c,r] of rockSites){
  if(hypot(x-a,z-c)>r+230)continue
  b.fillStyle='#273c37';b.beginPath();b.arc(a,c,r,0,tau);b.fill()
 }
 b.lineCap='round';b.lineJoin='round'
 for(let path of routes){
  b.beginPath();b.lineWidth=max(near?0:2.6/gpsScale,path.half*1.94);b.strokeStyle=path.half>9?'#ebd9ae':'#99a5a5'
  for(let e of path.pieces){
   if(near&&(abs(x-e.x)>260||abs(z-e.z)>260))continue
   b.moveTo(e.x,e.z);b.lineTo(e.X,e.Z)
  }
  b.stroke()
 }
 b.strokeStyle='#70849e';b.lineWidth=16;b.setLineDash([12,12]);b.beginPath();b.moveTo(0,3684);b.lineTo(0,4004);b.moveTo(0,1420);b.lineTo(0,1804);b.moveTo(-1050,2140);b.lineTo(-710,2140);b.stroke();b.setLineDash([])
 for(let p of depots){
  let size=near?1:clamp(1.03/gpsScale,.97,3)
  b.save();b.translate(p.x,p.z);b.scale(size,size);b.translate(-p.x,-p.z)
  b.fillStyle='#ffb447';b.strokeStyle='#302817';b.lineWidth=3
  b.beginPath();b.roundRect(p.x-20,p.z-19,40,38,8);b.fill();b.stroke()
  b.save();b.translate(p.x,p.z);b.scale(1,-1);b.textAlign='center';b.fillStyle='#142238';b.font='bold 30px Arial';b.fillText('G',0,10);b.restore();b.restore()
 }
}
const landmarks=[
 ['Sandbar',168,-2849],['Boardwalk',0,-2772],['South Beach garage',607,-2733],['Lumen City',0,-1932],['Ocean Drive',1344,-1512],
 ['Downtown',0,84],['Marina',420,482],['Oakwood',0,768],['North Pass',0,1410],['Sea Cliffs',1250,2400],
 ['Willow Park',685,2140],['West Ridge',-1050,2140],['Cedar Park',-635,2724],
 ['Heron Falls',940,2099],['Crown Estates',942,768],['Golf Club',-1010,936],['Ferry Pier',1466,-1596],['Summit',0,3450],['Pacific Airfield',717,3900],['Fox Hollow',0,3684],['Copper Trail',-634,5290],['Timberline',647,5250],['Cape Aurora',0,6110],['Cape garage',-73,6347]
]
for(let [j,[name]] of landmarks.entries())$('landmark').add(new Option(name,j))
$('landmark').onchange=()=>{
 if(!$('landmark').value)return
 let [,X,Z]=landmarks[+$('landmark').value]
 destination=snap(X,Z)
 navigation(true)
 mapZoom=1;mapX=0;mapZ=1843;drawAtlas()
}
function drawAtlas(){
 const cv=$('atlas'),b=cv.getContext('2d')
 cv.width=round(cv.clientWidth*2);cv.height=round(cv.clientHeight*2)
 const s=gpsScale=mapZoom*min(cv.width/3150,cv.height/(endless?3280:9540))
 b.setTransform(s,0,0,-s,cv.width/2-mapX*s,cv.height/2+mapZ*s)
 function area(x,z,w,d,c){b.fillStyle=c;b.fillRect(x,z,w,d)}
 area(-12000,-20000,24000,64000,'#112f45');islandMapLayer(b)
 for(let [a,c,w,h] of [[-1500,-2934,3000,3112],[-1500,509,3000,6000]]){
  b.strokeStyle='#53c8dc21';b.lineJoin='round'
  for(let q of [38,92,142]){b.lineWidth=q;b.strokeRect(a,c,w,h)}
 }
 area(-514,-598,1028,776,'#252e3d');area(-343,509,686,518,'#283c40')
 for(let [a,v] of parks)area(a-32,v-32,64,64,'#47664d')
 for(let [a,v,q,w] of streets){
  let d=w*.88
  area(a-(q?44:d*.5),v-(q?d*.5:44),q?88:d,q?d:88,'#697889')
 }
 regionMap(b)
 area(-10,165,20,353,'#e9d7b0')
 b.lineWidth=2/s;b.strokeStyle='#578f9f4f'
 for(let i=0;i<5;i++){
  b.beginPath();b.moveTo(595,260+i*33)
  for(let j=0;j<=25;j++)b.lineTo(595+j*26,260+i*33+10*sin(j*1.4));b.stroke()
 }
 for(let [text,X,Z] of [['CAPE AURORA',0,6240],['COPPER RIDGE',-925,5130],['TIMBERLINE',275,5570],['FOX HOLLOW',0,3880],['LUMEN CITY',0,-1660],['SOUTH BEACH',0,-2610],['OCEAN DRIVE',1130,-980],['WESTHAVEN',-931,670],['CORAL SPRINGS',880,713],['CEDAR',-806,2690],['WILLOW',594,2230],['SEA CLIFFS',1020,1480],['SUMMIT',-353,3330],['NORTH PASS',0,1620],['WEST RIDGE',-880,2140],['PINECREST',336,2750],['DOWNTOWN',0,42],['WEST END',-200,-126],['EAST END',210,-126],['SOUTHBANK',0,-294],['BAY BRIDGE',126,345],['OAKWOOD',0,729],['THE HEIGHTS',0,960],['SOUTH QUAY',0,-510],['MARINA WEST',-399,42],['BAYSIDE',420,-212]]){
  if(s<.084&&!['DOWNTOWN','SOUTH BEACH','OAKWOOD','PINECREST','FOX HOLLOW','CAPE AURORA','LUMEN CITY','SEA CLIFFS'].includes(text))continue
  if(mapZoom<1.8&&Z<1027&&Z> -940&&abs(X)<700&&!['DOWNTOWN','OAKWOOD','BAY BRIDGE'].includes(text))continue
  if(mapZoom<1.32&&text==='BAY BRIDGE'&&s<.19)continue
  if(hypot(x-X,z-Z)*s<55)Z+=Z>5850||Z===42?-36/s:36/s
  b.save();b.translate(X,Z);b.scale(1,-1);b.textAlign='center';let fs=clamp(20/s,21,136);b.font='bold '+fs+'px Inter,Arial';b.lineWidth=fs*.22;b.strokeStyle='#182538';b.strokeText(text,0,0);b.fillStyle='#e5eaf0';b.fillText(text,0,0);b.restore()
 }
 if(mapZoom>1.74){
  for(let [text,X,Z] of [['APEX',76,2172],['APEX',522,2172],['APEX',-780,2600],['LIGHTHOUSE',448,351],['MARINA',392,477],['QUAY',-325,170],['WILLOW PARK',686,2137],['BOARDWALK',0,-2804],['AURORA LIGHT',113,6110],['APEX',602,-2740],['APEX',-78,6341]]){
   b.save();b.translate(X,Z);b.scale(1/s,-1/s);b.textAlign='center';b.font='bold 19px Inter,Arial';b.lineWidth=5;b.strokeStyle='#152838'
   b.strokeText(text,0,-30);b.fillStyle='#ffda9b';b.fillText(text,0,-30);b.restore()
  }
 }
 pathMap(b,.5*s)
 b.translate(x,z);b.rotate(-yaw);b.scale(2/s,2/s);b.beginPath();b.moveTo(0,11);b.lineTo(8,-9);b.lineTo(0,-6);b.lineTo(-8,-9);b.closePath();b.fillStyle='#6cddff';b.fill();b.lineWidth=2;b.strokeStyle='white';b.stroke()
 $('drive').textContent=destination?'Drive • '+$('remaining').textContent:'Back to driving'
 $('cancelRoute').disabled=!destination
}
function clearNav(){$('landmark').value='';destination=null;route=[];$('directions').hidden=true;dirty=true}
function gps(open){
 pause(open);document.body.classList.remove('inspect');$('pausePane').hidden=true;$('gpsPane').hidden=!open
 if(open){
  $('landmark').value='';$('landmark').hidden=!!endless
  $('mapHelp').textContent=endless?'Tap the road to set a pin. Drag to pan.':'Tap a road or choose a stop.'
  $('repairGPS').hidden=!!endless;mapZoom=1;mapX=endless?x:0;mapZ=endless?z:1843;navigation(true);drawAtlas();$('drive').focus()}else dirty=true
}
let pan=null
$('atlas').onpointerdown=e=>{
 $('atlas').setPointerCapture(e.pointerId);pan={x:e.clientX,y:e.clientY,X:mapX,Z:mapZ}
}
$('atlas').onpointermove=e=>{
 if(!pan)return
 mapX=clamp(pan.X-(e.clientX-pan.x)*2/gpsScale,-1500,1500)
 mapZ=clamp(pan.Z+(e.clientY-pan.y)*2/gpsScale,endless?z-3700:-2934,endless?z+3700:6509)
 drawAtlas()
}
$('atlas').onpointercancel=()=>pan=null
$('atlas').onpointerup=e=>{
 if(pan&&hypot(e.clientX-pan.x,e.clientY-pan.y)<6){
  let r=$('atlas').getBoundingClientRect()
  $('landmark').value=''
  destination=snap(mapX+(e.clientX-r.left-r.width/2)*2/gpsScale,mapZ-(e.clientY-r.top-r.height/2)*2/gpsScale)
  navigation(true);drawAtlas()
 }
 pan=null
}
function zoomGPS(k){
 mapZoom=clamp(mapZoom*k,1,22)
 if(mapZoom===1){mapX=endless?x:0;mapZ=endless?z:1843}
 drawAtlas()
}
$('atlas').onwheel=e=>{e.preventDefault();zoomGPS(e.deltaY>0?.78:1.28)}
$('nearMap').onclick=()=>{mapX=x;mapZ=z;mapZoom=4.6;drawAtlas()}
$('zoomIn').onclick=()=>zoomGPS(1.66)
$('zoomOut').onclick=()=>zoomGPS(1/1.66)
$('allMap').onclick=()=>zoomGPS(.01)
$('repairGPS').onclick=()=>{$('landmark').value='';navigation(true,true);drawAtlas()}
$('cancelRoute').onclick=()=>{clearNav();drawAtlas()}
$('openGPS').onclick=$('map').onclick=$('directions').onclick=()=>gps(true)
$('drive').onclick=$('exitGPS').onclick=()=>gps(false)
addEventListener('resize',()=>{if(!$('gpsPane').hidden)drawAtlas()})

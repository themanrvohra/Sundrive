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
// The route graph is static once both islands have been connected. Give
// each 256 m tile a one-tile margin and preserve edge insertion order for
// ties at junctions. Long segments must appear in every tile they cross.
const roadTiles=new Map()
let indexedRoadCount=0
function roadTile(x,z){return roadTiles.get(floor(x/256)+4096*floor(z/256))}
function indexRoads(){
 roadTiles.clear()
 for(const pair of edges){
  const a=pair[0],b=pair[1]
  const left=floor(min(a[0],b[0])/256)-1,right=floor(max(a[0],b[0])/256)+1
  const bottom=floor(min(a[1],b[1])/256)-1,top=floor(max(a[1],b[1])/256)+1
  for(let j=bottom;j<=top;j++)for(let i=left;i<=right;i++){
   const key=i+4096*j
   let list=roadTiles.get(key)
   if(!list)roadTiles.set(key,list=[])
   list.push(pair)
  }
 }
 indexedRoadCount=edges.length
}
function snap(x,z){
 if(endless){let {s}=trailNearest(x,z);return [s.x,s.z]}
 let px,pz,edge,dist=Infinity
 let candidates=indexedRoadCount===edges.length&&roadTile(x,z)||edges
 for(;;){
  for(let pair of candidates){
   let a=pair[0],b=pair[1]
   let dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1)
   const X=a[0]+dx*t,Z=a[1]+dz*t,d=(x-X)**2+(z-Z)**2
   if(d<dist){px=X;pz=Z;dist=d;edge=pair}
  }
  // Pins in water or well off a road can be farther than the margin.
  if(candidates===edges||dist<256*256)break
  candidates=edges;dist=Infinity
 }
 if(!edge)return null
 let point=[px,pz];point.ends=edge
 return point
}
let navFix=null
function navigation(force=false,nearestBay=false){
 if(!destination&&!nearestBay||!force&&clock-lastNav<.21)return
 lastNav=clock
 if(!force&&!nearestBay&&navFix&&navFix.dst===destination&&navFix.paused===paused&&
    abs(navFix.x-x)+abs(navFix.z-z)<.15&&abs(navFix.yaw-yaw)<.006)return
 navFix={x,z,yaw,dst:destination,paused}
 if(!nearestBay&&typeof roadPilot!=='undefined'&&roadPilot.guide())return
 if(endless){
  if(!destination)return
  let dz=destination[1]-z,n=max(1,min(600,ceil(abs(dz)/12)))
  route=[[x,z]];routeLength=0
  for(let j=1;j<=n;j++){
   let t=z+j*dz/n,p=[trailX(t),t]
   routeLength+=metric(route[j-1],p);route.push(p)
  }
  if(routeLength<15&&!(typeof roadPilot!=='undefined'&&roadPilot.active)){destination=null;route=[];$('directions').hidden=true;return}
  $('direction').textContent=cos(yaw)*dz<0?'Turn around':'Continue ahead'
  $('remaining').textContent=routeLength>=1000?(routeLength/1000).toFixed(1)+' km':round(routeLength)+' m'
  $('directions').hidden=false;return
 }
 let src=snap(x,z),dst=destination
 // A normal trip only needs the two junctions on the destination road.
 let pending=2
 let queue=new Set(src.ends),best=new Map(),prev=new Map()
 for(let p of src.ends)best.set(p,metric(p,src))
 while(queue.size){
  let curr=null,d=Infinity
  for(let p of queue)if(best.get(p)<d){d=best.get(p);curr=p}
  if(!curr)break;queue.delete(curr)
  if(!nearestBay&&dst.ends.includes(curr)&&!--pending)break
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
 if(routeLength<7&&!(typeof roadPilot!=='undefined'&&roadPilot.active)&&metric([x,z],dst)<15&&!paused){clearNav();flash('Destination reached');return}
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
let mapX=0,mapZ=1515,mapZoom=1,terrainLayer=null,mapView='island',viewScale=0
function terrainMapLayer(){
 if(terrainLayer)return terrainLayer
 let cv=terrainLayer=document.createElement('canvas')
 const factor=matchMedia('(pointer:coarse), (max-width:705px)').matches?.21:.6
 cv.width=round(3000*factor);cv.height=ceil(5482*factor)
 let b=cv.getContext('2d')
 if(!b){terrainLayer=null;return null}
 b.setTransform(factor,0,0,factor,cv.width/2,-1027*factor)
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
 const terrain=!near&&terrainMapLayer()
 if(terrain)b.drawImage(terrain,-1500,1027,3000,5482)
 else {b.fillStyle='#35493f';b.fillRect(-1500,1027,3000,5482)}
 for(let [a,c] of trailheads){b.fillStyle='#588358';b.fillRect(a-68,c-68,136,136)}
 if(near)for(let [a,c,r] of rockSites){
  if(hypot(x-a,z-c)>r+230)continue
  b.fillStyle='#273c37';b.beginPath();b.arc(a,c,r,0,tau);b.fill()
 }
 b.lineCap='round';b.lineJoin='round'
 if(typeof Peninsula!=="undefined")Peninsula.map(b,near)
 for(let path of routes){
  if(path.name==="Meridian Links")continue
  b.beginPath();b.lineWidth=max(near?0:2.6/gpsScale,path.half*1.94);b.strokeStyle=path.half>9?'#ebd9ae':'#99a5a5'
  for(let e of path.pieces){
   if(near&&(abs(x-e.x)>260||abs(z-e.z)>260))continue
   b.moveTo(e.x,e.z);b.lineTo(e.X,e.Z)
  }
  b.stroke()
 }
 if(typeof Peninsula!=="undefined")Peninsula.overlay(b,near)
 b.strokeStyle='#70849e';b.lineWidth=16;b.setLineDash([12,12]);b.beginPath();b.moveTo(0,3684);b.lineTo(0,4004);b.moveTo(0,1420);b.lineTo(0,1804);b.moveTo(-1050,2140);b.lineTo(-710,2140);b.stroke();b.setLineDash([])
 if(!near&&gpsScale<.11)return
 for(let p of depots){
  if(!near&&(hypot(p.x-x,p.z-z)*gpsScale<45||
   destination&&hypot(p.x-destination[0],p.z-destination[1])*gpsScale<41))continue
  let size=near?1:1.04/gpsScale
  b.save();b.translate(p.x,p.z);b.scale(size,size);b.translate(-p.x,-p.z)
  b.fillStyle='#ffb447';b.strokeStyle='#302817';b.lineWidth=3
  b.beginPath();if(b.roundRect)b.roundRect(p.x-20,p.z-19,40,38,8);else b.rect(p.x-20,p.z-19,40,38);b.fill();b.stroke()
  b.save();b.translate(p.x,p.z);b.scale(1,-1);b.textAlign='center';b.fillStyle='#142238';b.font='bold 30px Arial';b.fillText('G',0,10);b.restore();b.restore()
 }
}
const landmarks=[
 ['Sandbar',168,-2849],['Boardwalk',0,-2772],['South Beach garage',607,-2733],['Lumen City',0,-1932],['Ocean Drive',1344,-1512],
 ['Downtown',0,84],['Marina',420,482],['Oakwood',0,768],['North Pass',0,1410],['Sea Cliffs',1250,2400],
 ['Willow Park',685,2140],['West Ridge',-1050,2140],['Cedar Park',-635,2724],
 ['Heron Falls',940,2099],['Crown Estates',942,768],['Golf Club',-1010,936],['Ferry Pier',1466,-1596],['Summit',0,3450],['Pacifica International · PCA',2090,4232],['Legacy Airfield',717,3900],['Fox Hollow',0,3684],['Copper Trail',-634,5290],['Timberline',647,5250],['Cape Aurora',0,6110],['Cape garage',-73,6347],
 ['Pacifica International Raceway',-2730,1115],['PIR • Pit Lane',-2840,1086],['Meridian Links',-1810,722],['Driving Range',-1716,865]
]
let eastern=false
function refillLandmarks(aurelia){
 const menu=$('landmark')
 menu.replaceChildren(new Option('Route to…',''))
 eastern=aurelia
 const list=aurelia?Aurelia.landmarks():landmarks
 for(let [j,[name]] of list.entries())menu.add(new Option(name,j))
 menu.value=''
}
refillLandmarks(false)
$('landmark').onchange=()=>{
 if(!$('landmark').value)return
 let [,X,Z]=(eastern?Aurelia.landmarks():landmarks)[+$('landmark').value]
 destination=snap(X,Z)
 navigation(true)
 fitRoute()
}
function drawAtlas(){
 const cv=$('atlas'),{r, s:scale}=atlasFrame()
 if(r.width<1||r.height<1)return
 atlasWidth=r.width;atlasHeight=r.height
 const ratio=min(2,devicePixelRatio||1,sqrt(1800000/(r.width*r.height)))
 const width=round(r.width*ratio),height=round(r.height*ratio)
 if(cv.width!==width)cv.width=width
 if(cv.height!==height)cv.height=height
 const b=cv.getContext('2d')
 if(!b){$('mapHelp').textContent='Map unavailable. Choose a stop for directions.';return}
 viewScale=scale
 const s=gpsScale=2*scale
 const sx=scale*width/r.width,sy=scale*height/r.height
 b.setTransform(sx,0,0,-sy,width/2-mapX*sx,height/2+mapZ*sy)
 const meters=[20,50,100,200,500,1000,2000,5000].filter(v=>v*scale<min(96,r.width*.3)).at(-1)||10
 $('mapScale').style.width=meters*scale+'px'
 $('mapScale').textContent=meters>=1000?meters/1000+' km':meters+' m'
 function area(x,z,w,d,c){b.fillStyle=c;b.fillRect(x,z,w,d)}
 area(mapX-22000,-20000,44000,64000,'#112f45');islandMapLayer(b)
 for(let [a,c,w,h] of [[-1500,-2934,3000,3112],[-1500,509,3000,6000]]){
  b.strokeStyle='#53c8dc21';b.lineJoin='round'
  for(let q of [38,92,142]){b.lineWidth=q;b.strokeRect(a,c,w,h)}
 }
 area(-514,-598,1028,776,'#252e3d');area(-343,509,686,518,'#283c40')
 for(let [a,v] of parks)area(a-32,v-32,64,64,'#47664d')
 for(let [a,v,q,w] of streets){
  let d=max(w*.88,2.6/s)
  area(a-(q?44:d*.5),v-(q?d*.5:44),q?88:d,q?d:88,'#697889')
 }
 regionMap(b)
 area(-10,165,20,353,'#e9d7b0')
 b.lineWidth=2/s;b.strokeStyle='#578f9f4f'
 for(let i=0;i<5;i++){
  b.beginPath();b.moveTo(595,260+i*33)
  for(let j=0;j<=25;j++)b.lineTo(595+j*26,260+i*33+10*sin(j*1.4));b.stroke()
 }
 Dispatch.map(b,scale,true)
 const labelBounds=[]
 // Reserve screen space for the car, pin, garages and map furniture.
 const mark=(X,Z,half)=>labelBounds.push([(X-mapX)*scale,(Z-mapZ)*scale,half])
 mark(x,z,15)
 if(destination)mark(...destination,11)
 if(!endless&&s>=.11)for(let p of depots)mark(p.x,p.z,14)
 labelBounds.push([r.width/2-26,r.height/2-23,21],[-r.width/2+14+meters*scale/2,-r.height/2+14,meters*scale/2+7])
 pathMap(b,scale)
 if(Dispatch.onIsland)Aurelia.pins(b,scale,mark)
 function fitsLabel(text,X,Z){
  let u=(X-mapX)*scale,v=(Z-mapZ)*scale,half=text.length*3.64+4
  if(abs(u)+half>r.width/2||abs(v)>r.height/2-14)return false
  if(labelBounds.some(([a,b,c])=>abs(u-a)<half+c&&abs(v-b)<17))return false
  labelBounds.push([u,v,half]);return true
 }
 for(let [text,X,Z] of Dispatch.onIsland?[
  ['HIGHLANDS',Transit.U+7730,Transit.Z+2470],['MOTOR PARK',Transit.U+7800,Transit.Z-1830],
  ['AURELIA INTL',Transit.U,Transit.Z+930],['HUDSON HEIGHTS',Transit.U+2930,Transit.Z-760],
  ['WILLOW HILLS',Transit.U+4210,Transit.Z+440],['BILLIONAIRE’S ROW',Transit.U+5570,Transit.Z+1680],
  ['SOLSTICE COAST',Transit.U+5380,Transit.Z-2470],['OCEAN LINKS',Transit.U+5110,Transit.Z-2900]
 ]:[['PACIFICA INTL',4100,4900],['PIR RACEWAY',-2580,1295],['MERIDIAN LINKS',-2510,945],['CAPE AURORA',0,6240],['COPPER RIDGE',-925,5130],['TIMBERLINE',275,5570],['FOX HOLLOW',0,3880],['LUMEN CITY',0,-1660],['SOUTH BEACH',0,-2610],['OCEAN DRIVE',1130,-980],['WESTHAVEN',-931,670],['CORAL SPRINGS',880,713],['CEDAR',-806,2690],['WILLOW',594,2230],['SEA CLIFFS',1020,1480],['SUMMIT',-353,3330],['NORTH PASS',0,1620],['WEST RIDGE',-880,2140],['PINECREST',336,2750],['DOWNTOWN',0,42],['WEST END',-200,-126],['EAST END',210,-126],['SOUTHBANK',0,-294],['BAY BRIDGE',126,345],['OAKWOOD',0,729],['THE HEIGHTS',0,960],['SOUTH QUAY',0,-510],['MARINA WEST',-399,42],['BAYSIDE',420,-212]]){
  if(s<.084&&!Dispatch.onIsland&&!['PACIFICA INTL','PIR RACEWAY','DOWNTOWN','SOUTH BEACH','OAKWOOD','PINECREST','FOX HOLLOW','CAPE AURORA','LUMEN CITY','SEA CLIFFS'].includes(text))continue
  if(scale<.16&&Z<1027&&Z> -940&&abs(X)<700&&!['DOWNTOWN','OAKWOOD','BAY BRIDGE'].includes(text))continue
  if(mapZoom<1.32&&text==='BAY BRIDGE'&&s<.19)continue
  if(abs(x-X)*scale<text.length*3.64+21&&abs(z-Z)*scale<24)
   Z=z+(Z>5850||Z===42?-28:22)/scale
  if(endless)continue
  // Keep the highlighted route readable at district scale.
  if(destination){
   const half=text.length*3.64+5
   for(let i=1;i<route.length;i++){
    const [a,c]=route[i-1],[d,e]=route[i]
    if(Z<min(c,e)-8/scale||Z>max(c,e)+8/scale)continue
    if(X<min(a,d)-half/scale||X>max(a,d)+half/scale)continue
    if(abs(d-a)<abs(e-c)){
     const road=a+(d-a)*clamp((Z-c)/(e-c),0,1)
     X=road+(X>=road?1:-1)*half/scale
    }else Z=max(c,e)+10/scale
    break
   }
  }
  if(!fitsLabel(text,X,Z))continue
  b.save();b.translate(X,Z);b.scale(1,-1);b.textAlign='center';let fs=22/s;b.font='bold '+fs+'px Inter,Arial';b.lineWidth=fs*.22;b.strokeStyle='#182538';b.strokeText(text,0,0);b.fillStyle='#e5eaf0';b.fillText(text,0,0);b.restore()
 }
 if(!endless&&s>.31){
  for(let [text,X,Z] of [['APEX',76,2172],['APEX',522,2172],['APEX',-780,2600],['LIGHTHOUSE',448,351],['MARINA',392,477],['QUAY',-325,170],['WILLOW PARK',686,2137],['BOARDWALK',0,-2804],['AURORA LIGHT',113,6110],['APEX',602,-2740],['APEX',-78,6341]]){
   if(!fitsLabel(text,X,Z+30/s))continue
   b.save();b.translate(X,Z);b.scale(1/s,-1/s);b.textAlign='center';b.font='bold 19px Inter,Arial';b.lineWidth=5;b.strokeStyle='#152838'
   b.strokeText(text,0,-30);b.fillStyle='#ffda9b';b.fillText(text,0,-30);b.restore()
  }
 }
 b.translate(x,z);b.rotate(-yaw);b.scale(2/s,2/s);b.beginPath();b.moveTo(0,11);b.lineTo(8,-9);b.lineTo(0,-6);b.lineTo(-8,-9);b.closePath();b.fillStyle='#6cddff';b.fill();b.lineWidth=2;b.strokeStyle='white';b.stroke()
 $('mapHelp').textContent=destination?$('direction').textContent+' · '+$('remaining').textContent:touchMedia.matches?'Tap a road. Pinch to zoom.':'Tap a road or choose a stop.'
 $('drive').textContent=destination?'Drive • '+$('remaining').textContent:'Back to driving'
 $('cancelRoute').disabled=!destination
}
function clearNav(){if(typeof roadPilot!=='undefined')roadPilot.stop();$('landmark').value='';destination=null;route=[];routeLength=0;$('directions').hidden=true;dirty=true}
function gps(open){
 if(open&&Dispatch.plane)return Dispatch.open("World")
 cancelAtlas()
 pause(open,open)
 $('gpsPane').hidden=!open
 if(!open){dirty=true;return}
 const mobile=touchMedia.matches||innerHeight<550
 if(eastern!==Dispatch.onIsland)refillLandmarks(Dispatch.onIsland)
 $('landmark').value='';$('landmark').hidden=!!endless
 $('repairGPS').hidden=!!endless||Dispatch.onIsland
 $('pacificaGPS').hidden=!Dispatch.canReturn()
 $('allMap').textContent=endless?'Region':'Island'
 navigation(true)
 if(destination)fitRoute()
 else if(mobile)locateCar()
 else entireMap()
 if(!mobile)$('drive').focus({preventScroll:true})
}
// Work entirely in displayed CSS pixels. Backing resolution is independent of
// zoom, safe-area insets, and the phone's pixel ratio.
function atlasFrame(){
 let r=$('atlas').getBoundingClientRect()
 let base=min(max(1,r.width-24)/(endless?3320:Dispatch.onIsland?11980:10600),max(1,r.height-32)/(endless?3280:9540))
 return {r,base,s:mapZoom*base,cx:r.left+r.width/2,cy:r.top+r.height/2}
}
function centerMap(X,Z){
 mapX=Dispatch.onIsland?clamp(X,Transit.U-2350,Transit.U+9250):clamp(X,-3800,6470)
 mapZ=clamp(Z,endless?z-3700:-2960,endless?z+3700:Dispatch.onIsland?7300:6540)
}
function entireMap(){
 mapView='island'
 mapZoom=1;mapX=endless?x:Dispatch.onIsland?Transit.U+3450:1350;mapZ=endless?z:Dispatch.onIsland?3964:1788
 drawAtlas()
}
function locateCar(){
 mapView='car'
 mapX=x;mapZ=z;mapZoom=clamp(.37/atlasFrame().base,1,65)
 drawAtlas()
}
function fitRoute(){
 if(!destination){locateCar();return}
 mapView='route'
 let l=x,r=x,t=z,u=z
 for(let [a,b] of route){l=min(l,a);r=max(r,a);t=min(t,b);u=max(u,b)}
 let f=atlasFrame()
 let scale=min((f.r.width-60)/max(140,r-l),(f.r.height-74)/max(160,u-t),.48)
 mapZoom=clamp(scale/f.base,1,65)
 centerMap((l+r)/2,(u+t)/2)
 drawAtlas()
}
function choosePin(X,Z){
 if(Dispatch.onIsland!==(X>(Transit.P+Transit.U)/2))return
 // Keep the tapped road under the finger. Fit both ends after rotation.
 mapView='route'
 $('landmark').value=''
 const pin=Dispatch.onIsland?Aurelia.pickPin(X,Z,atlasFrame().s):null
 destination=pin?snap(pin.x,pin.z):snap(X,Z)
 if(pin)$('landmark').value=String(Aurelia.poi.indexOf(pin))
 navigation(true)
 if(pin)fitRoute();else drawAtlas()
}
let atlasPending=false,atlasWidth=0,atlasHeight=0
function queueAtlas(){
 if(atlasPending)return
 atlasPending=true
 requestAnimationFrame(()=>{
  atlasPending=false
  if(!$('gpsPane').hidden)drawAtlas()
 })
}
let gesture=null
function beginAtlasGesture(live,allowTap){
 if(!live.size){gesture=null;return}
 const [a,b]=live.values(),f=atlasFrame()
 const px=b?(a.x+b.x)/2:a.x,py=b?(a.y+b.y)/2:a.y
 gesture={px,py,X:mapX+(px-f.cx)/f.s,Z:mapZ-(py-f.cy)/f.s,
  zoom:mapZoom,span:b?max(8,hypot(b.x-a.x,b.y-a.y)):0,f,tap:allowTap&&!b}
}
const cancelAtlas=contactSurface($('atlas'),{
 start(p,live){
  if($('gpsPane').hidden||live.size>2)return false
  beginAtlasGesture(live,true)
 },
 move(p,live){
  const g=gesture
  if(!g)return
  const [a,b]=live.values()
  if(g.tap&&hypot(a.x-g.px,a.y-g.py)<(p.type==='mouse'?5:12))return
  g.tap=false;mapView='manual'
  let px=a.x,py=a.y
  if(b){
   px=(a.x+b.x)/2;py=(a.y+b.y)/2
   mapZoom=clamp(g.zoom*hypot(b.x-a.x,b.y-a.y)/g.span,1,65)
  }
  const s=mapZoom*g.f.base
  centerMap(g.X-(px-g.f.cx)/s,g.Z+(py-g.f.cy)/s)
  queueAtlas()
 },
 end(p,live,cancelled){
  const g=gesture
  beginAtlasGesture(live,false)
  if(!cancelled&&g?.tap&&!live.size&&hypot(p.x-g.px,p.y-g.py)<(p.type==='mouse'?5:12)){
   choosePin(g.X,g.Z)
  }
 }
})
function zoomGPS(k,at){
 if(mapZoom===1&&k<1&&!endless)return Dispatch.open("World")
 mapView='manual'
 const {s,cx,cy,base}=atlasFrame()
 mapZoom=clamp(mapZoom*k,1,65)
 if(mapZoom===1){entireMap();return}
 if(at){
  const delta=1/s-1/(base*mapZoom)
  centerMap(mapX+(at.clientX-cx)*delta,mapZ-(at.clientY-cy)*delta)
 }
 queueAtlas()
}
$('atlas').onwheel=e=>{e.preventDefault();zoomGPS(e.deltaY>0?.78:1.28,e)}
$('nearMap').onclick=locateCar
$('zoomIn').onclick=()=>zoomGPS(1.66)
$('zoomOut').onclick=()=>zoomGPS(1/1.66)
$('allMap').onclick=entireMap
$('pacificaGPS').onclick=()=>Dispatch.returnToPacifica()
$('repairGPS').onclick=()=>{$('landmark').value='';navigation(true,true);fitRoute()}
$('cancelRoute').onclick=()=>{clearNav();drawAtlas()}
// A second finger doesn't always synthesize a click while a pedal is held.
// Also keep normal click for the keyboard and assistive technology.
for(let key of ['openGPS','mapButton','directions']){
 const button=$(key)
 const open=()=>{if($('gpsPane').hidden)gps(true)}
 button.onclick=open
 button.addEventListener('pointerup',e=>{
  if(e.pointerType==='touch'&&!e.isPrimary){
   const r=button.getBoundingClientRect()
   if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)open()
  }
 })
}
$('drive').onclick=$('exitGPS').onclick=()=>gps(false)
function refreshAtlas(){
 if($('gpsPane').hidden)return
 const {r,base}=atlasFrame()
 // Ignore the initial observation and duplicate window/element events.
 if(r.width===atlasWidth&&r.height===atlasHeight)return
 cancelAtlas()
 if(mapView==='route'&&destination)fitRoute()
 else if(mapView==='car')locateCar()
 else{
  if(mapView==='manual'&&viewScale)mapZoom=clamp(viewScale/base,1,65)
  queueAtlas()
 }
}
addEventListener('resize',refreshAtlas)
if(typeof ResizeObserver!=='undefined')new ResizeObserver(refreshAtlas).observe($('mapViewport'))

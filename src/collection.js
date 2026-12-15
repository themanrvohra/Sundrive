// Inspect the parked car without moving the live simulation or its traffic.
let inspectionLight=0,studioEnabled=true,studioZoom=1
// Retain the top and bottom points of each cell across the vehicle's
// footprint. Fit to the actual roofline, mirrors and bumpers as it turns.
function garageBounds(parts){
 const cells=new Map()
 let roof=0
 for(const {v} of parts)for(let i=0;i<v.length;i+=6){
  const a=v[i],y=v[i+1],b=v[i+2],key=Math.floor(a*9)*128+Math.floor(b*9)
  roof=max(roof,y)
  const c=cells.get(key)
  if(!c)cells.set(key,[a,y,b,a,y,b])
  else if(y<c[1]){c[0]=a;c[1]=y;c[2]=b}
  else if(y>c[4]){c[3]=a;c[4]=y;c[5]=b}
 }
 return {roof,points:Float32Array.from([...cells.values()].flat())}
}
function inspectionFrame(){
 const {width,len,radius,wb,hub,cab}=edition.spec
 const {roof,points}=edition.bounds
 const a=garageAngle,angle=clamp(.116+garageTilt,.024,.525),A=sin(a),B=cos(a)
 const reach=8.65,dist=reach*cos(angle),X=-A*dist,Z=-B*dist,Y=roof*.49+reach*sin(angle)
 const portrait=innerWidth<=705&&innerHeight>=600
 const tray=$('pausePane').querySelector('.panel').getBoundingClientRect?.().width||0
 const visible=portrait?w:w*max(.32,1-tray/innerWidth)
 const available=h*(portrait?.275:.965)
 let top=-1,bottom=2,horiz=0
 for(let i=0;i<points.length;i+=3){
  const dx=points[i],dz=points[i+2],depth=dist+A*dx+B*dz
  const q=(Y-points[i+1])/depth
  top=max(top,q);bottom=min(bottom,q)
  horiz=max(horiz,abs(B*dx-A*dz)/depth)
 }
 const pitch=(Math.atan(top)+Math.atan(bottom))*.5,C=sin(pitch),D=cos(pitch)
 const focal=min(.4*visible*(D+bottom*C)/horiz,.33*available*(D+top*C)/(D*top-C))
 f=focal*studioZoom
 const brake=inspectionLight===2
 E.vehicleFrame(0,.882,.945,edition.beam)
 E.incline(0,0,1);E.elevation(0);E.suspensionPose(0,0,0,0,hub,radius,0,0)
 for(let i=0;i<4;i++)E.tireRoll(i,0,1)
 E.conditionsNow(0,0,0,0,-1,0,1,+(inspectionLight===4),inspectionLight===3?1:0)
 E.settings(clock,0,3,0,0,0,0,0,1,0,1,wb,cab||0)
 E.atmosphere(0,glassShade,0);setCoat();E.lamps(+(inspectionLight===1))
 if(hardware){
  ctx.clearRect(0,0,w,h)
  hardware(X,Y,Z,A,B,C,D,3,brake)
 }else{
  E.displayBay(width,len,wb*.5)
  E.localCamera(X,Z,E.size())
  try{
   const p=E.render(w,h,f,X,Y,Z,A,B,C,D,0,0,0,1,paint,...carRanges[vehicle],dynamicStart,0,brake,dynamicStart)
   if(!frame)frame=new ImageData(new Uint8ClampedArray(E.memory.buffer,p,w*h*4),w,h)
   ctx.putImageData(frame,0,0)
  }finally{
   E.localCamera(0,0,-1)
   E.displayBay(0,0,0)
  }
 }
 instruments();sound()
}

// Garage editions share an existing slot for audio, career ownership and upgrades.
// Geometry is local, indexed and loaded on demand. A single-file build embeds it.
const collectionFiles=/*vehicle-data*/{}
const collection=[
 {id:'aventador',base:13,name:'Lamborghini Aventador',paint:0,info:'V12  ·  AWD',spec:{wb:2.7,radius:.323,hub:.89,width:1.073,len:2.48,mass:1575,power:515000,drive:16200,limit:97,awd:.31}},
 {id:'f40',base:8,name:'Ferrari F40',paint:1,info:'Twin-turbo V8  ·  RWD',spec:{wb:2.522,radius:.33442,hub:.809,width:.99,len:2.31,mass:1254,power:352000,drive:11900,limit:90,awd:0,mu:1.14}},
 {id:'m4',base:11,name:'BMW M4 Competition',paint:19,info:'Twin-turbo six  ·  RWD',spec:{wb:2.858,radius:.367,hub:.791,width:.962,len:2.45,mass:1730,power:375000,drive:13300,limit:80,awd:0,mu:1.15}}
]
const catalogue=[
 ["570s-2016","McLaren 570S",8,0,"V8 turbo",1440,419,91,0.0,{"wb":2.6775,"radius":0.342,"hub":0.834,"width":0.992,"len":2.265}],
 ["artura-2023","McLaren Artura",0,13,"V6 hybrid",1498,500,92,0.0,{"wb":2.6406,"radius":0.35,"hub":0.833,"width":0.991,"len":2.27}],
 ["cilindri","Ferrari 12Cilindri",13,11,"V12",1670,610,94,0.0,{"wb":2.7031,"radius":0.356,"hub":0.855,"width":1.013,"len":2.365}],
 ["elva-2021","McLaren Elva",2,2,"V8 turbo",1269,600,91,0.0,{"wb":2.6741,"radius":0.341,"hub":0.843,"width":1.001,"len":2.305}],
 ["estoque-2008","Lamborghini Estoque",10,15,"V10 concept",1930,412,83,0.4,{"wb":3.1116,"radius":0.361,"hub":0.837,"width":0.995,"len":2.575}],
 ["f1lm","McLaren F1 LM",13,0,"V12",1062,500,100,0.0,{"wb":2.7678,"radius":0.334,"hub":0.807,"width":0.965,"len":2.18}],
 ["f430","Ferrari F430",6,1,"V8",1450,360,87,0.0,{"wb":2.6479,"radius":0.331,"hub":0.776,"width":0.934,"len":2.255}],
 ["f488","Ferrari 488 Pista Spider",8,4,"V8 turbo",1380,530,94,0.0,{"wb":2.6405,"radius":0.345,"hub":0.842,"width":1.0,"len":2.3}],
 ["f812","Ferrari 812 Superfast",13,14,"V12",1630,588,94,0.0,{"wb":2.7214,"radius":0.345,"hub":0.853,"width":1.011,"len":2.33}],
 ["gallardo","Lamborghini Gallardo",14,9,"V10",1500,412,90,0.3,{"wb":2.5376,"radius":0.316,"hub":0.795,"width":0.953,"len":2.17}],
 ["gt-2020","McLaren GT",8,17,"V8 turbo",1530,456,91,0.0,{"wb":2.6762,"radius":0.343,"hub":0.832,"width":0.99,"len":2.34}],
 ["huracan","Lamborghini Huracán EVO",14,13,"V10",1422,470,90,0.33,{"wb":2.6327,"radius":0.329,"hub":0.824,"width":0.982,"len":2.26}],
 ["lanzador-2023","Lamborghini Lanzador",3,16,"Electric concept",2150,1060,115,0.45,{"wb":2.9301,"radius":0.39,"hub":0.911,"width":1.069,"len":2.5}],
 ["m2","BMW M2",5,9,"I6 turbo",1725,338,79,0.0,{"wb":2.7511,"radius":0.335,"hub":0.816,"width":0.974,"len":2.29}],
 ["m3","BMW M3",11,13,"I6 turbo",1740,390,80,0.24,{"wb":2.8424,"radius":0.34,"hub":0.807,"width":0.965,"len":2.395}],
 ["m5","BMW M5",4,11,"V8 turbo",1940,460,84,0.33,{"wb":2.964,"radius":0.35,"hub":0.818,"width":0.976,"len":2.485}],
 ["nine11","Porsche 911 Carrera 4S",0,14,"Flat six",1565,331,85,0.3,{"wb":2.3851,"radius":0.33,"hub":0.822,"width":0.98,"len":2.25}],
 ["revuelto","Lamborghini Revuelto",12,0,"V12 hybrid",1772,747,97,0.32,{"wb":2.7689,"radius":0.359,"hub":0.877,"width":1.035,"len":2.475}],
 ["roma-2020","Ferrari Roma",8,16,"V8 turbo",1570,456,89,0.0,{"wb":2.6722,"radius":0.344,"hub":0.842,"width":1.0,"len":2.33}],
 ["sf90","Ferrari SF90 XX Stradale",12,1,"V8 hybrid",1560,758,89,0.38,{"wb":2.6531,"radius":0.347,"hub":0.856,"width":1.014,"len":2.425}],
 ["temerario","Lamborghini Temerario",8,2,"V8 hybrid",1690,677,95,0.31,{"wb":2.6739,"radius":0.352,"hub":0.864,"width":1.022,"len":2.355}],
 ["urus-2019","Lamborghini Urus",1,10,"V8 turbo",2200,478,85,0.42,{"wb":3.0074,"radius":0.395,"hub":0.869,"width":1.027,"len":2.555}],
 ["urus-2025","Lamborghini Urus SE",9,17,"V8 hybrid",2420,588,86,0.42,{"wb":3.0053,"radius":0.397,"hub":0.817,"width":0.975,"len":2.56}],
 ["gtr","Nissan GT-R",11,19,"V6 turbo",1760,419,88,0.35,{"wb":2.7903,"radius":0.36,"hub":0.834,"width":0.992,"len":2.355}],
 ["trackhawk","Jeep Grand Cherokee Trackhawk",1,10,"V8 supercharged",2433,527,80,0.38,{"wb":2.8849,"radius":0.385,"hub":0.809,"width":0.967,"len":2.41}],
 ["rx7","Mazda RX-7 FD",5,1,"Twin-rotor turbo",1280,206,72,0.0,{"wb":2.4394,"radius":0.306,"hub":0.751,"width":0.909,"len":2.145}],
 ["sprinter","Mercedes-Benz Sprinter 2006",9,22,"I5 diesel",2170,115,45,0.0,{"wb":2.9354,"radius":0.312,"hub":0.636,"width":0.794,"len":2.765}],
 ["camaro","Chevrolet Camaro SS",6,18,"V8",1671,339,80,0.0,{"wb":2.8232,"radius":0.349,"hub":0.831,"width":0.989,"len":2.39}],
 ["sc300","Lexus SC300",5,11,"I6",1620,168,66,0.0,{"wb":2.6783,"radius":0.306,"hub":0.776,"width":0.934,"len":2.43}],
 ["cyber","Tesla Cybertruck",7,11,"Electric tri-motor",3104,630,58,0.43,{"wb":3.7805,"radius":0.419,"hub":0.917,"width":1.075,"len":2.845}],
 ["bus","Volkswagen Type 2",9,21,"Flat 4",1240,42,32,0.0,{"wb":2.3885,"radius":0.317,"hub":0.623,"width":0.781,"len":2.14}],
 ["db10","Aston Martin DB10",8,19,"V8",1540,321,84,0.0,{"wb":2.9081,"radius":0.354,"hub":0.911,"width":1.069,"len":2.345}],
 ["raptor","Ford F-150 Raptor",1,20,"V6 turbo",2625,336,51,0.41,{"wb":3.6893,"radius":0.413,"hub":0.863,"width":1.021,"len":2.935}],
 ["defender","Land Rover Series III",9,21,"I4",1510,68,34,0.5,{"wb":2.6889,"radius":0.34,"hub":0.636,"width":0.794,"len":2.255}],
 ["a8","Audi A8",4,12,"V8 turbo",2010,320,70,0.4,{"wb":2.9903,"radius":0.346,"hub":0.824,"width":0.982,"len":2.57}],
 ["gemera","Koenigsegg Gemera",12,23,"V8 hybrid",2022,1680,111,0.46,{"wb":3.0189,"radius":0.352,"hub":0.882,"width":1.04,"len":2.48}],
 ["nsx","Honda NSX",0,1,"V6",1370,201,75,0.0,{"wb":2.5398,"radius":0.307,"hub":0.774,"width":0.932,"len":2.215}],
 ["volvo","Volvo 240",5,16,"I4",1370,96,53,0.0,{"wb":2.6235,"radius":0.31,"hub":0.644,"width":0.802,"len":2.395}],
 ["kenmeri","Nissan Skyline GT-R C110",5,11,"I6",1145,118,56,0.0,{"wb":2.5995,"radius":0.338,"hub":0.748,"width":0.906,"len":2.23}],
 ["integra","Honda Integra Type R",5,4,"I4",1150,147,65,1.0,{"wb":2.6199,"radius":0.294,"hub":0.696,"width":0.854,"len":2.26}],
 ["zproto","Nissan Z Proto",11,18,"V6 turbo",1580,298,72,0.0,{"wb":2.6814,"radius":0.351,"hub":0.821,"width":0.979,"len":2.19}],
 ["bolide","Bugatti Bolide",13,20,"W16 turbo",1450,1177,105,0.34,{"wb":2.7987,"radius":0.323,"hub":0.877,"width":1.035,"len":2.38}],
 ["sclass","Mercedes-Benz S-Class",4,10,"V8 turbo",2180,370,70,0.38,{"wb":3.1476,"radius":0.36,"hub":0.824,"width":0.982,"len":2.62}],
 ["micra","Nissan Micra",5,18,"I3",1050,74,51,1.0,{"wb":2.5192,"radius":0.29,"hub":0.726,"width":0.884,"len":2.0}],
 ["chaser","Toyota Chaser Tourer V",11,22,"I6 turbo",1475,206,67,0.0,{"wb":2.7201,"radius":0.32,"hub":0.754,"width":0.912,"len":2.36}],
 ["mustang","Ford Mustang GT",6,20,"V8",1580,224,67,0.0,{"wb":2.6953,"radius":0.354,"hub":0.784,"width":0.942,"len":2.385}],
 ["cx5","Mazda CX-5",1,1,"I4",1665,140,57,0.63,{"wb":2.6977,"radius":0.35,"hub":0.787,"width":0.945,"len":2.28}],
 ["r34","Nissan Skyline GT-R R34",11,20,"I6 turbo",1560,206,73,0.25,{"wb":2.6828,"radius":0.334,"hub":0.795,"width":0.953,"len":2.305}],
 ["sls","Mercedes-Benz SLS AMG Roadster",8,11,"V8",1735,420,88,0.0,{"wb":2.6895,"radius":0.346,"hub":0.844,"width":1.002,"len":2.32}],
 ["ftype","Jaguar F-Type",8,16,"V8 supercharged",1745,423,83,0.3,{"wb":2.6324,"radius":0.339,"hub":0.802,"width":0.96,"len":2.245}],
 ["tucson","Hyundai Tucson",1,13,"I4",1615,130,56,0.59,{"wb":2.6425,"radius":0.337,"hub":0.758,"width":0.916,"len":2.24}],
 ["quattro","Audi Quattro",10,22,"I5 turbo",1290,147,62,0.5,{"wb":2.5113,"radius":0.317,"hub":0.677,"width":0.835,"len":2.2}],
 ["gullwing","Mercedes-Benz 300 SL",6,19,"I6",1295,158,70,0.0,{"wb":2.4218,"radius":0.337,"hub":0.668,"width":0.826,"len":2.26}],
 ["bronco","Ford Bronco Wildtrak",1,18,"V6 turbo",2260,246,53,0.45,{"wb":2.9646,"radius":0.423,"hub":0.8505,"width":1.01,"len":2.405}],
 ["chiron","Bugatti Chiron",12,14,"W16 turbo",1995,1103,117,0.31,{"wb":2.7222,"radius":0.374,"hub":0.887,"width":1.02,"len":2.27}],
 ["gls","Mercedes-Benz GLS",9,17,"V8 turbo",2600,360,70,0.43,{"wb":3.1265,"radius":0.383,"hub":0.851,"width":1.0,"len":2.605}],
 ["navigator","Lincoln Navigator",9,12,"V6 turbo",2695,336,54,0.4,{"wb":3.1034,"radius":0.4171,"hub":0.8811,"width":1.02,"len":2.667}],
 ["kona","Hyundai Kona Electric",3,10,"Electric",1685,150,47,1.0,{"wb":2.6242,"radius":0.357,"hub":0.7547,"width":0.9,"len":2.09}],
 ["riviera","Buick Riviera",6,14,"V8",2060,235,61,0.0,{"wb":3.0656,"radius":0.3566,"hub":0.801,"width":1.01,"len":2.765}],
 ["duster","Dacia Duster",1,15,"I4",1390,92,50,0.63,{"wb":2.6715,"radius":0.3348,"hub":0.7585,"width":0.91,"len":2.158}],
 ["grsupra","Toyota GR Supra",11,1,"I6 turbo",1540,285,74,0.0,{"wb":2.4391,"radius":0.336,"hub":0.7839,"width":0.93,"len":2.189}],
 ["expedition","Ford Expedition",9,16,"V6 turbo",2530,298,57,0.41,{"wb":3.148,"radius":0.3863,"hub":0.8004,"width":1.01,"len":2.667}],
 ["gt3","Porsche 911 GT3",0,4,"Flat six",1435,375,88,0.0,{"wb":2.463,"radius":0.3524,"hub":0.797,"width":0.93,"len":2.287}],
 ["taycan","Porsche Taycan Turbo S",15,19,"Electric",2295,560,72,0.41,{"wb":2.8851,"radius":0.3795,"hub":0.853,"width":0.986,"len":2.482}],
 ["rrvogue","Land Rover Range Rover",1,22,"V8",2460,375,66,0.49,{"wb":2.8804,"radius":0.3894,"hub":0.8059,"width":1.002,"len":2.485}],
 ["i8","BMW i8 Roadster",11,21,"I3 hybrid",1595,275,70,0.31,{"wb":2.7946,"radius":0.3177,"hub":0.837,"width":0.97,"len":2.345}],
 ["etron","Audi e-tron",3,13,"Electric",2490,300,57,0.42,{"wb":2.9238,"radius":0.3228,"hub":0.8365,"width":0.973,"len":2.45}],
 ["rrsport","Land Rover Range Rover Sport SVR",1,20,"V8 supercharged",2340,423,78,0.44,{"wb":2.9284,"radius":0.3995,"hub":0.865,"width":0.998,"len":2.44}],
 ["x5m","BMW X5 M Competition",1,14,"V8 turbo",2325,460,80,0.32,{"wb":2.965,"radius":0.3681,"hub":0.874,"width":1.007,"len":2.469}],
 ["rogue","Nissan Rogue",1,22,"I4",1575,127,53,0.7,{"wb":2.6707,"radius":0.355,"hub":0.777,"width":0.91,"len":2.32}],
 ["p1","McLaren P1",12,0,"V8 hybrid",1490,674,97,0.0,{"wb":2.6665,"radius":0.3192,"hub":0.8087,"width":0.973,"len":2.294}],
 ["c8","Chevrolet Corvette Stingray",8,1,"V8",1565,369,87,0.0,{"wb":2.7612,"radius":0.3525,"hub":0.8256,"width":0.968,"len":2.315}],
 ["ct5","Cadillac CT5",4,16,"V6 turbo",1790,250,68,0.0,{"wb":2.9961,"radius":0.3417,"hub":0.7871,"width":0.941,"len":2.462}],
 ["venue","Hyundai Venue",5,9,"I4",1220,90,48,1.0,{"wb":2.5319,"radius":0.3271,"hub":0.752,"width":0.885,"len":2.02}],
 ["hilux","Toyota Hilux D-4D",1,22,"I4 diesel",1840,126,50,0.47,{"wb":3.0099,"radius":0.369,"hub":0.787,"width":0.92,"len":2.627}],
 ["model-s","Tesla Model S",15,1,"Electric",2140,397,70,0.45,{"wb":2.9474,"radius":0.3541,"hub":0.8461,"width":0.982,"len":2.49}],
 ["jetta","Volkswagen Jetta",5,19,"I4 diesel",1450,103,58,1.0,{"wb":2.6817,"radius":0.311,"hub":0.757,"width":0.89,"len":2.277}],
 ["xc90","Volvo XC90",9,22,"I5 turbo",2100,155,58,0.56,{"wb":2.8632,"radius":0.3698,"hub":0.7837,"width":0.962,"len":2.404}],
 ["ghost","Rolls-Royce Ghost",4,17,"V12 turbo",2540,420,69,0.0,{"wb":3.2901,"radius":0.383,"hub":0.8415,"width":0.975,"len":2.704}],
 ["gtblack","Mercedes-Benz AMG GT Black Series",12,11,"V8 turbo",1615,537,90,0.0,{"wb":2.629,"radius":0.34,"hub":0.8747,"width":1.01,"len":2.304}],
 ["ke80","Toyota Corolla E80",5,18,"I4",940,95,54,1.0,{"wb":2.4032,"radius":0.2878,"hub":0.6776,"width":0.82,"len":2.067}],
 ["fortuner","Toyota Fortuner",1,13,"I4 diesel",2140,150,50,0.45,{"wb":2.7231,"radius":0.3782,"hub":0.759,"width":0.928,"len":2.397}],
 ["lc500","Lexus LC 500",8,1,"V8",1935,351,75,0.0,{"wb":2.6957,"radius":0.336,"hub":0.827,"width":0.96,"len":2.385}],
 ["cobra","Shelby Cobra 427",6,14,"V8",1070,317,74,0.0,{"wb":2.248,"radius":0.3164,"hub":0.732,"width":0.865,"len":1.988}],
 ["stockcar","Toyota Camry Stock Car",6,22,"V8",1510,541,94,0.0,{"wb":2.8004,"radius":0.3406,"hub":0.8057,"width":0.986,"len":2.515}],
 ["e36","BMW M3 E36",11,13,"I6",1460,236,69,0.0,{"wb":2.6819,"radius":0.3041,"hub":0.6656,"width":0.855,"len":2.216}],
 ["one1","Koenigsegg One:1",12,19,"V8 turbo",1360,1000,116,0.0,{"wb":2.6573,"radius":0.359,"hub":0.865,"width":0.998,"len":2.253}],
 ["db11","Aston Martin DB11",13,18,"V12 turbo",1870,447,89,0.0,{"wb":2.7898,"radius":0.3207,"hub":0.837,"width":0.97,"len":2.369}],
 ["a45","Mercedes-Benz A45 AMG",11,19,"I4 turbo",1555,280,72,0.56,{"wb":2.6876,"radius":0.3145,"hub":0.7414,"width":0.89,"len":2.15}],
 ["shelby","Ford Mustang Shelby GT500",6,20,"V8 supercharged",1750,410,83,0.0,{"wb":2.7341,"radius":0.3506,"hub":0.7918,"width":0.94,"len":2.389}],
 ["senna","McLaren Senna GTR",12,9,"V8 turbo",1188,607,94,0.0,{"wb":2.5713,"radius":0.3329,"hub":0.8251,"width":1.038,"len":2.373}],
 ["demon","Dodge Challenger Demon",6,12,"V8 supercharged",1925,626,87,0.0,{"wb":3.0631,"radius":0.3518,"hub":0.7997,"width":0.983,"len":2.525}],
 ["cinque","Fiat 500",5,10,"I2",515,13,29,0.0,{"wb":1.8736,"radius":0.2414,"hub":0.528,"width":0.661,"len":1.485}],
 ["mx5","Mazda MX-5 Miata",5,1,"I4",960,86,53,0.0,{"wb":2.306,"radius":0.3266,"hub":0.705,"width":0.838,"len":1.978}],
 ["s13","Nissan Silvia S13",5,22,"I4 turbo",1170,151,64,0.0,{"wb":2.4642,"radius":0.3142,"hub":0.7112,"width":0.845,"len":2.235}],
 ["eg6","Honda Civic EG6",5,22,"I4",1050,125,61,1.0,{"wb":2.5635,"radius":0.2833,"hub":0.715,"width":0.848,"len":2.035}],
 ["ae86","Toyota Corolla AE86",5,22,"I4",975,96,56,0.0,{"wb":2.3982,"radius":0.2941,"hub":0.6619,"width":0.82,"len":2.1}]
]
const modelFittings={
 "bronco":[0.0,0.0,0.0,0.0,0.0,0.0,0.68,0.0],
 "chiron":[0.0,0.0,0.0,0.0,0.51,-2.2352,0.705,0.111],
 "gls":[0.0,0.0,0.0,0.0,1.13,-2.6719,0.72,0.035],
 "navigator":[0.0,0.0,0.0,0.0,0.99,-2.6604,0.745,0.035],
 "kona":[0.0,0.0,0.0,0.0,0.88,-1.9759,0.63,0.0504],
 "riviera":[0.0,0.0,0.0,0.0,0.62,-2.9482,0.69,0.0924],
 "duster":[0.0,0.0,0.0,0.0,0.95,-2.1061,0.58,0.035],
 "grsupra":[0.0,0.0,0.0,0.0,0.67,-2.1437,0.595,0.0784],
 "expedition":[0.0,0.0,0.0,0.0,1.05,-2.7688,0.74,0.035],
 "gt3":[0.85,-2.1839,0.22,-0.7567,0.57,-2.2692,0.68,0.0403],
 "taycan":[0.0,0.0,0.0,0.0,0.55,-2.5298,0.705,0.0602],
 "rrvogue":[0.0,0.0,0.0,0.0,1.14,-2.4987,0.675,0.035],
 "i8":[0.0,0.0,0.0,0.0,0.6,-2.3234,0.61,0.0409],
 "etron":[0.0,0.0,0.0,0.0,0.81,-2.4745,0.685,0.0432],
 "rrsport":[0.0,0.0,0.0,0.0,0.86,-2.536,0.66,0.035],
 "x5m":[1.17,-2.4666,0.1,-0.1577,1.09,-2.4383,0.71,0.0374],
 "rogue":[1.04,-2.1613,0.12,0.3174,0.85,-2.2528,0.645,0.0362],
 "p1":[0.0,0.0,0.0,0.0,0.4,-2.1019,0.68,0.035],
 "c8":[0.0,0.0,0.0,0.0,0.75,-2.216,0.675,0.0396],
 "ct5":[0.0,0.0,0.0,0.0,0.85,-2.4986,0.69,0.0962],
 "venue":[0.0,0.0,0.0,0.0,0.81,-1.9716,0.685,0.035],
 "hilux":[0.0,0.0,0.0,0.0,0.69,-2.8625,0.71,0.123],
 "model-s":[0.88,-2.478,0.1,-0.2721,0.79,-2.5553,0.675,0.0583],
 "jetta":[0.0,0.0,0.0,0.0,0.91,-2.1864,0.63,0.035],
 "xc90":[0.0,0.0,0.0,0.0,1.15,-2.3901,0.67,0.035],
 "ghost":[0.0,0.0,0.0,0.0,0.9,-2.7853,0.645,0.0409],
 "gtblack":[0.82,-2.2762,0.1,0.8187,0.57,-2.3002,0.71,0.0364],
 "ke80":[0.0,0.0,0.0,0.0,0.67,-2.0257,0.525,0.035],
 "fortuner":[0.0,0.0,0.0,0.0,1.13,-2.2861,0.66,0.035],
 "lc500":[0.0,0.0,0.0,0.0,0.6,-2.388,0.65,0.0741],
 "cobra":[0.0,0.0,0.0,0.0,0.61,-2.1387,0.59,0.0784],
 "stockcar":[0.0,0.0,0.0,0.0,0.0,0.0,0.685,0.0],
 "e36":[0.88,-2.233,0.09,-0.1036,0.81,-2.2298,0.53,0.0455],
 "one1":[0.0,0.0,0.0,0.0,0.6,-2.085,0.675,0.0599],
 "db11":[0.0,0.0,0.0,0.0,0.55,-2.3935,0.695,0.0634],
 "a45":[0.0,0.0,0.0,0.0,0.86,-1.9065,0.65,0.035],
 "shelby":[0.0,0.0,0.0,0.0,0.7,-2.4845,0.66,0.0603],
 "senna":[0.0,0.0,0.0,0.0,0.0,0.0,0.7,0.0],
 "demon":[0.0,0.0,0.0,0.0,0.58,-2.5387,0.7,0.0385],
 "cinque":[0.0,0.0,0.0,0.0,0.61,-1.5183,0.43,0.052],
 "mx5":[0.0,0.0,0.0,0.0,0.6,-2.0329,0.5,0.0716],
 "s13":[0.0,0.0,0.0,0.0,0.58,-2.2874,0.56,0.035],
 "eg6":[0.0,0.0,0.0,0.0,0.73,-1.8906,0.56,0.0427],
 "ae86":[0.0,0.0,0.0,0.0,0.75,-2.0681,0.5,0.035],
 "570s-2016":[0.774, -2.0664, 0.217, -0.0517, 0.53, -2.1151, 0.725, 0.0434],
 "a8":[0.922, -2.5664, 0.214, 0.2475, 0.74, -2.5653, 0.79, 0.0528],
 "artura-2023":[0.753, -2.0395, 0.212, 0.5195, 0.58, -2.1238, 0.73, 0.065],
 "aventador":[0, 0, 0, 0, 0.55, -2.2111, 0.6825, 0.0373],
 "bolide":[0, 0, 0, 0, 0, 0, 0.775, 0],
 "bus":[1.045, -1.914, 0.13, 0.1069, 0.79, -1.9152, 0.48, 0.035],
 "camaro":[0.929, -2.4045, 0.136, -0.0655, 0.63, -2.4537, 0.785, 0.0358],
 "chaser":[0, 0, 0, 0, 0.77, -2.4247, 0.735, 0.0384],
 "cilindri":[0.786, -2.2681, 0.076, 0.85, 0.57, -2.2785, 0.73, 0.0356],
 "cx5":[1.034, -2.2336, 0.149, 0.1365, 0.79, -2.214, 0.675, 0.0702],
 "cyber":[0, 0, 0, 0, 0.86, -2.8761, 0.54, 0.035],
 "db10":[0.832, -2.3076, 0.203, 0.0513, 0.57, -2.2835, 0.74, 0.0415],
 "defender":[0, 0, 0, 0, 0, 0, 0.5, 0],
 "elva-2021":[0.736, -2.1351, 0.226, -0.1889, 0.53, -2.1838, 0.76, 0.0754],
 "estoque-2008":[0.852, -2.5314, 0.236, 0.0081, 0.57, -2.5507, 0.685, 0.0748],
 "f1lm":[0, 0, 0, 0, 0.56, -1.9326, 0.685, 0.035],
 "f40":[0.697, -2.119, 0.074, 0.076, 0.45, -2.1676, 0.56, 0.035],
 "f430":[0.841, -2.0708, 0.078, 0.016, 0.5, -2.1166, 0.725, 0.035],
 "f488":[0.765, -2.0388, 0.076, 0.6217, 0.53, -2.0671, 0.725, 0.035],
 "f812":[0.804, -2.2859, 0.093, 0.5839, 0.54, -2.3493, 0.72, 0.0408],
 "ftype":[0, 0, 0, 0, 0.57, -2.23, 0.71, 0.0368],
 "gallardo":[0, 0, 0, 0, 0.5, -1.999, 0.72, 0.035],
 "gemera":[0.797, -2.3924, 0.071, -0.85, 0.62, -2.4296, 0.81, 0.035],
 "gt-2020":[0.849, -2.1488, 0.177, 0.1546, 0.56, -2.2419, 0.7, 0.1059],
 "gtr":[0.824, -2.3299, 0.095, 0.4178, 0.65, -2.3313, 0.73, 0.0392],
 "gullwing":[0.71, -2.23, 0.11, 1.78, 0.54, -2.3928, 0.64, 0.0506],
 "huracan":[0.698, -2.003, 0.195, 0.14, 0.56, -2.0548, 0.67, 0.0482],
 "integra":[0.878, -2.1898, 0.083, 0.1693, 0.6, -2.2986, 0.48, 0.0763],
 "kenmeri":[0.83, -2.275, 0.072, 0.155, 0.6, -2.3052, 0.565, 0.035],
 "lanzador-2023":[0.799, -2.3956, 0.244, -0.6002, 0.76, -2.4115, 0.8, 0.0645],
 "m2":[0.938, -2.2587, 0.086, 0.3676, 0.73, -2.2568, 0.67, 0.0417],
 "m3":[0.92, -2.4157, 0.082, -0.1583, 0.67, -2.3978, 0.63, 0.0391],
 "m4":[0.97, -2.4305, 0.094, -0.1941, 0.71, -2.4503, 0.64, 0.0669],
 "m5":[0.96, -2.5215, 0.085, -0.0498, 0.68, -2.5761, 0.67, 0.104],
 "micra":[0.958, -1.8808, 0.102, 0.1094, 0.771, -1.8755, 0.58, 0.0408],
 "mustang":[0.9, -2.3319, 0.13, 0.2047, 0.61, -2.4619, 0.68, 0.0411],
 "nine11":[0.67, -2.145, 0.268, 1.24, 0.57, -2.1784, 0.66, 0.035],
 "nsx":[0, 0, 0, 0, 0.46, -2.2501, 0.51, 0.0614],
 "quattro":[0.805, -2.0821, 0.205, 0.0533, 0.56, -2.2114, 0.36, 0.035],
 "r34":[0.876, -2.2473, 0.078, 0.1584, 0.68, -2.3155, 0.725, 0.035],
 "raptor":[1.047, -3.0146, 0.245, -0.036, 0.49, -3.0696, 0.745, 0.035],
 "revuelto":[0.68, -2.317, 0.236, -0.4092, 0.56, -2.3736, 0.83, 0.046],
 "roma-2020":[0.729, -2.2719, 0.071, 0.565, 0.52, -2.2832, 0.79, 0.0401],
 "rx7":[0.73, -2.116, 0.089, -0.0018, 0.52, -2.2317, 0.67, 0.0889],
 "sc300":[0.8, -2.4256, 0.082, 0.1567, 0.49, -2.5144, 0.67, 0.1189],
 "sclass":[0.949, -2.699, 0.084, 0.21, 0.77, -2.6911, 0.735, 0.035],
 "sf90":[0, 0, 0, 0, 0, -2.2522, 0.76, 0],
 "sls":[0.743, -2.2818, 0.098, 0.4859, 0.55, -2.3593, 0.79, 0.035],
 "sprinter":[1.112, -2.4408, 0.124, -0.0162, 0.5, -2.4239, 0.58, 0.0353],
 "temerario":[0.745, -2.178, 0.232, -0.34, 0.48, -2.197, 0.75, 0.035],
 "trackhawk":[1.161, -2.3933, 0.189, 0.3387, 0.83, -2.3866, 0.66, 0.035],
 "tucson":[1.111, -2.1784, 0.139, 0.1082, 0.77, -2.1934, 0.65, 0.0651],
 "urus-2019":[1.143, -2.4293, 0.207, -0.3579, 0.9, -2.4448, 0.68, 0.0408],
 "urus-2025":[1.085, -2.4556, 0.212, -0.0026, 0.901, -2.5257, 0.74, 0.0468],
 "volvo":[0.813, -2.4103, 0.179, 0.2954, 0.63, -2.4481, 0.34, 0.035],
 "zproto":[0.83, -2.0942, 0.082, -0.023, 0.56, -2.1614, 0.78, 0.0815]
}
const utilityIDs=new Set('bronco gls navigator kona duster expedition rrvogue etron rrsport x5m rogue venue hilux xc90 fortuner sprinter trackhawk defender bus cyber raptor cx5 tucson urus-2019 urus-2025'.split(' '))
const vintageIDs=new Set('riviera ke80 cobra e36 cinque mx5 s13 eg6 ae86 rx7 sc300 bus defender nsx volvo kenmeri integra chaser r34 quattro gullwing f40 f1lm'.split(' '))
const streetIDs=new Set('ct5 model-s jetta ghost a45 a8 micra camaro mustang sclass m2 m3 m4 m5 zproto estoque-2008'.split(' '))
function bodyCategory(c){
 if(c.source)return 'Tuned'
 if(c.spec.ev)return 'Electric'
 if(utilityIDs.has(c.id))return 'Utility'
 if(vintageIDs.has(c.id))return 'Classics'
 return streetIDs.has(c.id)?'Street':'Sport'
}
function cabinOffset(c){
 const key=c.source||c.id
 return ({sprinter:.69,trackhawk:.42,bus:.59,raptor:.55,cyber:.45,defender:.57,cx5:.31,tucson:.33,
  micra:.16,volvo:.14,a8:.08,sclass:.09,kenmeri:.055,quattro:.048,gullwing:-.047,nsx:-.098,
  rx7:-.088,f430:-.052,f488:-.078,'570s-2016':-.072,bolide:-.135,db10:-.062,gtr:.016,
  "bronco":0.565,"chiron":-0.131,"gls":0.435,"navigator":0.533,"kona":0.203,"riviera":0.023,"duster":0.292,"grsupra":-0.078,"expedition":0.429,"gt3":-0.079,"taycan":0.026,"rrvogue":0.499,"i8":-0.065,"etron":0.251,"rrsport":0.418,"x5m":0.388,"rogue":0.371,"p1":-0.135,"c8":-0.135,"ct5":0.082,"venue":0.209,"hilux":0.519,"model-s":0.095,"jetta":0.102,"xc90":0.425,"ghost":0.189,"gtblack":-0.077,"ke80":-0.133,"fortuner":0.476,"lc500":-0.135,"cobra":-0.061,"stockcar":0.126,"e36":0.021,"one1":-0.135,"db11":-0.135,"a45":0.026,"shelby":0.038,"senna":-0.135,"demon":0.038,"cinque":-0.035,"mx5":-0.115,"s13":-0.01,"eg6":-0.067,"ae86":0.017}[key]
  ??(c.spec.cab===1?.427:c.base===2?-.05:seatDrop[c.base]))
}
for(const [id,name,base,paint,engine,mass,kw,limit,awd,fit] of catalogue){
 const ev=/^E/.test(engine),suv=utilityIDs.has(id),classic=vintageIDs.has(id)
 collection.push({id,name,base,paint,info:engine+(awd===1?'  ·  FWD':awd?'  ·  AWD':'  ·  RWD'),forged:true,
  spec:{...fit,mass,power:kw*1000,limit,ev,awd,cab:suv?1:0,mu:suv?.997:classic?1.026:awd===1?1.04:1.16,height:suv?.68:.46,front:awd===1?.618:suv?.533:classic?.506:models[base].front??.47,
   drive:Math.min(mass*(awd?13:10),Math.min(6000+kw*19,1820+kw*43)),drag:suv?.55:.37}})
}
for(const [source,id,base,suffix,paint,wing] of [
 ['m4','m4-club',11,'Club',12,[1.34,-2.19]],
 ['nine11','911-rs',0,'Circuit',4,[1.23,-1.91]],
 ['lanzador-2023','lanzador-r',7,'R',12,[1.48,-2.06]]
]){
 const c=collection.find(v=>v.id===source)
 collection.push({...c,source,id,base,wing,paint,name:c.name+' '+suffix,info:'SunDrive tuned · '+c.info,
  spec:{...c.spec,power:Math.round(c.spec.power*1.16),drive:c.spec.drive*1.12,mass:c.spec.mass-65,mu:1.28,limit:c.spec.limit+6}})
}
for(const car of collection){
 car.mounts=modelFittings[car.source||car.id]
 car.beam=car.mounts[6]
 car.group=bodyCategory(car)
}
const defaults='nine11 urus-2019 elva-2021 lanzador-2023 m5 m2 f430 lanzador-r f40 urus-2025 estoque-2008 m4 revuelto aventador huracan taycan'.split(' ').map(id=>collection.find(c=>c.id===id))
for(const [i,c] of defaults.entries())Object.assign(models[i],c.spec,{name:c.name})
let finishMode=0,secondaryPaint=-1,exteriorTrim=-1,ceramicPaint=-1,restyling=false
function coatSetup(){
 const roof=edition?.bounds?.roof||1.35
 const edge=secondaryPaint<0||!edition?100:roof*.674
 return [(secondaryPaint>>16&255)/255,(secondaryPaint>>8&255)/255,(secondaryPaint&255)/255,edge]
}
function setCoat(){
 E.setFinish(edition?finishMode:0)
 E.accent(...coatSetup())
}
const rgbLabel=c=>'#'+c.toString(16).padStart(6,'0')
function chooseFinish(i){
 finishMode=i;dirty=true
 for(const [j,b] of [...$('finish').children].entries())b.setAttribute('aria-pressed',String(i===j))
 $('colors').style.opacity=i===3?'.4':'1'
 $('shadeName').textContent=i===3?'Vanta black':([...$('colors').children].find(v=>v.rgb===paint)?.title||rgbLabel(paint).toUpperCase())
 $('rgbBody').value=rgbLabel(paint)
 rememberPaint()
}
function rememberPaint(){
 if(!edition||restyling)return
 try{localStorage.setItem('sundrive.style.'+edition.id,JSON.stringify([paint,finishMode,secondaryPaint,exteriorTrim,ceramicPaint,alloy,upholstery,glassShade]))}catch{}
}
function paintChoice(n){
 paint=n
 for(const b of $('colors').children)b.classList.toggle('active',b.rgb===n)
 chooseFinish(finishMode===3?2:finishMode)
}
function showExtras(){
 for(const [i,id] of ['duo','trim','clamps'].entries()){
  const value=[secondaryPaint,exteriorTrim,ceramicPaint][i]
  $(id+'Picker').value=rgbLabel(value<0?[0x151921,0x43464d,0xd33224][i]:value)
  $(id+'Flag').checked=value>=0
 }
}
function applyStyle(c){
 let saved
 try{saved=JSON.parse(localStorage.getItem('sundrive.style.'+c.id))}catch{}
 if(!Array.isArray(saved))saved=[]
 const v=(i,def,m=0xffffff)=>Number.isInteger(saved[i])&&saved[i]>=0&&saved[i]<=m?saved[i]:def
 restyling=true
 try{
  secondaryPaint=v(2,-1);exteriorTrim=v(3,-1);ceramicPaint=v(4,-1)
  selectAlloy(v(5,0,3));selectLeather(v(6,0,4));selectTint(v(7,1,2))
  showExtras()
  paintChoice(v(0,$('colors').children[c.paint]?.rgb??0xb5b8bc))
  chooseFinish(v(1,c.wing?4:0,8))
 }finally{restyling=false}
 rememberPaint()
}
let edition=null,editionCabin=false,editionRequest=0
async function decodeEdition(car){
 if(car.parts)return
 const key=car.source||car.id,src=collectionFiles[key]
 let bytes
 if(src)bytes=Uint8Array.from(atob(src),v=>v.charCodeAt(0))
 else{
  const response=await fetch('vehicles/'+key+'.bin')
  if(!response.ok)throw Error('Missing vehicle')
  bytes=await response.arrayBuffer()
 }
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const view=new DataView(raw),parts=[]
 let pos=0,total=0
 while(pos<raw.byteLength){
  const flags=view.getUint32(pos,true),color=view.getUint32(pos+4,true)
  const count=view.getUint16(pos+8,true),faces=view.getUint16(pos+10,true)
  pos+=12;total+=faces
  if(!count||!faces||total>80000)throw Error('Invalid mesh')
  const v=new Float32Array(count*6)
  for(let j=0;j<count;j++)for(let k=0;k<3;k++,pos+=2)v[j*6+k]=view.getInt16(pos,true)*.0001
  if(flags&4096)for(let j=0;j<count;j++)for(let k=3;k<6;k++)v[j*6+k]=view.getInt8(pos++)/127
  const indices=new Uint32Array(faces*3)
  for(let k=0;k<indices.length;k++,pos+=2){
   const index=view.getUint16(pos,true)
   if(index>=count)throw Error('Invalid index')
   indices[k]=6*index
  }
  // glTF is right-handed. Mirror the new imports once during decoding,
  // including normals and face winding, to match the game's +Z-forward frame.
  // This preserves the source lettering and the correct side of the cabin.
  if(plateTopIDs.has(key)){
   for(let j=0;j<v.length;j+=6){
    v[j]=-v[j]
    v[j+3]=-v[j+3]
   }
   for(let j=0;j<indices.length;j+=3){
    const other=indices[j+1]
    indices[j+1]=indices[j+2]
    indices[j+2]=other
   }
  }
  // The source rims use a single material across the lip, spokes and
  // barrel. Bake depth and face angle into the finish once per mesh.
  const rim=color===0xe3ddda
  const shade=rim?new Float32Array(faces):null
  if(rim)for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2]
   const x=Math.abs((v[a]+v[b]+v[c])/3),y=(v[a+1]+v[b+1]+v[c+1])/3-car.spec.radius,z=(v[a+2]+v[b+2]+v[c+2])/3
   const face=(car.source||car.id)==='m4'?(z>0?.931:.961):car.id==='f40'?(z>0?.946:.972):(z>0?1.043:1.063)
   const r=Math.hypot(y,Math.abs(z)-car.spec.wb/2)
   const ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vy=v[c+1]-v[a+1],vz=v[c+2]-v[a+2]
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
   const front=Math.abs(nx)/(Math.hypot(nx,ny,nz)||1)
   const gloss=.095+.68*front+.23*ny/(Math.hypot(nx,ny,nz)||1)
   shade[i/3]=r<.046?.12:x<face-(car.id==='f40'?(z>0?.074:.078):.069)?.115:gloss
  }
  parts.push({flags,color,v,indices,shade})
 }
 if(total<(key==='cyber'?3000:6000))throw Error('Empty vehicle')
 car.bounds=garageBounds(parts)
 car.parts=parts
 // Bound decoded mesh memory. Vehicle bytes remain available through the browser cache.
 for(const other of collection)if(other!==edition&&other!==car&&!other.pending){delete other.parts;delete other.bounds}
}
function buildEdition(car){
 // Keep the front sheet metal below the windscreen. A cab-over bus has
 // its original dashboard and bulkhead in that volume, but no visible hood.
 const bonnet=car.id==='bus'?-1:.98+cabinOffset(car)
 for(const {flags,color,v,indices,shade} of car.parts){
  let c=flags===20480&&exteriorTrim>=0?exteriorTrim:color===0xe3ddda?alloys[alloy]:color===0x413941?hides[upholstery]||car.trim:color
  for(let j=0;j<indices.length;j+=3){
   let a=indices[j],b=indices[j+1],d=indices[j+2]
   if(editionCabin&&(Math.min(v[a+2],v[b+2],v[d+2])<1.02||Math.max(v[a+1],v[b+1],v[d+1])>bonnet))continue
   const tint=shade?shadeColor(c,shade[j/3]):color===0x99161b&&v[a+2]>0?0xabb7c1:color===0x67131e&&v[a+2]>0?0x202838:c
   const mat=flags===20480&&exteriorTrim>=0?69632:flags

   E.tri(v[a],v[a+1],v[a+2],v[a+3],v[a+4],v[b],v[b+1],v[b+2],v[b+3],v[b+4],v[d],v[d+1],v[d+2],v[d+3],v[d+4],tint,mat,v[a+5],v[b+5],v[d+5])
  }
 }
 // The contiguous imported shell precedes suspension, calipers and spinning parts.
 car.shellEnd=E.size()
 editionDetails(car)
}
function syncEdition(){
 const status=$('editionStatus')
 for(const c of collection)c.button?.setAttribute('aria-pressed',String(c===edition))
 status.textContent=edition?edition.name+'   /   '+edition.info+'   /   '+Math.round(models[vehicle].power/745.7)+' hp   /   '+models[vehicle].mass+' kg':Dispatch.state.edition?'Loading '+models[vehicle].name+'…':'Select a model to load it.'
}
async function selectEdition(c,restore=false){
 const id=++editionRequest,s=Dispatch.state
 const inGarage=!$('pausePane').hidden
 if(!restore&&!s.free&&!s.owned.includes(c.base)){
  $('editionStatus').textContent='Unlock with '+defaults[c.base].name+' in Fleet, or choose Free Roam.'
  return
 }
 c.button.setAttribute('aria-busy','true')
 $('editionStatus').textContent='Loading '+c.name+'…'
 try{await (c.pending??=decodeEdition(c))}catch(err){
  if(id===editionRequest)$('editionStatus').textContent='Model unavailable. Reconnect and tap to retry.'
  return
 }finally{delete c.pending;c.button.removeAttribute('aria-busy')}
 if(id!==editionRequest||s!==Dispatch.state)return
 if(!restore&&inGarage&&$('pausePane').hidden){syncEdition();return}
 if(restore){
  if(s.car!==c.base||s.edition!==c.id)return
  edition=c
  applyStyle(c);loadVehicle(c.base);describeCar();dirty=true
 }else{
  if(!Dispatch.choose(c.base,false,c)){
   $('editionStatus').textContent='Finish the current trip or rental before switching.'
   return
  }
  if(race)closeRace()
  applyStyle(c);loadVehicle(c.base)
  selectAngle(4)
  selectView(0);orbit=.33
  Dispatch.persist()
 }
 for(const b of $('garage').children)b.classList.remove('active')
 syncEdition()
}

// Small marque tiles stay sharp in driver view and turn with the steering wheel.
const rearScripts=['McLaren','Lamborghini','Porsche','Volvo']
let scriptPlate
function makeCrests(){

 scriptPlate=texture(9,b=>{
  b.fillStyle='#12151c';b.fillRect(0,0,512,512)
  b.font='italic bold 14px Arial';b.textAlign='center'
  // The final row follows the dashboard labels.
  for(let i=0;i<4;i++){
   b.font=['italic bold 24px Arial','italic bold 24px serif','bold 18px Arial','bold 19px Arial'][i]
   b.fillStyle='#f0eff1'
   b.fillText(['McLaren','Lamborghini','P O R S C H E','V O L V O'][i],64+128*i,504,116)
  }
  b.font='italic bold 14px Arial'
  collection.forEach((c,i)=>{
   b.fillStyle='#e2e4e7'
   b.fillText(c.name.replace(/^(Aston Martin|Land Rover|[^ ]+) /,''),64+i%4*128,13+16*floor(i/4),118)
  })
 })
 brandSheet=texture(9,b=>{
  b.scale(5/6,5/6)
  brandTiles(b)
  // A separate pony badge for the Mustang's round trunk cap.
  b.save();b.translate(51+102*(ponyTile%6),51+102*floor(ponyTile/6))
  b.fillStyle='#090d14';b.strokeStyle='#919bab';b.lineWidth=4
  b.beginPath();b.arc(0,0,43,0,tau);b.fill();b.stroke()
  b.fillStyle='#e6e9ed';b.beginPath()
  for(const [x,y] of [[-34,-4],[-27,-14],[-22,-18],[-21,-13],[-13,-12],[-4,-6],[9,-8],[21,-6],[32,-10],[25,-2],[18,0],[19,7],[34,13],[29,16],[14,11],[8,6],[-4,7],[-15,14],[-26,12],[-31,17],[-33,13],[-28,8],[-19,9],[-16,2],[-20,-5],[-23,-7],[-30,0]])b.lineTo(x,y)
  b.fill();b.restore()
  for(const make of ['BMW','Ferrari','McLaren','Lamborghini','Porsche']){
   const i=marques.indexOf(make)
   b.save()
   b.translate(102*(i%6),102*floor(i/6));b.scale(102/256,102/256)
   b.save()
   b.fillStyle='#13141a';b.fillRect(0,0,256,256)
   const disk=(r,c)=>{b.fillStyle=c;b.beginPath();b.arc(128,128,r,0,tau);b.fill()}
   const lettering=(s,y,n,c)=>{b.fillStyle=c;b.font='bold '+n+'px Arial';b.textAlign='center';b.fillText(s,128,y,190)}
   if(make==='BMW'){
    disk(123,'#bec6cf');disk(116,'#101115');disk(82,'white')
    for(let a of [PI,0]){b.fillStyle='#198ee4';b.beginPath();b.moveTo(128,128);b.arc(128,128,80,a,a+PI/2);b.fill()}
    lettering('B M W',41,27,'white')
   }else if(make==='McLaren'){
    b.fillStyle='#fb5517';b.beginPath();b.moveTo(92,91);b.quadraticCurveTo(302,-32,207,115);b.quadraticCurveTo(246,36,92,91);b.fill()
    lettering('McLaren',159,48,'white')
   }else{
    b.translate(128,128)
    for(let i=0;i<2;i++){
     b.fillStyle=i===0?'#edbe61':make==='Ferrari'?'#ffdb19':make==='Porsche'?'#d8a543':'#151517'
     b.beginPath();b.moveTo(-110,-96);b.quadraticCurveTo(0,-130,110,-96);b.quadraticCurveTo(113,66,0,118);b.quadraticCurveTo(-113,66,-110,-96);b.fill()
     b.scale(.925,.925)
    }
    b.restore();b.save()
    if(make==='Lamborghini'){
     lettering('LAMBORGHINI',78,21,'#edbe61')
     b.fillStyle='#e6b45f';b.beginPath()
     for(let [x,y] of [[54,91],[86,115],[111,107],[163,112],[197,95],[179,123],[166,158],[176,179],[151,166],[141,139],[111,144],[98,176],[83,181],[96,139],[75,143]])b.lineTo(x,y)
     b.fill()
    }else{
     if(make==='Porsche'){
      for(let i=0;i<3;i++){b.fillStyle='#a51a17';b.fillRect(156,78+12*i,46,8);b.fillRect(62,133+12*i,41,8)}
      lettering('PORSCHE',67,26,'#211717')
     }else{
      for(let i=0;i<3;i++){b.fillStyle=['#238742','white','#e82827'][i];b.fillRect(48,44+6*i,160,6)}
      lettering('S   F',188,26,'#171619')
     }
     b.fillStyle='#19171c';b.beginPath()
     for(let [x,y] of [[99,98],[106,80],[123,77],[130,68],[146,92],[144,112],[160,136],[177,104],[170,141],[151,148],[162,169],[149,169],[129,144],[134,169],[120,169],[118,140],[125,124],[103,110],[92,129],[89,106],[103,101],[121,109],[118,90]])b.lineTo(x,y)
     b.fill()
    }
   }
   b.restore();b.restore()
  }
 })
}
const additionalMakes=['Audi','Mercedes-Benz','Nissan','Tesla','Honda','Ford','Jeep','Mazda','Lexus','Chevrolet','Volkswagen','Toyota','Land Rover','Aston Martin','Koenigsegg','Bugatti','Volvo','Jaguar','Hyundai','Lincoln','Buick','Dacia','Cadillac','Rolls-Royce','Dodge','Shelby','Fiat']
const marques=[...additionalMakes,'BMW','Ferrari','McLaren','Lamborghini','Porsche']
const ponyTile=marques.length
let brandSheet
function brandTiles(b){
 b.fillStyle='#121318';b.fillRect(0,0,615,615)
 additionalMakes.forEach((make,i)=>{
  b.save();b.translate(51+102*(i%6),51+102*floor(i/6))
  let silver='#e8ecf1',ink='#13161b'
  b.strokeStyle=silver;b.fillStyle=silver;b.lineWidth=4;b.lineJoin='round'
  function oval(x,y,w,h,c=null,stroke=true){
   b.beginPath();b.ellipse(x,y,w,h,0,0,tau)
   if(c){b.fillStyle=c;b.fill()}if(stroke)b.stroke()
  }
  function path(points,fill=null){
   b.beginPath()
   for(const [x,y] of points)b.lineTo(x,y)
   if(fill){b.fillStyle=fill;b.fill()}else b.stroke()
  }
  function text(s,n,dy=0,c=silver,italic=false){
   b.fillStyle=c;b.textAlign='center';b.font=(italic?'italic ':'')+'bold '+n+'px Arial';b.fillText(s,0,dy+n*.34,80)
  }
  switch(make){
   case 'Audi':
    for(let x=-27;x<=27;x+=18)oval(x,0,15,15)
    break
   case 'Mercedes-Benz':
    oval(0,0,40)
    for(let j=0;j<3;j++){path([[-5,1],[0,-40],[5,1],[0,6]],silver);path([[0,-38],[5,1],[0,5]],'#9099a3');b.rotate(tau/3)}
    break
   case 'Volvo':
    oval(0,0,32);path([[20,-20],[36,-36],[36,-17],[36,-36],[17,-36]]);text('VOLVO',15)
    break
   case 'Nissan':
    oval(0,0,31);b.fillStyle=ink;b.fillRect(-42,-12,84,24);text('NISSAN',19)
    break
   case 'Hyundai':b.transform(1,0,-.29,1,0,0);oval(0,0,37,23);text('H',44);break
   case 'Honda':
    path([[-35,-27],[0,-30],[35,-27],[30,27],[0,29],[-30,27],[-35,-27]])
    path([[-21,-23],[-16,-23],[-10,-5],[10,-5],[16,-23],[21,-23],[16,24],[11,24],[9,5],[-9,5],[-11,24],[-16,24]],silver)
    break
   case 'Volkswagen':
    oval(0,0,40);path([[-16,-36],[0,-3],[16,-36]]);path([[-36,-14],[-16,31],[0,4],[16,31],[36,-14]]);break
   case 'Ford':oval(0,0,42,21,'#113777');text('Ford',26,0,silver,true);break
   case 'Land Rover':oval(0,0,41,26,'#19503a');text('LAND',16,-7,silver,true);text('ROVER',15,8,silver,true);break
   case 'Toyota':oval(0,0,40,26);oval(0,-1,11,24);oval(0,-13,32,12);break
   case 'Lexus':oval(0,0,40,26);path([[9,-25],[-18,12],[-14,15],[34,15]]);break
   case 'Mazda':oval(0,0,40,29);path([[-38,-11],[-15,-2],[0,10],[15,-2],[38,-11],[18,4],[0,21],[-18,4]],silver);break
   case 'Chevrolet':{
    let p=[[-42,10],[-34,-10],[-12,-10],[-12,-20],[12,-20],[12,-10],[42,-10],[34,10],[12,10],[12,20],[-12,20],[-12,10],[-42,10]]
    path(p,'#d39930');path(p);break
   }
   case 'Tesla':
    path([[-35,-23],[-8,-29],[0,-20],[8,-29],[35,-23],[26,-12],[22,-18],[9,-20],[0,40],[-9,-20],[-22,-18],[-26,-12]],silver)
    path([[-38,-29],[-15,-35],[15,-35],[38,-29]]);break
   case 'Koenigsegg':
    path([[-29,-29],[0,-38],[29,-29],[24,15],[0,38],[-24,15],[-29,-29]],'#ebb943');b.lineWidth=2
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){const u=i*9,v=j*14-19;path([[u,v],[u+5,v+7],[u,v+14],[u-5,v+7]],'#b72e1e')}
    break
   case 'Aston Martin':
    path([[-42,-13],[42,-13],[36,5],[0,18],[-36,5],[-42,-13]],silver)
    b.fillStyle='#104137';b.fillRect(-32,-10,64,15);text('ASTON MARTIN',8,-2);break
   case 'Bugatti':oval(0,0,42,22,'#b92127');text('BUGATTI',16);break
   case 'Jaguar':text('J A G U A R',16);break
   case 'Lincoln':
    oval(0,0,22,37);path([[0,-46],[4,-3],[42,0],[4,3],[0,46],[-4,3],[-42,0],[-4,-3]],silver)
    break
   case 'Rolls-Royce':
    b.strokeRect(-27,-40,54,80);text('ROLLS',12,-32);text('ROYCE',12,32)
    b.font='bold 49px serif';b.fillText('R',-4,12);b.fillText('R',4,20)
    break
   case 'Cadillac':case 'Buick':
    oval(0,0,39)
    for(let i=0;i<3;i++){
     let x=i*17-17,y=make==='Buick'?i*-8+8:0
     path([[x-8,y-17],[x+8,y-17],[x+8,y+7],[x,y+17],[x-8,y+7],[x-8,y-17]],['#ba2931',silver,'#2473a3'][i])
     b.lineWidth=1.5;path([[x-8,y-17],[x+8,y-17],[x+8,y+7],[x,y+17],[x-8,y+7],[x-8,y-17]])
    }
    break
   case 'Dacia':
    path([[-40,-24],[40,-24],[34,14],[0,34],[-34,14],[-40,-24]]);text('DACIA',19,-6);break
   case 'Dodge':text('DODGE',19,0,silver,true);text('//',23,17,'#f42837',true);break
   case 'Shelby':oval(0,0,40);text('SHELBY',17,-13);text('427',32,10);break
   case 'Fiat':oval(0,0,38,38,'#a5182a');text('FIAT',29);break
   default:text(make,35)
  }
  b.restore()
 })
}
// A flush circular decal follows the sampled slope. The same UV region can
// be used on the steering boss or, with a different basis, a wheel cap.
function crestFace(make,center,w,slope,material,axis=0,body=false){
 const i=body&&edition.id==='mustang'?ponyTile:marques.indexOf(make),tex=brandSheet
 const u=(51+102*(i%6))/614.4,v=(51+102*floor(i/6))/614.4,r=49/614.4
 const wide=body&&i!==ponyTile&&['Audi','Ford','Jeep','Jaguar','Chevrolet','Aston Martin','Hyundai'].includes(make)
 const height=wide?.48:1
 const point=a=>{
  const X=cos(a),Y=sin(a),h=Y*w*.5*height
  return [[center[0]+(axis?0:X*w*.5),center[1]+h,center[2]+h*slope+(axis?axis*X*w*.5:0)],u+X*r,v-Y*r*height]
 }
 let count=axis?16:32,prev=point(0)
 for(let j=1;j<=count;j++){
  let cur=point(j*tau/count)
  tri(center,prev[0],cur[0],W,material|tex,u,v,prev[1],prev[2],cur[1],cur[2])
  if(body){
   const mount=q=>[q[0],q[1],q[2]+.028]
   quad(prev[0],cur[0],mount(cur[0]),mount(prev[0]),0x383d45,plastic)
  }
  prev=cur
 }
}
// Anchor a shallow metal-backed trim strip to the slope of the tailgate.
function trunkScript(index,y,z,w,slope){
 const high=.112*w
 const p=(a,b,d=0)=>[a*w*.5,y+b*high,z+b*high*slope+d]
 const a=p(-1,1),b=p(1,1),c=p(1,-1),d=p(-1,-1)
 let u=index*.25+.002,v=.94,r=u+.246
 tri(a,b,c,W,scriptPlate|plastic,u,v,r,v,r,.998)
 tri(a,c,d,W,scriptPlate|plastic,u,v,r,.998,u,.998)
 for(const side of [-1,1]){
  quad(p(side,-1),p(side,1),p(side,1,.03),p(side,-1,.03),0x18191f,plastic)
  quad(p(-1,side),p(1,side),p(1,side,.03),p(-1,side,.03),0x24252a,plastic)
 }
}
function aeroBlade(y,z){
 const span=.886
 function p(t,edge,base){
  return [t*span,y+.046*t*t+.016*edge-.028*base,z+.11*edge+.072*t*t]
 }
 for(let j=-16;j<16;j++){
  const a=j/16,b=(j+1)/16
  for(const e of [-1,1])quad(p(a,e,0),p(b,e,0),p(b,e,1),p(a,e,1),0x171920,plastic|weave)
  for(const f of [0,1])quad(p(a,-1,f),p(b,-1,f),p(b,1,f),p(a,1,f),f?0x15161b:0x30333c,plastic|weave)
 }
 for(const s of [-1,1]){
  box(s*span,y-.013,z+.07,.014,.118,.247,black,plastic|weave)
  rod([s*.46,y-.38,z+.15],[s*.46,y,z],.027,.021,black,8,plastic)
 }
}
// Hand-selected centers on the source hood. The supporting lip follows
// the local panel normal instead of leaving a floating disk out front.
const hoodMounts={
 m2:[.695,2.1625,.09,-1.478],m3:[.696,2.2152,.085,-1.504],
 m4:[.701,2.2225,.093,-1.401],m5:[.772,2.2263,.095,-1.574],
 i8:[.715,2.1436,.09,-3.05],x5m:[.94,2.3038,.095,-1.142],
 e36:[.67,1.9478,.076,-1.472],a45:[.589,2.2214,.17,-.172],
 gtblack:[.455,2.2229,.192,.06],navigator:[.891,2.4864,.103,.298],
 gls:[.902,2.436,.274,-.22]
}
function bonnetCrest(car){
 const data=hoodMounts[car.source||car.id]
 if(!data)return
 const [y,z,w,slope]=data,i=marques.indexOf(car.make),k=1/Math.hypot(slope,1)
 const u=(51+102*(i%6))/614.4,v=(51+102*floor(i/6))/614.4,r=49/614.4
 function point(t,depth=0){
  const X=cos(t),Y=sin(t),h=Y*k*w*.5
  return [[-X*w*.5,y+h+slope*k*depth,z+slope*h-k*depth],u+X*r,v-Y*r]
 }
 const depth=car.id==='gls'?.09:car.id==='navigator'?.062:.027
 for(let j=0;j<32;j++){
  const a=j*tau/32,b=(j+1)*tau/32,L=point(a),R=point(b)
  tri([0,y,z],L[0],R[0],W,plastic|brandSheet,u,v,L[1],L[2],R[1],R[2])
  quad(L[0],R[0],point(b,depth)[0],point(a,depth)[0],0x393e48,plastic)
 }
}
// Fill empty source shells. Seat pitch, shoulder height and track width are
// derived from the body so the glass retains both depth and opacity cues.
const seatShells=new Set('rogue venue model-s s13 ae86 eg6 demon e36 one1 ke80 rrvogue rrsport x5m'.split(' '))
function touringSeats(car){
 const h=1.387+cabinOffset(car),half=car.spec.width,sep=half*.414
 const hide=hides[upholstery]||car.trim,edge=shadeColor(hide,.6),M=plastic|hideGrain
 const y=h-.528,t=car.spec.cab?-.19:-.276
 box(0,y-.37,-.073,half*1.42,.11,1.9,0x10141c,plastic)
 box(0,y-.01,.49,half*1.38,.108,.346,0x1a1c22,plastic)
 for(let s of [-1,1]){
  const x=s*sep
  oval(x,y-.013,t,.187,.269,.074,hide,14,8,M)
  oval(x,y+.238,t-.045,.129,.12,.072,hide,14,8,M)
  for(let d of [-1,1]){
   oval(x+d*.155,y-.018,t+.033,.056,.242,.087,edge,12,7,M)
   rod([x+d*.055,y+.126,t-.025],[x+d*.055,y+.217,t-.045],.008,.008,0x9da8b0,8,plastic)
  }
  for(let j=-2;j<=2;j++)rod([x+j*.032,y-.13,t-.061],[x+j*.032,y+.094,t-.071],.002,.002,edge,5,M)
  if(car.id!=='one1'){
   oval(x,y-.07,-.826,.247,.246,.123,edge,10,6,M)
   oval(x,y+.136,-.85,.119,.093,.085,hide,12,8,M)
  }
 }
}


// Imported cars record the top of the plate bracket. The renderer uses its center.
const plateTopIDs=new Set('bronco chiron gls navigator kona riviera duster grsupra expedition gt3 taycan rrvogue i8 etron rrsport x5m rogue p1 c8 ct5 venue hilux model-s jetta xc90 ghost gtblack ke80 fortuner lc500 cobra stockcar e36 one1 db11 a45 shelby senna demon cinque mx5 s13 eg6 ae86'.split(' '))
function editionDetails(car){
 if(!editionCabin){
  bonnetCrest(car)
  if(seatShells.has(car.id))touringSeats(car)
 }
 const [by,bz,bw,slope,plateY,pz,,recess]=car.mounts
 const py=plateY&&plateTopIDs.has(car.source||car.id)?plateY-.081:plateY
 if(!editionCabin&&by){
  const script=rearScripts.indexOf(car.make)
  if(script>=0)trunkScript(script,by,bz-.0007,bw,slope)
  else crestFace(car.make,[0,by,bz-.0007],bw,slope,plastic,0,true)
 }
 if(!editionCabin&&py){
  box(0,py-.081,pz+recess/2,.397,.162,recess,0x10131a,plastic)
  box(0,py-.075,pz,.383,.15,.002,0x9b9da1,plastic)
  front(0,py-.072,pz-.002,.377,.144,W,plate|plastic)
  for(let s of [-1,1])oval(.145*s,py+.059,pz-.004,.005,.005,.002,0xa1a5ac,6,4,plastic)
 }
 const {wb,hub,radius}=car.spec
 if(!editionCabin&&car.forged)for(let s of [-1,1])for(let d of [-1,1])wheel(s*(hub+.13),d*wb/2,s,radius)
 if(!editionCabin&&car.id==='cyber'){
  // Dark bed liner with longitudinal ribs, a brushed lower sill and lamps.
  box(0,.787,-1.952,1.485,.022,1.56,0x212429,plastic)
  for(let j=-11;j<=11;j++)box(j*.063,.81,-1.952,.036,.015,1.55,0x343841,plastic)
  for(let s of [-1,1]){
   box(.968*s,.331,0,.14,.066,2.8,0x212328,plastic)
   box(.751*s,.87,-2.796,.143,.019,.022,0x80121c,plastic)
  }
 }
 if(!editionCabin&&['raptor','defender'].includes(car.id))for(const s of [-1,1]){
  const u=s*(hub+.107)
  box(u,.277,0,.165,.044,wb-.9,0x27282e,plastic)
  for(let j=-11;j<=11;j++)box(u,.323,(wb-.98)*j/22,.13,.006,.016,0x3e4149,plastic)
 }
 if(!editionCabin&&car.wing){
  if(car.id!=='m4-club')aeroBlade(...car.wing)
  for(let s of [-1,1]){
   box(s*(hub+.124),.147,0,.071,.045,wb-.69,0x18191d,plastic|weave)
   if(car.id==='m4-club'){
    for(let j=0;j<3;j++){
     const u=s*(.52+j*.085)
     quad([u,.114,-2.44],[u,.227,-2.44],[u,.21,-2.04],[u,.128,-2.19],black,plastic|weave)
    }
    for(let j=0;j<10;j++){
     const p=(t,z)=>[s*t*.91,.118+.018*t*t,2.488-.23*t*t+z]
     let a=j/10,b=a+.1
     quad(p(a,0),p(b,0),p(b,-.155),p(a,-.155),0x242731,plastic|weave)
    }
   }
  }
 }
 if(editionCabin){
  const lift=cabinOffset(car),start=E.size()
  if(!['elva-2021','f488','sls','i8','cobra','mx5'].includes(car.id)){
   // Header and seals meet the visor and mirror mount.
   box(0,1.387,.115,1.472,.065,.096,0x1a1c22,plastic|hideGrain)
   for(let s of [-1,1]){
    rod([s*.77,.873,.737],[s*.642,1.44,-.132],.039,.028,0x17181e,12,plastic)
    rod([s*.738,.899,.741],[s*.613,1.454,-.133],.012,.009,0x393a42,9,plastic)
   }
  }
  cockpit(-.39,0xc88c64,car.spec.ev);rearview()
  E.pose(start,0,lift,0,0,1)
 }
}

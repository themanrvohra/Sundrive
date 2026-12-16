// Run with node tests/pilot.js after build.sh. FULL_PILOT=1 adds every
// landmark and moving-traffic scenarios, using the actual 120 Hz solver.
const fs=require('node:fs'),setup=fs.readFileSync('tests/mobile.js','utf8').split('const stick=')[0]
new Function('require','process',setup+';return ('+check.toString()+')()')(require,process).catch(e=>{console.error(e.stack.slice(0,950));process.exitCode=1})
async function check(){
 global.fetch=async url=>new Response(fs.readFileSync('dist/'+url))
 await eval(code.replace('Dispatch.init()',`const vehiclesAtSpawn=movers.map(b=>({...b}))
 globalThis.driver={
  landmarks,Transit,
  setup(X,Z,mode=1,trafficMode='',wet=false){
   const aurelia=X>Transit.U
   Dispatch.state.island=+aurelia
   traffic=!!trafficMode;walkers=trafficMode==='moving';movers=walkers?vehiclesAtSpawn.map(b=>({...b})):[]
   if(aurelia)reset(Transit.U+2563.22,Transit.Z+31)
   else reset(2.57,31)
   clock=10.2;physicsMode=mode;rain=wet;surfaceFilm=+wet
   if(trafficMode==='queue')movers=[{x:2.57,z:57,v:0,a:0,ox:0,oz:0,oa:0}]
   destination=snap(X,Z);navigation(true);roadPilot.start();navigation(true)
   return destination?.slice()
  },
  roll(){
   for(let i=0;i<12;i++){
    clock+=1/120
    if(walkers&&i%4===0)animateTraffic(4/120)
    step(1/120)
   }
   navigation()
  },
  read(){return [clock,x,z,yaw,speed,damage,roadPilot.active,$('pilotState').textContent,$('flash').textContent]},
  interrupt(key){if(key)keys.s=true;else pad.axis=.5;step(1/120);keys.s=false;pad.axis=0},
  clear(){clearNav()},
  get active(){return roadPilot.active}
 };Dispatch.init()`))
 assert(lastTick,$('load').textContent);lastTick(t+=100)
 $('dispatch').querySelector('button').click()
 const d=global.driver
 const keyY=()=>listeners.get('keydown').forEach(fn=>fn({key:'y',code:'KeyY',target:document.body,preventDefault(){}}))
 // Enter from the map, stop via the HUD, then restart from the keyboard.
 $('atlas').getBoundingClientRect=()=>({left:288,top:10,width:535,height:364})
 d.clear();keyY()
 assert(!$('gpsPane').hidden)
 $('autoDrive').click()
 assert(!d.active&&$('mapHelp').textContent.includes('destination'))
 $('landmark').value=String(d.landmarks.findIndex(([name])=>name==='Oakwood'))
 $('landmark').onchange();$('autoDrive').click()
 assert(d.active&&$('gpsPane').hidden&&!$('pilotState').hidden)
 $('pilotState').click()
 assert(!d.active&&$('pilotState').hidden)
 keyY();assert(d.active);keyY();assert(!d.active)
 function drive(name,X,Z,mode,trafficMode,wet,seconds=145){
  const dest=d.setup(X,Z,mode,trafficMode,wet)
  assert(d.active,name+' did not engage')
  assert.notEqual($('direction').textContent,'Turn around')
  let atSignal=false
  for(let i=0;i<seconds*10&&d.active;i++){
   d.roll()
   const [time,x,z,a,v]=d.read()
   if(v<.15&&z>64&&z<70&&time<24)atSignal=true
   if(process.env.VERBOSE&&i%20===0)console.log(i,...d.read().slice(1,8).map(a=>+a.toFixed?.(2)||a))
  }
  const [time,x,z,a,v,h,on,state,message]=d.read(),diff=Math.hypot(x-dest[0],z-dest[1])
  console.log(name,'time',time.toFixed(1),'distance to pin',diff.toFixed(2),message)
  assert(!on&&!h&&Math.abs(v)<.2&&diff<5&&message.includes('Destination reached'),name+' '+d.read().join(', '))
  assert($('pilotState').hidden&&$('directions').hidden)
  if(X===0&&Z===325&&!trafficMode)assert(atSignal,'missed red signal')
 }
 for(const route of [[0,325],[165,84],[-165,84],[0,815],[0,-110],[165,84,2],[0,325,0],[165,84,1,'',true]])drive(route.join(' '),...route)
 d.setup(0,325,1,'queue')
 for(let i=0;i<100;i++)d.roll()
 assert(d.read()[2]<52&&d.read()[4]<.3&&d.active)
 d.interrupt(1);assert(!d.active)
 d.setup(168,84);d.interrupt(0);assert(!d.active)
 d.setup(0,325);d.clear();assert(!d.active)
 d.setup(0,325);$('pause').click();assert(!d.active);$('resume').click()
 d.setup(0,325);notify('blur');assert(!d.active)
 d.setup(0,325);$('phoneOpen').click();assert(!d.active)
 for(const fn of listeners.get('keydown'))fn({key:'Escape',code:'Escape',target:document.body,preventDefault(){}})
 console.log('Map, keyboard, queue, brake, steering, route clearing and pause passed')
 if(process.env.FULL_PILOT){
  const {U,Z}=d.Transit
  drive('Aurelia • straight',U+2560,Z+480)
  drive('Aurelia • turn',U+2880,Z+160)
  for(const [name,X,Z] of d.landmarks)drive(name,X,Z,1,'',false,950)
  for(const [name,X,Z] of [['Downtown',0,84],['Right',165,84],['Left',-165,84],['Behind',0,-110],['Bridge',0,325],['Oakwood',0,768],['Marina',420,482]]){
   drive('Traffic · '+name,X,Z,1,'moving',false,210)
  }
 }
}

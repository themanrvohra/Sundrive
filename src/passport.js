// Scenic Passport. Save slots are permanent and independent of visit order.
// Stops use the same drivable points as the island GPS and Explore directory.
const Passport=(()=>{
 const books=[
  ['Harbor mornings',180,'Downtown','Marina','Crown Estates'],
  ['South coast',255,'Ferry Pier','Lumen City','Boardwalk'],
  ['Race weekend',315,'Meridian Links','PIR • Pit Lane','West Ridge'],
  ['Northern lights',420,'Heron Falls','Summit','Cape Aurora'],
  ['City of lights',260,'Wavecrest Hall','North Quay Wheel','Meridian Spire'],
  ['Red Bluff',350,'Orchid Gardens','Aurelia Paddock','Red Bluff Rally'],
  ['Kingfisher trail',425,'Red Cedar Grove','Veil Falls','Lake Kingfisher'],
  ['Above the clouds',550,'Starwatch Observatory','Silver Cascade','Glacier Lake']
 ]
 const islands=['Pacifica','Aurelia'],radius=20,total=24
 const localMask=i=>4095<<(12*i),bookMask=k=>7<<(3*k)
 const done=(s,p)=>!!(s.passport&p.bit)
 const distance=p=>Math.hypot(x-p.x,z-p.z)
 const cash=v=>'$'+v.toLocaleString('en-US')
 const bonus=(s,k)=>books[k][1]*(s.fast?12:1)
 const points=s=>10*(s.fast?5:1)
 const walk=()=>Math.hypot(speed,lat)<(km?8/3.6:5*.44704)
 const range=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
 const pace=()=>km?'8 km/h':'5 mph'
 let stops=null,route=null,visitor=null,near=null,hold=0
 function catalog(){
  if(stops)return stops
  const list=[]
  for(const [k,book] of books.entries())for(const name of book.slice(2)){
   const i=+(k>=4)
   let p
   if(i)p=Aurelia.poi.find(item=>item.name===name)
   else{
    const [,x,z]=landmarks.find(item=>item[0]===name)
    p={x,z}
   }
   list.push({name,i,k,x:p.x,z:p.z,bit:1<<list.length})
  }
  return stops=list
 }
 // One shortest-path pass prices every local pin in road metres, even on
 // winding mountain switchbacks. Leave the player's live route untouched.
 function lengths(pins){
  if(endless)return new Map()
  const src=snap(x,z),targets=pins.map(p=>snap(p.x,p.z))
  const wanted=new Set(targets.flatMap(p=>p.ends))
  const frontier=new Set(src.ends),best=new Map()
  for(const p of src.ends)best.set(p,metric(p,src))
  while(wanted.size&&frontier.size){
   let curr,d=Infinity
   for(const p of frontier)if(best.get(p)<d){curr=p;d=best.get(p)}
   frontier.delete(curr);wanted.delete(curr)
   for(const p of curr.next){
    const cost=d+metric(curr,p)
    if(cost<(best.get(p)??Infinity)){best.set(p,cost);frontier.add(p)}
   }
  }
  return new Map(targets.map((to,j)=>{
   const dist=to.ends.every(a=>src.ends.includes(a))?metric(src,to):
    Math.min(...to.ends.map(a=>(best.get(a)??Infinity)+metric(a,to)))
   return [pins[j],Number.isFinite(dist)?range(dist):'']
  }))
 }
 function count(s,mask=-1){
  let bits=s.passport&mask,n=0
  while(bits){bits&=bits-1;n++}
  return n
 }
 function validate(s){
  if(s.passport===undefined)return
  if(!Number.isSafeInteger(s.passport)||s.passport<0||s.passport>=(1<<total)||
   !s.unlocked&&(s.passport&localMask(1)))throw Error('Invalid passport stamps')
 }
 // Never replace another GPS destination or a work order. A route is
 // transient, while the stamps and all earned rewards belong to the save.
 function current(s){
  return route?.owner===s&&route.pins[0]?.i===s.island&&!s.job?route:null
 }
 function ownsGPS(t){
  const p=t.pins[0]
  return destination&&Math.hypot(p.x-destination[0],p.z-destination[1])<3
 }
 function stop(t){
  if(ownsGPS(t))clearNav()
  route=null
 }
 function blocked(s){
  return s.free?'Start a Career to collect stamps.':s.job?'Complete your current job before starting a road trip.':
   race?'Finish your race before starting a road trip.':endless?'Return to the island to use the passport.':''
 }
 function start(s,k,first,navigate,close){
  if(blocked(s)||+(k>=4)!==s.island)return
  const places=catalog().slice(3*k,3*k+3)
  let pins=places.slice(first).concat(places.slice(0,first))
  const replay=pins.every(p=>done(s,p))
  if(!replay)pins=pins.filter(p=>!done(s,p))
  route={owner:s,pins,k,replay}
  navigate(pins[0]);close()
 }
 function collect(s,p){
  if(done(s,p))return p.name+' · Revisited'
  s.passport=(s.passport|0)|p.bit
  const n=count(s,localMask(p.i)),complete=count(s,bookMask(p.k))===3
  let amount=complete?bonus(s,p.k):0,prize=''
  const xp=points(s)
  if(n===6||n===12){
   const garage=n===6,list=garage?s.garages:s.hangars
   if(list.includes(p.i))amount+=garage?1200:5000
   else{list.push(p.i);prize=garage?'Garage unlocked':'Hangar unlocked'}
  }
  // Keep passenger ratings, shifts and job counts separate from tourism.
  s.cash=+(s.cash+amount).toFixed(2);s.earn+=amount;s.xp+=xp
  s.history.unshift({title:'Passport · '+(complete?books[p.k][0]:p.name),amount,points:xp,stars:5,at:Date.now()})
  s.history.length=Math.min(100,s.history.length)
  return [complete?books[p.k][0]:p.name,amount?cash(amount):'+'+xp+' XP',prize||n+'/12'].join(' · ')
 }
 function tick(s,dt,navigate){
  if(s.free||!(dt>0))return
  if(visitor!==s){visitor=s;near=null;hold=0}
  let t=current(s)
  if(route&&(!t||!ownsGPS(t)&&(destination||distance(t.pins[0])>radius+4)))route=t=null
  const target=t?.pins[0]
  let candidate=null
  for(const p of catalog()){
   if(p.i!==s.island||done(s,p)&&p!==target)continue
   const dx=x-p.x,dz=z-p.z
   if(dx*dx+dz*dz<=radius*radius){candidate=p;break}
  }
  if(near!==candidate){near=candidate;hold=0}
  if(!near||!walk()){hold=0;return}
  hold+=Math.min(.1,dt)
  if(hold+1e-6<1)return
  const p=near
  near=null;hold=0
  const message=collect(s,p)
  if(t){
   if(!t.replay)t.pins=t.pins.filter(item=>item===target||!done(s,item))
   if(p===target){
    if(ownsGPS(t))clearNav()
    t.pins.shift()
    if(t.pins.length&&navigate)navigate(t.pins[0])
    else route=null
   }
  }
  return message
 }
 function guide(s){
  if(s.free||s.job)return ''
  const p=visitor===s&&near?.i===s.island&&near
  if(p&&distance(p)<=radius)return p.name+' · '+(walk()?'Stamping…':'Slow below '+pace())
  const t=current(s)
  if(!t)return ''
  const goal=t.pins[0]
  return goal.name+' · '+range(ownsGPS(t)?Math.max(routeLength,distance(goal)):distance(goal))+' · '+t.pins.length+' left'
 }
 function map(s,b,scale,full){
  const t=current(s)
  if(!t||s.free)return
  for(const [j,p] of t.pins.entries()){
   if(!full&&distance(p)>270)continue
   b.save();b.translate(p.x,p.z);b.scale(1/scale,-1/scale)
   b.lineWidth=2;b.strokeStyle='#122836';b.fillStyle=j?'#f9ca81':'#71edcc'
   b.beginPath();b.arc(0,0,10,0,2*Math.PI);b.fill();b.stroke()
   b.font='bold 12px Arial';b.fillStyle='#0b2630';b.textAlign='center';b.fillText(j+1,0,4)
   b.restore()
  }
 }
 // Draw the postcard and individual ink stamps at device resolution.
 function postcard(i){
  return `<svg class="pp-view" viewBox="0 0 330 108" preserveAspectRatio="none" aria-hidden="true">
  <defs>
   <linearGradient id="pp-sky" x2="0" y2="1"><stop stop-color="#397687"/><stop offset=".65" stop-color="${i?'#ffa487':'#ffb867'}"/><stop offset="1" stop-color="#de7066"/></linearGradient>
   <linearGradient id="pp-ink"><stop stop-color="#082636" stop-opacity=".91"/><stop offset=".78" stop-color="#082636" stop-opacity="0"/></linearGradient>
  </defs>
  <path fill="url(#pp-sky)" d="M0 0H330V108H0Z"/>
  <circle fill="#fff3ae" cx="253" cy="43" r="25"/>
  <path fill="#ffffff59" d="M195 36h41l-15-2h-19zm62 11h54l-27-3h-12zm-42-27h24l-11-2z"/>
  <path fill="#7b6c78" d="M0 60L130 22l41 23 21-14 41 28 13-7 13 4 20-15 12 7 39-23V85H0Z"/>
  <path fill="#36566b" d="M0 53L111 41l31 17 24-12 34 19 19-4 21 7 36-7 19-12 35-12V88H0Z"/>
  <path fill="#428489" d="M0 68h330v40H0z"/>
  <path fill="#ffc386" d="M240 69h33l-24 2zm-5 5h26l-8 2zm18 6h19l-21 2zm-17 6h20l-4 2z"/>
  ${i?`<path fill="#173e4c" d="M0 108V46l125-20 40 29 28-16 19 19 21 9-42 16-40 25zM224 108l56-31 50-26v57Z"/>
   <g fill="#0c3039">${[177,192,216,272,298,314,322].map((a,j)=>`<path transform="translate(${a} ${j%2?36:22})" d="M0 0l-6 17h3l-6 13h4l-8 16h11v26h4V46h11L5 30h4L3 17h3Z"/>`).join('')}</g>`:
   `<path fill="#204358" d="M0 80V29h123v18h9V36h11v16h8V22h15v32h8V39h9v27h6V48h14v17h18v10Z"/>
   <path fill="#15313d" d="M0 108V78l157-8 60 22L330 73v35Z"/>
   <path fill="none" stroke="#15313d" stroke-width="2" d="M188 79l143-12M233 90V48m62 33V32M202 70q22-2 31-21 22 49 62-16 16 24 39 21M228 59h10m52-17h10"/>
   <path fill="none" stroke="#15313d" d="M244 63v11m13-8v7m13-12v11m13-23v22m24-25v23m11-17v16"/>`}
  <path fill="url(#pp-ink)" d="M0 0H330V108H0Z"/>
  </svg>`
 }
 const strokes=[
  'M5 20H27M8 17V10h5v7m0 0V6h6v11m0 0v-5h5v5M6 24q4-2 8 0t8 0h4',
  'M5 20h22M8 17a8 8 0 0 1 16 0M12 24h8M16 5v2M6 8l2 2m18-2-2 2',
  'M8 26V7q5-3 9 0t8 0v11q-4 3-8 0t-9 0m0-6q5-3 9 0t8 0M14 6v10m6-8v11',
  'M4 23l9-15 5 8 4-6 6 13ZM10 14l3 1 2-2m4-6h4',
  'M7 13a9 9 0 1 1 18 0 9 9 0 1 1-18 0Zm4 13 5-13 5 13m-5-13V4m-8 4 16 10M8 18 24 8',
  'M5 22 10 9q1-3 5-1l10 6q4 3 0 6L10 25q-6 2-5-3Zm7-8-2 6 9-3Z',
  'M4 20l6-8H7l5-7 5 7h-3l6 8H4Zm8 0v6m10-18v15m4-9v9m-9 3h10',
  'M7 24h18m-15 0v-6h12v6m-13-6a7 7 0 0 1 14 0Zm7-7V8m8-4v6m-3-3h6M6 8v4m-2-2h4'
 ]
 function seal(k,n){
  return `<svg class="pp-seal" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
   <circle cx="18" cy="18" r="17" stroke-dasharray="1 3.1"/><circle cx="18" cy="18" r="14.4" stroke-width=".85"/>
   <path transform="translate(4 4) scale(.875)" d="${strokes[k]}"/>${n===3?'<path fill="currentColor" d="M24 25h10v9H24Z"/><path stroke="#0b2631" d="m26 29 2 2 4-4"/>':''}
  </svg>`
 }
 function menu(s,button,navigate,close,persist,render){
  const i=s.island,local=count(s,localMask(i)),guided=current(s),reason=blocked(s)
  const sheet=catalog(),other=1-i,tours=[0,1,2,3].map(k=>k+4*i)
  const routes=lengths(sheet.filter(p=>p.i===i))
  function tour(k){
   const n=count(s,bookMask(k)),active=guided?.k===k,ready=n===3
   const pins=sheet.slice(3*k,3*k+3)
   const reward=ready?'All stamps earned':n+' / 3 stamps · '+cash(bonus(s,k))
   const go=j=>()=>start(s,k,j,navigate,close)
   const end=()=>{stop(guided);render()}
   const label=active?'End trip':ready?'Replay':n?'Resume':'Drive'
   return `<section class="pp-book${active?' pp-active':''}${ready?' pp-complete':''}">
    <div class="pp-head">${seal(k,n)}<div><h3>${books[k][0]}</h3><span>${reward}</span></div>
    ${button(label,active?end:go(0),active?'endButton':ready?'':'pp-go',!!reason&&!active)}</div>
    <div class="pp-stops">${pins.map((p,j)=>{
     const have=done(s,p),idx=active?guided.pins.indexOf(p):-1
     const icon=idx>=0?idx+1:have?'✓':j+1
     const text=`<span class="pp-spot">${icon}</span><span>${p.name}</span><span>${have&&!ready?'Stamped':routes.get(p)}</span>`
     return button(text,go(j),'pp-stop'+(have?' pp-seen':'')+(idx===0?' pp-now':''),!!reason||have&&!ready)
    }).join('')}</div>
   </section>`
  }
  const goal=local<6?6:12,facility=goal===6?'garage':'hangar',owned=(goal===6?s.garages:s.hangars).includes(i)
  const prize=owned?cash(goal===6?1200:5000)+' bonus':'Local '+facility
  const next=local===12?'Garage and hangar earned':prize+' at '+goal+' stamps'
  const airport=Transit.terminals[i]
  return `<div class="pp">
   <header class="pp-cover">${postcard(i)}<small>Scenic passport</small><h2>${islands[i]}</h2>
    <span>${count(s)} of ${total} stamps · Both islands</span></header>
   <div class="pp-meter"><div>${Array.from({length:12},(_,j)=>`<i class="${j<local?'filled':''}"></i>`).join('')}</div>
   <div><b>${local} / 12</b><span>${next}</span></div></div>
   <p>Drive to a stop. Stay within 20 m and below ${pace()} for one second to earn ${points(s)} XP. GPS guides you to the next stop.</p>
   ${reason?'<p class="pp-warning">'+reason+'</p>':''}
   ${tours.map(tour).join('')}
   <section class="pp-away"><small>Across the water</small><h3>${islands[other]} · ${count(s,localMask(other))} / 12</h3>
   <p>${books.slice(4*other,4*other+4).map(b=>b[0]).join(' · ')}</p>
   <p>${!s.unlocked?'Land at AUR to unlock these drives.':count(s,localMask(other))===12?'All stops stamped. Fly across to replay these trips.':'Fly across to collect the remaining stamps.'}</p>
   ${button('GPS to '+Transit.code(i)+' airport',()=>{if(guided)stop(guided);navigate(airport);close()},'pp-flight',!!reason)}</section>
  </div>`
 }
 return {validate,count,total,menu,tick,guide,map}
})()

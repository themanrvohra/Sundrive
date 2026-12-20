const Dispatch=(()=>{
 const T=Transit,A=Aviation,overlay=$('dispatch'),work=$('workBar')
 const key='sundrive.career.1',freeKey='sundrive.free.1'
 let s=T.fresh(true),started=false,page='',choices=[],kind=0,option=0,online=false,offer=null,plane=null,doors=false,trailer=null,hold=0,lastSave=0,menuClock=0,damageLast=0,trial=null,airNoise=null,shiftTime=0,airMode=0,cold=false,contract=0,binds={},lastNavJob=-1
 const contracts=['Training','Island transfer','Cargo run','Passenger line','Executive charter','Precision landing','Night service','Storm crossing','Aircraft delivery','Scenic flight']
 const baseModels=models.map(v=>({...v}))
 const configs=[[1,3460,3.63,31,1.21,2.8],[4,8400,3.8,32,1.23,3],[1,12300,5.8,25,1.23,5.3],[7,502,1.68,13,.66,1.25]]
 const at=()=>({x,z}),loc=k=>T.locations[k],near=p=>T.dist(p,at()),here=()=>T.terminals[s.island]
 const level=()=>T.level(s),floorLevel=i=>level()>=i
 const money=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
 const miles=n=>(n/T.mile).toFixed(2)+' mi'
 const fuel=()=>s.fuel[s.car]??1,wear=()=>s.wear[s.car]||0
 let ratings
 const roadWear=()=>started&&s.expenses&&!race&&!trial&&!s.rental&&!plane
 const breakdown=()=>roadWear()&&(wear()>=1||fuel()<=0)
 const driveFactor=a=>roadWear()?VehicleCondition.power(wear(),a,fuel()<=0):1
 const active=()=>s.job&&loc(s.job.path[s.job.stage]),name=i=>i<16?models[i].name:T.extra[i-16]
 const count=i=>i===18?36:i===1||i===9?6:[7,10,5,6].includes(i)?4:1
 const esc=v=>String(v).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const stats=a=>'<div class="rows">'+a.map(([l,v])=>`<span><small>${l}</small>${v}</span>`).join('')+'</div>'
 const row=(l,r)=>`<div class="split"><h3>${l}</h3><span class="pill">${r}</span></div>`
 const actions=(...arr)=>'<div class="actions">'+arr.join('')+'</div>'
 const button=(txt,fn,cls='',disabled=false)=>`<button class="${cls}" data-job="${choices.push(fn)-1}" ${disabled?'disabled':''}>${txt}</button>`
 const card=(html,cls='')=>`<section class="box ${cls}">${html}</section>`
 const info=t=>'<p>'+t+'</p>'
 const link=(label,fn)=>button(label,fn,'sunButton')
 const navigate=p=>{
  if(!p||p.i!==s.island||plane||endless)return
  destination=snap(p.x,p.z);navigation(true);dirty=true
 }
 function persist(manual=false){
  if(!started||trial)return
  if(!plane&&!endless&&s.island===(x>(T.P+T.U)/2?1:0)){s.position=[x,z,yaw];s.paint=paint}
  if(plane)s.planeFuel[plane.id]=plane.fuel
  s.attached=trailer?{...trailer}:null
  try{localStorage.setItem(s.free?freeKey:key,JSON.stringify(s));if(manual)flash('Progress saved')}catch{if(manual)flash('Storage unavailable · export a copy')}
 }
 function valid(v){
  if(!v||v.format!==1||![0,1].includes(v.island)||v.island===1&&!v.unlocked||!Array.isArray(v.position)||v.position.length!==3||!v.position.every(Number.isFinite))throw Error('Invalid location')
  if(![v.cash,v.xp,v.car,v.earn,v.miles,v.stars].every(a=>Number.isFinite(a)&&a>=0)||!Number.isInteger(v.car)||v.car>19)throw Error('Invalid balance or car')
  if(!v.fleet29&&Array.isArray(v.planes)&&v.planes.every(k=>Number.isInteger(k)&&k>=0&&k<15)){
   const reassign=[0,0,1,1,2,3,4,4,5,5,6,6,5,4,5]
   const converted={},owned=new Set()
   for(const oldId of v.planes){
    const id=reassign[oldId],q=v.planeFuel?.[oldId]
    owned.add(id)
    if(Number.isFinite(q)&&q>=0)converted[id]=max(converted[id]||0,min(A.types[id].tank,q))
   }
   v.planes=[...owned];v.fleet29=true;v.planeFuel=converted
  }
  if(!Array.isArray(v.owned)||!v.owned.every(k=>Number.isInteger(k)&&k>=0&&k<20)||!Array.isArray(v.planes)||!v.planes.every(k=>A.types[k]))throw Error('Invalid fleet')
  if(typeof v.free!=='boolean'||typeof v.unlocked!=='boolean'||typeof v.trained!=='boolean'||v.planes.some(k=>!Number.isInteger(k)))throw Error('Invalid profile')
  if(v.shiftGoals!==undefined&&(!Number.isSafeInteger(v.shiftGoals)||v.shiftGoals<0||v.shiftGoals>v.completed))throw Error('Invalid shift progress')
  CoastCup.validate(v);Passport.validate(v);Paddock.validate(v);DriverTour.validate(v)
  if(v.leases)for(const [id,t] of Object.entries(v.leases)){
   if(!v.owned.includes(+id)||v.car===+id||![t.left,t.income].every(a=>Number.isFinite(a)&&a>=0))throw Error('Invalid dispatch')
  }
  if(v.rental&&(!v.owned.includes(v.rental.previous)||v.rental.id!==v.car||![7,9,10,16,17,18,19].includes(v.car)))throw Error('Rental')
  if(!v.free&&!v.owned.includes(v.car)&&!v.rental)throw Error('Choose an owned car')
  for(const k of ['history','garages','hangars','series'])if(!Array.isArray(v[k]))throw Error('Invalid history')
  for(const k of ['fuel','wear','planeFuel','upgrades'])if(!v[k]||typeof v[k]!=='object')throw Error('Invalid condition')
  for(const k of ['airStars','costs','onlineTime','hours','airMiles','flights','jobs','completed','offers','accepts','dashEarn','paint'])if(!Number.isFinite(v[k]))throw Error('Invalid statistics')
  for(const a of Object.values(v.upgrades))if(!Array.isArray(a)||a.some(k=>!['Motor','Brakes','Tires','Suspension','Exhaust','Cooling'].includes(k)))throw Error('Invalid parts')
  for(const item of v.history)if(!item||typeof item.title!=='string'||![item.amount,item.stars,item.points].every(Number.isFinite))throw Error('Invalid trip receipt')
  VehicleCondition.validate(v,T.prices)
  if(!v.free){
   // V32 tracked estimates even with billing off. Only bring forward
   // outstanding collision work for players who opted into that system.
   if(!v.bodywork&&!v.shopRates)delete v.repairs
   v.bodywork??={};v.expenses=true;delete v.shopRates
  }
  for(const record of [v.fuel,v.wear])if(!Object.values(record).every(k=>Number.isFinite(k)&&k>=0&&k<=1))throw Error('Invalid condition')
  for(const [id,amount] of Object.entries(v.planeFuel))if(!A.types[id]||!Number.isFinite(amount)||amount<0||amount>A.types[id].tank)throw Error('Invalid aircraft fuel')
  if(v.job&&(!Number.isInteger(v.job.kind)||!Number.isInteger(v.job.stage)||typeof v.job.type!=='string'||typeof v.job.note!=='string'))throw Error('Invalid work order')
  if(v.job&&(!T.services[v.job.kind]||![v.job.distance,v.job.travel,v.job.quality,v.job.eta,v.job.surge,v.job.items,v.job.cargo,v.job.wait,v.job.prep].every(k=>Number.isFinite(k)&&k>=0)))throw Error('Invalid job')
  // Preserve the old electric slot and its upgrades after retiring the broken body.
  if(v.car===15&&v.edition==='ferzor')v.edition='taycan'
  // Absolute car and trailer coordinates changed twice. Jobs use location IDs.
  if(v.island){
   const miles=v.gapMiles??(v.position[0]>T.P+30*T.mile?39:5)
   if(![5,8,39].includes(miles))throw Error('Invalid map')
   const shift=T.gap-miles*T.mile
   v.position[0]+=shift
   if(Number.isFinite(v.attached?.x))v.attached.x+=shift
  }
  v.gapMiles=T.gap/T.mile
  const [u,b]=v.position
  if(!Number.isSafeInteger(v.aureliaSeen)||v.aureliaSeen<0)v.aureliaSeen=0
  if(v.island?u<T.U-2350||u>T.U+9250||abs(b-T.Z)>3260:u< -1630&&!(typeof Peninsula!=="undefined"&&Peninsula.bounds(u,b))||u>T.P+2350||b>6600||b< -3040)throw Error('Invalid island')
  if(v.job&&(!Array.isArray(v.job.path)||!v.job.path.every(k=>loc(k)?.i===v.island)||!loc(v.job.path[v.job.stage])||![v.job.kind,v.job.stage,v.job.base,v.job.tip,v.job.elapsed,v.job.ready??0].every(Number.isFinite)))throw Error('Invalid trip')
  Company.validate(v)
  return v
 }
 function read(free=false){
  try{return valid(JSON.parse(localStorage.getItem(free?freeKey:key)))}catch{return null}
 }
 function exportSave(){
  persist()
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='Sundrive-career.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 function importSave(){
  const b=document.createElement('input');b.type='file';b.accept='.json'
  b.onchange=async()=>{try{
   const file=b.files[0];if(!file||file.size>300000)throw Error()
   const v=valid(JSON.parse(await file.text()));if(v.free)throw Error()
   if(confirm('Replace this browser’s career with the imported save?')){localStorage.setItem(key,JSON.stringify(v));begin(v)}
  }catch{flash('Could not load this career file')}}
  b.click()
 }
 // Preview the same stock car and fitted upgrades that will be driven.
 function fleetSpec(i,saved=defaults[i],mods=s.upgrades[i]||[]){
  const v={...baseModels[i<16?i:configs[i-16][0]]}
  if(saved)Object.assign(v,saved.spec,{name:saved.name})
  if(i===19)Object.assign(v,{ev:true,radius:.23,hub:.47})
  if(i>=16){
   const [,mass,wb,limit,width,len]=configs[i-16]
   Object.assign(v,{mass,wb,limit,width,len,launchGrip:0,power:[155000,420000,270000,10500][i-16],drive:[14800,65000,45000,2400][i-16],mu:.86,lock:.59})
  }
  if(mods.includes('Motor'))v.power*=1.18
  if(mods.includes('Tires'))v.mu*=1.08
  if(mods.includes('Suspension'))v.height*=.85
  return v
 }
 function choose(i,restore=false,custom=null,departing=false){
  if(!s.free&&!s.owned.includes(i)&&!trial&&s.rental?.id!==i)return false
  if(s.rental&&s.rental.id!==i||s.leases?.[i]||Company.busy(s,false,i))return false
  if(s.job&&!restore){flash('Finish the current trip first');return false}
  guardLoad()
  editionRequest++
  abortEdition()
  cancelOpeningCar()
  const saved=custom||(restore&&collection.find(c=>c.base===i&&c.id===s.edition))||defaults[i]
  edition=departing?null:custom||(saved?.parts?saved:null)
  if(mobileDisplay&&!edition?.original){
   cabinFetch?.abort()
   if(localDriver.renderer)releaseCabin()
  }
  s.edition=saved?.id||null
  if(!departing&&saved){
   if(!edition){
    selectEdition(saved,true)
    // On a warm connection, avoid building and uploading the temporary
    // vehicle just before replacing it with the saved one.
    if(restore&&mobileDisplay&&hardware)openingCar={model:saved,until:performance.now()+2000}
   }else if(!edition.original)applyStyle(saved)
  }
  s.car=i
  const base=i<16?i:configs[i-16][0]
  if(vehicle!==base)models[vehicle]=baseModels[vehicle]
  vehicle=base;models[base]=fleetSpec(i,saved)
  ratings=VehicleCondition.stats(models[base],s.upgrades[i])
  let strip=$('garageRatings')
  if(!strip){strip=document.createElement('div');strip.id='garageRatings';$('showroomPage').prepend(strip)}
  strip.innerHTML=VehicleCondition.ratings(ratings,T.prices[i])+'<small>Reliability in game miles · Repair cost per 10% body damage before insurance</small>'
  if(departing||openingCar)parkVehicle()
  else loadVehicle(base)
  speed=0;clearDynamics();restoreDamage();resetLabel();doors=false;trailer=null;cam=0;orbit=0
  for(const [k,b] of Array.from($('garage').children).entries())b.classList.toggle('active',k===i&&!edition)
  describeCar();$('launchInfo').hidden=!models[base].coldGas;dirty=true
  return true
 }
 function startMenu(){
  if(plane)return
  persist();online=false;offer=null
  choices=[];page='start';overlay.hidden=false;overlay.className='front'
  paused=true;resetInput();document.body.classList.add('hub')
  const save=read()
  overlay.innerHTML=`<div class="intro"><div class="islands"><svg viewBox="84 124 325 257" aria-hidden="true"><defs><linearGradient id="coastMark" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe987"/><stop offset="1" stop-color="#ff6b2a"/></linearGradient></defs><path fill="url(#coastMark)" d="M144 235C161 107 349 95 390 235ZM117 255H384L370 285H105ZM105 304H360L337 329H92ZM134 348H315L280 373H122Z"/></svg>Pacifica &nbsp; / &nbsp; Aurelia<span class="version">V34.1</span></div><h1>SUNDRIVE<i>COAST TO COAST</i></h1>

  <div class="menu">${button('Free Roam <span>↗</span>',()=>begin(read(true)||T.fresh(true)),'sunButton')}
  ${button('Free Flight <span>7 aircraft &nbsp; ↗</span>',departures,'flightQuick')}
  ${button('New Career <span>$15,000</span>',()=>{page='starter';render()})}
  ${button('Continue Career <span>'+(save?'Lv '+T.level(save):'No save')+'</span>',()=>begin(save),'',!save)}</div>
  ${button('Import career',importSave)} </div><div class="caption"><small>FERRARI F40 &nbsp; / &nbsp; PACIFICA</small>BAY BRIDGE &nbsp; · &nbsp; SUNSET</div>`
 }
 function departures(){
  const coast=read(true)?.island||0
  const route=T.code(coast)+' &nbsp;→&nbsp; '+T.code(1-coast)
  choices=[];page='departures';overlay.className='front departures'
  const ids=[5,4,6,2,1,0,3]
  let active=0
  function preview(i){
   active=i
   const plane=A.types[ids[i]]
   overlay.dataset.preview=ids[i]
   const tag=overlay.querySelector('.planePreview')
   tag.setAttribute('aria-label',plane.name+' · '+plane.span.toFixed(1)+' m span · Preview next aircraft')
   tag.querySelector('strong').textContent=plane.name
   tag.querySelector('small').textContent=plane.span.toFixed(1)+' m span'
   for(const [index,option] of [...overlay.querySelectorAll('.menu button')].entries())
    option.classList.toggle('sunButton',index===i)
  }
  overlay.innerHTML=`<div class="intro">
   <div class="islands"><svg viewBox="0 0 48 48"><path fill="currentColor" d="M21 19V6q3-10 6 0v13l19 11v4l-19-5v11l6 4v3l-9-2-9 2v-3l6-4V29L2 34v-4Z"/></svg>${route} &nbsp; / &nbsp; ${(T.gap/T.mile).toFixed(1)} MI</div>
   <h1>FLIGHT<i>SELECT AIRCRAFT</i></h1>
   <div class="menu">${ids.map(id=>button(A.types[id].name+' <span>'+['Piston','Turboprop','Regional','Twin jet','Airbus','Widebody','Four jets'][id]+'</span>',()=>quickJet(id))).join('')}</div>
   ${button('Back to SunDrive',startMenu)}
   </div>${button('<strong></strong><small></small><span aria-hidden="true">›</span>',()=>preview((active+1)%ids.length),'planePreview')}<div class="caption"><small>FREE FLIGHT &nbsp; / &nbsp; RUNWAY ${A.runwayName(0,coast)}</small>${coast?'AURELIA':'PACIFICA'} &nbsp; · &nbsp; DEPARTURES</div>`
  const cycle=overlay.querySelector('.planePreview')
  cycle.setAttribute('title','Preview next aircraft')
  for(const [i,b] of [...overlay.querySelectorAll('.menu button')].entries()){
   b.onpointermove=e=>{if(e.pointerType==='mouse'&&i!==active)preview(i)}
   b.onfocus=()=>preview(i)
  }
  preview(0)
 }
 function quickJet(id){
  const v=read(true)||T.fresh(true)
  if(v.job||v.rental){begin(v);flash('Finish your current trip or rental before flying');return}
  const departure=T.terminals[v.island]
  v.position=[departure.x,departure.z,Math.PI/2]
  begin(v,true)
  longTaxi=false;cold=false;contract=1;airway=0
  board(id)
  if(plane){
   // Line up on asphalt, clear of the threshold turn-around and access road.
   A.lineup(plane);x=plane.x;z=plane.z
   plane.camera=7;plane.showcase=true;plane.onRunway=true;look=2.07
  }
 }
 function begin(v,departing=false){
  tourFocus=tourResult=cupResult=null;fareUntil=0;lane=0;query='';filter='All';s=v;started=true;kind=option=0;trailer=null;trial=offer=null;online=false;plane=null;contract=v.trained||v.free?1:0
  if(s.free&&!s.owned.length&&s.xp===0&&s.miles===0&&!read(true))s.car=0
  clearNav();paint=legalShade(s.paint);choose(s.car,true,null,departing);reset(...s.position,0,0,true)
  if(s.car===17&&s.attached&&Number.isFinite(s.attached.a))trailer={a:s.attached.a,mass:2500+(s.job?.cargo||0)}
  if(s.job)navigate(active())
  close();persist();if(!departing)flash(s.free?'P  ·  Vehicles, airport & jobs':'P  ·  Race in the Coast Cup or take a job')
 }
 function close(){
  if(overlay.querySelector('.body'))overlay.querySelector('.body').scrollTop=0
  capture='';overlay.hidden=true;page='';document.body.classList.remove('hub');resetInput();paused=false;last=performance.now();dirty=true;document.activeElement?.blur()
 }
 function open(tab='Work'){
  if(typeof roadPilot!=='undefined')roadPilot.stop()
  if(!started||tab==='start'){startMenu();return}
  if(!$('gpsPane').hidden)gps(false)
  if(!$('pausePane').hidden)pause(false)
  if(plane){muteFlight();airTilt.suspend()}
  if(plane&&tab!=='World')tab='Flight'
  if(tab!=='Journey'){tourFocus=null;tourResult=null}
  if(tab!==page&&overlay.querySelector('.body'))overlay.querySelector('.body').scrollTop=0
  $('flash').style.opacity=0
  page=tab;paused=true;work.hidden=true;inputs={};flightPointer=null;resetInput();dirty=true;sound();render()
 }
 function starter(){
  return '<h2>Your first keys</h2>'+info('Choose a starter car. Confirming a purchase replaces your previous career. Reliability shows miles between breakdowns. Repair cost covers 10% body damage before insurance.')+[5,6,1].map(i=>card(row(baseModels[i].name,money(T.prices[i]))+info(round(baseModels[i].power/745.7)+' hp · '+count(i)+' passenger seats')+VehicleCondition.ratings(VehicleCondition.stats(fleetSpec(i,defaults[i],[])),T.prices[i])+actions(link('Buy & drive',()=>{
   if(read()&&!confirm('Replace your existing career?'))return
   const v=T.fresh();v.car=i;v.owned.push(i);T.spend(v,T.prices[i]);v.fast=$('fastStart').checked;begin(v)
  })))).join('')+'<label><input style="width:18px;min-height:0" id="fastStart" type="checkbox" checked> Accelerated · 12× pay and 5× XP</label>'+actions(button('Back',startMenu))
 }
 function requirement(){
  const k=s.car
  if(endless||race||trial)return 'Return to island free driving first'
  if(!floorLevel(T.requirements[kind]))return 'Unlocked at level '+T.requirements[kind]
  if(kind===1&&!T.rides[option][1].includes(k))return 'Needs '+T.rides[option][1].map(name).join(' / ')
  if(kind===1&&[3,4,5].includes(option)&&!floorLevel(12))return 'Requires level 12'
  if(kind===2&&option>0&&![4,16,17].includes(k))return 'Large parcel routes need a pickup, van or semi'
  if(kind===3&&k!==17)return 'Select the Atlas Semi'
  if(kind===4&&k!==18)return 'Select the Metro Shuttle'
  if(kind===7&&k!==19)return 'Use the Links Cart at Meridian or Ocean Links'
  if(kind===5&&![7,9,10].includes(k))return 'Select a premium sedan, SUV or wagon'
 }
 function request(){
  if(!online||plane||s.job)return
  const why=requirement()
  if(why){online=false;flash(why);return}
  offer=T.createOffer(s,kind,at(),islandHour,rain,option);s.offers++
 }
 function accept(){
  if(!offer||offer.expires<=0||s.job||requirement())return
  s.job=offer;offer=null;s.accepts++;navigate(active());persist();close()
 }
 function rent(id,price){
  if(s.free||s.job||s.rental||trial||Company.busy(s,false,id)||!floorLevel(T.limits[id])||!T.spend(s,price))return flash('Check level and balance')
  s.rental={id,previous:s.car};online=false;offer=null;choose(id);persist();close()
 }
 function returnRental(){
  if(!s.rental||s.job)return
  let id=s.rental.previous;s.rental=null;choose(id);online=false;offer=null;persist()
 }
 // Each completed goal unlocks the next one. Only wins change this
 // counter, so a cancellation, missed target or pause costs no progress.
 function shiftGoal(){
  const n=s.shiftGoals||0,i=n%3,rounds=floor(n/3),tier=min(2,rounds)
  const pay=s.fast?12:1,xp=s.fast?5:1
  return {i,number:rounds+1,stars:[4,0,4.5][i],timed:i>0,
   cash:([8,12,20][i]+tier*4)*pay,points:([6,10,16][i]+tier*2)*xp,extra:5*pay,extraXP:5*xp}
 }
 function shiftClock(j){
  const left=ceil(max(0,j.eta-j.elapsed))
  return floor(left/60)+':'+String(left%60).padStart(2,'0')
 }
 function shiftCard(j){
  if(s.free)return ''
  const g=shiftGoal(),time=j&&j.elapsed<=j.eta?shiftClock(j):''
  const goal=['Earn at least 4★','Finish on time','Finish on time with 4.5★ or more'][g.i]
  const hint=j&&j.elapsed>j.eta?(g.timed?'Time’s up. You keep your progress.':'The on-time bonus expired.') :
   '5★ on time adds $'+g.extra+' and '+g.extraXP+' XP'
  const bars=[0,1,2].map(i=>'<i style="flex:1;height:3px;border-radius:3px;background:'+(i<g.i?'var(--mint)':i===g.i?'var(--saffron)':'#ffffff30')+'"></i>').join('')
  return '<div class="shiftBonus" style="margin:10px 0;padding:10px 12px;background:#07121d75;border-radius:12px">'+
   '<div class="split" style="flex-wrap:wrap;gap:3px"><small class="mint">Shift '+g.number+' · '+(g.i+1)+'/3</small><strong>+$'+g.cash+' · +'+g.points+' XP</strong></div>'+
   '<div aria-hidden="true" style="display:flex;gap:4px;margin:6px 0">'+bars+'</div>'+
   '<div style="font-size:13px">'+goal+(time?' · '+time+(j===s.job?' left':''):'')+'</div>'+
   '<p style="font-size:12px;margin:1px 0 0">'+hint+'</p></div>'
 }
 function shiftBonus(j,r){
  if(s.free)return ''
  // Use the same one-decimal rating the driver sees on the receipt.
  const g=shiftGoal(),rating=+r.stars.toFixed(1),onTime=j.elapsed<=j.eta
  if(rating<g.stars||g.timed&&!onTime)return ''
  const perfect=rating===5&&onTime
  const cash=g.cash+(perfect?g.extra:0),points=g.points+(perfect?g.extraXP:0)
  s.shiftGoals=(s.shiftGoals||0)+1
  // T.settle already created the trip receipt and averaged the rating.
  // Extend that receipt so this remains one job in every statistic.
  const label=g.i===2?'Shift '+g.number+' complete':'Shift '+(g.i+1)+'/3'
  r.title+=' · '+label+' +$'+g.cash+(perfect?' · Perfect +$'+g.extra:'')
  r.amount=+(r.amount+cash).toFixed(2);r.points+=points
  s.cash=+(s.cash+cash).toFixed(2);s.earn+=cash;s.xp+=points
  if(j.kind===0)s.dashEarn+=cash
  return perfect?'Perfect':g.i===2?'Shift won':label
 }
 function finish(){
  const r=T.settle(s,s.job),bonus=shiftBonus(s.job,r)
  flash((bonus||r.stars.toFixed(1)+' ★')+' · +'+money(r.amount)+' · +'+r.points+' XP')
  s.job=null;trailer=null;doors=false;clearNav();hold=0;returnRental();persist();shiftTime=3
 }
 function cancel(reason='Trip cancelled'){
  offer=null;s.job=null;doors=false;trailer=null;hold=0;clearNav();returnRental();persist();flash(reason);shiftTime=3
 }
 function interact(){
  if(plane)return open('Flight')
  if(s.job){
   let j=s.job
   if(near(active())>8||abs(speed)>.55){flash('Stop inside the marked bay');return}
   if(j.elapsed<j.wait)return flash('Wait for scheduled pickup')
   if(j.stage===0&&j.ready===null){j.ready=j.elapsed+j.prep;if(j.prep)return}
   if(j.elapsed<j.ready)return
   if(j.kind===3&&j.stage&&(!trailer||!j.reversed))return flash('Attach trailer · reverse into bay')
   if(j.kind===4&&!doors){
    doors=true;hold=2.5
    if(j.interval){
     if(!j.stage)j.started=j.elapsed
     const late=j.elapsed-j.started-j.stage*j.interval
     if(late>15)j.quality=max(1,j.quality-min(.31,(late-15)*.002))
    }
    return
   }
   if(j.kind===4&&hold>0)return
   doors=false
   if(++j.stage>=j.path.length)return finish()
   if(j.kind===1||j.kind===5||j.kind===7)hold=1.65
   if(j.kind===3)flash('T · Attach the loaded trailer')
   navigate(active());persist();return
  }
  if(near(here())<60)return open('Flight')
  if(showroom())return open('Fleet')
  if(servicePoint())return open('Fleet')
  if(offer)return open()
 }
 function tripSketch(j){
  const canvas=$('offerMap')
  if(!canvas)return
  const b=canvas.getContext('2d'),marks=[at(),...j.path.slice(j.stage).map(loc)]
  if(!b){canvas.hidden=true;return}
  const left=min(...marks.map(p=>p.x)),right=max(...marks.map(p=>p.x)),bottom=min(...marks.map(p=>p.z)),top=max(...marks.map(p=>p.z))
  const cx=(left+right)*.5,cz=(bottom+top)*.5,scale=min(1.42,660/max(1,right-left),150/max(1,top-bottom))
  const proj=(x,z)=>[360+(x-cx)*scale,110-(z-cz)*scale]
  b.fillStyle='#173047';b.fillRect(0,0,720,220)
  b.beginPath()
  for(let [a,r] of edges){
   if(max(a[0],r[0])<cx-360/scale||min(a[0],r[0])>cx+360/scale||max(a[1],r[1])<cz-110/scale||min(a[1],r[1])>cz+110/scale)continue
   b.moveTo(...proj(...a));b.lineTo(...proj(...r))
  }
  b.strokeStyle='#4b6273';b.lineWidth=clamp(10*scale,1.9,8);b.stroke()
  b.beginPath();b.strokeStyle='#ffe092';b.lineWidth=3.5;b.setLineDash([8,6])
  for(let p of marks)b.lineTo(...proj(p.x,p.z))
  b.stroke();b.setLineDash([])
  marks.forEach((p,i)=>{
   const [u,v]=proj(p.x,p.z)
   b.fillStyle=i?i===1?'#7af4d3':'#ffbf64':'#dbefff'
   b.beginPath();b.arc(u,v,15,0,tau);b.fill();b.lineWidth=3;b.strokeStyle='#0c192a';b.stroke()
   b.font='bold 17px Inter';b.textAlign='center';b.fillStyle='#0a2436'
   b.fillText(i?i+j.stage:'▲',u,v+6)
  })
 }
 // A collision belongs to the owned Fleet slot, including when that car
 // enters a race. A borrowed vehicle never changes the owner's repair bill.
 const paidCar=()=>started&&!s.free&&!trial&&!s.rental&&!plane
 const cents=n=>Math.round(n*100)/100
 function recordDamage(force=false){
  if(!paidCar()||!damage)return
  const i=s.car,previous=s.bodywork?.[i]?.loss||0
  if(damage<=previous&&!force)return
  const hit=max(0,damage-previous)
  if(hit){
   const price=T.prices[i],rate=VehicleCondition.repairRate(ratings,price)
   s.repairs??={}
   s.repairs[i]=min(price*.67,(s.repairs[i]||0)+rate*hit*10)
  }
  s.bodywork??={}
  s.bodywork[i]=VehicleCondition.snapshot(damage,runningGear,tireState,dents)
  if(!previous||hit>=.02)persist()
 }
 function restoreDamage(){
  const saved=paidCar()&&s.bodywork?.[s.car]
  if(saved){
   damage=saved.loss
   VehicleCondition.restore(saved,runningGear,tireState,dents)
   for(const panel of dents)E.dent(...panel)
   needsCrush=!!dents.length
  }
  damageLast=damage
 }
 function bill(i=s.car){
  const gross=s.free?0:cents(s.repairs?.[i]||0)
  const coverage=s.insurance?cents(max(0,gross-250)*.9):0
  const body=cents(gross-coverage)
  const maintenance=s.free?0:cents((s.serviceDue?.[i]?1:s.wear[i]||0)*(s.insurance?92:360))
  return {gross,coverage,body,maintenance,repair:cents(body+maintenance)}
 }
 function serviceFees(){
  const d=T.stations.filter(p=>p.i===s.island).sort((a,b)=>near(a)-near(b))[0]
  const energy=s.free?0:cents((1-fuel())*(models[vehicle].ev?24:s.car===17?570:76))
  return {...bill(),d,energy}
 }
 function resetLabel(){
  if(!race)$('reset').textContent=paidCar()?'Reset position':'Repair & reset'
 }
 function fleetBoard(){
  if(s.free||!floorLevel(40))return ''
  s.leases??={}
  const available=s.owned.filter(k=>k!==s.car&&!Company.busy(s,false,k))
  return card(row('Fleet dispatch','Level 40')+info('Assign spare vehicles to five-minute deliveries. Only active driving time counts.')+
   (available.length?available.map(k=>{
    const trip=s.leases[k],income=round(155+(T.prices[k]**.55)*.9)
    return actions(button((trip?trip.left>0?ceil(trip.left)+' s · ':'Collect '+money(trip.income)+' · ':'Dispatch · ')+name(k),()=>{
     if(trip){
      if(trip.left>0)return
      s.cash+=trip.income;s.earn+=trip.income;delete s.leases[k]
      s.history.unshift({title:'Fleet · '+name(k),amount:trip.income,points:0,stars:5,at:Date.now()})
      s.history.length=min(100,s.history.length)
     }else s.leases[k]={income,left:300}
     persist();render()
    },trip?'seaButton':'',!!trip&&trip.left>0))
   }).join(''):info('Purchase a second vehicle to dispatch a driver.')))
 }
 let cupResult=null,fareNotice="",fareUntil=0
 const cupStars=n=>'<span class="cupStars" aria-label="'+n+' of 3 stars">'+'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i></span>'
 let tourResult=null
 const raceUI={button,open,persist}
 function launchTour(i,qualify){
  if(s.free||s.job||s.rental||trial||race||plane||s.island||endless||!DriverTour.allowed(s,i))return
  tourResult=null;offer=null;online=false
  close();clearNav()
  DriverTour.start(s,i,qualify)
 }
 function journey(){
  const T=DriverTour,P=Paddock,d=P.profile(s),q=tourResult,next=T.next(s)
  const lock=s.island?'Return to Pacifica to race.':race?'Finish your current race first.':
   s.job||trial||s.rental?'Finish your trip, rental or test drive first.':endless?'Leave the endless highway first.':''
  const result=q?(q.qualify?
   card(row(q.slot===1?'Pole position':'Qualified P'+q.slot,formatRace(q.time))+info('Best run · '+formatRace(s.tour[q.i].lap)+' · '+T.course(q.i).name),'sky'):
   (q.rank===1?P.finish(s,T.achieved(s,3)&&q.i===10?'Island champion':'Race winner',T.course(q.i).name+' · '+formatRace(q.time)):'')+
   card(row('P'+q.slot+' → P'+q.rank+' · '+formatRace(q.time),'+'+q.gain+' pts')+
    info('+'+money(q.amount)+' · +'+q.xp+' XP'+(q.pb?' · New best':''))+
    q.milestones.map(a=>'<strong>'+a[4]+' earned</strong>').join(''))):''
  function competition(i){
   const division=T.divisions[T.div(i)],rec=s.tour?.[i],ready=T.hasLap(s,i)
   const slot=T.grid(s,i),laps=i===10?'2 laps':i>=8?'1 lap':'Sprint'
   const targets=T.targets(i)
   return card('<small>'+division[0]+' &nbsp; / &nbsp; Round '+(i+1)+' of 11</small>'+
    row(T.course(i).name,laps)+
    info(ready?'Best qualifying time · '+formatRace(rec.lap)+' · P'+slot:rec?'Car or difficulty changed. Qualify again.':'Set a solo time to earn your grid position.')+
    '<div class="gridTimes33">'+targets.map((t,j)=>'<span'+(ready&&slot===j+1?' class="live33"':'')+'>P'+(j+1)+' <b>'+formatRace(t)+'</b></span>').join('')+'</div>'+
    info('Beat a time to take that spot. Finishing guarantees P4.')+
    (lock?info(lock):'')+actions(
     ready?button('Start race · P'+slot,()=>launchTour(i,false),'sunButton',!!lock):'',
     button(ready?'Requalify':'Start qualifying',()=>launchTour(i,true),ready?'':'sunButton',!!lock)),
    'sky round33')
  }
  const active=q?.qualify?q.i:next
  const standings=T.standing(s).map(({id,pts},j)=>'<li class="'+(id?'':'you33')+'"><span>'+String(j+1).padStart(2,'0')+'</span><b>'+(id?T.teams[id]:esc(d.name))+'</b><strong>'+pts+' pts</strong></li>').join('')
  const division=T.divisions.findIndex((_,k)=>!T.achieved(s,k))
  const need=division<0?0:T.divisions[division][3]
  const races=T.divisions.map(([title,first,end,cut],k)=>
   '<section class="roundList33">'+row(title,T.achieved(s,k)?'✓ Earned':cut+' pts')+
   T.calendar.slice(first,end).map((_,j)=>{
    const i=j+first,r=s.tour?.[i],place=T.pos(r),available=T.allowed(s,i)
    return button('<small>'+String(i+1).padStart(2,'0')+'</small><span>'+T.course(i).name+(place?'<em>'+formatRace(r.time)+'</em>':'')+'</span><b>'+(place?'P'+place+' · '+T.points[place-1]+' pts':available?'Enter ›':'Locked')+'</b>',()=>{
     tourResult=null;tourFocus=i;overlay.querySelector('.body').scrollTop=0;render()
    },'tourEvent33',!available)
   }).join('')+'</section>').join('')
  const focus=tourFocus??active
  return '<div class="tour33">'+result+(!q?P.badge(s,raceUI,false):'')+
   '<div class="cupSkill"><span>'+RivalModels.match().label+' class</span><select id="cupSkill" aria-label="Rival difficulty">'+skillNames.map((label,i)=>'<option value="'+i+'" '+(i===raceDifficulty?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
   (focus>=0?competition(focus):card(row('Island champion','★')+info('Your championship is complete. Replay any round to improve your time.')))+
   row('Driver standings',T.score(s)+' / 55 pts')+'<ol class="season33">'+standings+'</ol>'+
   info('Finish each round. P1 through P4 earn 5, 3, 2 or 1 point. Only your best result counts.')+
   (division<0?'':info(T.score(s)<need?'Earn '+(need-T.score(s))+' more points for '+T.divisions[division][4]+'. You can improve earlier finishes.':'Complete this division to earn your licence.'))+
   info('Win the two-lap Grand Prix and lead the standings with 36+ points to take the title and $35,000 bonus. Ties favor you.')+
   races+actions(button('Fleet',()=>open('Fleet')),button('Coast Cup',()=>open('Cup')))+'</div>'
 }
 let tourFocus=null
 function cupTeaser(){
  const n=CoastCup.total(s)
  return button('<span><small>LEVEL 1+ &nbsp; / &nbsp; PACIFICA</small><b>Coast Cup</b></span><span>'+n+' / 24 ★ &nbsp; ›</span>',()=>open('Cup'),'cupTeaser')
 }
 function runCup(i){
  const e=CoastCup.events[i]
  if(s.free||!e||e.need>CoastCup.total(s)||s.job||race||s.rental||trial||plane||s.island||endless)return
  cupResult=null;offer=null;online=false
  close();clearNav()
  const r=CoastCup.prepare(i)
  reset(...racePoint(r,0,r.mode?2.55:r.c===courses[0]?0:-2.55))
  stageRace(r)
 }
 function cupBoard(){
  const C=CoastCup,n=C.total(s),cardTitle=['race','line','rush','drift']
  const types=['Grid race','Precision','Time bank','Drift']
  const lock=s.island?'Fly back to Pacifica to race.':race?'Finish or leave your current race first.':
   s.job||s.rental||trial?'Finish your trip, rental or test drive first.':endless?'Return to Pacifica first.':''
  const next=C.prizes.find(([need])=>need>n)
  const prize=next?(next[0]-n)+' ★ to '+esc(defaults[next[1]].name):n<24?(24-n)+' ★ to the $40,000 bonus':'Perfect season'
  const c=cupResult
  const nextRace=C.events.findIndex((e,i)=>n>=e.need&&!s.cup?.[i]&&i!==c?.i)
  const result=!c||race?'':card(row(C.events[c.i].name,cupStars(c.stars))+
   info(c.detail+(c.extra?' · +'+c.extra+' new ★':''))+
   (c.amount?'<b>+'+money(c.amount)+' &nbsp; · &nbsp; +'+c.xp+' XP</b>':info('Try again for your first star.'))+
   (c.earned.length?info('Added to Fleet · '+c.earned.map(esc).join(', ')):'')+
   (c.bonus?info(money(c.bonus)+' bonus included'):'')+
   (c.unlocked.length?info('Unlocked · '+c.unlocked.join(' / ')):'')+
   actions(button('Retry',()=>runCup(c.i),'',!!lock),
    nextRace<0?'':button('Next event',()=>runCup(nextRace),'sunButton',!!lock),
    button('Fleet',()=>open('Fleet'))),'sky cupResult')
  const rows=C.events.map((e,i)=>{
   const earned=s.cup?.[i]||0,locked=e.need>n,type=types[cardTitle.indexOf(e.type)]
   return '<section class="cupRound '+(locked?'locked':'')+'">'+
    '<div class="cupRow"><span class="cupNumber">'+String(i+1).padStart(2,'0')+'</span><div><small>'+type+'</small><h3>'+e.name+'</h3></div>'+
    (locked?'<span class="cupLock">'+e.need+' ★</span>':cupStars(earned))+'</div>'+
    (locked?'':info(C.goal(e))+button((earned?'Replay':'Start')+' · '+courses[e.course].name,()=>runCup(i),i===nextRace?'sunButton':'',!!lock))+'</section>'
  }).join('')
  return '<div class="cupBanner"><small>Pacifica &nbsp; / &nbsp; 08 rounds</small><b>Coast Cup</b><span>'+n+' / 24 ★</span>'+
   '<progress max="24" value="'+n+'"></progress><em>'+prize+'</em></div>'+
   (c?.stars===3&&!race?Paddock.finish(s,'Gold finish',C.events[c.i].name):'')+
   result+button('Racing journey & qualifying  ›',()=>open('Journey'),'journeyLink33')+(lock?info(lock):'')+
   '<div class="cupSkill"><span>'+RivalModels.match().label+' class</span><select id="cupSkill" aria-label="Rival difficulty">'+
   skillNames.map((name,i)=>'<option value="'+i+'" '+(i===raceDifficulty?'selected':'')+'>'+name+'</option>').join('')+'</select></div>'+
   rows+'<h3>Prize garage</h3>'+C.prizes.map(([cost,k])=>card(row(esc(defaults[k].name),n>=cost?'Earned':cost+' ★'))).join('')+
   info('Your best stars in each round count. Prize cars go straight to Fleet. Already own one? Earn $5,000 instead. All 24 stars pay an extra $40,000.')
 }
 function seriesCard(){
  if(s.free||!floorLevel(10))return ''
  const left=courses.filter(c=>!s.series.includes(c.name))
  return card(row('Island championship',(courses.length-left.length)+' / '+courses.length)+info(left.length?'Win every race for a $25,000 championship bonus. Next up · '+left[0].name:'Season complete · $25,000 awarded')+
   (left.length?actions(button('Race in '+left[0].name,()=>{
    close();challenge=0;beginRace(left[0])
   },'sunButton',!!s.job||!!s.island||!!trial||!!s.rental)):''))
 }

 function jobCard(j,accepted){
  const points=j.path.map(loc),d=j.distance,rate=s.fast&&!s.free?12:1
  return card(row(T.services[j.kind],esc(j.type))+
   (accepted?info('Stop '+(j.stage+1)+' of '+points.length+'  ·  '+j.quality.toFixed(1)+' ★'):`<div class="cash">${money(j.base*rate)}</div><small>Guaranteed · up to ${money(j.tip*rate)} tip ${rate>1?"· 12× included":""}</small><progress id="expiry" value="${j.expires}" max="30"></progress>`)+
   shiftCard(j)+'<canvas id="offerMap" width="720" height="220" aria-label="Pickup and drop-off preview"></canvas>'+
   stats([['Route',miles(d)],['Estimate',ceil(j.eta/60)+' min'],[j.kind===3?'Freight':'Items / stops',j.cargo?j.cargo+' kg':j.kind===0?j.items:points.length],['Demand',j.surge.toFixed(2)+'×']])+
   '<div>'+points.map((p,i)=>`<div class="routePoint"><small>${i===0?'Pick up':i===points.length-1?'Drop off':'Stop '+i}${i<j.stage?' · Done':''}</small><h3>${p.name}</h3></div>`).join('')+'</div>'+
   info(esc(j.note))+(accepted?actions(link('Resume GPS',()=>{navigate(active());close()}),button('Cancel',()=>{cancel();render()},'endButton')):actions(button('Decline',()=>{offer=null;request();render()}),button('Accept · <span id="sec">'+ceil(j.expires)+'s</span>',accept,'seaButton'))),'sky')
 }
 function workTab(){
  const opts=kind===4?['City route','Airport arrivals','Airport departures']:kind===1?T.rides.map(t=>t[0]):kind===2?['5 stops','10 stops','20 stops','30 stops']:kind===0?['Nearby','Stacked · Lv 3','Grocery · Lv 3','Priority · Lv 8','Catering · Lv 12']:[]
  let why=requirement()
  return (!s.free&&!s.job&&!offer&&!race?cupTeaser():'')+(s.job?jobCard(s.job,true):`<div class="split"><h2>${T.services[kind]}</h2>${button(online?'Go offline':'Go online',()=>{online=!online;offer=null;if(online)request();render()},online?'endButton':'seaButton',!!why)}</div>`+
   '<select id="serviceApp" aria-label="Service">'+T.services.map((t,i)=>`<option value="${i}" ${i===kind?'selected':''}>${t}  ·  Lv ${T.requirements[i]}</option>`).join('')+'</select>'+
   (opts.length?'<select id="typeApp" aria-label="Order type">'+opts.map((t,i)=>`<option value="${i}" ${i===option?'selected':''} ${kind===0&&level()<[1,3,3,8,12][i]?'disabled':''}>${t}</option>`).join('')+'</select>':'')+
   (why?card(info(why)+actions(button('View fleet',()=>open('Fleet')))):offer?jobCard(offer,false):info('Go online for local requests. Park within 8 m of each marker and press E.')))+
   (!s.free&&!s.job&&!offer?shiftCard():'')+
   stats([['Accepted',round(s.accepts/max(1,s.offers)*100)+'%'],['Completed',round(s.completed/max(1,s.accepts)*100)+'%'],['Driver',s.stars.toFixed(2)+' ★'],['Earned',money(s.earn)],['SunDash',money(s.dashEarn)],['Per online hour',money(s.earn/max(.01,s.onlineTime/3600))]])+
   '<h3>Trip history</h3>'+history()
 }
 function history(){return s.history.slice(0,16).map(r=>card(row(esc(r.title),money(+r.amount))+info(Number(r.stars).toFixed(1)+' ★ · '+Number(r.points)+' XP'))).join('')||info('Complete a trip to see it here.')}
 function showroom(){return highlights.some(p=>p.type==="Fleet"&&p.i===s.island&&near(p)<22)}
 function servicePoint(){return showroom()|| s.garages.includes(s.island)&&T.yards.some(p=>near(p)<20)||T.stations.some(p=>p.i===s.island&&near(p)<23)||atGarage()||near(here())<100}
 function refill(){return serviceOrder(true,true)}
 function serviceOrder(filling,fixing){
  if(trial||s.rental||plane)return flash('Service is for your own vehicle')
  if(race&&!race.pitZone)return flash('Finish the event or stop in the pits')
  if((filling&&!servicePoint())||abs(speed)>.7||abs(lat)>.7)return flash('Park before requesting service')
  recordDamage()
  const fee=serviceFees(),work=fixing?fee.repair:0,cost=cents(work+(filling?fee.energy:0))
  if(!T.spend(s,cost))return flash('Insufficient balance · Need '+money(cost))
  if(fixing){
   if(s.repairs)delete s.repairs[s.car]
   if(s.bodywork)delete s.bodywork[s.car]
   if(s.serviceDue)delete s.serviceDue[s.car]
   if(!s.free)s.repairSpent=cents((s.repairSpent||0)+work)
   s.wear[s.car]=0;damageLast=0;repair()
   pressure=1;boostLock=false;dirty=true
  }
  if(filling)s.fuel[s.car]=1
  flash('Service complete · '+money(cost));persist();render()
 }
 function workshop(fee){
  const {gross,coverage,repair,energy,maintenance}=fee
  const parked=servicePoint(),route=()=>{navigate(fee.d);close()}
  if(s.free)return info(parked?'Free service':fee.d.name+' · '+miles(near(fee.d)))+
   actions(button(parked?'Fill & repair':'Route to fuel / EV',parked?refill:route))
  const stop=abs(speed)>.7||abs(lat)>.7,locked=!!trial||!!race&&!race.pitZone
  const detail=(label,value)=>'<div class="split"><span>'+label+'</span><b>'+value+'</b></div>'
  const total=cents(energy+repair)
  return card(row('Repair due',money(repair))+
   detail(gross&&!damage?'Previous estimate':damage&&damage<.005?'Body damage · &lt;1%':'Body damage · '+round(damage*100)+'%',money(gross))+
   (coverage?detail('Insurance','−'+money(coverage)):'')+
   detail('Wear and maintenance',money(maintenance))+
   (parked?detail('Energy · optional',money(energy)):'')+
   (locked?info(trial?'Return the test car first.':'Stop in the pits or finish this event.'):
    (stop?info('Stop the car to pay for service.'):repair>s.cash?info('You need '+money(cents(repair-s.cash))+' more for repairs.'):'')+
    actions(repair?button('Repair car · '+money(repair),()=>serviceOrder(false,true),'sunButton',stop||repair>s.cash):'',
     parked?button('Fill & repair · '+money(total),refill,'',stop||total>s.cash):
      button('Route to fuel · '+miles(near(fee.d)),route,'',!!race||!!s.job),
     parked&&energy&&repair?button('Energy only · '+money(energy),()=>serviceOrder(true,false),'',stop||energy>s.cash):'')),'repairBill')
 }
 function roadsideFix(){
  if(!breakdown())return
  if(abs(speed)>.7||abs(lat)>.7)return flash('Stop for roadside service')
  const fee=VehicleCondition.roadside(s)
  if(!T.spend(s,fee))return
  // Leave the collision estimate and a workshop visit outstanding.
  if(wear()>=1){
   // A temporary patch restores mobility without discounting overdue work.
   if(!s.free){
    s.serviceDue??={};s.serviceDue[s.car]=true
    s.repairSpent=cents((s.repairSpent||0)+fee)
   }
   s.wear[s.car]=.6
  }
  if(!fuel())s.fuel[s.car]=.06
  flash('Roadside service · '+money(fee));persist();render()
 }
 function maintenance(){
  if(!s.expenses)return info('Fuel and wear are off. Enable them in Career.')
  const remaining=max(0,ceil((1-wear())*ratings.interval))
  if(breakdown()){
   const issue=wear()>=1?ratings.fault:models[vehicle].ev?'Battery empty':'Out of fuel'
   return card(row(issue,'Power limited')+info('Stop for temporary repairs or emergency energy. Full service is available at a station.')+
    actions(link('Roadside fix · '+money(VehicleCondition.roadside(s)),roadsideFix)))
  }
  const advice=s.serviceDue?.[s.car]?'Temporary fix · Full service still due. ':wear()>=.85?'Workshop recommended · Reduced power. ':wear()>.5?'Workshop recommended. ':''
  return info(advice+'About '+remaining+' mi of normal driving until breakdown. Hard driving and crashes shorten this estimate.')
 }
 function buy(i){
  if(!s.free&&!s.owned.includes(i)){
   if(!floorLevel(T.limits[i])||!T.spend(s,T.prices[i]))return flash('Check your level and balance')
   s.owned.push(i)
  }
  if(!choose(i,false,s.car===i?edition:null))return
  online=false;offer=null;persist();close()
 }
 function saleValue(i){return cents(max(0,T.prices[i]*.67-bill(i).repair))}
 function sell(i){
  if(s.car===i||!s.owned.includes(i)||s.leases?.[i]||Company.busy(s,false,i)||trial)return
  if(s.company?.taxi)delete s.company.taxi.wear[i]
  s.owned.splice(s.owned.indexOf(i),1);s.cash=cents(s.cash+saleValue(i))
  for(const map of [s.bodywork,s.repairs,s.serviceDue,s.wear,s.fuel])if(map)delete map[i]
  persist();render()
 }
 function fleet(){
  const i=s.car,fee=serviceFees()
  if(s.rental)return row(name(i),'Contract rental')+info('Rental ends after one job. Your vehicle returns when the trip ends.')+actions(button('Return vehicle',()=>{returnRental();render()},'',!!s.job),button('Find work',()=>open('Work'),'sunButton'))
  return row(name(i),money(s.cash))+VehicleCondition.ratings(ratings,T.prices[i])+
   info('Repair cost covers 10% body damage before insurance. Reliability shows in-game miles between breakdowns.')+
   stats([['Energy',round(fuel()*100)+'%'],['Condition',round((1-wear())*100)+'%']])+maintenance()+
   workshop(fee)+actions(button('Customize',()=>{close();pause(true)}),button('Real cars',()=>{close();pause(true);$('pages').scrollTop=0},'sunButton'))+
   actions(...['Motor','Tires','Suspension','Brakes','Cooling',...(models[vehicle].ev||i>=16?[]:['Exhaust'])].map(k=>button((s.upgrades[i]?.includes(k)?'✓ ':'')+k,()=>{
    const a=s.upgrades[i]??=[]
    if(!a.includes(k)&&T.spend(s,450)){a.push(k);choose(i,false,edition);persist();render()}
   },'',s.upgrades[i]?.includes(k)||!!s.job)))+info('Kits cost $450 each. Motor adds power at the cost of reliability. Cooling extends service life. Brakes and suspension improve handling and durability.')+
   (s.free?'':actions(button('Taxi service',()=>open('Taxi'))))+fleetBoard()+Array.from({length:20},(_,j)=>j).sort((a,b)=>T.limits[a]-T.limits[b]).map(k=>{
    let working=Company.busy(s,false,k),mine=s.free||s.owned.includes(k),m=k===i?models[vehicle]:fleetSpec(k)
    const hire=({7:225,9:240,10:270,16:45,17:250,18:90,19:12})[k]
    return card(row(k<16?m.name:name(k),mine?k===i?'Driving':'Owned':'Level '+T.limits[k])+info(k<16?round(m.power/745.7)+' hp · '+m.mass+' kg · '+(m.ev?'Electric':'Petrol'):['Parcel service','Tractor · T to hitch','36 seats · E doors','Resort vehicle'][k-16])+
    VehicleCondition.ratings(k===i?ratings:VehicleCondition.stats(m,s.upgrades[k]),T.prices[k])+
    (mine&&bill(k).repair?info('Repair due · '+money(bill(k).repair)):'')+
    actions(button(working?'On shift':s.leases?.[k]?'On duty':mine?'Drive':'Buy '+money(T.prices[k]),()=>buy(k),'sunButton',working||(!mine&&!floorLevel(T.limits[k]))||!!s.job||!!trial||!!s.leases?.[k]),
     !s.free&&mine&&i!==k?button('Sell '+money(saleValue(k)),()=>sell(k),'',working||!!s.job||!!trial||!!s.leases?.[k]):!mine?button('Test 60 s',()=>{trial={car:i,left:60};choose(k);close()},'',!!s.job||!!trial):'',
     !mine&&hire?button('Rent 1 trip · '+money(hire),()=>rent(k,hire),'',!!s.job||!!trial||!floorLevel(T.limits[k])):''))
   }).join('')
 }


 function passportLink(){
  return button('<span>Scenic passport</span><span>'+Passport.count(s)+' / '+Passport.total+' &nbsp; ›</span>',()=>open('Passport'),'passportLink')
 }
 function profile(){
  let value=(list,label,cost,minLevel)=>button(list.includes(s.island)?label+' owned':label+' · '+money(cost),()=>{
   if(T.spend(s,cost)){list.push(s.island);persist();render()}else flash('Insufficient balance')
  },'',list.includes(s.island)||!floorLevel(minLevel))
  return row(s.free?'Free Roam':T.rank(s)[1],s.free?'All vehicles':'Lv '+level())+
   (s.free?'':`<progress value="${s.xp%100}" max="100"></progress>`)+
   (s.free?'':Paddock.badge(s,raceUI))+
   (s.free?'':Business.links(s,button,open)+passportLink())+
   stats([['Balance',money(s.cash)],['Experience',s.xp+' XP'],['Miles driven',s.miles.toFixed(1)],['Miles flown',s.airMiles.toFixed(1)],['Pilot rating',s.airStars.toFixed(2)+' ★'],['Expenses',money(s.costs)]])+
   actions(link('Save',()=>persist(true)),s.free?'':button('Export',exportSave),s.free?'':button('Import',importSave))+
   actions(button('Main menu',startMenu),button('Race events',()=>{close();pause(true);selectTab(2)},'',!!s.job||!s.island&&level()<10))+
   actions(s.free?button('Fuel & wear '+(s.expenses?'on':'off'),()=>{s.expenses=!s.expenses;persist();render()}):button('Accelerated '+(s.fast?'on':'off'),()=>{s.fast=!s.fast;persist();render()}),button(s.insurance?'Insured':'Insure · $650',()=>{if(T.spend(s,650)){s.insurance=true;persist();render()}},'',s.insurance))+
   (s.free?'':card(row('Repair due',money(bill().repair))+
    info('Spent on repairs · '+money(s.repairSpent||0))+
    info('Insurance covers 90% of collision costs above $250. Resetting keeps the damage. Selling deducts unpaid repairs from the offer.')+
    actions(button('View bill in Fleet',()=>open('Fleet')))))+
   (s.free?'':cupTeaser())+seriesCard()+card(row('Local storage',s.island?'Aurelia':'Pacifica')+info('Garage adds a service bay at the local distribution center. Private hangar waives aircraft fuel costs.')+actions(value(s.garages,'Garage',4800,3),value(s.hangars,'Hangar',38000,20)))+
   T.levels.map(([n,title,text])=>card(row(title,(floorLevel(n)?'✓ ':'')+'Lv '+n)+info(text))).join('')
 }
 let filter='All',query=''
 function directory(){
  const items=T.locations.concat(Aurelia.poi).filter(p=>p.i===s.island&&(filter==='All'||p.type===filter||filter==='Explore'&&p.kind)&&(!query||p.name.toLowerCase().includes(query)))
  items.sort((a,b)=>near(a)-near(b))
  return items.slice(0,40).map(p=>button(`<span>${p.name}<br><small>${p.type} · ${miles(near(p))}</small></span><span class="mint">${p.type==='Food'?T.demand(p,islandHour,rain).toFixed(2)+'×':'↗'}</span>`,()=>{navigate(p);close()},'listPoint',!!plane)).join('')||info('No matching destinations nearby.')
 }
 // This is a ground move in Free Roam. Never run flight settlement or
 // replace the vehicle, garage or Career save when changing islands.
 const canReturn=()=>started&&s.free&&s.island===1&&!plane&&!s.job&&!s.rental&&!trial&&!race
 function returnToPacifica(){
  if(!canReturn())return
  if(!$('gpsPane').hidden)gps(false)
  if(!overlay.hidden)close()
  clearNav()
  // Offer addresses and the directory filters belong to the old island.
  offer=null;shiftTime=0;query='';filter='All';hold=0;doors=false
  guardLoad()
  s.island=0
  Lands.invalidate()
  reset(...T.downtown)
  if(trailer)trailer.a=yaw
  persist()
  flash('Downtown · Pacifica')
 }
 function world(){
  if(plane){
   const p=plane
   return '<canvas id="islands" class="world" width="1100" height="350"></canvas>'+
    stats([['Destination',T.code(1-p.from)+' · RWY '+A.runwayName(p.lane,p.from)],['To reference',miles(abs(p.remaining))],['Course error',round(p.crossTrack||0)+' m'],['To touchdown',miles(max(0,p.rangeToAim??(p.remaining-p.length/2+A.aimOffset)))]])+
    '<h3>Runway and taxiways</h3><canvas id="fieldPlan" width="690" height="251"></canvas>'+
    actions(button('Flight controls',()=>open('Flight')),link('Resume flight',close))
  }
  return `<canvas id="islands" class="world" width="1100" height="350"></canvas>`+
  (s.free&&s.island?actions(button('Teleport to Pacifica',returnToPacifica,'seaButton',!canReturn()))+
   info(canReturn()?'Go straight to Downtown with your current vehicle.':'Finish your current activity before returning to Pacifica.'):
   info(s.unlocked?(s.free?'Fly to Aurelia. You can teleport back in Free Roam.':'Aurelia unlocked · Air travel required both ways.'):'Aurelia Island · '+T.gap/T.mile+' mi. Complete your first landing at AUR to unlock.'))+
  (s.free?'':passportLink())+actions(button('Island GPS',()=>{close();gps(true)},'',!!plane),button('Route to '+T.code(s.island),()=>{navigate(here());close()},'sunButton',!!plane))+
  `<div class="split"><input id="lookup" aria-label="Search addresses" placeholder="Street, shop, stop…" value="${esc(query)}"><select id="category" aria-label="Category">${['All',...(s.island?['Explore']:[]),'Food','Airport','Home','Estate','Resort','Cargo','Service','Bus','Fleet','Hangar','Golf','Racing'].map(n=>'<option '+(filter===n?'selected':'')+'>'+n+'</option>').join('')}</select></div><div id="listing">${directory()}</div>`
 }
 function chart(){
  const b=$('islands').getContext('2d')
  if(!b)return
  const k=.025,r=115,t=left=>left?229:847
  const center=plane?.center??(T.Z+A.runways[lane][0]),rwy=r+(T.Z-center)*k
  // Draw the route, fixes and player through one transform. Preserve the
  // local airport scale to the seawalls and enlarge only the crossing.
  function projected(u,v){
   const d=u-T.P,edge=2350
   const px=d<edge?229+d*k:d>T.gap-edge?847+(d-T.gap)*k:
    229+edge*k+(d-edge)*(618-2*edge*k)/(T.gap-2*edge)
   const zScale=k+(.085-k)*clamp((min(d,T.gap-d)-edge)/450,0,1)
   return [px,rwy+(center-v)*zScale]
  }
  const ocean=b.createLinearGradient(0,0,1100,350)
  ocean.addColorStop(0,'#15455a');ocean.addColorStop(.65,'#0a2032');ocean.addColorStop(1,'#163346')
  b.fillStyle=ocean;b.fillRect(0,0,1100,350)
  for(let j=0;j<23;j++){b.fillStyle='#96bad311';b.fillRect(j*51,0,1,350);b.fillRect(0,j*51,1100,1)}
  const label=(s,u,v,n,c)=>{b.fillStyle=c;b.textAlign='center';b.font='bold '+n+'px Inter, Arial';b.fillText(s,u,v)}
  const dot=(u,v,r,c)=>{b.fillStyle=c;b.beginPath();b.arc(u,v,r,0,tau);b.fill()}
  for(let i=0;i<2;i++){
   const locked=i&&!s.unlocked,X=T.field(i)
   b.save();b.translate(t(!i),r);b.scale(k,-k);b.translate(-X,-T.Z)
   const block=(u,v,w,d,tint)=>{
    b.fillStyle=locked?'#465d6d':tint
    b.lineWidth=104;b.strokeStyle=locked?'#8291a288':'#57c5d07a'
    b.strokeRect(u,v,w,d);b.fillRect(u,v,w,d)
   }
   if(i){
    block(X+2320,T.Z-3260,6930,6520,'#3e7767')
    if(!locked){
     b.fillStyle='#56717c';b.fillRect(X+2320,T.Z-3260,1200,6520)
     b.fillStyle='#4d966f';b.fillRect(X+4920,T.Z-3260,1230,6520)
     Aurelia.map(b,k,true)
    }
   }else{
    block(-1500,-2934,3000,3112,'#486679')
    block(-1500,509,3000,6000,'#3b715c')
    block(1430,4060,340,46,'#99b4ad')
    // Include the raceway and the club on the same land as their GPS roads.
    if(typeof Peninsula!=='undefined'){
     block(-3750,509,2250,3001,'#366454')
     b.fillStyle='#548459';b.fillRect(-3750,509,2250,443)
     b.strokeStyle='#f2deb5';b.lineWidth=43;b.beginPath()
     for(const [X,Z] of Peninsula.main)b.lineTo(X,Z)
     b.stroke()
    }
   }
   block(X-2350,T.Z-2100,4700,4305,'#416476')
   if(!locked){
    b.strokeStyle='#c0ded27f';b.lineWidth=23;b.beginPath()
    for(let [a,d] of edges){
     if(+(a[0]>(T.P+T.U)/2)!==i)continue
     if(i&&a[0]>X+4770&&a[1]<T.Z-2510)continue
     b.moveTo(...a);b.lineTo(...d)
    }
    b.stroke()
    for(let [v,len] of A.runways){
     b.fillStyle=v===center-T.Z?'#ffd076':'#b6ccd7'
     b.fillRect(X-len*.5,T.Z+v-50,len,100)
    }
    for(let place of highlights){
     if(place.i!==i||!['Fleet','Service','Resort','Racing','Cargo'].includes(place.type))continue
     dot(place.x,place.z,111,place.type==='Fleet'?'#81f7dd':place.type==='Resort'?'#ffd074':'#c1e7fe')
    }
    if(s.job&&s.island===i)for(let id of s.job.path.slice(s.job.stage)){
     const q=loc(id);dot(q.x,q.z,173,'#ffa34c')
    }
   }
   b.restore()
  }
  b.strokeStyle='#ffbd5d';b.lineWidth=2.8;b.setLineDash([9,9]);b.beginPath()
  const via=plane?.via??airway,from=plane?.from??s.island
  const lineAt=t=>projected(T.P+t*T.gap,center+A.deviation((from?1-t:t)*T.gap,via))
  b.moveTo(229,rwy)
  for(let j=1;j<=72;j++)b.lineTo(...lineAt(j/72))
  b.stroke();b.setLineDash([])
  for(let t of A.fixes.map(d=>d/T.gap)){
   const [u,v]=lineAt(from?1-t:t)
   dot(u,v,5.5,'#ffcc80');dot(u,v,2.8,'#102e40')
  }
  for(let u of [229,847]){
   dot(u,rwy,9,'#f3c675');dot(u,rwy,5,'#142835')
  }
  label('PACIFICA',159,30,22,'#daf6fb');label('PCA',227,rwy-20,16,'#fff')
  label(s.unlocked?'AURELIA':'AURELIA  /  LOCKED',932,261,21,'#daf6fb')
  if(s.unlocked)label('AUR',847,rwy-20,16,'#fff')
  else{
   b.lineWidth=5;b.strokeStyle='#dfe7ef';b.beginPath();b.arc(931,101,12,PI,2*PI);b.stroke()
   b.fillStyle='#dfe7ef';b.fillRect(913,101,36,29)
   dot(931,114,4,'#14273c')
  }
  label((A.routeLength(via)/T.mile).toFixed(2)+' MI',541,36,30,'#ffcf85')
  label(A.routes[via].toUpperCase()+'   /   '+(A.routeLength(via)/1000).toFixed(2)+' KM',541,219,17,'#dee7ee')
  const [u,v]=projected(x,z)
  if(!endless){
   b.save();b.translate(clamp(u,16,1084),clamp(v,16,334));b.rotate(yaw);dot(0,0,19,'#072537e6')
   if(plane){
    b.fillStyle='#75ffdf';b.beginPath()
    for(const [px,py] of [[0,-17],[2,-12],[2,-4],[16,4],[16,7],[2,3],[2,11],[7,14],[7,16],[0,14],[-7,16],[-7,14],[-2,11],[-2,3],[-16,7],[-16,4],[-2,-4],[-2,-12]])b.lineTo(px,py)
    b.closePath();b.fill()
   }else{
   b.beginPath();b.moveTo(0,-16);b.lineTo(10,11);b.lineTo(0,6);b.lineTo(-10,11);b.closePath();b.fillStyle='#65f7da';b.fill()}b.restore()
  }
  label(plane?A.runwayName(plane.lane,plane.from)+'   /   '+plane.phase.toUpperCase():s.unlocked?'BOTH ISLANDS OPEN':'FIRST LANDING REQUIRED',541,260,21,'#7ee0cb')
  label(plane?miles(abs(plane.remaining))+' to '+T.code(1-plane.from)+' reference':'Schematic · '+T.gap/T.mile+' miles between airport centers',541,292,17,'#b7ccda')
 }

 function render(){
  const restoreY=overlay.querySelector('.body')?.scrollTop||0
  choices=[];overlay.hidden=false;overlay.className=''
  const tabs=page==='starter'?[]:plane?['Flight','World']:['Work',...(s.free?[]:['Cup']),'Fleet','Flight','World','Career']
  const agency=page==='Taxi'||page==='Airline'
  const current=agency||['Passport','Journey','Driver'].includes(page)?'Career':page
  const html=agency?Business.desk(s,page==='Airline',{button,card,row,actions,info,esc,money,open,persist,render,trial}):
   page==='Passport'?Passport.menu(s,button,navigate,close,persist,render):
   page==='Journey'?journey():page==='Driver'?Paddock.editor(s,raceUI):
   page==='starter'?starter():page==='Cup'?cupBoard():page==='Work'?workTab():
   page==='Fleet'?fleet():page==='World'?world():page==='Flight'?hangar():profile()
  overlay.innerHTML=`<div class="sheet ${page==='World'?'wideSheet':''}"><div class="sheetHead"><div class="split"><div><small>${s.free?'Sundrive · coast to coast':'Sundrive · level '+level()}</small><h3>${page==='starter'?'New Career':plane?A.types[plane.id].name:s.free?'Free Roam':money(s.cash)}</h3></div>${button('✕',page==='starter'?startMenu:close)}</div>${tabs.length?'<div class="tabs">'+tabs.map(t=>button(t,()=>open(t),t===current?'selected':'')).join('')+'</div>':''}</div><div class="body">${html}</div></div>`
  overlay.querySelector('.selected')?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  if(page==='Work'&&(s.job||offer))tripSketch(s.job||offer)
  if(agency)Business.setup(s,page==='Airline',money,esc)
  if(page==='Driver')Paddock.setup(s)
  if($('cupSkill'))$('cupSkill').onchange=e=>{
   selectRaceSkill(+e.target.value)
   if(page==='Journey'){tourResult=null;render()}
  }
  if($('serviceApp'))$('serviceApp').onchange=e=>{kind=+e.target.value;option=0;online=false;offer=null;render()}
  if($('typeApp'))$('typeApp').onchange=e=>{option=+e.target.value;offer=null;if(online)request();render()}
  if(page==='World'){
   chart()
   $('islands').onclick=e=>{
    if(plane||endless)return
    const b=e.currentTarget.getBoundingClientRect(),u=(e.clientX-b.left)/b.width
    if((s.island?u>.67:u<.33)){close();gps(true);entireMap()}
   }
   if(plane){fieldPlan();return}
   $('category').onchange=e=>{filter=e.target.value;render()}
   const offset=choices.length-$('listing').querySelectorAll('button').length
   $('lookup').oninput=e=>{query=e.target.value.toLowerCase();choices.length=offset;$('listing').innerHTML=directory()}
  }
  if(page==='Flight')setupControls()
  if(restoreY)overlay.querySelector('.body').scrollTop=restoreY
 }
 function guide(){
  if(!started||page||plane||race||paused){work.hidden=true;return}
  let msg='',j=s.job
  if(breakdown())msg='E · Roadside fix · '+(wear()>=1?ratings.fault:models[vehicle].ev?'Battery empty':'Out of fuel')
  else if(j){
   let p=active()
   if(near(p)>8){
    if(!destination||clock-lastNavJob>12&&metric(destination,[p.x,p.z])>18){navigate(p);lastNavJob=clock}
    const left=destination?max(near(p),routeLength):near(p)
    let eta=max(1,ceil(left/710))+' min'
    if(!s.free&&!j.interval&&(s.shiftGoals||0)%3&&j.elapsed<=j.eta)eta=shiftClock(j)+' left'
    msg=(j.stage+1)+'/'+j.path.length+' · '+p.name+' · '+(left>1500?miles(left):round(left)+' m')+' · '+eta
   }else msg=abs(speed)>.55?'Park in the marked bay':j.elapsed<j.wait?'Pickup in '+ceil(j.wait-j.elapsed)+' s':j.ready>j.elapsed?'Preparing · '+ceil(j.ready-j.elapsed)+' s':j.kind===4?doors?hold>0?'Boarding…':'E · Close doors':'E · Open doors':j.stage?'E · Complete stop':'E · Collect'
   if(j.interval&&j.stage&&near(p)>8){
    const t=round(j.started+j.interval*j.stage-j.elapsed)
    msg+='   ·   '+(t>0?t+' s to stop':-t+' s late')
   }
   if(j.kind===3&&j.stage&&!trailer)msg='T · Attach trailer'
  }else if(near(here())<60)msg='E · Flight school & departures'
  else if(showroom())msg='E · Dealership'
  else if(servicePoint())msg='E · Service / charge'
  else if(offer)msg='P · '+T.services[offer.kind]+' · '+money(offer.base*(s.fast&&!s.free?12:1))+' · '+ceil(offer.expires)+'s'
  else if(trial)msg='Test drive · '+ceil(trial.left)+'s'
  else if(!s.free&&clock<fareUntil)msg=fareNotice
  else if(!s.free)msg=Passport.guide(s)||'P · Level '+level()+'   /   '+money(s.cash)+'   /   '+round(fuel()*100)+'%'
  work.hidden=!msg;document.body.classList.toggle('working',!!msg)
  if(work.textContent!==msg)work.textContent=msg
 }
 function tick(dt){
  if(!started||document.hidden)return
  if(page==='Work'||!paused){
   if(online)s.onlineTime+=dt
   if(offer){
    offer.expires-=dt
    if(offer.expires<=0){offer=null;request();if(page==='Work')render()}
    if($('sec')&&offer){$('sec').textContent=ceil(offer.expires)+'s';$('expiry').value=offer.expires}
   }else if(online&&!s.job&&(shiftTime-=dt)<=0){request();if(page==='Work')render()}
  }
  if(paused)return
  if(!s.free&&s.company){
   const before=s.cash,taxi=s.company.taxi?.trips,air=s.company.air?.trips
   if(Company.tick(s,dt)){
    const t=taxi!==s.company.taxi?.trips,a=air!==s.company.air?.trips
    fareNotice=t||a?(t&&a?'Companies':a?s.company.air.name:s.company.taxi.name)+'  +'+money(s.cash-before):'Shift ended · Check your company'
    fareUntil=clock+3
    persist()
   }
  }
  if(clock-lastSave>8){lastSave=clock;persist()}
  if(plane){
   flightAudio()
   if((menuClock-=dt)<0){
    menuClock=.12
    for(const button of $('airStrip').children){
     const k=button.dataset.air
     const flag=({electric:'battery',start:'engine',autopilot:'ap',brake:'brake',gear:'gear',flaps:'flaps'})[k]
     if(flag){
      button.classList.toggle('on',!!plane[flag])
      button.setAttribute('aria-pressed',String(!!plane[flag]))
     }
    }
   }
   return
  }
  if(s.island)Aurelia.discover()
  if(!s.free&&!endless&&!trial&&!race&&!s.job){
   const reward=Passport.tick(s,dt,navigate)
   if(reward){flash(reward);persist()}
  }
  hold=max(0,hold-dt)
  if(trial&&(trial.left-=dt)<=0){const k=trial.car;trial=null;choose(k);flash('Test drive complete')}
  const j=s.job,d=abs(speed)*dt,hit=max(0,damage-damageLast)
  damageLast=damage;s.miles+=d/T.mile;s.hours+=dt/3600
  if(s.leases&&!trial&&d>0)for(const id in s.leases)s.leases[id].left=max(0,s.leases[id].left-dt)
  recordDamage()
  if(roadWear()){
   const prior=wear(),energy=fuel()
   s.fuel[s.car]=max(0,fuel()-d/(s.car===17?300000:480000)*(1+abs(longAcc)*.14+speed*speed*.00028))
   s.wear[s.car]=VehicleCondition.advance(ratings,prior,d/T.mile,hit,longAcc,omega*speed,abs(speed)/(models[vehicle].limit||78))
   if(breakdown()&&prior<1&&energy>0){flash('Power limited · Stop for roadside service');persist()}
   else if(prior<.85&&wear()>=.85)flash('Service soon · Reduced power')
   else if(prior<=.5&&wear()>.5)flash('Workshop recommended · Open Fleet')
  }
  if(j){
   j.elapsed+=dt;j.travel+=d
   j.quality=clamp(j.quality-dt*.031*(max(0,abs(longAcc)-4)+max(0,abs(omega*speed)-5))-hit*3,1,5)
   if(j.kind===3&&trailer&&speed<-.3&&near(active())<14)j.reversed=true
   if(j.cancel&&j.stage===0&&j.elapsed>j.cancel){cancel('Customer cancelled');return}
   if(j.kind===3&&j.stage&&!trailer&&near(loc(j.path[0]))>30){cancel('Cargo left at depot');return}
  }
  guide()
 }
 function roadStep(dt){
  if(!started)return
  let v=models[vehicle]
  if(s.car===17)v.mass=8400+(trailer?trailer.mass:0)
  if(trailer)trailer.a+=dt*speed*sin(yaw-trailer.a)/7.4
  if(doors||hold>0)speed=lat=0
  if(s.upgrades[s.car]?.includes('Brakes')&&brakePressure>.1)speed*=exp(-dt*.22*brakePressure)
 }
 function hitch(){
  if(s.car!==17||abs(speed)>.7)return flash('Stop the semi to couple')
  if(!trailer&&s.job?.kind===3&&near(loc(s.job.path[0]))>14)return flash('Return to the loading bay')
  trailer=trailer?null:{a:yaw,mass:2500+(s.job?.cargo||0)}
  flash(trailer?'Trailer coupled':'Trailer detached')
 }


 const flightKeys={thrust:'w',idle:'s',up:'arrowdown',down:'arrowup',left:'arrowleft',right:'arrowright',rudderL:'a',rudderR:'d',gear:'g',flaps:'f',brake:' ',autopilot:'b',start:'i',electric:'o',spoilers:'x',reverse:'r',camera:'c',radio:'t',lights:'k'}
 let inputs={},flightPointer=null,flightNotice='',callTimer=0,atc=0,lastAltitude=0,voice=true,axes=[0,1,2],look=0
 // Tilt is opt-in per flight. Only control preferences survive a departure.
 function createAirTilt(){
  const key='sundrive.flight.tilt.1',rad=PI/180
  const stick={roll:0,pitch:0}
  let sensitivity=100,invert=false,phase='off',generation=0,permissionTimer
  let rotation=0,settle=0,deadline=0,lastSample=0,stableSince=0,count=0
  let centerRoll=0,centerPitch=0,roll=0,pitch=0,wasAP=false
  let oriented=-Infinity,gravitySign=0,gx=0,gy=0,gz=0
  let hint='',until=0
  try{
   const settings=JSON.parse(localStorage.getItem(key))
   if(Number.isFinite(settings?.sensitivity))sensitivity=clamp(settings.sensitivity,50,175)
   invert=settings?.invert===true
  }catch{}
  function save(){
   try{localStorage.setItem(key,JSON.stringify({sensitivity,invert}))}catch{}
  }
  function state(value,message='',duration=0){
   phase=value;hint=message;until=duration?performance.now()+duration:Infinity
   stick.roll=stick.pitch=0
   const active=phase!=='off'
   document.body.classList.toggle('tiltActive',active)
   $('tiltToggle').setAttribute('aria-pressed',String(active))
   $('tiltToggle').classList.toggle('pending',phase==='permission'||phase==='centering')
   $('tiltCenter').hidden=!active
   $('tiltCenter').disabled=phase==='permission'
  }
  function disconnect(){
   window.removeEventListener('deviceorientation',read)
   window.removeEventListener('devicemotion',motion)
   window.removeEventListener('orientationchange',rotate)
   window.screen?.orientation?.removeEventListener?.('change',rotate)
  }
  function stop(message=''){
   generation++;clearTimeout(permissionTimer)
   disconnect()
   state('off',message,5500)
  }
  function suspend(){
   // A native permission sheet can blur the game before the promise settles.
   if(phase==='ready'||phase==='centering'){
    disconnect()
    state('paused')
   }
  }
  function screenAngle(){
   const angle=window.screen?.orientation?.angle??window.orientation??0
   return Number.isFinite(angle)?((angle%360)+360)%360:0
  }
  function center(delay=60){
   if(phase!=='centering'&&phase!=='ready')return
   rotation=screenAngle();settle=performance.now()+delay;deadline=settle+3500
   oriented=-Infinity;gravitySign=0
   count=lastSample=0
   state('centering','Hold still to center tilt')
  }
  function rotate(){center(220)}
  function connect(){
   if(paused||document.hidden){state('paused');return}
   phase='centering';center(0)
   if(window.DeviceOrientationEvent)window.addEventListener('deviceorientation',read)
   if(window.DeviceMotionEvent)window.addEventListener('devicemotion',motion)
   window.addEventListener('orientationchange',rotate)
   window.screen?.orientation?.addEventListener?.('change',rotate)
  }
  async function toggle(){
   if(phase!=='off')return stop('Tilt off · Touch controls ready')
   if(!plane||plane.failed||plane.secured||paused||document.hidden)return
   if(window.isSecureContext===false)return stop('Tilt needs HTTPS · Touch controls ready')
   const orientation=window.DeviceOrientationEvent,motion=window.DeviceMotionEvent
   const sensor=orientation?.requestPermission?orientation:motion?.requestPermission?motion:orientation||motion
   if(!sensor)return stop('Tilt unavailable · Use touch controls')
   const token=++generation
   try{
    if(typeof sensor.requestPermission==='function'){
     state('permission','Allow motion access to use tilt')
     permissionTimer=setTimeout(()=>stop('No response · Tap Tilt to retry'),20000)
     // iOS requires this call in the activating tap, before any await.
     const access=await sensor.requestPermission()
     if(token!==generation)return
     clearTimeout(permissionTimer)
     if(access!=='granted')return stop('Motion access denied · Use touch controls')
    }
    connect()
   }catch{
    if(token===generation)stop('Motion access blocked · Use touch controls')
   }
  }
  const delta=(value,zero)=>(value-zero+540)%360-180
  function read(e){
   if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||abs(e.beta)>180||abs(e.gamma)>90)return
   // The last row of the Z-X-Y rotation matrix gives world up in device
   // coordinates. This avoids the Euler flip near vertical and ignores yaw.
   const b=e.beta*rad,g=e.gamma*rad
   oriented=performance.now();gravitySign=0
   gx=-cos(b)*sin(g);gy=sin(b);gz=cos(b)*cos(g)
   measure(gx,gy,gz,oriented)
  }
  function motion(e){
   // Some browsers only emit orientation events when the angle changes.
   // Fall back to gravity on a quiet stream or an accelerometer-only phone.
   const t=performance.now(),g=e.accelerationIncludingGravity,v=e.acceleration
   if(t-oriented<240||t-settle<240||!g||!Number.isFinite(g.x)||!Number.isFinite(g.y)||!Number.isFinite(g.z))return
   const x=g.x-(v?.x??0),y=g.y-(v?.y??0),z=g.z-(v?.z??0),norm=hypot(x,y,z)
   if(!(norm>7.6&&norm<12.1))return
   if(!gravitySign){
    // Match the last valid orientation. With no reference, calibrate in
    // a normal screen-up or upright grip on either accelerometer convention.
    const signed=Number.isFinite(oriented)?gx*x+gy*y+gz*z:abs(z)>2?z:x*sin(rotation*rad)+y*cos(rotation*rad)
    gravitySign=signed<0?-1:1
   }
   const weight=!count||t-lastSample>180?1:1-Math.exp(-(t-lastSample)/65)
   gx+=(gravitySign*x/norm-gx)*weight
   gy+=(gravitySign*y/norm-gy)*weight
   gz+=(gravitySign*z/norm-gz)*weight
   measure(gx,gy,gz,t)
  }
  function measure(x,y,z,t){
   if(t<settle||paused||document.hidden)return
   if(screenAngle()!==rotation){rotate();return}
   if(phase==='ready'&&t-lastSample>900)center(0)
   const a=rotation*rad
   const right=x*cos(a)-y*sin(a),top=x*sin(a)+y*cos(a)
   if(abs(right)>.99)return
   roll=Math.atan2(-right,hypot(top,z))/rad
   pitch=Math.atan2(top,z)/rad
   if(phase==='centering'){
    if(!count||t-lastSample>350||abs(roll-centerRoll)>2.4||abs(delta(pitch,centerPitch))>2.4){
     centerRoll=roll;centerPitch=pitch;count=1;stableSince=t
    }else{
     count++
     centerRoll+=(roll-centerRoll)/count
     centerPitch+=delta(pitch,centerPitch)/count
    }
   }
   lastSample=t
  }
  function response(degrees,travel){
   const u=clamp((abs(degrees)-1.6)*sensitivity/(100*travel),0,1)
   return Math.sign(degrees)*u*(.55+.45*u)
  }
  function step(dt){
   if(phase==='off'||phase==='permission')return
   if(paused||document.hidden){suspend();return}
   if(phase==='paused')connect()
   const t=performance.now()
   if(phase==='centering'){
    // A stationary phone may report a single fresh pose. Finish the hold
    // on the simulation clock instead of waiting for another movement.
    if(count&&t-stableSince>=180&&t-lastSample<350){
     wasAP=plane.ap
     state('ready',wasAP?'AP has control · Tilt waits for manual flight':
      'Tilt ready · '+(invert?'Push forward':'Pull back')+' to climb · Lean to bank',4500)
    }else if(t>deadline)stop(count?'Hold still and tap Tilt to retry':'No tilt signal · Touch controls ready')
    return
   }
   const age=t-lastSample
   if(age>2600){stop('Tilt signal lost · Tap Tilt to retry');return}
   if(plane.ap){
    if(!wasAP)state('ready','AP has control · Tilt paused',3500)
    wasAP=true
    return
   }
   if(wasAP){center();return}
   // Time-based smoothing runs at the physics rate, independent of the
   // sensor and display rates. A stalled stream must release both axes.
   const gain=1-Math.exp(-dt/.075),live=clamp((550-age)/200,0,1)
   stick.roll+=(live*response(roll-centerRoll,23)-stick.roll)*gain
   stick.pitch+=(live*response(delta(pitch,centerPitch),17)*(invert?-1:1)-stick.pitch)*gain
   return stick
  }
  function settings(){
   return '<section class="box" id="tiltSettings">'+row('Phone tilt',phase==='off'?'Off':'On')+
    info('Tap Tilt in flight and hold still. Lower either edge to bank. Tap Center after changing grip. AP takes priority.')+
    '<label class="split" for="tiltGain">Sensitivity<output id="tiltValue">'+sensitivity+'%</output></label>'+
    '<input id="tiltGain" type="range" min="50" max="175" step="5" value="'+sensitivity+'">'+
    '<button id="tiltInvert" aria-pressed="'+invert+'">Invert pitch</button></section>'
  }
  function setup(){
   const gain=$('tiltGain'),flip=$('tiltInvert')
   if(!gain)return
   gain.oninput=()=>{sensitivity=+gain.value;$('tiltValue').textContent=sensitivity+'%'}
   gain.onchange=save
   const label=()=>{
    flip.setAttribute('aria-pressed',String(invert))
    flip.textContent='Invert pitch · '+(invert?'On':'Off')
   }
   flip.onclick=()=>{invert=!invert;label();save()}
   label()
  }
  return {toggle,center,stop,suspend,step,settings,setup,
   get message(){return hint&&performance.now()<until?hint:''},
   get active(){return phase==='ready'},stick}
 }
 const airTilt=createAirTilt()
 const assistedStart='Tap ATC, AP, then Brake for assisted takeoff.'
 function say(text){
  flightNotice=text;callTimer=6
  if(voice&&!mute&&mixLevels.navigation>0&&typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined'){
   try{const m=new SpeechSynthesisUtterance(text);m.rate=1.17;m.volume=.46*volume*mixLevels.navigation;speechSynthesis.cancel();speechSynthesis.speak(m)}catch{}
  }
 }

 const gates=[18,20,25,25,30,20,20,20,25,20]
 let lane=0,longTaxi=true,airway=0
 function loadPlan(m){
  const payload=contract===2?round(m.mass*.055):[3,4,9].includes(contract)?min(round(m.mass*.051),[172,6192,3182,86,11180,27950,50568][m.id]):0
  const label=contract===2?payload+' kg cargo':payload?max(1,floor(payload/86))+' passengers':contract===8?'Ferry flight · empty cabin':'Pilot only'
  return {payload,label}
 }
 function brief(){
  const code=A.runwayName(lane,s.island),len=A.runways[lane][1]
  return '<label>Ocean route<select id="airway">'+A.routes.map((name,j)=>'<option value="'+j+'" '+(j===airway?'selected':'')+'>'+name+' · '+miles(A.routeLength(j))+'</option>').join('')+'</select></label>'+
    info(A.fixNames[airway].join(' → ')+' → '+code)+
    '<label>Runway pair<select id="strip">'+A.runways.map(([offset,d],j)=>'<option value="'+j+'" '+(j===lane?'selected':'')+'>'+A.runwayName(j,s.island)+' · '+round(d*3.28084).toLocaleString()+' ft</option>').join('')+'</select></label>'+
    '<canvas id="fieldPlan" width="690" height="251" aria-label="Airfield and selected runway"></canvas>'+
    info('RWY '+code+' · '+len.toLocaleString()+' m · '+(s.island?'270° west':'090° east')+' · '+T.code(s.island)+' to '+T.code(1-s.island))+
    info(['Start the engine, call tower and take off. Pass 400 ft, then land and stop at AUR to earn your license.','Fly a private transfer. Keep bank angles gentle.','Carry a secured cargo load. Allow extra takeoff distance.','Passenger schedule. Fly smoothly to protect your rating.','Jet charter. Requires a Nova 4 or Meridian 7.','Aim for touchdown below 1.7 m/s for full pay.','Use runway lights to approach after dark.','Expect gusts and reduced braking friction.','Deliver the aircraft with minimal fuel burn and wear.','Follow the coast before crossing. Keep the ride smooth.'][contract])
 }
 function fieldPlan(){
  const b=$('fieldPlan')?.getContext('2d')
  if(!b)return
  b.fillStyle='#0c2534';b.fillRect(0,0,690,251)
  b.translate(346,123);b.scale(.112,-.052)
  b.fillStyle='#26494b';b.fillRect(-2350,-2100,4700,4305)
  b.fillStyle='#526675';b.fillRect(-1990,175,3980,500)
  b.fillStyle='#89a3ae'
  for(let j=-2;j<=2;j++)b.fillRect(480*j-194,295,382,192)
  for(let i=0;i<4;i++){
   const [v,d,width]=A.runways[i],parallel=v?108:68
   b.fillStyle='#6e9d9a';b.fillRect(-d/2,v+parallel-12.5,d,25)
   if(longTaxi)for(let q of [-1,1]){
    b.strokeStyle=lane===i&&q===(s.island?1:-1)?'#44ffd4':'#649099'
    b.lineWidth=26;b.beginPath();b.moveTo(q*(d/2-465),v-108)
    for(let j=0;j<=18;j++)b.lineTo(q*(d/2+54*sin(PI*j/18)),v-54-54*cos(PI*j/18))
    b.stroke()
   }
   for(let k=-2;k<=2;k++)b.fillRect(k*(d/4-40)-12,v,24,parallel)
   b.fillStyle=lane===i?'#ffbf5d':'#e1e9f9';b.fillRect(-d/2,v-width/2,d,width)
   b.save();b.translate((s.island?1:-1)*2640,v);b.scale(1/.112,-1/.052)
   b.font='bold 22px Inter';b.textAlign='center';b.fillText(A.runwayName(i,s.island),0,7)
   b.restore()
  }
  const player=plane&&abs(x-T.field(plane.from))<2400,approach=plane&&abs(plane.remaining)<2400
  if(plane&&!player&&!approach){b.setTransform(1,0,0,1,0,0);return}
  b.save();b.translate(player?x-T.field(plane.from):approach?x-T.field(1-plane.from):(s.island?1:-1)*(A.runways[lane][1]*.5+(longTaxi?-465:80)),player||approach?z-T.Z:A.runways[lane][0]-(longTaxi?108:0))
  b.scale(1/.112,-1/.052);b.rotate(plane?plane.yaw-PI/2:s.island!==+longTaxi?PI:0)
  b.beginPath();b.moveTo(12,0);b.lineTo(-10,10);b.lineTo(-6,0);b.lineTo(-10,-10);b.closePath()
  b.fillStyle='#76ffe3';b.fill();b.restore()
  b.setTransform(1,0,0,1,0,0)
 }
 function checklist(p){
  const step=(text,done)=>'<li class="'+(done?'mint':'')+'">'+(done?'✓  ':'○  ')+text+'</li>'
  return card(row(contracts[contract],'RWY '+A.runwayName(p.lane,p.from))+
   '<ul class="checklist">'+step('Electrical power and engine',p.battery&&p.engine)+step('Tower clearance',atc)+step('Taxi and rotate',p.airborne)+step('Climb through 400 ft',p.maxAlt>=122)+step('Reach the destination approach',p.airborne&&p.rangeToAim<2150)+step('Configure landing gear and flaps',p.airborne&&p.gearDown>.975&&p.flapTravel>0&&p.rangeToAim<2150)+step('Land and brake',p.secured)+'</ul>'+
   stats([['Cruise',round(p.targetAlt*3.28)+' ft'],['Aircraft load',loadPlan(A.types[p.id]).label],['Fuel remaining',round(p.fuel)+' kg'],['Comfort',p.comfort.toFixed(1)+' ★'],
    ['Angle of attack',p.ground?'—':p.aoa.toFixed(1)+'°'],['Load factor',(p.loadFactor??1).toFixed(2)+' g'],
    ['Sideslip',p.ground?'—':(p.slipAngle??0).toFixed(1)+'°'],['Wind',round(p.wind*1.944)+' kt']]))
 }

 function hangar(){
  if(plane){
   const p=plane,m=A.types[p.id]
   if(p.failed||p.secured)return card(row(p.failed?'Flight ended':T.code(p.landed)+' · Parked',m.name)+
    info(p.failed||'Touchdown '+p.impact.toFixed(2)+' m/s · '+miles(p.distance)+' flown')+
    info(flightNotice)+actions(link(p.failed?'Recover at origin':'Collect vehicle',deplane),
     s.island===1&&!p.failed&&p.landed===1?button('Explore Aurelia',()=>{deplane();pause(true);selectTab(2)},'seaButton'):''))
   const toggle=(title,key)=>{
    const active=p[({electric:'battery',start:'engine',autopilot:'ap'})[key]||key]
    return button(title+' '+(active?'ON':'OFF'),()=>{command(key);render()},active?'seaButton':'')
   }
   const input=(label,k,val,lo,hi)=>`<label>${label}<input id="f_${k}" type="number" min="${lo}" max="${hi}" value="${round(val)}"></label>`
   return row(T.code(p.from)+' → '+T.code(1-p.from),p.phase)+info(matchMedia('(pointer:coarse)').matches?
    'Steer by dragging the view, using the buttons or tapping Tilt. Use Power + and Power − to adjust thrust.':
    'O battery · I engines · T radio · B flight director · Space brakes · W/S power · ↑ nose down · ↓ nose up · ←/→ bank · A/D rudder · F flaps · G gear · Shift+M map · K lights · X spoilers · R reverse · C camera')+
    card('<h3>Start & departure</h3>'+info((p.battery?'✓':'○')+' Battery　'+(p.engine?'✓':'○')+' Engine　'+(atc?'✓':'○')+' Clearance')+actions(toggle('Battery','electric'),toggle('Engine','start'),button('Call tower',()=>{command('radio');render()}),toggle('Brake','brake'))+
     info('For an assisted crossing, enable AP with GPS and auto power. Release brakes to begin. The pilot can take over at any time.'))+
    airTilt.settings()+
    card('<h3>Flight management</h3>'+row(A.routes[p.via],A.nextFix(p).name+' · '+miles(A.nextFix(p).distance))+
     actions(toggle('AP','autopilot'),toggle('GPS','nav'),toggle('Auto power','autoSpeed'),toggle('Lights','lights'))+
     info('With GPS off, select a heading and altitude. A nonzero vertical speed overrides altitude hold.')+
     '<div class="rows">'+input('Heading °','heading',p.heading,0,359)+input('Altitude AGL · ft','targetAlt',p.targetAlt*3.28084,200,18000)+input('Speed · kt','targetSpeed',p.targetSpeed*1.94384,40,520)+input('Climb · ft/min','vs',p.vs*196.85,-3000,3000)+'</div>'+
     actions(button('Flaps '+p.flaps,()=>{command('flaps');render()}),toggle('Gear','gear'),toggle('Spoilers','spoilers'),toggle('Reverse','reverse')))+
    checklist(p)+flightMix(p)+controls()+actions(button('Return to flight',close,'sunButton'),button('Abort to origin',()=>{if(confirm('Abort this flight?')){p.failed='Aborted';deplane()}},'endButton'))
  }
  const ready=near(here())<60&&abs(speed)<1&&!s.job&&!s.rental&&!race&&!trial&&!endless
  const title=T.code(s.island)+' → '+T.code(1-s.island)
  let choicesHtml=A.types.map(m=>{
   const busy=Company.busy(s,true,m.id),owns=s.free||s.planes.includes(m.id),eligible=floorLevel(m.level)&&A.allowed(m.id,lane),price=m.id===0?0:m.price
   return card(row(m.name,m.kind)+info(round(m.cruise*1.944)+' kt · '+m.span+' m span · '+m.mass.toLocaleString()+' kg · Lv '+m.level)+info(A.allowed(m.id,lane)?loadPlan(m).label+' · approx. '+ceil(A.routeLength(airway)/(m.cruise*.82*60)+2)+' min':'Choose a longer runway')+
    actions(button(busy?'On shift':owns?'Board':price?'Buy '+money(price):'Enroll free',()=>{
     if(!owns){if(!T.spend(s,price))return flash('Not enough funds');s.planes.push(m.id);persist();render();return}
     board(m.id)
    },'sunButton',busy||!eligible||!ready),owns&&!s.free&&m.id!==0?button('Sell',()=>{if(busy)return;s.cash+=price*.65;s.planes=s.planes.filter(v=>v!==m.id);if(s.company?.air)delete s.company.air.wear[m.id];persist();render()},'',busy):''))
  }).join('')
  return row(title,T.gap/T.mile+' statute miles')+info(ready?'Parked at the flight line. Choose a contract and board.':'Park inside the gold flight school marker to board. Finish road jobs and return any rental first.')+
   actions(button('Drive to airport · '+miles(near(here())),()=>{navigate(here());close()},'seaButton',!!s.job||endless))+
   (s.free?'':actions(button('Airline',()=>open('Airline'))))+
   card('<h3>Flight plan</h3>'+info('Training unlocks at level 18. Depart and climb through 400 feet to qualify. Land and stop on the other island to unlock it.')+
   '<select id="fContract" aria-label="Flight contract">'+contracts.map((n,i)=>`<option value="${i}" ${i===contract?'selected':''} ${level()<gates[i]?'disabled':''}>${n}</option>`).join('')+'</select>'+
   brief()+actions(button('Taxi from apron',()=>{longTaxi=true;render()},longTaxi?'seaButton':''),button('Start at runway',()=>{longTaxi=false;render()},longTaxi?'':'seaButton'))+
   info(longTaxi?'Follow Bravo for 465 m. Turn along the green lights onto the centerline. AP can steer and set taxi speed.':'Start lined up 80 m before the runway threshold.')+
   actions(...['Beginner','Advanced','Simulation'].map((n,i)=>button(n,()=>{airMode=i;render()},airMode===i?'seaButton':'')))+
   actions(button('Ready to fly',()=>{cold=false;render()},!cold?'seaButton':''),button('Cold & dark',()=>{cold=true;render()},cold?'seaButton':''),button('Radio '+(voice?'on':'off'),()=>{voice=!voice;render()})))+choicesHtml+controls()
 }
 function controls(){
  return '<details><summary>Flight controls</summary>'+info('Click a key then press a replacement. Drag the screen to steer or use a gamepad. Controller axes are numbered from zero.')+
   '<div class="rows">'+Object.keys(flightKeys).map(k=>button(k+' · '+esc(binds[k]||flightKeys[k]),e=>{e.currentTarget.textContent='Press a key';capture=k})).join('')+'</div>'+
   ['Roll','Pitch','Yaw'].map((v,i)=>`<label>${v} axis<input type="number" id="axis${i}" min="0" max="15" value="${axes[i]}"></label>`).join('')+'</details>'
 }
 let capture=''
 function flightMix(p){
  const fader=(id,name,value)=>'<label style="display:grid;grid-template-columns:1fr 50px;margin-top:12px" for="air_'+id+'">'+name+'<output id="air_'+id+'_value">'+round(value*100)+'%</output></label><input type="range" style="width:100%;min-height:32px;touch-action:pan-y" min="0" max="100" step="1" id="air_'+id+'" value="'+round(value*100)+'">'
  return card(row('Flight audio',A.types[p.id].name)+
   actions(button(mute?'Enable sound':'Mute sound',()=>{setSound(mute);render()}))+
   fader('volume','Master',volume)+fader('motor','This aircraft',mixLevels.motor)+
   fader('aircraft','All aircraft engines',mixLevels.aircraft)+fader('cockpit','Cockpit & hydraulics',mixLevels.cockpit)+
   fader('navigation','Tower radio',mixLevels.navigation)+fader('road','Runway',mixLevels.road)+
   fader('wind','Wind',mixLevels.wind)+fader('weather','Rain',mixLevels.weather))
 }
 function setupControls(){
  if(plane)airTilt.setup()
  if(plane)for(const id of ['volume','motor','aircraft','cockpit','navigation','weather','road','wind']){
   const fader=$('air_'+id)
   if(fader)fader.oninput=()=>{
    const slider=$(id+'Amt')
    slider.value=fader.value;slider.oninput()
    $('air_'+id+'_value').textContent=fader.value+'%'
   }
  }
  if($('fContract')){
   $('fContract').onchange=e=>{contract=+e.target.value;render()}
   $('strip').onchange=e=>{lane=+e.target.value;render()}
   $('airway').onchange=e=>{airway=+e.target.value;render()}
   fieldPlan()
  }
  for(let [k,factor] of Object.entries({heading:1,targetSpeed:1.94384,targetAlt:3.28084,vs:196.85})){
   if($('f_'+k))$('f_'+k).onchange=e=>{let o=e.target;plane[k]=clamp(+o.value,+o.min,+o.max)/factor}
  }
  axes.forEach((v,i)=>{if($('axis'+i))$('axis'+i).onchange=e=>{axes[i]=clamp(round(+e.target.value),0,15);saveKeys()}})
 }
 function saveKeys(){try{localStorage.setItem('sundrive.binds',JSON.stringify({axes,binds}))}catch{}}
 function board(id){
  if(Company.busy(s,true,id))return
  if(near(here())>60||abs(speed)>1||s.job||s.rental||trial||race||!floorLevel(A.types[id].level)||!s.free&&!s.planes.includes(id))return
  if(!A.allowed(id,lane)||!floorLevel(gates[contract]))return flash('Check runway and license')
  if(!s.trained&&!s.free&&contract!==0)return flash('Complete flight training first')
  if(contract===4&&id!==2)return flash('Choose the ERJ-135')
  if([2,3].includes(contract)&&id<2)return flash('Select a turbine aircraft')
  const cost=s.hangars.includes(s.island)?0:(A.types[id].tank-(s.planeFuel[id]??A.types[id].tank))*.68
  if(!T.spend(s,cost))return flash('Cannot refuel · '+money(cost))
  if(contract===6)changeSky(6)
  if(contract===7)changeSky(4)
  persist();online=false;offer=null;clearNav();inputs={};atc=0;lastAltitude=0;look=0
  guardLoad()
  if(mobileDisplay){
   // Stop garage work before decoding aircraft maps. Restore through the
   // saved edition on exit, including when boarding from the terminal.
   editionRequest++;abortEdition();cabinFetch?.abort()
   cancelOpeningCar();edition=null;parkVehicle();localSelection()
   releaseCabin()
  }
  AirModels.load(id)
  plane=A.start(id,s.island,cold,lane);if(longTaxi)A.apron(plane);plane.via=airway;plane.mode=airMode;plane.training=contract===0
  plane.payload=loadPlan(A.types[id]).payload
  attachFader('motor','mix.aircraft.'+id,100);updateMixer()
  // Flight can be the first interaction for someone who has yet to drive.
  unlockAudio()
  fieldAudio?.clear()
  if(ac){
   motorSound(vehicle,0,0,0,1,0,0,0,false)
   for(const g of [cityBed,shoreGain,gritGain,rubberGain,hornGain,echoGain,...passers.map(a=>a.g)])g.gain.setTargetAtTime(0,ac.currentTime,.017)
  }
  plane.camera=cold?0:1;cam=0;x=plane.x;z=plane.z;yaw=angle=plane.yaw;speed=lat=omega=0
  $('airStrip').hidden=false;$('airKeys').hidden=false;work.hidden=true
  document.body.classList.add('pilot');close();resize()
  const touch=matchMedia('(pointer:coarse)').matches
  say(cold?(touch?'Tap Battery, Engine, then ATC.':'Battery O, engines I, then call tower with T'):
   touch?assistedStart:'Call tower with T. B for assisted departure, space releases brake.')
 }
 function complete(){
  airTilt.stop()
  const p=plane
  s.airMiles+=p.distance/T.mile;s.planeFuel[p.id]=p.fuel
  if(p.training&&!p.failed&&p.landed!==p.from&&p.airborne&&p.secured&&p.landed===1-p.from&&p.maxAlt>=122&&atc&&!s.free){
   s.trained=true;s.xp=max(s.xp,1900);p.passed=true
  }
  if(p.failed){
   const cost=min(s.cash,s.insurance?125:575);if(s.expenses)T.spend(s,cost)
   say('Flight ended. Recover at departure.')
  }else if(p.landed!==p.from&&p.airborne&&p.secured&&p.landed===1-p.from&&(s.free||s.trained)){
   s.island=p.landed;s.unlocked=true;s.position=[here().x,here().z,s.island?PI/2:-PI/2]
   const m=A.types[p.id],landing=clamp(5-max(0,p.impact-1)*.74-p.damage,1,5)
   let grade=clamp((p.comfort+landing)*.5-(m.tank-p.fuel)/m.tank*.4,1,5)
   let reward=[420,710,1600,1800,3700,850,1000,1650,2100,800][contract]
   if(contract===5&&p.impact>1.7)reward*=.55
   const h=T.award(s,contracts[contract]+' · '+T.code(p.landed),reward*grade/5*min(1.1,700/p.elapsed+ .51),120+grade*24,grade,true)
   say((p.passed?'License issued. ':'')+'Welcome to '+(s.island?'Aurelia':'Pacifica')+'. '+money(h.amount)+' earned.')
  }else say(p.training?'Training incomplete. Get clearance and climb through 400 feet.':'Local landing. Return to the flight line.')
  persist();open('Flight')
 }
 function deplane(){
  airTilt.stop()
  if(mobileDisplay){
   AirModels.release()
   airCanvas.width=airCanvas.height=1
  }
  plane=null;muteFlight();showEngineMix();updateMixer();document.body.classList.remove('pilot');$('airStrip').hidden=true;$('airKeys').hidden=true
  const p=here()
  if(s.trained&&contract===0)contract=1
  reset(p.x,p.z,PI);resize();choose(s.car,true);close();persist()
  if(s.island)flash('Welcome to Aurelia · Open Explore for the highlands and circuits')
 }
 function command(k){
  let p=plane;if(!p||p.failed||p.secured)return
  if(k==='electric'){p.battery=!p.battery;if(!p.battery)p.ap=p.engine=false}
  else if(k==='start'){if(!p.battery)return say('Switch on battery');p.engine=!p.engine;if(!p.engine)p.ap=false}
  else if(k==='autopilot'){if(!p.engine)return say('Start engines first');p.ap=!p.ap;say(p.ap?'Autopilot engaged':'Pilot in control')}
  else if(k==='brake'){p.brake=!p.brake;if(!p.brake&&!atc)command('radio')}
  else if(k==='gear'){if(p.ground||p.id===0)return say('Gear locked');p.gear=!p.gear;if(ac&&!mute)noiseHit(260,.32,.17,.017,'cockpit')}
  else if(k==='camera'){p.showcase=false;p.camera=(p.camera+1)%8;p.flyby=null;look=0;flash(['Cockpit','Chase','Passenger window','Wing','Nose','Landing gear','Flyby','Free look'][p.camera])}
  else if(k==='radio'){
   atc++;say(p.taxi?'Ground. Taxi via Bravo. Follow the green lights.':p.ground?'Tower. Cleared for takeoff runway '+A.runwayName(p.lane,p.from):p.rangeToAim<2150?'Cleared to land. Winds '+round(p.wind*1.94)+' knots.':'Proceed direct '+T.code(1-p.from)+'. Report final.')
  }else if(k==='flaps'){p.flaps=(p.flaps+1)%3}
  else if(k==='reverse'&&p.ground)p.reverse=!p.reverse
  else if(['lights','nav','autoSpeed','spoilers'].includes(k))p[k]=!p[k]
 }
 function simulate(dt){
  const p=plane
  if(!p||p.failed||p.secured)return
  const axis=(l,r)=>(inputs[r]?1:0)-(inputs[l]?1:0)
  const stick=i=>{let a=joystick?.axes?.[axes[i]]||0;return abs(a)<.09?0:a}
  let roll=axis('left','right')+stick(0)+(flightPointer?.a||0),pitch=axis('down','up')+stick(1)+(flightPointer?.b||0)
  // Give the player a three-quarter view at the stand. Restore banking
  // and a forward view as soon as the parking brake comes off.
  if(p.showcase&&(!p.brake||!p.ground)){p.camera=1;p.showcase=false;look=0}
  if(p.camera===7){look+=roll*dt;roll=0}
  // Tilt never drives the free-look camera. A drag owns both axes, while
  // keys, the thumb buttons and the gamepad can override either axis.
  const tilt=airTilt.step(dt)
  if(tilt&&!p.showcase&&(!flightPointer||flightPointer.power)){
   if(!roll&&!inputs.left&&!inputs.right)roll=tilt.roll
   if(!pitch&&!inputs.down&&!inputs.up)pitch=tilt.pitch
  }
  p.throttle=clamp(p.throttle+(axis('idle','thrust')+(joystick?.buttons?.[7]?.value||0)-(joystick?.buttons?.[6]?.value||0))*.47*dt,0,1)
  p.aileron=clamp(roll,-1,1)
  const was=p.ground,v=p.agl??p.alt
  A.step(p,{pitch:clamp(pitch,-1,1),roll:p.aileron,rudder:clamp(axis('rudderL','rudderR')+stick(2),-1,1)},dt,rain?climate===4?1:.7:.12)
  Aurelia.clearance(p)
  x=p.x;z=p.z;yaw=angle=p.yaw;callTimer-=dt
  if(p.ground&&!p.airborne&&!p.brake&&p.phase==='Taxi'&&!p.taxiCalled){p.taxiCalled=true;say(p.taxi?'Bravo. Hold short at the double line.':p.onRunway?'Runway '+A.runwayName(p.lane,p.from)+' · Rotate at '+round(p.vr*1.944)+' knots.':'Taxi straight to the yellow hold line. Cleared for departure.')}
  if(p.taxi&&p.taxiLeft<265&&!p.departureCall){
   p.departureCall=true
   say('Tower. Follow the bend. Cleared for takeoff runway '+A.runwayName(p.lane,p.from))
  }
  if(p.taxiStep===2&&!p.aligned){p.aligned=true;say('On centerline. Rotate at '+round(p.vr*1.944)+' knots.')}
  if(!p.ground&&p.rangeToAim<1950&&!p.cleared){p.cleared=true;command('radio')}
  if(p.airborne&&p.alt>=122&&!p.climbChecked&&p.training){p.climbChecked=true;say('Climb complete. Land at destination to qualify.')}
  if(p.airborne&&!p.terrainWarning&&p.vy<0)for(let alt of [500,100,50,20,10])if(v*3.28084>=alt&&p.agl*3.28084<alt)say(''+alt)
  if(!was&&p.ground&&ac&&!mute)noiseHit(125,.33,.25,.006,'road')
  if(p.secured||p.failed)complete()
 }
 let joystick=null
 function flightAudio(){
  if(!ac||!mixNodes.motor||!bus||!airGain)return
  if(!hitBuffer)return
  if(!airNoise)airNoise=aircraftSound(ac,aircraftTrim,mixNodes.cockpit,hitBuffer)
  const p=plane,t=ac.currentTime,m=A.types[p.id],audible=!mute&&!paused
  const speed=hypot(p.vx,p.vz)
  const spatial=airNoise.update(p,m,audible)
  if(audible&&spatial)fieldAudio?.flight(p,m,spatial,rain?downpour:0)
  else fieldAudio?.clear()
  if((p.gearDown===0||p.gearDown===1)&&p.lastDown!=null&&p.lastDown!==p.gearDown)
   noiseHit(225,.154,.19,.006,'cockpit')
  p.lastDown=p.gearDown
  bus.gain.setTargetAtTime(audible?volume:0,t,.035)
  cabinFilter.frequency.setTargetAtTime(p.camera===0||p.camera===2?1950:13000,t,.09)
  roadGain.gain.setTargetAtTime(audible&&p.ground?min(.16,speed*.0018)*(1+.24*sin(p.distance*.64)):0,t,.045)
  rainGain.gain.setTargetAtTime(audible&&rain?.052:0,t,.15)
  windGain.gain.setTargetAtTime(audible?min(.18,speed*.0008)+(p.reverse?.19:0):0,t,.05)
  const warn=p.stall||p.overspeed
  if(warn&&audible&&p.elapsed>=(p.chime||0)){
   const o=soundPair(p.stall?720:1020,mixNodes.cockpit,'sine')
   const tone=ac.createGain();o.disconnect();o.connect(tone);tone.connect(mixNodes.cockpit)
   tone.gain.value=.022;tone.gain.exponentialRampToValueAtTime(.0001,t+.19);o.stop(t+.2);p.chime=p.elapsed+.56
  }
  airGain.gain.setTargetAtTime(0,t,.07)
 }
 function muteFlight(){
  airNoise?.stop();fieldAudio?.clear()
  if(airGain)airGain.gain.setTargetAtTime(0,ac.currentTime,.03)
 }


 // Pilot-eye coordinates. Reconstruct 3D framing, glareshield, controls and
 // switchgear in the same camera basis as the WebGL and software scenery.
 function deck(p,X,Y,Z,A,B,C,D,scale,base){
  const roll=p.roll,sr=sin(roll),cr=cos(roll)
  const pt=(u,v,depth=1)=>{
   const a=u*scale*depth/f,b=(h*.5-base-v*scale)*depth/f
   const side=a*cr+b*sr,up=b*cr-a*sr
   return [X+B*side+A*(D*depth+C*up),Y+D*up-C*depth,Z-A*side+B*(D*depth+C*up)]
  }
  const face=(a,b,c,d,color)=>quad(pt(...a),pt(...b),pt(...c),pt(...d),color,solid)
  const slab=(u,v,r,t,d,c)=>{
   face([u,v,d],[u+r,v,d],[u+r,v+t,d],[u,v+t,d],c)
   face([u,v,d],[u+3,v-3,d+.053],[u+r+3,v-3,d+.053],[u+r,v,d],0x626e78)
   face([u+r,v,d],[u+r+3,v-3,d+.053],[u+r+3,v+t-3,d+.053],[u+r,v+t,d],0x151c24)
  }
  const lit=p.battery&&p.lights,c=p.id<2?0x303945:0x32393f
  for(const s of [-1,1]){
   face([377*s,-178,1],[523*s,-720,.63],[634*s,-720,.62],[420*s,-155,.92],0x18202c)
   face([383*s,-180,1],[531*s,-720,.66],[555*s,-720,.63],[395*s,-180,.94],lit?0x4a5358:0x303642)
   face([407*s,-152,.86],[580*s,-295,.55],[1600*s,-250,.3],[1600*s,280,.43],0x252f38)
  }
  face([-1200,-162,.97],[-290,-194,1.28],[290,-194,1.28],[1200,-162,.97],0x414c56)
  face([-1200,-162,.97],[1200,-162,.97],[1200,370,.52],[-1200,370,.52],0x212833)
  slab(-414,-173,826,256,.9,c)
  slab(-259,-158,517,165,.78,0x080f19)
  for(let j=0;j<7;j++){
   slab(-393,-133+j*16,92,10,.75,j%2?0x18202c:0x1c252f)
   for(let n=0;n<5;n++)slab(-388+17*n,-132+j*16,4,5,.712,lit&&j%3!==0?0x77e4ce:0x465261)
  }
  for(let j=0;j<2;j++){
   let u=290+j*34
   slab(u,-117,16,126,.77,0x0a1019)
   const y=-26-78*p.throttle
   rod(pt(u+7,-11,.66),pt(u+7,y,.46),.004,.006,0x657180,8)
   slab(u-7,y,30,21,.41,0xcac7bb)
   slab(u-7,y+12,30,8,.40,0x37414a)
  }
  const a=(p.ap?clamp(-p.p*.5,-.6,.6):p.aileron||0)*.65
  const y=16+clamp(p.q*65,-9,9)
  const hand=(u,v,d=.48)=>pt(-115+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),d)
  rod(pt(-118,131,.63),hand(0,0),.018,.016,0x263442,12)
  for(let i of [-1,1]){
   rod(hand(0,0),hand(i*88,-3,.445),.009,.008,0x46505a,12)
   rod(hand(i*88,4,.445),hand(i*91,-46,.396),.011,.012,0x0d1421,12)
   rod(hand(i*91,-46,.396),hand(i*83,-51,.395),.012,.01,0x252f3c,10)
   rod(hand(i*82,-51,.395),hand(i*82,-55,.392),.005,.005,i<0?0x8f2832:0x323943,8)
  }
  rod(hand(0,0,.48),hand(0,0,.403),.028,.024,0x101923,14)
 }
 const airCanvas=$('flightHUD')
 const dock=document.createElement('div'),advisory=document.createElement('div')
 let readouts,headline,detail,tiltDot
 function flightControls(){
  dock.id='flightDock';advisory.id='flightAdvisory'
  dock.innerHTML='<div id="flightData">'+['IAS KT','AGL FT','HDG','V/S FPM','POWER','FUEL KG','FLAPS','GEAR','GPS MI','MODE'].map(label=>'<span>'+label+'<b>–</b></span>').join('')+'</div>'
  readouts=[...dock.querySelectorAll('b')]
  headline=document.createElement('strong');detail=document.createElement('span')
  advisory.append(headline,detail)
  dock.append($('airKeys'),$('airStrip'))
  const tilt=document.createElement('div')
  tilt.id='tiltHud'
  tilt.innerHTML='<button id="tiltToggle" aria-label="Tilt controls" aria-pressed="false">'+
   '<svg viewBox="0 0 24 24" aria-hidden="true"><g><rect x="6" y="3" width="12" height="18" rx="3" transform="rotate(24 12 12)"/><path d="M2 8Q3 4 7 2M22 16Q21 20 17 22"/></g>'+
   '<g><circle cx="12" cy="12" r="10"/><circle id="tiltDot" cx="12" cy="12" r="3.3" fill="currentColor"/></g></svg>Tilt</button>'+
   '<button id="tiltCenter" aria-label="Center tilt" hidden>Center</button>'
  document.body.append(dock,tilt,advisory)
  tiltDot=$('tiltDot')
  $('tiltToggle').onclick=airTilt.toggle
  $('tiltCenter').onclick=()=>airTilt.center()
  detail.setAttribute('role','status')
 }
 // The cockpit mesh, instrument overlay and touch hit targets use the
 // same live bounds after rotation, resizing or a safe-area change.
 function flightLayout(){
  const box=dock.getBoundingClientRect?.()
  const compact=box?.height>0
  const scale=compact?min(w/870,box.top*h/innerHeight/410):min(w/970,h/600)
  const stripTop=compact?0:$('airStrip').getBoundingClientRect?.().top
  const floor=min(innerHeight-(innerHeight<540?44:76),stripTop>0?stripTop-10:innerHeight)
  const base=compact?(box.top-4)*h/innerHeight-33*scale:floor*h/innerHeight
  return {compact,base,scale,mid:w*.5,clear:compact?box.top*h/innerHeight:h}
 }
 function showReadings(p,kn,ft,hdg,msg,textureHint){
  const mode=p.stall?'STALL':p.overspeed?'FAST':p.brake?'BRAKE':p.reverse?'REV':p.ap?p.nav?'AP GPS':'AP HDG':'HAND'
  const items=[kn,ft,String(hdg).padStart(3,'0')+'°',round(p.vy*197),round(p.throttle*100)+'%',round(p.fuel),p.flaps,p.gearDown>.975?'DN':p.gearDown<.025?'UP':'MOV',(abs(p.remaining)/T.mile).toFixed(2),mode]
  for(let i=0;i<items.length;i++){
   const value=String(items[i])
   if(readouts[i].textContent!==value)readouts[i].textContent=value
  }
  if(airTilt.active&&!p.ap&&msg===assistedStart)msg='Tap ATC, release Brake, then hold Power +.'
  if(headline.textContent!==msg)headline.textContent=msg
  textureHint=airTilt.message||textureHint
  if(detail.textContent!==textureHint)detail.textContent=textureHint
  if(airTilt.active){
   const mark='translate('+round(airTilt.stick.roll*6)+' '+round(airTilt.stick.pitch*6)+')'
   if(tiltDot.getAttribute('transform')!==mark)tiltDot.setAttribute('transform',mark)
  }
  advisory.classList.toggle('alert',!!(p.stall||p.slow||p.overspeed||p.terrainWarning))
 }
 function navDisplay(p,m,ctx,compact){
  const dim=min(154,innerWidth*.162,innerHeight*.22),s=w/innerWidth*dim/150
  if(dim<68||p.camera===0||innerWidth<=600||compact&&innerHeight<565)return
  ctx.save();ctx.translate(s*112,min(h-s*160,h*.58));ctx.scale(s,s)
  ctx.beginPath();ctx.arc(0,0,75,0,tau);ctx.fillStyle='#071725dd';ctx.fill();ctx.clip()
  const X=T.field(p.remaining<T.gap/2?1-p.from:p.from),off=X-x
  const range=clamp(abs(off)+800,3200,T.gap)
  ctx.strokeStyle='#a3bcd56b';ctx.lineWidth=1
  for(const r of [34,67]){ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()}
  ctx.save();ctx.rotate(-p.yaw)
  ctx.fillStyle='#c2d9f3';ctx.font='bold 11px Inter';ctx.fillText('N',-4,-59)
  const k=65/range
  // Both islands can fit in the same display on this short route.
  // Keep both runway sets in view as the nearest airfield changes.
  for(const field of [T.P,T.U]){
   ctx.save();ctx.translate((field-x)*k,(z-T.Z)*k)
   ctx.fillStyle='#4a726c';ctx.fillRect(-2350*k,-2205*k,4700*k,4305*k)
   for(const [v,l] of A.runways){
    ctx.fillStyle=v+T.Z!==p.center?'#a1bdc7':'#fbce82';ctx.fillRect(-l/2*k,-v*k-1,l*k,2.3)
    if(range<4000){ctx.fillStyle='#81c8ce';ctx.fillRect(-l/2*k,-(v+(v?108:68))*k-.41,l*k,.82)}
   }
   ctx.restore()
  }
  ctx.setLineDash([6,3]);ctx.beginPath()
  for(let j=-1;j<=49;j++){
   const d=T.gap*j/48
   ctx.lineTo((T.field(p.from)+p.sign*d-x)*k,(z-p.center-A.deviation(d,p.via))*k)
  }
  ctx.strokeStyle='#f997fd';ctx.stroke()
  ctx.restore();ctx.fillStyle='#ffcf81';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);ctx.fill()
  ctx.fillStyle='#fff';ctx.font='bold 11px Inter';ctx.textAlign='center';ctx.fillText(T.code(1-p.from)+' · '+miles(abs(p.remaining)),0,46)
  ctx.restore()
 }

 function flightDraw(){
  const p=plane,m=Aviation.types[p.id],L=m.length
  let a=p.yaw,d=L*1.18+6,up=.38*L+3.5,tilt=.187-p.pitch*.58
  if(p.camera===0){d=-L*.29;up=L*.19;tilt=-p.pitch+.143}
  const layout=flightLayout(),{compact,mid,scale,base}=layout
  const R=L*(p.id===0?.087:.062),ax=sin(a),az=cos(a)
  let X=x-ax*d,V=z-az*d,Y=p.y+up
  // Body-fixed cameras follow the same local axes as the wing and fuselage.
  function mount(right,height,fore,bearing,dip){
   const h=height*cos(p.roll)-right*sin(p.roll),r=right*cos(p.roll)+height*sin(p.roll)
   const f=fore*cos(p.pitch)-h*sin(p.pitch)
   X=x+az*r+ax*f;V=z-ax*r+az*f;Y=p.y+R*(2.32-(p.gearLoad||0)*.35)+h*cos(p.pitch)+fore*sin(p.pitch)
   a+=bearing;tilt=dip-p.pitch*cos(bearing)+p.roll*sin(bearing)
  }
  if(p.camera===2)mount(R*1.024,R*(p.id===0?.31:.29),L*.12,2.13,p.id===0?-.032:.25)
  if(p.camera===3)mount(m.span*.515,R*1.63,-L*(p.id>=3?.34:.2),-1.055,.17)
  if(p.camera===4)mount(0,0,L*.531,0,.035)
  if(p.camera===5)mount(R*2.89,-R*.978,-.266*L,-.384,.237)
  if(p.camera===6){
   // Hold one position through the pass. The listener's radial speed
   // drives Doppler instead of a synthetic frequency sweep.
   const range=L*2.6+14,lead=range+1.24*hypot(p.vx,p.vz)
   if(!p.flyby||hypot(p.flyby.x-x,p.flyby.z-z)>lead+range*1.51||p.elapsed>p.flyby.end)
    p.flyby={x:x+ax*lead+az*range*.57,z:z+az*lead-ax*range*.57,y:p.y+R*4.4+2,end:p.elapsed+8}
   X=p.flyby.x;V=p.flyby.z;Y=p.flyby.y
   a=Math.atan2(x-X,z-V);tilt=Math.atan2(Y-p.y-2.65*R,hypot(X-x,V-z))+.075
  }
  if(p.camera===7){
   a+=look
   d=max(L,m.span*.9)*(.84+clamp(h/w-.65,0,.37)*.31)
   X=x-sin(a)*d;V=z-cos(a)*d;Y=p.y+.227*L
   tilt=Math.atan2(Y-p.y-L*.127,d)+.088-p.pitch*cos(look)*.43
  }
  f=min(w*.74,h*.84)
  // Compose over the clear view, not the centre of the entire screen.
  if(compact&&(p.camera===7||p.camera===1||p.camera===0)){
   // Reserve two lines even when a notice expires to keep the horizon steady.
   const top=(advisory.getBoundingClientRect().top+(innerWidth>innerHeight?44:56))*h/innerHeight
   const bottom=p.camera===0?base-190*scale:layout.clear
   const aim=top+(bottom-top)*.52
   const pitch=Math.atan2(h*.5-aim,f)
   if(p.camera===0)tilt=pitch-p.pitch
   else{
    d=max(d,f*max(m.span,L)*.34/max(1,bottom-top),f*m.span*1.09/w)
    X=x-sin(a)*d;V=z-cos(a)*d
    tilt=Math.atan2(Y-p.y-L*.13,d)+pitch-p.pitch*(p.camera===1?.58:cos(look)*.43)
   }
  }
  const A=sin(a),B=cos(a),C=sin(tilt),D=cos(tilt)
  E.rewind(dynamicStart);Lands.scene(s,p);glassEnd=dynamicStart
  if(p.camera===0)deck(p,X-x,Y,V-z,A,B,C,D,scale,base)
  E.conditionsNow(+!hardware,surfaceFilm,skyShow,skyNext,dayMode?skyBlend:-1,sin((islandHour-6)*PI/12),cos((islandHour-6)*PI/12),0,0)
  E.atmosphere(renderClimate(),0,0);E.settings(clock,+rain,hardware?3:low||balanced?1:ultra?2:0,0,0,0,0,0,1,0,1,2,0)
  ctx.clearRect(0,0,w,h)
  if(hardware)hardware(X,Y,V,A,B,C,D,1,false)
  else{
   const bank=[0,2,3,4,5].includes(p.camera)?p.roll:0
   E.localCamera(X-x,V-z,Lands.localFirst)
   E.flightView(1,sin(bank),cos(bank))
   E.planar(0,0,0,0,0,0,0,1,0,1,0,0)
   // Direct flight entry has no parked car mesh. Pass an empty range
   // even if Safe Mode took over after the flight was already underway.
   let ptr=E.render(w,h,f,X,Y,V,A,B,C,D,x,z,sin(p.yaw),cos(p.yaw),paint,0,0,dynamicStart,1,0,dynamicStart)
   E.flightView(0,0,1);E.localCamera(0,0,-1)
   if(!frame||frame.width!==w||frame.height!==h)frame=new ImageData(new Uint8ClampedArray(E.memory.buffer,ptr,w*h*4),w,h)
   ctx.putImageData(frame,0,0)
  }
  if(rain&&rainDetail)showRain(X,Y,V,A,B,C,D)
  // Keep avionics at display density even in software and Auto.
  const ratio=min(2,devicePixelRatio||1,sqrt((mobileDisplay?1450000:4000000)/max(1,innerWidth*innerHeight)))
  const W1=round(innerWidth*ratio),H1=round(innerHeight*ratio)
  if(airCanvas.width!==W1||airCanvas.height!==H1){airCanvas.width=W1;airCanvas.height=H1}
  const panel=airCanvas.getContext('2d')
  if(panel){
   panel.setTransform(W1/w,0,0,H1/h,0,0)
   panel.clearRect(0,0,w,h)
  }
  instrumentsAir(panel||ctx,p,m,mid,base,scale,compact)
 }
 function avionics(ctx,p,m,rect,text,line,kn,ft,hdg,ink,mint,amber){
  const cyan='#73cdf4',pink='#fb9bea',ref='#ffdc50'
  const circle=(a,b,r,color,width=1.4,start=0,end=tau)=>{
   ctx.strokeStyle=color;ctx.lineWidth=width
   ctx.beginPath();ctx.arc(a,b,r,start,end);ctx.stroke()
  }
  const box=(x,y,w,h,c)=>{
   ctx.strokeStyle=c;ctx.lineWidth=1;ctx.strokeRect(x,y,w,h)
  }
  rect(-258,-154,520,151,'#070c12')
  // Annunciators remain readable in the cold cockpit.
  const switches=[['BATT',p.battery],['ENG',p.engine],['AP',p.ap],['NAV',p.nav&&p.battery],['LAMP',p.lights&&p.battery],['GEAR',p.gearDown>.975],['BRK',p.brake]]
  for(let j=0;j<switches.length;j++){
   const [label,enabled]=switches[j],u=-219+73*j
   rect(u-33,-189,66,31,'#0d151f');rect(u-30,-187,60,24,'#293643')
   rect(u-29,-187,58,1,'#697882')
   rect(u-14,-185,28,3,enabled&&p.battery?mint:'#15212a')
   text(label,u,-166,enabled&&p.battery?mint:'#b7c4cd',12)
  }
  box(-254,-150,267,143,'#394d58')
  box(21,-150,155,143,'#394d58')
  box(182,-150,74,143,'#394d58')
  text(m.name.toUpperCase(),-114,18,ink,11)
  text('POWER',313,-133,p.battery&&p.lights?amber:ink,11)
  if(!p.battery)return
  // Flight director, speed tape and altitude tape. All tape values and
  // pointers are live measurements, including pressure and descent rate.
  const u=-118,v=-85
  ctx.save()
  ctx.beginPath();ctx.rect(-196,-143,156,112);ctx.clip()
  ctx.translate(u,v);ctx.rotate(-p.roll);ctx.translate(0,p.pitch*166)
  const grad=ctx.createLinearGradient(0,-103,0,90)
  grad.addColorStop(0,'#094580');grad.addColorStop(.527,'#54a9d0');grad.addColorStop(.534,'#875238');grad.addColorStop(1,'#45291c')
  rect(-240,-360,480,720,grad)
  for(let k=-12;k<=12;k++){
   const n=k%2?10:21
   if(k===0){line(-180,0,180,0,'#f9fcff',1.7);continue}
   const y=k*14.47
   line(-n,y,n,y,'#cce9fb',1)
   if(!(k%2))for(let t of [-1,1])text(abs(k*5),t*32,y+3,'#f4fcff',9)
  }
  ctx.restore()
  circle(u,v,52,ink,1,-2.51,-.63)
  for(let t of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
   const a=PI*t/180
   line(u+sin(a)*52,v-cos(a)*52,u+sin(a)*(t%30?48:45),v-cos(a)*(t%30?48:45),ink,1.35)
  }
  for(let q of [-1,1]){
   line(u+q*48,v,u+q*22,v,'#101921',6)
   line(u+q*49,v,u+q*21,v,ref,3)
   line(u+q*21,v,u+q*21,v+7,ref,3)
  }
  rect(u-3,v-3,6,6,ref)
  if(p.ap){
   const r=clamp(p.taxi?(p.steerAim??p.yaw)-p.yaw:0,-.38,.38)
   const cmd=p.ground?r*87:clamp(((p.commandBank||0)-p.roll)*67,-30,30)
   line(u+cmd,v-16,u+cmd,v+17,pink,1.75)
   line(u-17,v-clamp(p.q*76,-26,26),u+17,v-clamp(p.q*76,-26,26),pink,1.75)
  }
  if(p.rangeToAim>0&&p.rangeToAim<4000&&!p.ground){
   const y=v+clamp(p.glide/max(9,p.rangeToAim*.012),-1,1)*42
   const r=u+clamp(p.crossTrack/max(20,p.rangeToAim*.009),-1,1)*57
   for(let n=-2;n<=2;n++){
    circle(-46,v+n*19,1.7,ink,1);circle(u+n*24,-36,1.7,ink,1)
   }
   text('◆',r,-31,pink,14);text('◆',-46,y+5,pink,14)
  }
  function tape(val,left,step,index){
   const a=left?-250:-38,center=a+24
   rect(a,-143,48,112,'#223443')
   const n=floor(val/step)
   for(let j=n-4;j<=n+4;j++){
    let y=v+(val/step-j)*14
    if(y< -136||y> -37||j<0)continue
    const c=left?a+48:a
    line(c,y,c+(left?-5:5),y,'#bed2dd',1.2)
    if(!(j%2))text(j*step,center+(left?-2:2),y+3,ink,10)
   }
   rect(a,v-11,48,21,'#04121c');box(a,v-11,48,21,'#8aa2af')
   text(val,center,v+5,mint,val>9999?12:15)
   text(index,center,-13,cyan,10)
  }
  tape(kn,true,5,'KTS');tape(ft,false,50,'AGL')
  // Heading strip and centered heading bug.
  rect(-195,-30,154,19,'#142433')
  for(let i=-4;i<=4;i++){
   let mark=floor(hdg/5)*5+i*5,j=u+(mark-hdg)*3.68
   line(j,-30,j,-27,'#aac9d8',1)
   if(!(mark%10)&&abs(j-u)>23&&abs(j-u)<63)text((mark+360)%360,j,-15,ink,10)
  }
  text(String(hdg).padStart(3,'0')+'°',u,-15,mint,14)
  // Heading-up navigation display zooms into the actual taxiway at the
  // stand and switches to the localizer scale on approach.
  const range=p.taxi?239:p.ground?1440:clamp(abs(p.remaining)*.8,2400,T.gap)
  ctx.save();ctx.translate(99,-82)
  ctx.beginPath();ctx.arc(0,0,58,0,tau);ctx.clip()
  circle(0,0,57,'#628093',1.55);circle(0,0,29,'#375265',1)
  ctx.rotate(-p.yaw)
  for(let i=0;i<36;i++){
   const r=i*tau/36,k=i%3===0?51:54
   line(sin(r)*k,-cos(r)*k,sin(r)*57,-cos(r)*57,ink,1)
  }
  text('N',0,-42,ink,10)
  const ratio=52/range
  const cx=(T.field(p.from)-p.x)*ratio,cy=(p.z-p.center)*ratio
  ctx.translate(cx,cy)
  if(p.taxi){
   let start=-p.sign*p.length*.5*ratio
   const draw=(width,color)=>{
    ctx.beginPath();ctx.moveTo(start+p.sign*521*ratio,108*ratio)
    for(let n=0;n<=28;n++){
     const a=n*PI/28
     ctx.lineTo(start-p.sign*sin(a)*54*ratio,(54+54*cos(a))*ratio)
    }
    ctx.lineTo(-start,0);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
   }
   draw(9,'#475e68');draw(1.55,amber)
   line(start,0,start+p.sign*80*ratio,0,ink,3)
  }else{
   ctx.beginPath()
   for(let j=-1;j<=49;j++){
    const d=T.gap*j/48
    ctx.lineTo(p.sign*d*ratio,-A.deviation(d,p.via)*ratio)
   }
   ctx.strokeStyle=pink;ctx.lineWidth=1.6;ctx.stroke()
   for(const u of [0,p.sign*T.gap])line((u-p.length*.5)*ratio,0,(u+p.length*.5)*ratio,0,cyan,3)
  }
  ctx.restore()
  text('▲',99,-76,ref,19)
  text(p.taxi?'BRAVO':A.nextFix(p).name,99,-132,mint,11)
  text(p.taxi?round(p.taxiLeft)+' M':miles(A.nextFix(p).distance),99,-12,ink,11)
  // Engine and flight instruments.
  const start=.71*PI,end=2.28*PI
  circle(219,-115,23,'#3c5363',3,start,end)
  if(p.spool>.001)circle(219,-115,23,mint,3,start,start+(end-start)*p.spool)
  text(round(p.spool*100)+'%',219,-111,mint,13)
  text(m.prop?'RPM':'N1',219,-92,ink,9)
  text(round(p.fuel)+' KG',219,-73,ink,11)
  rect(190,-67,58,4,'#33404e');rect(190,-67,58*clamp(p.fuel/m.tank,0,1),4,p.fuel/m.tank<.12?amber:mint)
  text('V/S FPM',219,-49,cyan,9)
  text(round(p.vy*196.85),219,-34,mint,13)
  text(round(p.pressure)+' hPa',219,-14,ink,10)
  text('FLAPS '+(abs(p.flapTravel-p.flaps)<.01?p.flaps:p.flapTravel.toFixed(1)),306,26,mint,13)
  text(A.runwayName(p.lane,p.from),-332,-144,amber,15)
  if(!p.lights&&climate>=5)rect(-255,-151,514,144,'#050e1654')
 }
 function instrumentsAir(ctx,p,m,mid,base,scale,compact){
  if(p.camera===2){
   ctx.save()
   // Rounded inner window reveal leaves the overlay at native density.
   const thick=max(6,min(w,h)*.036)
   for(const [j,color] of [[0,'#171d24'],[.28,'#45505a'],[.62,'#71767b'],[.83,'#282d32']]){
    ctx.lineWidth=thick*(1.6-j);ctx.strokeStyle=color
    const d=thick*j*1.41
    const r=min(w*.21,h*.35),l=w-d,t=h-d
    ctx.beginPath();ctx.moveTo(w*.5,d);ctx.lineTo(l-r,d)
    ctx.quadraticCurveTo(l,d,l,d+r);ctx.lineTo(l,t-r);ctx.quadraticCurveTo(l,t,l-r,t)
    ctx.lineTo(d+r,t);ctx.quadraticCurveTo(d,t,d,t-r);ctx.lineTo(d,d+r);ctx.quadraticCurveTo(d,d,d+r,d)
    ctx.closePath();ctx.stroke()
   }
   ctx.restore()
  }
  navDisplay(p,m,ctx,compact)
  ctx.save();ctx.translate(mid,base);ctx.scale(scale,scale)
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const ink='#dbeffb',mint='#69f2d8',amber='#ffc56c'
  const text=(t,x,y,c=ink,n=15)=>{ctx.fillStyle=c;ctx.textAlign='center';ctx.font='bold '+n+'px Inter, Arial, sans-serif';ctx.fillText(t,x,y)}
  const line=(a,b,c,d,k,n=2)=>{ctx.strokeStyle=k;ctx.lineWidth=n;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()}
  const hdg=(round(p.yaw*180/PI)+360)%360,ft=round((p.agl??p.alt)*3.28084),kn=round(p.ias*1.944)
  if(p.camera===0)avionics(ctx,p,m,rect,text,line,kn,ft,hdg,ink,mint,amber)
  const y0=p.camera===0?-132:-4
  if(!compact&&p.camera!==0){
  rect(-437,y0-55,874,65,'#061526df')
  ;[['IAS',kn+' KT'],['ALT AGL',ft+' FT'],['HDG',hdg+'°'],['V/S',round(p.vy*197)],['THR',round(p.throttle*100)+'%'],['FUEL',round(p.fuel)+' KG'],['FLAPS',p.flaps],['GEAR',p.gearDown>.975?'DN':p.gearDown<.025?'UP':'MOV'],['GPS',miles(abs(p.remaining))]].forEach(([label,value],j)=>{
   text(label,-382+95*j,y0-34,'#9bb6ca',12);text(value,-382+95*j,y0-8,mint,16)
  })
  }
  const warn=p.stall?'STALL':p.overspeed?'OVERSPEED':p.brake?'BRAKE':p.reverse?'REV':p.ap?'AP '+(p.nav?'GPS':'HDG'):'HAND FLY'
  const texture=AirModels.detail(p.id)
  const textureHint=p.showcase&&p.brake&&p.ground&&(compact||callTimer<=0)&&(
   texture==='loading'?'Loading original aircraft and textures…':
   texture==='failed'?'Using backup aircraft · Retrying textures…':
   texture==='software'&&p.elapsed<12?'Software display · Textures need WebGL 2':'')
  const msg=p.terrainWarning?'Terrain ahead · Climb':p.stall?'Stall · Lower the nose and level the wings':
   p.slow?'Low airspeed · Add power':textureHint&&!compact?textureHint:callTimer>0?flightNotice:p.taxi?'BRAVO   /   '+round(p.taxiLeft)+' m to lineup   /   '+(p.taxiStep?(p.sign>0?'TURN RIGHT':'TURN LEFT'):'STRAIGHT')+'   /   '+round(hypot(p.vx,p.vz)*1.944)+' KT':p.phase+'   /   '+warn+'   /   '+T.code(1-p.from)+'  ·  '+round(p.wind*1.94)+' KT WIND   /   '+(p.ground?'Vr '+round((p.vr||0)*1.94)+' KT':'LOC '+round(p.crossTrack||0)+' m')
  if(compact)showReadings(p,kn,ft,hdg,msg,textureHint||'')
  else{rect(-399,y0-92,798,32,'#08111eca');text(msg,0,y0-70,p.stall?'#ff7970':amber,14)}
  ctx.restore()
 }
 function keyDown(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return false
  const k=e.key.toLowerCase()
  if(capture){e.preventDefault();binds[capture]=k;capture='';saveKeys();render();return true}
  if(page){
   if((k==='escape'||k==='p')&&page!=='start'&&e.target.tagName!=='INPUT'&&!e.repeat){
    if(page==='starter'||page==='departures')startMenu();else close()
   }else if(page==='start'&&['w','a','d','s'].includes(k))begin(read(true)||T.fresh(true))
   return true
  }
  if(!$('gpsPane').hidden||!$('pausePane').hidden)return false
  if(k==='p'||plane&&(k==='escape'||k==='m'&&e.shiftKey)){
   if(!e.repeat)open(k==='m'?'World':plane?'Flight':'Work')
   return true
  }
  if(plane){
   if(k==='m'&&!e.repeat)audio()
   if(k==='v'&&!e.repeat)weather()
   for(const id of Object.keys(flightKeys))if((binds[id]||flightKeys[id])===k){e.preventDefault();inputs[id]=true;if(!e.repeat)command(id)}
   return true
  }
  if(k==='t'&&s.car===17){if(!e.repeat)hitch();return true}
  if(k==='e'&&breakdown()){if(!e.repeat)open('Fleet');return true}
  if(k==='e'&&(s.job||near(here())<60||servicePoint()||offer)){if(!e.repeat)interact();return true}
  return false
 }
 function keyUp(e){for(const id of Object.keys(flightKeys))if((binds[id]||flightKeys[id])===e.key.toLowerCase())inputs[id]=false}
 function init(){
  try{let v=JSON.parse(localStorage.getItem('sundrive.binds'));if(v){axes=v.axes;binds=v.binds}}catch{}
  overlay.onclick=e=>{let b=e.target.closest('button[data-job]');if(b&&!b.disabled)choices[+b.dataset.job]?.({currentTarget:b})}
  $('phoneOpen').onclick=()=>open()
  $('globe').onclick=()=>open('World')
  work.onclick=()=>{if(breakdown())open('Fleet');else if(s.job?.kind===3&&s.job.stage&&!trailer)hitch();else if(s.job||servicePoint()||near(here())<60)interact();else open()}
  flightControls()
  $('airStrip').innerHTML=[['menu','Flight<span> · P</span>'],['electric','Battery'],['start','Engine'],['radio','ATC'],['autopilot','AP<span> · B</span>'],['brake','Brake'],['flaps','Flaps'],['gear','Gear<span> · G</span>'],['camera','View'],['map','Map']].map(([k,n])=>`<button data-air="${k}">${n}</button>`).join('')
  $('airStrip').onclick=e=>{let k=e.target.closest('[data-air]')?.dataset.air;if(k==='menu'||k==='map')open(k==='map'?'World':'Flight');else if(k)command(k)}
  $('airKeys').innerHTML=[['left','right','up','down'],['thrust','idle','rudderL','rudderR']].map(a=>'<div>'+a.map(k=>`<button data-input="${k}">${({left:'◀',right:'▶',up:'Pitch +',down:'Pitch −',thrust:'Power +',idle:'Power −',rudderL:'Yaw L',rudderR:'Yaw R'})[k]}</button>`).join('')+'</div>').join('')
  for(let b of $('airKeys').querySelectorAll('button')){
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);inputs[b.dataset.input]=true}
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>inputs[b.dataset.input]=false
  }
  canvas.addEventListener('pointerdown',e=>{if(plane){
   if(plane.camera===0){
    const {scale:s,mid,base}=flightLayout()
    const u=(e.clientX*w/innerWidth-mid)/s,v=(e.clientY*h/innerHeight-base)/s,j=round((u+219)/73)
    if(u>=273&&u<368&&v>=-124&&v<12){
     if(plane.ap&&plane.autoSpeed){plane.autoSpeed=false;say('Manual throttle')}
     flightPointer={id:e.pointerId,power:true,y:e.clientY,initial:plane.throttle,scale:s*innerHeight/h}
     canvas.setPointerCapture(e.pointerId);return
    }
    if(v>=-196&&v<=-153&&j>=0&&j<7){command(['electric','start','autopilot','nav','lights','gear','brake'][j]);return}
   }
   flightPointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
  }})
  canvas.addEventListener('pointermove',e=>{if(plane&&flightPointer&&e.pointerId===flightPointer.id){
   if(flightPointer.power){
    plane.throttle=clamp(flightPointer.initial-(e.clientY-flightPointer.y)/(78*flightPointer.scale),0,1);return
   }
   flightPointer.a=clamp((e.clientX-flightPointer.x)/140,-1,1);flightPointer.b=clamp((e.clientY-flightPointer.y)/100,-1,1)}})
  for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,q=>{if(q.pointerId===flightPointer?.id)flightPointer=null})
  addEventListener('pagehide',()=>persist());addEventListener('blur',()=>{inputs={};flightPointer=null;persist()})
  startMenu()
 }
 const islandRoads=[[],[]],roadPaths=[]
 function roadRegion(a,d){
  // Keep one minimap margin of overlapping strokes at the handoff.
  // Farther east the mountain and circuit layers draw their own roads.
  if(a[0]<=1200||a[0]>Aurelia.seam+220&&d[0]>Aurelia.seam+220)return -1
  return +(a[0]>(T.P+T.U)/2)
 }
 function graph(){
  const snap0=snap(1250,4080),root=node(1250,4080)
  for(let e of snap0.ends)connect(root,e)
  for(let i=0;i<2;i++){
   const X=T.field(i),Z=T.Z
   const path=list=>{
    let prev
    for(const [x,z] of list){const n=node(x,z);if(prev&&prev!==n)connect(prev,n);prev=n}
   }
   const through=T.connectors[i].pts.slice(1),split=through.findIndex(([u,v])=>abs(abs(u-X)-1440)<.001)
   path(through.slice(0,split+1));path(through.slice(split+1))
   // Split the long, elevated stretch at each passenger gate.
   for(let v of [465,655,436]){
    const seq=v===436?[-1440,-960,-480,0,480,960,1440]:[-1850,-1330,-960,-480,0,300,480,960,1850]
    path(seq.map(u=>[X+u,Z+v]))
   }
   for(let s of [-1,1])path([268,364,465,655].map(v=>[X+s*1850,Z+v]))
   for(const a of T.parking)if(a.i===i)path([465,555,655].map(v=>[a.x,Z+v]))
   const side=i?1:-1,turn=node(X+side*2010,Z+116),school=node(X+side*2010,Z+268)
   connect(turn,school);connect(school,node(X+side*1850,Z+268))
   if(!i)connect(root,turn)
   else{
    for(let a=0;a<=23;a++)for(let b=-20;b<=20;b++){
     let u=X+2400+a*160,v=Z+b*160
     if(a&&(a<=15||b>=-16||b===-20))connect(node(u,v),node(u-160,v))
     if(b> -20&&(a<=15||b> -16))connect(node(u,v),node(u,v-160))
    }
    for(const [a,b,c,d] of T.parkRoads)connect(node(X+a,Z+b),node(X+c,Z+d))
    for(let j=1;j<T.cartWay.length;j++){
     const [a,b]=T.cartWay[j-1],[c,d]=T.cartWay[j]
     connect(node(X+a,Z+b),node(X+c,Z+d))
    }
    Aurelia.routes()
    let q=node(X+2400,Z+116)
    connect(turn,q);connect(q,node(X+2400,Z));connect(q,node(X+2400,Z+160))
   }
  }
  indexRoads()
  for(let i=0;i<2;i++){
   islandRoads[i].length=0
   if(typeof Path2D==='function')roadPaths[i]=new Path2D()
  }
  for(const pair of edges){
   const a=pair[0],d=pair[1],i=roadRegion(a,d)
   if(i<0)continue
   const path=roadPaths[i]
   if(path){path.moveTo(a[0],a[1]);path.lineTo(d[0],d[1])}
   else islandRoads[i].push(pair)
  }
 }
 const glyph={
  Service:[[[-4,5],[-4,-5],[1,-5],[1,5]],[[1,0],[3,0],[3,4],[5,4],[5,-2],[3,-5]],[[-5,5],[2,5]],[[-3,-2],[0,-2]]],
  Bus:[[[-4,4],[-4,-5],[4,-5],[4,4],[-4,4]],[[-4,0],[4,0]],[[-3,4],[-3,6]],[[3,4],[3,6]]],
  Cargo:[[[0,-5],[5,-2],[5,3],[0,6],[-5,3],[-5,-2],[0,-5]],[[-5,-2],[0,1],[5,-2]],[[0,1],[0,5]]],
  Food:[[[-3,5],[-3,-5]],[[-5,-5],[-5,-1],[-1,-1],[-1,-5]],[[4,5],[4,-5],[2,-3],[2,0],[4,0]]],
  Airport:[[[0,5],[0,-6]],[[-5,1],[0,-2],[5,1]],[[-2,5],[0,4],[2,5]]],
  Estate:[[[-5,-2],[-2,-5],[2,-5],[5,-2],[0,5],[-5,-2],[5,-2]]],
  Resort:[[[-5,5],[-5,-4]],[[-5,1],[5,1],[5,5]],[[-3,-1],[-2,-1]],[[0,-2],[4,-2],[4,1]]],
  Racing:[[[-4,6],[-4,-5],[4,-5],[4,1],[-4,1]],[[0,-5],[0,1]],[[-4,-2],[4,-2]]],
  Golf:[[[-1,4],[-1,-6],[5,-4],[-1,-2]],[[-5,3],[-5,5],[4,5],[4,3]]],
  Fleet:[[[-5,5],[-5,0],[-3,-4],[3,-4],[5,0],[5,5]],[[-5,3],[5,3]],[[-4,0],[4,0]]],
  Hangar:[[[-5,5],[-5,-1],[0,-5],[5,-1],[5,5]],[[0,5],[0,-1]],[[-3,2],[3,2]]]
 }
 const highlights=T.locations.filter(p=>!['Home','Estate'].includes(p.type))
 function marker(b,p,full){
  const id=p.name==='Ocean Links Club'?'Golf':p.type
  const c=({Airport:'#ffc46e',Food:'#50ddba',Resort:'#ffd490',Estate:'#e8a8ff',Fleet:'#ace6fb',Racing:'#fb8774',Golf:'#bce892'})[id]||'#accbff'
  b.fillStyle=c;b.beginPath();b.arc(0,0,full?9:4,0,tau);b.fill()
  if(!full)return
  b.strokeStyle='#18253b';b.lineWidth=1.55;b.lineJoin=b.lineCap='round';b.beginPath()
  for(let path of glyph[id]||glyph.Service){
   b.moveTo(...path[0])
   for(let k=1;k<path.length;k++)b.lineTo(...path[k])
  }
  b.stroke()
 }
 function map(b,scale,full){
  if(endless)return
  const X=T.field(s.island),V=T.Z
  if(full||s.island||x>925&&z>1500){
   b.fillStyle='#334553';b.fillRect(X-2350,V-2100,4700,4305)
   if(s.island){
    const tile=(a,w,c)=>{b.fillStyle=c;b.fillRect(X+a,V-3260,w,6520)}
    tile(2320,1180,'#354453');tile(3500,1480,'#395750');tile(4980,1170,'#4b6859')
    b.fillStyle='#54804e';b.fillRect(X+4810,V-3190,1040,620)
    if(scale>.06)for(const [a,d,angle,length,width,bend,pond] of T.fairways){
     if(!full&&(abs(X+a-x)>220+length||abs(V+d-z)>220+length))continue
     b.save();b.translate(X+a,V+d);b.rotate(-angle)
     b.fillStyle='#81a86b';b.beginPath();b.ellipse(0,0,width*.53,length*.54,0,0,tau);b.fill()
     if(pond){b.fillStyle='#287e99';b.beginPath();b.ellipse(pond*36,-7,16,23,0,0,tau);b.fill()}
     b.restore()
    }
    b.fillStyle='#476f57';b.fillRect(X+6089,V-3250,61,6520)
   }
   b.strokeStyle='#84979c';b.lineWidth=max(1.1/scale,13)
   if(full&&roadPaths[s.island])b.stroke(roadPaths[s.island])
   else if(full||x<Aurelia.seam+220){
    const local=full?islandRoads[s.island]:roadTile(x,z)
    b.beginPath()
    if(local)for(const pair of local){
     const a=pair[0],d=pair[1]
     if(!full&&(roadRegion(a,d)!==s.island||min(a[0],d[0])>x+220||max(a[0],d[0])<x-220||min(a[1],d[1])>z+220||max(a[1],d[1])<z-220))continue
     b.moveTo(a[0],a[1]);b.lineTo(d[0],d[1])
    }
    b.stroke()
   }
   if(s.island)Aurelia.map(b,scale,full)
   for(let [v,len,width] of A.runways){
    b.fillStyle='#0b1422';b.fillRect(X-len*.5,V+v-width/2,len,width)
    b.fillStyle='#ffda75';b.fillRect(X-len*.5,V+v-4,len,8)
    if(full&&scale>.12||plane&&scale>.08){
     b.strokeStyle='#8da2a6';b.lineWidth=25
     for(let q of [-1,1]){
      b.beginPath();b.moveTo(X+q*(len/2-521),V+v-108)
      for(let n=0;n<=20;n++)b.lineTo(X+q*(len/2+54*sin(n*PI/20)),V+v-54-54*cos(n*PI/20))
      b.stroke()
     }
     b.fillStyle='#759cb6';b.fillRect(X-len*.5,V+v+(v?108:68)-7,len,14)
     for(let k=-2;k<=2;k++)b.fillRect(X+k*(len/4-40)-12,V+v,24,v?108:68)
    }
   }
   b.fillStyle='#76919e';for(let k=-2;k<=2;k++)b.fillRect(X+480*k-160,V+310,320,110)
   for(const ai of Lands.aircraft){
    if(abs(ai.x-X)>3000||!full&&(abs(ai.x-x)>220||abs(ai.z-z)>220))continue
    b.save();b.translate(ai.x,ai.z);b.rotate(-ai.yaw);b.scale(.82/scale,-.82/scale)
    marker(b,{type:'Airport'},true);b.restore()
   }
  }
  for(const p of highlights){
   if(p.i!==s.island||!full&&near(p)>205||scale<.12&&!['Airport','Resort'].includes(p.type)||scale<.12&&p.name.includes('Terminal'))continue
   if(!full&&p.type==='Racing'&&!race)continue
   b.save();b.translate(p.x,p.z);b.scale(1/scale,-1/scale)
   if(p.type==='Food'&&online){
    b.beginPath();b.arc(0,0,15*T.demand(p,islandHour,rain),0,tau);b.fillStyle='#ff753738';b.fill()
   }
   marker(b,p,full);b.restore()
  }
  if(!s.free&&!s.job&&!race&&!endless)Passport.map(s,b,scale,full)
  if(s.job){
   b.save()
   b.strokeStyle='#ffbc73';b.setLineDash([5/scale,5/scale]);b.lineWidth=1.8/scale;b.beginPath()
   for(let j=s.job.stage;j<s.job.path.length;j++){
    const p=loc(s.job.path[j]);b.lineTo(p.x,p.z)
   }
   b.stroke();b.setLineDash([])
   for(let j=s.job.stage+1;j<s.job.path.length;j++){
    const p=loc(s.job.path[j]);b.save();b.translate(p.x,p.z);b.scale(1/scale,-1/scale)
    b.fillStyle='#ffcc7c';b.beginPath();b.arc(0,0,9,0,tau);b.fill();b.fillStyle='#182435'
    b.font='bold 11px Arial';b.textAlign='center';b.fillText(j+1,0,4);b.restore()
   }
   b.restore()
  }
 }
 function raceFinish(r){
  if(!r.cup&&!r.tour)Paddock.victory(s,r)
  if(!started||s.free)return
  if(r.tour){
   tourFocus=null;tourResult=DriverTour.settle(s,r)
   persist();open('Journey')
   return
  }
  if(r.cup){
   const result=CoastCup.settle(s,r)
   if(result){cupResult=result;persist();open('Cup')}
   return
  }
  const win=!r.mode&&r.place===1
  T.award(s,r.c.name,win?1250:430,80)
  if(win&&courses.includes(r.c)&&!s.series.includes(r.c.name)){
   s.series.push(r.c.name)
   if(courses.every(c=>s.series.includes(c.name))){
    s.cash+=25000;s.earn+=25000
    s.history.unshift({title:'Island championship',amount:25000,stars:5,points:0,at:Date.now()})
   }
  }
  persist()
 }
 return {init,open,tick,roadStep,choose,close,graph,map,raceFinish,flightDraw,simulate,keyDown,keyUp,interact,guide,refill,persist,driveFactor,recordDamage,restoreDamage,resetLabel,paidCar,bill,canReturn,returnToPacifica,
  get state(){return s},get plane(){return plane},get boarding(){return hold},get doors(){return doors},get trailer(){return trailer},get started(){return started},get page(){return page},
  get busy(){return !!(trial||s.rental||s.job||plane)},get onIsland(){return s.island===1},
  poll(){if(plane)try{joystick=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}},
  muteFlight}
})()


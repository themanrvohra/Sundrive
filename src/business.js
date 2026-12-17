// Business screens share the career save and the same ownership checks as Fleet.
const Business=(()=>{
 const icon=air=>'<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+(air?
  '<path d="M14 13 14 6Q16 -1 18 6L18 13 29 19 29 22 18 19 18 25 22 28 22 30 16 29 10 30 10 28 14 25 14 19 3 22 3 19Z"/>':
  '<path d="M6 15 9 9H23L26 15 29 17V24H3V17ZM12 9V6H20V9M6 24V27H9V24M23 24V27H26V24M6 15H26M7 19H10M22 19H25M14 21H18"/>')+'</svg>'
 function links(s,button,open){
  return '<div class="bizLinks">'+[false,true].map(air=>{
   const t=air?s.company?.air:s.company?.taxi
   const active=t?.staff.filter(d=>d.asset!==null).length||0
   const summary=Company.unlocked(s,air)?active?active+' on duty':'Manage':air?'Pilot · Lv 20':'Level 5'
   return button(icon(air)+'<span>'+(air?'Airline':'Taxi service')+'<small>'+summary+'</small></span>',()=>open(air?'Airline':'Taxi'))
  }).join('')+'</div>'
 }
 function desk(s,air,ui){
  const {button,card,row,actions,info,esc,money,open,persist,render,trial}=ui
  const C=Company,a=air,kind=a?'Airline':'Taxi service',member=a?'pilot':'driver'
  const title=icon(a)+'<div><small>YOUR COMPANY</small><h2>'+kind+'</h2></div>'
  const head='<div class="bizHead '+(a?'air':'')+'">'+title+'</div>'
  const can=C.unlocked(s,a)
  if(!can||trial)return head+card(row(can?'Test drive in progress':'Coming up',a?'Level 20':'Level 5')+
   info(trial?'Finish your test drive before assigning vehicles.':a?'Complete flight school and reach level 20. Hire pilots to fly passenger routes in your own aircraft or a leased Cessna.':
    'Reach level 5 to hire drivers. Use a spare car or lease a sedan per trip. Your team earns fares while you drive and fly.')+
   actions(button('Career',()=>open('Career')),button(a?'Flight school':'Coast Cup',()=>open(a?'Flight':'Cup'),'sunButton')))
  const t=C.team(s,a),pool=C.candidates(a),routes=C.routes(a),assets=C.assets(s,a)
  const assetName=k=>k===-1?(a?'Lease · Cessna':'Lease · Sedan'):a?Aviation.types[k].name:defaults[k].name
  const operator=id=>pool.find(p=>p.id===id),line=k=>routes.find(r=>r.id===k)
  const run=(action,...args)=>{
   const error=C[action](s,a,...args)
   if(error)return flash(error)
   persist();render()
  }
  const block=(label,val)=>'<span><small>'+label+'</small><b>'+val+'</b></span>'
  const metrics='<div class="bizMeter">'+block('Net fares',money(t.net))+block(a?'Flights':'Trips',t.trips)+block('Reputation',t.rep+'/100')+'</div>'
  const rename='<div class="bizName"><input id="bizName" aria-label="'+kind+' name" value="'+esc(t.name)+'" maxlength="32" autocomplete="off" placeholder="Company name">'+button('Save',()=>run('rename',$('bizName').value))+'</div>'
  const live=t.staff.filter(d=>d.asset!==null).length
  const staff=t.staff.map(d=>{
   const hire=operator(d.id),on=d.asset!==null
   let body=row(esc(hire.name),on?'On duty':'Available')+
    '<div class="bizSub">Skill '+d.skill+' &nbsp; / &nbsp; '+d.trips+(a?' flights':' trips')+' &nbsp; / &nbsp; '+money(d.net)+'</div>'
   if(on){
    const route=line(d.route)
    const pct=Math.max(0,Math.min(100,100*(1-d.left/route.seconds)))
    body+=info(esc(route.name)+' · '+esc(assetName(d.asset)))+
     '<progress max="100" value="'+pct+'"></progress>'+
     info(Math.ceil(d.left)+'s left · Repeats while you play. Stopping forfeits this fare.')+
     actions(button('Stop shift',()=>run('stop',d.id),'endButton'))
   }else{
    const options=(id,label,items)=>'<label>'+label+'<select data-biz="'+d.id+'" id="'+id+d.id+'">'+
     items.map(([v,n])=>'<option value="'+v+'">'+esc(n)+'</option>').join('')+'</select></label>'
    body+='<div class="bizInputs">'+options('asset',a?'Aircraft':'Car',assets.map(k=>[k,assetName(k)]))+
     options('line','Route',routes.map(r=>[r.id,r.name+(hire.specialty===r.id?' +10%':'')]))+'</div>'+
     '<div class="bizQuote" aria-live="polite" id="quote'+d.id+'"></div>'+
     actions(button('Start shift',()=>run('assign',d.id,+$('asset'+d.id).value,+$('line'+d.id).value),'seaButton bizStart'+d.id),
      d.skill<100?button('Train +'+Math.min(10,100-d.skill)+' · '+money(C.trainCost(s,a,d.id)),()=>run('train',d.id)):'')+
     '<details><summary>Staff options</summary>'+info('Letting a '+member+' go ends their contract. You can hire them again.')+
     actions(button('Release '+esc(hire.name),()=>run('fire',d.id),'endButton'))+'</details>'
   }
   return card(body,'bizStaff')
  }).join('')
  const available=pool.filter(h=>!t.staff.some(d=>d.id===h.id))
  const hire=available.map(h=>card(row(esc(h.name),'Skill '+h.skill)+
   info(money(h.wage)+' per '+(a?'flight':'trip')+' · +10% on '+esc(line(h.specialty).name))+
   actions(button('Hire · '+money(h.cost),()=>run('hire',h.id),'sunButton',h.cost>s.cash)))).join('')
  const maintenance=assets.filter(k=>k!==-1&&t.wear[k]>0).map(k=>card(row(esc(assetName(k)),Math.ceil(t.wear[k])+'% wear')+
    actions(button('Service · '+money(C.serviceCost(s,a,k)),()=>run('service',k))))).join('')
  const office=card(row(a?'Flight operations':'Dispatch office','Tier '+(t.level+1)+' / 4')+
   info(t.level===3?'Maximum fare bonus · 30%':'Upgrade for 10% more per fare. Premium routes open at 15 reputation.')+
   (t.level<3?actions(button('Upgrade · '+money(C.upgradeCost(s,a)),()=>run('upgrade'),'seaButton')):''))
  return head+rename+metrics+
   (t.staff.length?row(a?'Pilots':'Drivers',live+' on duty')+staff:
    info('Hire a '+member+' and pick a route. Use a spare '+(a?'plane':'car')+' or lease one per trip. Net earnings go directly to your balance while you play.'))+
   (maintenance?'<h3>Maintenance</h3>'+maintenance:'')+
   (hire?'<h3>Hire '+member+'s</h3>'+hire:'')+office+
   info('The game pauses here. Close this panel to run shifts. Company vehicles return for service at 100% wear. Lease rates include service.')+
   actions(button('Career',()=>open('Career')),button(a?'View aircraft':'View fleet',()=>open(a?'Flight':'Fleet')))
 }
 function setup(s,air,money,esc){
  const refresh=id=>{
   const asset=+$('asset'+id).value,route=+$('line'+id).value
   const q=Company.quote(s,air,id,asset,route)
   const start=document.querySelector('.bizStart'+id)
   start.disabled=!!q.reason
   $('quote'+id).innerHTML=q.reason?esc(q.reason):
    '<strong>'+money(q.net)+' net · '+q.seconds+'s</strong><br>'+money(q.gross)+' fare − '+money(q.wage)+' wages − '+money(q.fuel)+' fuel'+
    (q.lease?' − '+money(q.lease)+' lease':q.wear?' · '+q.wear.toFixed(1)+'% wear':'')+
    '<br>Demand ×'+q.demand.toFixed(2)
  }
  for(const elem of document.querySelectorAll('select[data-biz]')){
   const id=+elem.dataset.biz
   elem.onchange=()=>refresh(id)
   if(elem.id.startsWith('line'))refresh(id)
  }
 }
 return {links,desk,setup}
})()

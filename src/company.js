// Company routes use the simulation clock. There is no wall-clock catch-up
// on load. A route's fare covers operating costs when the run completes.
const Company=(()=>{
 const A=Aviation,T=Transit,{min,max,round,sqrt}=Math
 const people=[
  [['Maya Brooks',58,240,16,0],['Jay Kim',68,420,21,1],['Luca Reyes',79,690,26,2],['Naomi Patel',89,980,31,1]],
  [['Ana Silva',60,800,62,0],['Noah Park',70,1400,78,1],['Ines Costa',80,2400,94,2],['Leo Chen',90,3800,110,1]]
 ].map(list=>list.map(([name,skill,cost,wage,specialty],id)=>({id,name,skill,cost,wage,specialty})))
 const lines=[
  [['Downtown loop',30,2,105,9],['Airport express',70,6,248,20],['VIP waterfront',115,9,465,33]],
  [['Scenic flight',45,5,390,38],['Coastal charter',95,16,860,90],['Executive tour',160,30,1660,160]]
 ].map(list=>list.map(([name,seconds,miles,fare,fuel],id)=>({id,name,seconds,miles,fare,fuel,rep:id===2?15:0})))
 const candidates=air=>people[air?1:0],routes=air=>lines[air?1:0]
 const key=air=>air?'air':'taxi'
 const unlocked=(s,air)=>!s.free&&(air?T.level(s)>=20&&s.trained:T.level(s)>=5)
 const lock=(s,air)=>unlocked(s,air)?'':air?'Reach level 20 and pass flight training':'Reach level 5 in Career'
 function team(s,air){
  s.company??={}
  return s.company[key(air)]??={name:air?'Aurelia Air':'Pacifica Cabs',rep:0,level:0,trips:0,net:0,staff:[],wear:{}}
 }
 const member=(s,air,id)=>s.company?.[key(air)]?.staff.find(w=>w.id===id)
 const busy=(s,air,id)=>Number.isInteger(id)&&id>=0&&!!s.company?.[key(air)]?.staff.some(w=>w.asset===id)
 function owned(s,air,id){
  return Number.isInteger(id)&&id>=0&&(air?id!==3&&!!A.types[id]&&s.planes.includes(id):id<16&&s.owned.includes(id))
 }
 function available(s,air,id){
  return owned(s,air,id)&&(air||id!==s.car&&id!==s.rental?.previous&&!s.leases?.[id])
 }
 // -1 is a separate commercial lease per worker. Personal aircraft and
 // cars are unique, and a rented driver's return car stays reserved.
 function assets(s,air){
  return [-1,...(air?s.planes:s.owned).filter(id=>available(s,air,id)&&!busy(s,air,id))]
 }
 const clean=n=>typeof n==='string'&&n.length>0&&n.length<=32&&n===n.trim()&&!/[<>\x00-\x1f\x7f]/.test(n)
 function rename(s,air,name){
  if(!clean(name?.trim?.()))return 'Use 1–32 characters for the name'
  if(lock(s,air))return lock(s,air)
  team(s,air).name=name.trim()
  return ''
 }
 const trainCost=(s,air,id)=>{
  const w=member(s,air,id)
  return !w||w.skill>=100?0:(air?4:1)*min(10,100-w.skill)*(10+Math.floor(w.skill/10))
 }
 const upgradeCost=(s,air)=>[800,1800,3600,0][team(s,air).level]*(air?4:1)
 function serviceCost(s,air,asset){
  const wear=team(s,air).wear[asset]||0
  if(!wear||!owned(s,air,asset))return 0
  return Math.ceil(wear*.01*(air?330+sqrt(A.types[asset].price)*.65:85+sqrt(T.prices[asset])*.16))
 }
 function hire(s,air,id){
  if(lock(s,air))return lock(s,air)
  const candidate=Number.isInteger(id)&&candidates(air)[id]
  if(!candidate||member(s,air,id))return 'Choose someone available'
  if(!T.spend(s,candidate.cost))return 'Not enough cash to hire'
  team(s,air).staff.push({id,skill:candidate.skill,trips:0,net:0,asset:null,route:null,left:0})
  return ''
 }
 function train(s,air,id){
  if(lock(s,air))return lock(s,air)
  const w=member(s,air,id),cost=trainCost(s,air,id)
  if(!w||w.asset!==null)return 'Choose someone off duty'
  if(!cost)return 'Fully trained'
  if(!T.spend(s,cost))return 'Not enough cash for training'
  w.skill=min(100,w.skill+10)
  return ''
 }
 function upgrade(s,air){
  if(lock(s,air))return lock(s,air)
  const cost=upgradeCost(s,air)
  if(!cost)return 'Fully upgraded'
  if(!T.spend(s,cost))return 'Not enough cash to upgrade'
  team(s,air).level++
  return ''
 }
 function service(s,air,asset){
  if(lock(s,air))return lock(s,air)
  if(!available(s,air,asset)||busy(s,air,asset))return 'Choose an available vehicle'
  const cost=serviceCost(s,air,asset)
  if(!cost)return 'Already serviced'
  if(!T.spend(s,cost))return 'Not enough cash for service'
  delete team(s,air).wear[asset]
  return ''
 }
 function off(w){w.asset=w.route=null;w.left=0;delete w.departure}
 function depart(t,w,seconds){
  // Honour the quoted fare if a colleague improves the firm's reputation
  // or the office is upgraded while this worker is still on the road.
  w.departure={rep:t.rep,level:t.level};w.left=seconds
 }
 function stop(s,air,id){
  const w=member(s,air,id)
  if(!w||w.asset===null)return 'Already off duty'
  off(w)
  return ''
 }
 function fire(s,air,id){
  const w=member(s,air,id)
  if(!w||w.asset!==null)return 'Choose someone off duty'
  const a=team(s,air).staff
  a.splice(a.indexOf(w),1)
  return ''
 }
 function quote(s,air,id,asset,route){
  const c=Number.isInteger(id)&&candidates(air)[id],line=Number.isInteger(route)&&routes(air)[route]
  const failed=reason=>({gross:0,wage:0,fuel:0,lease:0,net:0,seconds:0,demand:1,wear:0,reason})
  if(!c||!line)return failed('Choose a route and crew member')
  const w=member(s,air,id),t=team(s,air),leased=asset===-1
  if(!leased&&(!available(s,air,asset)||busy(s,air,asset)&&asset!==w?.asset))return failed('Vehicle unavailable')
  // Demand rotates after each completed trip. Browsing, cancelling or
  // repeatedly loading a save cannot reroll the market.
  const demand=[1.2,1,.9,1.1][((w?.trips||0)+route+id)%4]
  const skill=w?.skill??c.skill
  const terms=w?.departure||t
  const factor=(.55+skill*.006+terms.rep*.002)*(1+terms.level*.1)*(c.specialty===route?1.1:1)
  const {seconds,miles}=line,wage=c.wage
  let fuel,wear,scale
  if(air){
   const a=A.types[leased?0:asset]
   scale=1+sqrt(a.mass/1070-1)*.55
   fuel=round(line.fuel+seconds*a.burn*.85)
   wear=round(5+miles*.6+a.burn*.9)
  }else{
   const index=leased?5:asset,v=defaults[index].spec,stats=VehicleCondition.stats(v)
   scale=.8+stats.handling*.003+min(.5,sqrt(T.prices[index])*.0006)
   fuel=round(line.fuel*(v.ev?.6:v.mass/1650))
   wear=round(3+miles*(.9+(100-stats.durability)*.009+100/stats.interval)+(100-stats.reliability)*.04)
  }
  const gross=round(line.fare*demand*factor*scale)
  const lease=leased?round(gross*.26):0
  const net=gross-wage-fuel-lease
  const reason=lock(s,air)||(t.rep<line.rep?'Requires '+line.rep+' reputation':(t.wear[asset]||0)>=100?'Service required':net<=0?'Choose a more profitable route':'')
  return {gross,wage,fuel,lease,net,seconds,demand,wear:leased?0:min(40,max(1,wear)),reason}
 }
 function assign(s,air,id,asset,route){
  const w=member(s,air,id)
  if(!w)return 'Hire this crew member first'
  if(w.asset!==null)return 'Stop the current route first'
  const q=quote(s,air,id,asset,route)
  if(q.reason)return q.reason
  w.asset=asset;w.route=route;depart(team(s,air),w,q.seconds)
  return ''
 }
 function settle(s,air,t,w){
  const a=w.asset,q=quote(s,air,w.id,a,w.route)
  if(q.reason){off(w);return}
  s.cash=+(s.cash+q.net).toFixed(2);s.earn+=q.net
  t.trips++;t.net+=q.net;w.trips++;w.net+=q.net
  t.rep=min(100,t.rep+3+w.route+(w.skill>=80?1:0))
  w.skill=min(100,w.skill+2)
  if(q.wear)t.wear[a]=min(100,(t.wear[a]||0)+q.wear)
  if(t.wear[a]>=100)off(w)
  else depart(t,w,q.seconds)
 }
 function tick(s,dt){
  if(!s.company||s.free||!Number.isFinite(dt)||dt<=0||dt>86400)return false
  let changed=false
  // Settle in time order even if the caller advances several departures
  // in one update. Simultaneous arrivals use the saved hiring order.
  for(let k=0;k<2;k++){
   const t=k?s.company.air:s.company.taxi
   if(!t)continue
   let remaining=dt
   while(remaining>1e-9){
    let next=Infinity
    for(const w of t.staff)if(w.asset!==null)next=min(next,w.left)
    if(next===Infinity)break
    const part=min(next,remaining)
    remaining-=part
    for(const w of t.staff)if(w.asset!==null){
     w.left-=part
     if(w.left<1e-8){settle(s,!!k,t,w);changed=true}
    }
   }
  }
  return changed
 }
 function validate(s){
  if(s.company===undefined)return s
  const record=o=>o&&typeof o==='object'&&!Array.isArray(o)
  const valid=ok=>{if(!ok)throw Error('Invalid company')}
  const integer=(n,limit=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=limit
  valid(record(s.company)&&Object.keys(s.company).every(k=>k==='air'||k==='taxi'))
  for(const air of [false,true]){
   const t=s.company[key(air)]
   if(t===undefined)continue
   valid(record(t)&&clean(t.name)&&integer(t.rep,100)&&integer(t.level,3)&&integer(t.net)&&integer(t.trips))
   valid(Array.isArray(t.staff)&&t.staff.length<=candidates(air).length&&record(t.wear))
   valid(!t.staff.length||unlocked(s,air))
   for(const [id,wear] of Object.entries(t.wear)){
    valid(String(+id)===id&&integer(+id,air?A.types.length-1:15)&&integer(wear,100))
    if(!owned(s,air,+id))delete t.wear[id]
   }
   const seen=new Set(),reserved=new Set()
   let trips=0,net=0
   for(const w of t.staff){
    valid(record(w)&&integer(w.id,candidates(air).length-1)&&!seen.has(w.id))
    seen.add(w.id)
    valid(integer(w.skill,100)&&w.skill>=candidates(air)[w.id].skill&&integer(w.net)&&integer(w.trips))
    trips+=w.trips;net+=w.net
    if(w.asset===null){valid(w.route===null&&w.left===0&&w.departure===undefined);continue}
    valid(record(w.departure)&&integer(w.departure.rep,t.rep)&&integer(w.departure.level,t.level))
    valid(integer(w.route,routes(air).length-1))
    const line=routes(air)[w.route]
    valid(t.rep>=line.rep&&Number.isFinite(w.left)&&w.left>0&&w.left<=line.seconds)
    if(w.asset!==-1){
     valid(available(s,air,w.asset)&&!reserved.has(w.asset)&&!(t.wear[w.asset]>=100))
     reserved.add(w.asset)
    }
   }
   valid(trips<=t.trips&&net<=t.net)
  }
  return s
 }
 return {team,candidates,routes,assets,busy,unlocked,rename,hire,quote,assign,stop,fire,
  trainCost,train,upgradeCost,upgrade,serviceCost,service,tick,validate}
})()

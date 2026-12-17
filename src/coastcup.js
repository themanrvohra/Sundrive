// A separate starter series. Normal street times, time trials and the
// level-ten championship keep their own results.
const CoastCup=(()=>{
 // Events are permanent slots in career saves. Append new rounds at the end.
 const events=[
  {course:4,type:'race',name:'Standing start',need:0},
  {course:0,type:'line',name:'Bridge slalom',need:0},
  {course:2,type:'rush',name:'Oakwood rush',need:0,pace:10,targets:[26,42]},
  {course:1,type:'drift',name:'City slide',need:2},
  {course:3,type:'line',name:'Fast lane',need:4},
  {course:6,type:'rush',name:'Race the ridge',need:6,pace:15,targets:[28,48]},
  {course:5,type:'race',name:'Runway mile',need:8},
  {course:7,type:'race',name:'Coast Cup final',need:12}
 ]
 const prizes=[[5,11],[11,8],[18,13]]
 const total=s=>(s.cup||[]).reduce((a,b)=>a+b,0)
 function validate(s){
  if(s.cup==null)return
  if(!Array.isArray(s.cup)||s.cup.length!==events.length||s.cup.some(n=>!Number.isInteger(n)||n<0||n>3))throw Error('Invalid Coast Cup record')
 }
 function goal(e){
  if(e.type==='race')return 'Finish for one star, take a podium for two or win for three.'
  if(e.type==='line')return 'Drive through the mint side of each gate. Hit 60%, 80% or 95% for stars.'
  if(e.type==='drift')return 'Link slides through downtown. Score 250, 900 or 2,000 drift points.'
  return 'Each gate adds time. Finish before zero. Save '+e.targets[0]+'s for two stars or '+e.targets[1]+'s for three.'
 }
 function prepare(i){
  const e=events[i],r=raceGrid(courses[e.course],e.type==='race'?0:e.type==='drift'?2:1)
  r.cup={i,type:e.type,hits:0,limit:9+r.gates[0]/(e.pace||1),bonus:0,until:0}
  return r
 }
 // Only a genuine forward timing-plane crossing awards a precision target.
 // In particular, recovering within the usual gate radius cannot score it.
 function lane(r,j){
  return r.cup.i===1?j%2?-1:1:[1,1,-1,1,-1,-1,1,-1][j%8]
 }
 function cross(r,side){
  const c=r.cup,j=r.gate-1
  if(c.type==='line'){
   const value=lane(r,j)*side
   c.bonus=+(value>=.2&&value<=6.25)
   c.hits+=c.bonus
  }else if(c.type==='rush'&&r.gate<r.gates.length){
   c.bonus=(r.gates[r.gate]-r.gates[j])/events[c.i].pace
   c.limit+=c.bonus
  }
  c.until=r.time+.8
 }
 function score(r){
  const c=r.cup,e=events[c.i]
  if(c.expired)return [0,'Out of time · Gate '+r.gate+' / '+r.gates.length]
  if(e.type==='race')return [r.place===1?3:r.place<=3?2:1,['','1st','2nd','3rd','4th'][r.place]+' place · '+formatRace(r.time)]
  if(e.type==='line'){
   const pct=c.hits/r.gates.length
   return [pct>=.95?3:pct>=.8?2:pct>=.6?1:0,c.hits+' / '+r.gates.length+' precision gates']
  }
  if(e.type==='rush'){
   const left=c.limit-r.time
   return [1+e.targets.filter(t=>t<=left).length,left.toFixed(1)+'s left · '+formatRace(r.time)]
  }
  return [[250,900,2000].filter(t=>t<=r.points).length,floor(r.points).toLocaleString('en-US')+' drift points']
 }
 function settle(s,r){
  if(s.free||!r.finished||r.cup.paid)return
  const c=r.cup,e=events[c.i],before=total(s),[stars,detail]=score(r)
  c.paid=true
  const records=s.cup??=Array(events.length).fill(0)
  const extra=max(0,stars-records[c.i]),earned=[]
  records[c.i]+=extra
  const after=total(s)
  let bonus=0
  for(const [cost,id] of prizes)if(before<cost&&after>=cost){
   if(s.owned.includes(id)){
    bonus+=5000
   }else{
    s.owned.push(id);earned.push(defaults[id].name)
   }
  }
  if(before<24&&after===24)bonus+=40000
  const pay=stars?65+stars*45+extra*(210+30*c.i):0
  const points=stars?8+extra*24:0
  const amount=pay*(s.fast?12:1)+bonus,xp=points*(s.fast?5:1)
  // A motorsport prize doesn't affect passenger ratings or delivery counts.
  if(amount){
   s.cash=+(s.cash+amount).toFixed(2);s.earn+=amount;s.xp+=xp
   s.history.unshift({title:'Coast Cup · '+e.name,amount,points:xp,stars:stars*5/3,at:Date.now()})
   s.history.length=min(s.history.length,100)
  }
  return {i:c.i,stars,extra,earned,amount,xp,detail,bonus,unlocked:events.filter(a=>a.need>before&&a.need<=after).map(e=>e.name)}
 }
 function hud(r,title,info){
  const c=r.cup,e=events[c.i],gate=(r.gate+1)+'/'+r.gates.length
  if(r.time<0)return [title,e.type==='race'?info:e.name+' · '+(e.type==='line'?'Follow mint':e.type==='rush'?'Beat the clock':'Link slides')]
  if(e.type==='line'){
   const cue=lane(r,r.gate)>0?'Right  ›':'‹  Left'
   return [cue+'   ·   '+gate,(r.gate&&r.time<c.until?c.bonus?'Hit  +1':'Miss':'Precision')+'   ·   '+c.hits+' / '+r.gates.length+' hits']
  }
  if(e.type==='rush')return [max(0,c.limit-r.time).toFixed(1)+'s   ·   '+(r.time<c.until?'+'+c.bonus.toFixed(1)+'s':gate),title]
  return [title,info]
 }
 function target(r,j){
  const s=lane(r,j),t=j===r.gate?0x62ffda:0x74b1ab
  for(let k=0;k<3;k++){
   const u=s*(1.4+1.19*k)
   for(let dy of [-1,1])line([u,2.73+dy*.49,0],[u+s*.56,2.73,0],.14,t,solid)
  }
  for(let k=0;k<5;k++)rect(s>0?.35+k*1.19:-1.39-k*1.19,-.32,1.04,.64,.083,t,solid)
 }
 return {events,prizes,total,validate,goal,prepare,cross,settle,hud,target}
})()

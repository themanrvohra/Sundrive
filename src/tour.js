// The driver championship uses the same checkpoints, car classes, physical
// rivals and timers as ordinary races. Store results, never a live race object.
const DriverTour=(()=>{
 const divisions=[
  ['Club series',0,3,7,'Club licence'],
  ['Regionals',3,6,16,'Regional licence'],
  ['Nationals',6,9,26,'National licence'],
  ['Grand finals',9,11,36,'Island champion']
 ]
 const calendar=[4,0,1,3,2,5,6,7,10,9,8]
 const teams=['','J. Vega','M. Kim','S. Rossi']
 const points=[5,3,2,1]
 const course=i=>calendar[i]<8?courses[calendar[i]]:Peninsula.layouts[calendar[i]-8]
 const div=i=>divisions.findIndex(d=>i>=d[1]&&i<d[2])
 const pos=(rec,id=0)=>rec?.order?rec.order.indexOf(id)+1:0
 const score=(s,k=0)=>(s.tour||[]).reduce((v,r)=>v+(pos(r,k)?points[pos(r,k)-1]:0),0)
 const finished=(s,i)=>pos(s.tour?.[i])>0
 const standing=s=>[0,1,2,3].map(id=>({id,pts:score(s,id)})).sort((a,b)=>b.pts-a.pts||a.id-b.id)
 function allowed(s,i){
  if(!Number.isInteger(i)||i<0||i>=calendar.length)return false
  if(i===0)return true
  const k=div(i)
  return finished(s,i-1)&&(k===0||score(s)>=divisions[k-1][3])
 }
 function achieved(s,k){
  const [,start,end,need]=divisions[k]
  return finished(s,end-1)&&score(s)>=need&&(k!==3||pos(s.tour[end-1])===1&&standing(s)[0].id===0)
 }
 function next(s){
  const i=calendar.findIndex((_,j)=>!finished(s,j))
  if(i>=0&&allowed(s,i))return i
  if(i<0&&pos(s.tour.at(-1))!==1)return calendar.length-1
  if(i<0&&achieved(s,3))return -1
  // Point deficit. Recommend improving the lowest completed finish.
  let pick=0
  for(let j=1;j<(i<0?calendar.length:i);j++)if(pos(s.tour[j])>pos(s.tour[pick]))pick=j
  return pick
 }
 function validate(s){
  if(s.tourAwards!=null&&(!Number.isInteger(s.tourAwards)||s.tourAwards<0||s.tourAwards>15))throw Error('Race licences')
  if(s.tour==null)return
  const time=n=>Number.isFinite(n)&&n>0
  if(!Array.isArray(s.tour)||s.tour.length>calendar.length)throw Error('Race calendar')
  for(const [i,r] of s.tour.entries()){
   if(!r||!allowed(s,i)||!time(r.lap)||typeof r.entry!=='string'||r.entry.length>220||
      r.order&&(!Array.isArray(r.order)||r.order.length!==4||![0,1,2,3].every(n=>r.order.includes(n))||!time(r.time)))throw Error('Race result')
  }
 }
 function entry(s){
  return [s.car,s.edition,engineTune,...s.upgrades[s.car]||[],raceDifficulty].join('/')
 }
 // Calibrated against clean laps by the physical drivers in tests/drivers.js.
 // Shorter events favor launch time. Long courses favor sustainable speed.
 function targets(i){
  const m=RivalModels.match(),id=calendar[i]
  const baseline=[22.21,52.64,59.82,27.53,10.83,27.52,51.6,61.06,187.58,152.64,112.08][id]
  const straight=[0,3,4,5,7].includes(id)
  const launch=clamp(((m.seconds||16)-3.6)*(straight?.84:1.34),-2.8,48)
  const pace=clamp(175/m.mph,.86,5)**(straight?.69:.25)
  const target=max(5,baseline*pace+launch)*[1.53,1.36,1.21,1.129,1.061,1.029,1.003][raceDifficulty]
  return [1,1.056,1.138].map(x=>target*x)
 }
 const hasLap=(s,i)=>s.tour?.[i]?.entry===entry(s)
 const grid=(s,i)=>hasLap(s,i)?1+targets(i).filter(n=>s.tour[i].lap>n).length:4
 function start(s,i,qualify){
  if(!allowed(s,i)||!qualify&&!hasLap(s,i))return
  const slot=qualify?1:grid(s,i),tour={i,qualify,entry:entry(s),slot,pole:targets(i)[0]}
  const c=course(i)
  if(c.meridian)return Peninsula.launch(qualify?'qualify':'race',tour)
  const r=raceGrid(c,qualify?1:0)
  r.tour=tour
  r.place=slot
  const line=p=>[3.55*(4-p),p%2?2.46:-2.46]
  const [distance,lane]=qualify?[0,0]:line(slot)
  reset(...racePoint(r,distance,lane))
  if(!qualify){
   r.bots.length=0
   for(let p=1;p<=4;p++)if(p!==slot){
    const [d,l]=line(p)
    entrant(r,d,l,[1,7,2][r.bots.length])
   }
  }
  return stageRace(r)
 }
 function settle(s,r){
  const q=r.tour
  if(!r.finished||q.paid||s.free||!allowed(s,q.i))return
  q.paid=true
  const i=q.i,stage=div(i),records=s.tour??=[],prior=records[i]
  const time=r.c.meridian?(q.qualify?r.best:r.time-r.startTime):r.time
  if(!(time>0&&Number.isFinite(time)))return
  if(q.qualify){
   const pb=prior?.entry!==q.entry||time<prior.lap
   records[i]={...prior,entry:q.entry,lap:pb?time:prior.lap}
   return {i,qualify:true,slot:grid(s,i),time,pb}
  }
  if(!prior||prior.entry!==q.entry)return
  const old=pos(prior),before=score(s),rank=r.place
  s.tourAwards??=0
  const improve=!old||rank<old
  const pb=improve||rank===old&&time<prior.time
  if(pb){
   // Rivals still running are classified by actual distance at our finish.
   const order=r.bots.slice().sort((a,b)=>+!!a.retired-+!!b.retired||+!!b.done-+!!a.done||
    (a.done&&b.done?a.finishTime-b.finishTime:b.d-a.d)).map(b=>b.rival)
   order.splice(rank-1,0,0)
   Object.assign(prior,{order,time})
  }
  const gain=score(s)-before
  const milestones=divisions.filter((_,k)=>!(s.tourAwards&(1<<k))&&achieved(s,k))
  for(const d of milestones)s.tourAwards|=1<<divisions.indexOf(d)
  const bonus=milestones.reduce((sum,d)=>sum+[1200,3000,7500,35000][divisions.indexOf(d)],0)
  const amount=bonus+Math.round((improve?190+gain*110:60)*(stage+1)*(1+r.difficulty*.11))*(s.fast?12:1)
  const xp=(improve?25+gain*9:5)*(s.fast?5:1)
  s.cash=+(s.cash+amount).toFixed(2);s.earn+=amount;s.xp+=xp
  s.history.unshift({title:divisions[stage][0]+' · P'+rank+' · '+r.c.name,amount,stars:5-rank+1,points:xp,at:Date.now()})
  s.history.length=min(100,s.history.length)
  return {i,time,pb,rank,slot:q.slot,amount,xp,gain,milestones}
 }
 return {divisions,calendar,course,div,teams,points,standing,pos,score,allowed,achieved,next,entry,hasLap,grid,targets,start,settle,validate}
})()

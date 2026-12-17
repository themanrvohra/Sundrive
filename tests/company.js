// Run node tests/company.js. Uses the shipped airframes, vehicle specs,
// wear model and economy without constructing a renderer.
const fs=require('node:fs'),assert=require('node:assert/strict')
const read=k=>fs.readFileSync('src/'+k+'.js','utf8')
const source=[read('physics').split('// Negative means')[0],read('transit'),read('aero'),read('specs'),
 read('collection').split('for(const [i,c] of defaults')[0],read('condition'),read('company')].join('\n')
const {C,A,T}=new Function(source+'\nreturn {C:Company,A:Aviation,T:Transit}')()
const save=s=>JSON.parse(JSON.stringify(s))
const load=s=>C.validate(save(s))
const ok=error=>assert.equal(error,'')
const reject=error=>assert.equal(!!error,true)
function career(){
 const s=T.fresh()
 s.owned=[5,6,1,15];s.planes=[0,1,3,4]
 s.xp=1900;s.trained=true;s.cash=80000
 return s
}
{
 const s=career()
 assert.equal(load(s).company,undefined)
 assert.equal(C.tick(s,30),false)
 s.xp=399;reject(C.hire(s,false,0))
 s.xp++;ok(C.hire(s,false,0))
 s.xp=1899;reject(C.hire(s,true,0))
 s.xp++;s.trained=false;reject(C.hire(s,true,0))
 s.trained=true;ok(C.hire(s,true,0))
 assert.deepEqual(C.assets(s,false),[-1,6,1,15])
 assert.deepEqual(C.assets(s,true),[-1,0,1,4])
 reject(C.assign(s,true,0,3,0))
 s.leases={6:{left:2,income:100}}
 s.rental={id:7,previous:5};s.car=7
 assert.deepEqual(C.assets(s,false),[-1,1,15])
 for(const id of [5,6,7,-2,null,1.5,18,99])reject(C.assign(s,false,0,id,0))
 ok(C.assign(s,false,0,1,0))
 assert(C.busy(s,false,1)&&!C.busy(s,true,1))
 ok(C.assign(s,true,0,1,0))
 assert(C.busy(s,true,1))
 ok(C.hire(s,false,1))
 reject(C.assign(s,false,1,1,0))
 assert(!C.assets(s,false).includes(1))
 const old=save(s)
 assert(!C.tick(s,0)&&!C.tick(s,NaN)&&!C.tick(s,Infinity)&&!C.tick(s,-3))
 assert.deepEqual(load(s),old)
}
for(const air of [false,true]){
 const s=career(),t=C.team(s,air),people=C.candidates(air)
 const q=C.quote(s,air,0,-1,0)
 assert(!q.reason&&q.net>0&&q.lease>0&&q.wear===0)
 assert.equal(q.net,q.gross-q.fuel-q.lease-q.wage)
 const first=s.cash
 ok(C.rename(s,air,'Harbor & Hill'))
 assert.equal(t.name,'Harbor & Hill')
 for(const name of ['',null,'x'.repeat(33),'<input>'])reject(C.rename(s,air,name))
 reject(C.assign(s,air,0,-1,0))
 ok(C.hire(s,air,0))
 assert.equal(s.cash,first-people[0].cost)
 reject(C.hire(s,air,0));reject(C.hire(s,air,-1));reject(C.hire(s,air,'0'))
 reject(C.assign(s,air,0,-1,2));reject(C.assign(s,air,0,-1,3))
 ok(C.assign(s,air,0,-1,0))
 reject(C.assign(s,air,0,-1,1));reject(C.train(s,air,0));reject(C.fire(s,air,0))
 assert(!C.busy(s,air,-1))
 const w=t.staff[0]
 assert(!C.tick(s,q.seconds-.5))
 const mid=load(s)
 assert.equal(C.team(mid,air).staff[0].left,.5)
 const cost=C.upgradeCost(s,air)
 ok(C.upgrade(s,air))
 assert(C.tick(s,.5))
 assert.equal(s.cash,first-people[0].cost-cost+q.net)
 assert.equal(t.net,q.net)
 assert.equal(w.net,q.net)
 assert.equal(s.earn,q.net)
 assert.equal(w.skill,people[0].skill+2)
 assert.equal(t.trips,1)
 assert.equal(w.left,q.seconds)
 assert.notEqual(C.quote(s,air,0,-1,0).demand,q.demand)
 const m=C.team(mid,air)
 assert(C.tick(mid,.5))
 assert.equal(m.net,t.net)
 assert(!C.tick(s,q.seconds/2))
 ok(C.stop(s,air,0))
 assert(!C.tick(s,q.seconds*6))
 assert.equal(t.net,q.net)
 const before=w.skill
 ok(C.train(s,air,0))
 assert.equal(w.skill,before+10)
 for(let n=1;n<=3;n++){
  ok(C.hire(s,air,n))
  ok(C.assign(s,air,n,-1,n%2))
 }
 ok(C.assign(s,air,0,-1,0))
 const many=load(s)
 assert(C.tick(s,407))
 for(let i=0;i<407*4;i++)C.tick(many,.25)
 assert.deepEqual(many,s,'A long simulation update should match many small ones')
 assert(t.rep>=15&&t.rep<=100)
 assert.deepEqual(t.wear,{})
 ok(C.stop(s,air,0))
 while(w.skill<100)ok(C.train(s,air,0))
 assert.equal(C.trainCost(s,air,0),0)
 reject(C.train(s,air,0))
 const a=air?1:6
 const quote=C.quote(s,air,0,a,2)
 assert(!quote.reason&&quote.wear>0&&quote.lease===0)
 ok(C.assign(s,air,0,a,2))
 assert(C.tick(s,quote.seconds))
 assert.equal(t.wear[a],quote.wear)
 reject(C.service(s,air,a))
 C.tick(s,quote.seconds*100)
 assert.equal(t.wear[a],100)
 assert(!C.busy(s,air,a)&&w.asset===null)
 reject(C.assign(s,air,0,a,2))
 const funds=s.cash,service=C.serviceCost(s,air,a)
 assert(service>0)
 ok(C.service(s,air,a))
 assert.equal(s.cash,funds-service)
 assert.equal(C.serviceCost(s,air,a),0)
 reject(C.service(s,air,a))
 ok(C.assign(s,air,0,a,2));ok(C.stop(s,air,0));ok(C.fire(s,air,0))
 assert.equal(t.staff.length,3)
 assert.deepEqual(load(s),s)
 ok(C.upgrade(s,air));ok(C.upgrade(s,air));reject(C.upgrade(s,air))
 assert.equal(C.upgradeCost(s,air),0)
 console.log(t.name,air?'airline':'taxi',t.trips,'runs · recurring fares, upgrades and maintenance passed')
}
{
 const s=career(),t=C.team(s,false)
 s.cash=0
 reject(C.hire(s,false,0))
 assert.equal(t.staff.length,0)
 s.cash=C.candidates(false)[0].cost
 ok(C.hire(s,false,0))
 reject(C.train(s,false,0));reject(C.upgrade(s,false))
 assert.equal(s.cash,0)
 ok(C.assign(s,false,0,6,0))
 const bad=edit=>{
  const v=save(s)
  edit(v,v.company.taxi,v.company.taxi.staff[0])
  assert.throws(()=>C.validate(v),/Invalid company/)
 }
 bad(v=>v.company=null);bad(v=>v.free=true);bad(v=>v.car=6);bad(v=>v.owned=[5])
 bad((v,t)=>t.rep=101);bad((v,t)=>t.level=4);bad((v,t)=>t.wear[6]=100)
 bad((v,t)=>t.name='<x>');bad((v,t)=>t.net=-1)
 bad((v,t,w)=>w.left=Infinity);bad((v,t,w)=>w.left=0);bad((v,t,w)=>w.route='0')
 bad((v,t,w)=>w.skill=110);bad((v,t,w)=>w.departure.rep=95)
 bad((v,t,w)=>t.staff.push({...w}));bad((v,t,w)=>t.staff.push({...w,id:1,skill:80}))
 const free=T.fresh(true)
 reject(C.hire(free,false,0));reject(C.hire(free,true,0))
}
{
 const s=career()
 s.owned=Array.from({length:16},(_,i)=>i);s.planes=A.types.map(v=>v.id)
 s.car=18;s.owned.push(18)
 let count=0
 for(const air of [false,true]){
  C.team(s,air).rep=15
  for(const h of C.candidates(air))for(const r of C.routes(air))for(const a of C.assets(s,air)){
   const q=C.quote(s,air,h.id,a,r.id)
   assert(!q.reason&&Number.isFinite(q.net)&&q.net>0&&q.fuel>0)
   assert(a===-1?q.lease>0&&q.wear===0:q.lease===0&&q.wear>=1)
   count++
  }
 }
 console.log(count,'crew, vehicle and route combinations passed')
}

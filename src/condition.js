// In-game ratings. Reliability is the mileage a freshly serviced car
// can cover at an ordinary cruising pace. Durability protects against
// shock and hard use. Neither value claims to predict a real car's life.
const VehicleCondition=(()=>{
 const bound=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
 const score=x=>Math.round(bound(x,1,99))
 function stats(v,mods=[]){
  const mass=v.mass||1500,output=(v.power||150000)/mass,height=v.height||.48
  const utility=!!v.cab||mass>3000,classic=v.style==='classic'
  const drive=v.awd>0&&v.awd<1
  // Tires, suspension and motor kits have already altered the physical
  // spec used here. Brake hardware improves repeated corner entry.
  const handling=score(72+74*((v.mu||1)-1.05)+44*(.51-height)+
   8*(2.8-(v.wb||2.8))+6*(1.6-mass/1000)-28*Math.abs((v.front||.5)-.5)+
   (drive?2:0)+(mods.includes('Brakes')?3:0))
  const stress=bound((output-70)/11,0,46)
  const reliability=score(85-stress*(v.ev?.7:1)+(v.ev?10:0)-(classic?12:0)-
   (drive?2:0)+(mods.includes('Cooling')?12:0))
  const durability=score(49+Math.min(28,mass/105)+(utility?10:0)-(classic?6:0)-
   stress*.36+(mods.includes('Suspension')?7:0)+(mods.includes('Brakes')?3:0))
  const interval=Math.round(25+reliability*1.8)
  const fault=v.ev?'Inverter fault':classic?'Low oil pressure':mass>3000?'Boost leak':
   output>220?'Coolant leak':'Ignition fault'
  return {handling,reliability,durability,interval,fault}
 }
 function advance(r,wear,miles,impact,accel,corner,speedRatio){
  const strain=bound((Math.abs(accel)-3)/6,0,1)+bound((Math.abs(corner)-4)/7,0,1)+
   bound((speedRatio-.68)/.32,0,1)
  const vulnerability=1.24-.009*r.durability
  return bound(wear+miles/r.interval*(1+strain*vulnerability)+impact*vulnerability,0,1)
 }
 // A failed engine can still move the car to safety. Limit commanded
 // torque instead of clipping velocity, including after a crash.
 function power(wear,speed,empty){
  if(empty)return .22*bound((3-speed)/1.4,0,1)
  if(wear>=1)return .32*bound((11-speed)/4,0,1)
  return 1-.28*bound((wear-.76)/.24,0,1)**2
 }
 function roadside(s){
  // Keep a route back to work even after the last dollar is spent.
  return s.free?0:Math.min(s.insurance?12:39,Math.floor(s.cash*.25))
 }
 function ratings(r){
  return '<div class="carRatings">'+
   '<span>Handling<b>'+r.handling+'/100</b></span>'+
   '<span title="Expected in-game miles between breakdowns">Reliability<b>'+r.interval+' mi</b></span>'+
   '<span>Durability<b>'+r.durability+'/100</b></span></div>'
 }
 return {stats,advance,power,roadside,ratings}
})()

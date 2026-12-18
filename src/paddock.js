// Driver ID is local to the current career. No image fetches or account.
const Paddock=(()=>{
 const T=DriverTour
 const suits=['#31dacc','#ff733f','#889cff','#f8c14d','#e8619b','#c7e3f3','#a9db52','#f25258']
 const tones=['#ffdbba','#eab28e','#d28c62','#af6749','#814332','#57352a']
 const dyes=['#241b22','#67372c','#d49551','#a74730','#d6d6d8','#3d458c']
 const cuts=['Sweep','Curls','Crop','Long','Helmet']
 const shades=['None','Glasses','Shades']
 const base={name:'Rookie',number:7,suit:0,skin:2,hair:0,dye:0,eyewear:0}
 const profile=s=>s.driver||base
 const values={suit:suits,skin:tones,hair:cuts,dye:dyes,eyewear:shades}
 const safe=t=>String(t).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const num=d=>String(d.number).padStart(2,'0')
 function validate(s){
  const p=s.driver
  if(p==null)return
  if(typeof p.name!=='string'||!p.name.trim()||p.name.length>18||!Number.isInteger(p.number)||p.number<1||p.number>99||
    Object.keys(values).some(k=>!Number.isInteger(p[k])||!values[k][p[k]]))throw Error('Invalid driver')
 }
 function portrait(d){
  const color=suits[d.suit],skin=tones[d.skin],hair=dyes[d.dye]
  const cut=[
   '<path d="M29 48Q23 24 36 17Q48 2 76 18L69 19L80 24Q70 25 72 46L64 31Q51 40 36 33Z"/>',
   '<path d="M28 45Q16 40 24 31Q18 22 31 19Q33 8 42 12Q52 2 61 12Q76 9 76 21Q87 26 79 34Q82 44 71 46L66 34Q60 39 54 33Q47 40 41 33Q34 37 32 34Z"/>',
   '<path d="M28 44V30Q28 14 48 14Q73 12 73 34L71 45L65 31Q50 28 35 31Z"/>',
   '<path d="M24 59Q14 19 42 15Q58 5 71 20Q82 35 74 55L68 38Q51 34 42 24Q38 39 31 42Z"/>',
   '<path d="M21 51V36C21 1 78 0 79 36V51L70 48L66 34H34L30 48Z" fill="'+color+'"/><path d="M23 35L36 29H64L78 35L72 49L64 36H35L29 49Z" fill="#142237"/><path d="M33 20Q48 5 70 20L58 17H39Z" fill="white" opacity=".68"/>'
  ][d.hair]
  return `<svg class="pilotPic" role="img" aria-label="Driver portrait" viewBox="0 0 100 108">
  <path fill="${color}" opacity=".16" d="M0 66L100 3V36L0 99Z"/>
  ${d.hair===3?'<path fill="'+hair+'" d="M26 28L14 90H86L74 28Z"/>':''}
  <path d="M-2 110Q2 86 14 83L37 74H63L86 83Q98 86 102 110Z" fill="${color}"/>
  <path d="M21 80L27 110H74L80 80L60 73H40Z" fill="#172436"/>
  <path d="M38 58L36 75L50 86L64 75L62 58Z" fill="${skin}"/>
  <path d="M38 60L37 73Q48 84 63 70L62 59Z" fill="#30112a" opacity=".26"/>
  <path d="M28 46C19 38 20 58 30 57L34 65Q50 83 66 65L70 57C80 58 81 38 72 46L70 29Q49 9 30 29Z" fill="${skin}"/>
  <path d="M27 46L33 42L35 59L44 71L34 65L30 57C22 58 21 42 27 46M51 47L47 55L53 55Z" fill="#431625" opacity=".19"/>
  <path d="M34 41L42 40M57 40L65 41" fill="none" stroke="${hair}" stroke-width="2.5" stroke-linecap="round"/>
  <g fill="#1a1a26"><ellipse cx="39" cy="47" rx="2" ry="3.2"/><ellipse cx="61" cy="47" rx="2" ry="3.2"/></g>
  <path d="M43 60Q50 64 57 60Q50 70 43 60Z" fill="#fff5e0"/>
  <g fill="${hair}">${cut}</g>
  ${d.eyewear?'<path d="M30 44H46V48Q46 55 38 54Q30 54 30 44ZM54 44H70Q70 54 62 54Q54 55 54 48ZM46 46H54" stroke="#101829" stroke-width="2.2" fill="'+(d.eyewear===2?'#102139':'none')+'"/>':''}
  ${d.hair===4?'<path d="M20 38H29L34 55L43 60H57L66 55L71 38H80L74 64L61 77H39L26 64Z" fill="'+color+'"/><path d="M33 61L43 65H57L67 61L61 70H39Z" fill="#182434"/>':''}
  <path d="M30 78L50 86L70 78L67 86L52 91L51 108H49L48 91L33 86Z" fill="#04101d"/>
  <path d="M2 97L22 86M98 97L78 86" stroke="white" stroke-width="3"/>
  <text x="57" y="102" fill="white" font-size="12" font-style="italic" font-weight="900">${num(d)}</text></svg>`
 }
 const cupIcon='<svg class="prize33" viewBox="0 0 76 76" aria-hidden="true"><path d="M21 15H5Q6 38 25 39M55 15H71Q70 38 51 39" fill="none" stroke="#efa437" stroke-width="5"/><path fill="#ffcc5d" d="M17 8H59Q59 42 42 46L43 56L56 62H20L33 56L34 46Q17 42 17 8Z"/><path fill="#f08a28" d="M38 8H59Q59 42 42 46L43 56L56 62H38Z"/><path fill="#fff3b6" d="M16 6H60V11H16ZM38 15L41 23L50 23L43 29L46 38L38 33L30 38L33 29L26 23L35 23Z"/><path fill="#8ca8bd" d="M18 62H58V70H18Z"/><path fill="#fbedb4" d="M26 63H50V68H26Z"/></svg>'
 function finish(s,heading,detail){
  const d=profile(s)
  return '<div class="finish33" role="status">'+cupIcon+'<div><small>'+safe(d.name)+' &nbsp; / &nbsp; #'+num(d)+'</small><strong>'+heading+'</strong><span>'+safe(detail)+'</span></div>'+
   Array.from({length:16},(_,k)=>'<i style="--k:'+k+';--x:'+(k*37%100)+'%;--col:'+suits[k%8]+'"></i>').join('')+'</div>'
 }
 let timer
 function victory(s,r){
  if(r.mode||r.place!==1||!r.bots.length)return
  const el=$('winner33')
  el.innerHTML=finish(s.free?{driver:{...base,name:'Free Roam'}}:s,'Race winner',r.c.name+' · '+formatRace(r.time))
  clearTimeout(timer);el.hidden=false
  timer=setTimeout(()=>{el.hidden=true;el.innerHTML=''},4900)
 }
 function licence(s){
  const e=T.divisions.filter((_,k)=>T.achieved(s,k)).at(-1)
  return e?e[4]:'Club rookie'
 }
 function badge(s,{button,open},action=true){
  const d=profile(s)
  return '<section class="licence33" style="--paint:'+suits[d.suit]+'">'+portrait(d)+'<div><small>Driver &nbsp; / &nbsp; '+licence(s)+'</small><strong>'+safe(d.name)+'</strong><em>#'+num(d)+' &nbsp; · &nbsp; '+T.score(s)+' pts</em></div></section>'+
   '<div class="driveLinks33">'+(action?button('Racing journey',()=>open('Journey'),'sunButton'):'')+button('Edit avatar',()=>open('Driver'))+'</div>'
 }
 function editor(s,{button,open,persist}){
  const d={...profile(s)}
  const fields=(label,k,options)=>'<fieldset><legend>'+label+'</legend><div class="swatches33">'+options.map((v,i)=>{
   const text=v.startsWith('#')?'<span style="background:'+v+'"></span>':v
   return '<button type="button" data-driver="'+k+'" data-choice="'+i+'" aria-pressed="'+(d[k]===i)+'" aria-label="'+label+' '+(v.startsWith('#')?i+1:v)+'">'+text+'</button>'
  }).join('')+'</div></fieldset>'
  return '<section class="driverEdit33"><div id="driverLook">'+portrait(d)+'</div><div class="handle33"><label>Driver name<input id="dName" maxlength="18" value="'+safe(d.name)+'" autocomplete="off"></label><label>Number<input id="dNumber" type="number" inputmode="numeric" min="1" max="99" value="'+d.number+'"></label></div>'+
   fields('Race suit','suit',suits)+fields('Skin tone','skin',tones)+fields('Hair or helmet','hair',cuts)+fields('Hair color','dye',dyes)+fields('Eyewear','eyewear',shades)+
   '<div class="driveLinks33">'+button('Save driver',()=>{
    const name=$('dName').value.trim().slice(0,18),number=+$('dNumber').value
    if(!name||!Number.isInteger(number)||number<1||number>99){$('driverError').textContent='Enter a name and a number from 1 to 99.';return}
    for(const choice of $('dispatch').querySelectorAll('[data-driver][aria-pressed="true"]'))d[choice.dataset.driver]=+choice.dataset.choice
    s.driver={...d,name,number};persist();open('Career')
   },'sunButton')+button('Cancel',()=>open('Career'))+'</div><p id="driverError" role="alert"></p></section>'
 }
 function setup(s){
  const live={...profile(s)}
  const draw=()=>{
   live.number=clamp(round(+$('dNumber').value||1),1,99)
   $('driverLook').innerHTML=portrait(live)
  }
  $('dNumber').oninput=draw
  const list=$('dispatch').querySelectorAll('[data-driver]')
  list.forEach(b=>{
   b.onclick=()=>{
    const k=b.dataset.driver
    live[k]=+b.dataset.choice
    for(const el of list)if(el.dataset.driver===k)el.setAttribute('aria-pressed',el===b?'true':'false')
    draw()
   }
  })
 }
 return {badge,editor,setup,validate,finish,victory,portrait,profile,num,licence}
})()

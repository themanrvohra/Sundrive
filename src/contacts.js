// Touch identifiers stay with the original finger even when its position
// leaves a control. Use one input stream per device, never both touch and
// the compatibility pointer events for the same contact.
function contactSurface(root,{start,move,end}){
 const live=new Map()
 const touch='ontouchstart' in window&&typeof TouchEvent!=='undefined'
 const stop=e=>{if(e.cancelable)e.preventDefault()}
 function finish(id,source,cancelled,time){
  const p=live.get(id)
  if(!p)return
  live.delete(id)
  if(source&&!cancelled){p.x=source.clientX;p.y=source.clientY}
  end(p,live,cancelled,time)
 }
 function begin(id,source,target,time,type){
  if(live.has(id))finish(id,null,true,time)
  const p={id,target,type,x:source.clientX,y:source.clientY}
  live.set(id,p)
  if(start(p,live,time)===false)live.delete(id)
 }
 function update(id,source){
  const p=live.get(id)
  if(!p)return
  p.x=source.clientX;p.y=source.clientY
  move(p,live)
 }
 function cancelAll(){
  for(let id of live.keys())finish(id,null,true,performance.now())
 }
 for(let name of ['contextmenu','selectstart','dragstart'])root.addEventListener(name,stop)
 if(touch){
  // The OS can reclaim a gesture without sending its usual end to the
  // element. Reconcile the full list on all later touch events as well.
  function reconcile(e){
   for(let [id,p] of live)if(p.type==='touch'){
    let found=false
    for(let j=0;j<e.touches.length;j++)if(e.touches[j].identifier===id){found=true;break}
    if(!found)finish(id,null,true,e.timeStamp)
   }
  }
  document.addEventListener('touchstart',reconcile,{capture:true,passive:true})
  root.addEventListener('touchstart',e=>{
   stop(e)
   for(let i=0;i<e.changedTouches.length;i++){
    const t=e.changedTouches[i]
    if(root.contains(t.target))begin(t.identifier,t,t.target,e.timeStamp,'touch')
   }
  },{passive:false})
  root.addEventListener('touchmove',e=>{
   stop(e);reconcile(e)
   for(let i=0;i<e.changedTouches.length;i++){
    const t=e.changedTouches[i]
    update(t.identifier,t)
   }
  },{passive:false})
  for(let event of ['touchend','touchcancel'])document.addEventListener(event,e=>{
   for(let i=0;i<e.changedTouches.length;i++){
    const t=e.changedTouches[i]
    finish(t.identifier,t,event==='touchcancel',e.timeStamp)
   }
   reconcile(e)
  },{capture:true,passive:true})
 }
 // Keep listening outside the element even if pointer capture fails.
 const pointerID=e=>'p'+e.pointerId
 root.addEventListener('pointerdown',e=>{
  if(touch&&e.pointerType==='touch'||e.button>0)return
  stop(e)
  const id=pointerID(e)
  begin(id,e,e.target,e.timeStamp,e.pointerType)
  if(live.has(id))try{root.setPointerCapture(e.pointerId)}catch{}
 })
 document.addEventListener('pointermove',e=>{
  const id=pointerID(e)
  if(!live.has(id))return
  if(e.buttons===0)finish(id,null,true,e.timeStamp)
  else update(id,e)
 },true)
 for(let event of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(event,e=>finish(pointerID(e),e,event!=='pointerup',e.timeStamp),true)
 }
 for(let event of ['blur','pagehide','orientationchange','resize'])addEventListener(event,cancelAll)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAll()})
 return cancelAll
}

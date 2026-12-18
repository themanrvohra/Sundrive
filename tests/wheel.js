// Drive the shipped calibration UI with synthetic Gamepad and helper packets.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {parseHTML}=require('linkedom')
const {document}=parseHTML('<!doctype html><body>'+fs.readFileSync('src/index.html','utf8').match(/<details id="wheelDesk">[\s\S]*?<\/details>/)[0]+'</body>')
const $=id=>document.getElementById(id),saved=new Map(),events={}
const localStorage={setItem:(k,s)=>saved.set(k,s),getItem:k=>saved.get(k)||null,removeItem:k=>saved.delete(k)}
let clock=100,focus=true,socket=null
document.hasFocus=()=>focus
class FakeSocket{
 constructor(url){assert.equal(url,'ws://127.0.0.1:18492/wheel');socket=this;this.readyState=1;this.packets=[]}
 send(msg){this.packets.push(JSON.parse(msg))}
 close(){this.onclose({wasClean:true})}
 reply(){this.onmessage({data:JSON.stringify({...pad,name:'Test',seq:1,ffb:true})})}
}
const init=new Function('$','document','localStorage','addEventListener','performance','WebSocket',
 'const roadPilot={},runningGear={},demo=false,speed=23,slip=.02,roughTires=false,bumpLoad=0;'+fs.readFileSync('src/wheel.js','utf8')+';return Wheel')
const w=init($,document,localStorage,(key,fn)=>events[key]=fn,{now:()=>clock},FakeSocket)
$('wheelDesk').open=true
let pad={id:'Logitech G920 Driving Force',axes:[1,0,1,1],buttons:Array(20).fill(0)}
function read(parked=true){clock+=27;return w.poll(pad?[pad]:[],parked)}
function capture(axes){if(axes)pad.axes=axes;read();$('wheelCapture').click()}
function calibrate(){
 capture();capture([1,0,1,1]);capture([1,-.98,1,1]);capture([1,1,1,1])
 capture([-1,0,1,1]);capture([1,0,1,-.94]);assert(!read(false),'Release pedals before use')
 pad.axes=[1,0,1,1];assert.equal(read(false).acc,0)
}
assert.equal(read(false),null)
calibrate()
pad.axes=[0,.5,1,.53]
let val=read(false)
assert(val.axis<-.45&&val.acc>.45&&val.dec>.2)
pad.axes=[1,0,1,1]
read()
$('wheelMapping').children[1].click()
pad.buttons[4]=1;read()
assert.equal(read(false).up,false)
pad.buttons[4]=0;read(false);pad.buttons[4]=1;assert(read(false).up);assert(!read(false).up)
const tmp=pad;pad=null;assert.equal(read(false),null);pad=tmp;assert.equal(read(false).axis,0)
const s=(x,y)=>({axes:[x,y],buttons:[]})
const one=w.calibrate([s(0,0),s(1,0),s(-1,0),s(0,1),s(0,-1)])
assert.deepEqual(w.controls(one,s(.008,-1)),{axis:0,acc:0,dec:1})
assert.throws(()=>w.calibrate(Array(5).fill(s(0,0))))
assert(!socket)
$('wheelBridge').click();socket.onopen()
const last=()=>socket.packets.at(-1).force
assert.equal(last(),0)
pad.buttons.fill(0)
const normalRead=read
function nativeRead(parked=true){socket.reply();return normalRead(parked)}
function record(axis){
 pad.axes=axis;nativeRead();$('wheelCapture').click()
}
record([1,0,1,1]);record([1,0,1,1]);record([1,1,1,1]);record([1,-1,1,1]);record([-1,0,1,1]);record([1,0,1,-1])
pad.axes=[1,0,1,1];nativeRead();assert(!last())
$('wheelArm').click()
pad.axes=[1,.8,1,1];nativeRead(false);assert(last()>0&&last()<=.05)
nativeRead();assert.equal(last(),0)
pad.axes=[1,-1,1,1];nativeRead(false);assert(last()<0)
events.blur();assert.equal(last(),0)
focus=false;assert(!nativeRead(false));focus=true
pad.axes=[1,0,1,1];nativeRead(false)
pad.axes=[1,1,1,1];nativeRead(false);assert(last()>0)
clock+=222;assert(!read(false));assert(!last())
events.pagehide();assert(!last())
assert.equal(saved.size,2)
console.log('G920 calibration, inverted steering, split and combined pedals, profile reload, remapping, force direction, expiry and focus loss passed')

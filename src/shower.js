// Optional WebGPU analytic rain simulation. A persistent fixed world volume
// is sampled per instance. Each streak is two triangles in a single draw.
// Offscreen composition retains the windshield mask, mirrors and photo path.
const showerSource=`
struct Weather {
 eye: vec4f,
 view: vec4f,
 car: vec4f,
 lens: vec4f,
 flow: vec4f,
 form: vec4f,
}
@group(0) @binding(0) var<uniform> u: Weather;
struct Vertex {
 @builtin(position) pos: vec4f,
 @location(0) uv: vec2f,
 @location(1) power: f32,
}
fn random(seed:u32)->f32{
 var k=seed*747796405u+2891336453u;
 k=((k>>((k>>28u)+4u))^k)*277803737u;
 return f32((k>>22u)^k)*2.3283064e-10;
}
@vertex fn drop(@builtin(vertex_index) vert:u32,@builtin(instance_index) id:u32)->Vertex{
 let seed=7u*id;
 let corners=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1));
 let uv=corners[vert];
 let dir=u.view.xy;
 let right=vec2f(dir.y,-dir.x);
 let t=u.eye.w;
 let fall=5.6+3.8*random(seed+3u);
 let origin=vec2f(random(seed),random(seed+1u));
 let delta=32.*(fract(origin+(u.flow.xy-u.eye.xz)/32.+.5)-.5);
 let y=10.*fract(random(seed+2u)-fall*t*.1)-u.eye.y;
 let z=dot(delta,dir);
 let lateral=dot(delta,right);
 let depth=z*u.view.w-y*u.view.z;
 let blank=Vertex(vec4f(2.,2.,2.,1.),uv,0.);
 if(z<1.4 || depth<1.3){return blank;}
 let p=vec2f(lateral,y*u.view.w+z*u.view.z)*u.lens.z/depth;
 if(any(abs(p)>.51*u.lens.xy)){return blank;}
 let carZ=dot(u.car.xy,dir);
 if(carZ>2.3){
  let a=clamp(carZ/z,0.,1.);
  let offset=delta*a-u.car.xy;
  let long=dot(offset,u.car.zw);
  let side=dot(offset,vec2f(u.car.w,-u.car.z));
  if(abs(side)<u.form.x && abs(long)<u.form.y && u.eye.y+y*a<u.form.z-.4*long*long/(u.form.y*u.form.y)){return blank;}
 }
 let v=dot(u.flow.zw,dir);
 let dv=v*u.view.w+fall*u.view.z;
 let motion=vec2f(dot(u.flow.zw,right),-fall*u.view.w+v*u.view.z);
 let line=(motion*u.lens.z-p*dv)*u.lens.w*(.72+.57*random(seed+4u))/depth;
 let len=length(line);
 if(len<.43){return blank;}
 let along=line/len;
 let halfWidth=clamp(.76*sqrt(u.lens.y/900.),.65,1.37);
 let center=p+along*(.5+.5*uv.y)*min(len,u.lens.y*(.009+.004*u.form.w));
 let out=center+vec2f(along.y,-along.x)*uv.x*halfWidth;
 return Vertex(vec4f(out*2./u.lens.xy,0.,1.),uv,(.105+.115*random(seed+5u))*(1.+.19*u.form.w));
}
@fragment fn ripple(i:Vertex)->@location(0) vec4f{
 let a=(1.-abs(i.uv.x))*(1.-i.uv.y*i.uv.y*.85)*i.power;
 return vec4f(vec3f(.83,.91,.99)*a,a);
}`
let rainBackend=null,webRain=true,rainStatus='Canvas',rainStarted=false
async function prepareShower(){
 if(rainStarted||!webRain||!hardware||low)return
 rainStarted=true
 if(!navigator.gpu)return
 try{
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter)return
  const device=await adapter.requestDevice(),format=navigator.gpu.getPreferredCanvasFormat()
  const layer=document.createElement('canvas'),gpu=layer.getContext('webgpu')
  if(!gpu){device.destroy();return}
  const module=device.createShaderModule({code:showerSource})
  const blend={srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
  const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'drop'},fragment:{module,entryPoint:'ripple',targets:[{format,blend:{color:blend,alpha:blend}}]}})
  const weather=new Float32Array(24)
  const buffer=device.createBuffer({size:weather.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const bindings=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}}]})
  gpu.configure({device,format,alphaMode:'premultiplied'})
  function fallback(){rainBackend=null;rainStatus='Canvas'}
  device.lost.then(fallback);device.addEventListener('uncapturederror',fallback)
  rainStatus='WebGPU'
  rainBackend=(X,Y,Z,A,B,C,D,windX,windZ,vx,vz,amount)=>{
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   const v=models[vehicle]
   weather.set([X,Y-E.ground(Z),Z,clock,A,B,C,D,x-X,z-Z,sin(yaw),cos(yaw),w,h,f,.007/(1+.014*abs(speed)),windX,windZ,vx,vz,(v.width||1.03)*1.1,v.len||2.32,vehicle===1||v.cab===1?1.96:1.39,+(climate===4)])
   device.queue.writeBuffer(buffer,0,weather)
   const encoder=device.createCommandEncoder()
   const pass=encoder.beginRenderPass({colorAttachments:[{view:gpu.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:'clear',storeOp:'store'}]})
   pass.setPipeline(pipeline);pass.setBindGroup(0,bindings)
   pass.draw(6,amount);pass.end();device.queue.submit([encoder.finish()])
   ctx.drawImage(layer,0,0)
  }
 }catch{rainStatus='Canvas';rainBackend=null}
}

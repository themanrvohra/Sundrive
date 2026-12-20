// Hardware renderer. The same world mesh is used by the software path.
const vertexShader=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 attr;
layout(location=2) in vec3 color;
layout(location=3) in float code;
layout(location=4) in vec4 pose;
layout(location=5) in float altitude;
uniform vec3 eye,car;
uniform vec2 localEye;
uniform vec3 bodyFrame,rigidShell;
uniform vec4 view;
uniform vec3 lens;
uniform vec2 heading;
uniform int mode,low,paintLine,flying;
uniform float flightClip;
uniform vec2 bank;
uniform float time;
uniform vec3 wind;
uniform int lightPass;
uniform vec2 sunSlope;
uniform vec3 shadowBox;
out vec3 P,T,C,modelPoint;
flat out int mat,windowStamp;
vec3 turn(vec3 p){return vec3(dot(heading.yx,p.xz),p.y,heading.y*p.z-heading.x*p.x);}
// Original-mesh aircraft. Static vertex attributes retain their local
// precision. Only nine vec4 uniforms change when another instance moves.
uniform vec4 airPose[9];
mat2 airTurn(vec2 cs){return mat2(cs.x,-cs.y,cs.y,cs.x);}
void rigAirframe(inout vec3 p,inout vec3 n){
 vec4 anchor=airPose[0],aim=airPose[1],bankSize=airPose[2],landing=airPose[3];
 vec4 fold=airPose[4],fan=airPose[5],hinge=airPose[6],wing=airPose[7],fin=airPose[8];
 float len=bankSize.z,w=altitude*len/9.;
 int role=int(pose.x);
 // The game looks along +Z in a left-handed world, while glTF is
 // right-handed. Reflect once to keep titles and registration readable.
 p.x=-p.x;n.x=-n.x;
 float side=p.x<0.?-1.:1.;
 if(role==1){
  if(hinge.w==5.&&p.z>.22*len)p.y-=.237*landing.x*clamp(2.-p.y,0.,1.);
  if(p.z>.22*len){
   mat2 steer=airTurn(fold.zw);
   vec2 origin=vec2(0.,landing.w);
   p.xz=origin+steer*(p.xz-origin);
   n.xz=steer*n.xz;
  }
  p.y+=landing.y*max(0.,1.-p.y/landing.z);
  if(landing.x<1.){
   if(hinge.x>0.){
    if(p.z>.15*len){
     mat2 swing=airTurn(fold.xy);
     vec2 origin=vec2(hinge.z,landing.w);
     p.yz=origin+swing*(p.yz-origin);
     n.yz=swing*n.yz;
    }else{
     mat2 swing=airTurn(vec2(fold.x,fold.y*side));
     vec2 origin=vec2(hinge.x*side,hinge.y);
     p.xy=origin+swing*(p.xy-origin);n.xy=swing*n.xy;
    }
   }else{
    if(p.z>.15*len)p.z-=max(0.,landing.z-p.y)*(1.-landing.x);
    else p.x*=.15+.85*landing.x;
    p.y=mix(landing.z,p.y,landing.x);
    if(landing.x<.03)p=vec3(0.,anchor.w,0.);
   }
  }
 }else if(role==2){
  vec2 pivot=hinge.w==6.&&abs(p.x)>20.?vec2(25.32,5.51):fan.xy;
  pivot.x*=side;
  mat2 rotor=airTurn(vec2(fan.z,-fan.w));
  p.xy=pivot+rotor*(p.xy-pivot);n.xy=rotor*n.xy;
 }else if(role>=3&&role<=5){
  float t=abs(p.x)*bankSize.w;
  p.y+=t*t*t*wing.x;
  float lever=min(1.,w/(len*.015));
  if(role==3){p.y-=w*wing.y;p.z-=w*wing.y*.22;n.z-=wing.y*n.y*lever;}
  if(role==4){p.y+=side*w*wing.z;n.z+=side*wing.z*n.y*lever;}
  if(fin.y>.5&&t>.21&&t<.65&&n.y>.4)p.y+=.008*len*min(1.,w/(len*.012));
 }else if(role==6){p.y+=wing.w*w;n.z+=wing.w*n.y;}
 else if(role==7)p.x-=fin.x*w;
 p.y-=anchor.w;
 mat2 roll=airTurn(bankSize.xy),pitch=airTurn(aim.zw),yaw=airTurn(aim.xy);
 p.xy=roll*p.xy;p.yz=pitch*p.yz;p.xz=yaw*p.xz;
 n.xy=roll*n.xy;n.yz=pitch*n.yz;n.xz=yaw*n.xz;
 p+=anchor.xyz;
}
// Race entrants share immutable indexed garage meshes. Position, four wheel
// speeds, steering, suspension, paint, lamps and impact fields are per car.
uniform vec4 rivalRig[16];
void rigRival(){
 vec4 origin=rivalRig[0],road=rivalRig[1],axle=rivalRig[2],motion=rivalRig[3],coat=rivalRig[7];
 mat2 yaw=airTurn(vec2(road.x,origin.w));
 if((mat&4194304)!=0){
  int i=(P.z>0.?0:2)+(P.x>0.?1:0);
  vec2 hub=vec2(sign(P.x)*axle.z,sign(P.z)*axle.y);
  if((mat&1048576)==0){
   vec2 center=vec2(axle.w,hub.y);
   P.yz=center+airTurn(vec2(rivalRig[5][i],-rivalRig[4][i]))*(P.yz-center);
  }
  P.y+=rivalRig[6][i];
  if(hub.y>0.){
   float steer=road.w/max(.15,axle.x-hub.x/(2.*axle.y)*road.w);
   P.xz=hub+airTurn(normalize(vec2(1.,steer)))*(P.xz-hub);
  }
 }else{
  if(rivalRig[9].x>0.){
   // Same bounded deformation as crush() in software. Move the dents,
   // glass and trim in the body frame before applying suspension.
   vec3 delta=vec3(0.);
   float sum=0.;
   for(int j=8;j<16;j+=2){
    vec4 hit=rivalRig[j];
    float power=rivalRig[j+1].x;
    if(power<=0.)break;
    vec2 offset=P.xz-hit.xy;
    float deep=dot(offset,hit.zw)/(.63+.48*power);
    float tangent=dot(offset,vec2(hit.w,-hit.z));
    float edge=max(0.,abs(tangent)-rivalRig[j+1].y)/(.42+.68*power);
    float y=(P.y-.54)*1.04;
    float weight=max(0.,1.-deep*deep-edge*edge-y*y);
    float depth=weight*weight*power*(abs(hit.w)<.65?.18:.45);
    float k=deep-.323,ridge=hit.w<-.6?max(0.,1.-9.*k*k):0.;
    float bend=(.34+.29*power*ridge*ridge)*clamp((P.y-.26)*1.55,0.,1.)-.057;
    delta+=vec3(hit.z,bend,hit.w)*depth;
    sum+=depth;
   }
   P+=delta*inversesqrt(1.+sum*sum*1.73*1.73);
   if(sum>0.)P.y=max(.035,P.y);
  }
  mat2 roll=airTurn(normalize(vec2(1.,-motion.x)));
  mat2 pitch=airTurn(normalize(vec2(1.,motion.y)));
  P.y-=.39;
  P.xy=roll*P.xy;P.yz=pitch*P.yz;
  P.y+=.39+motion.z;
  if((mat&4096)!=0){
   T.xy=roll*T.xy;T.yz=pitch*T.yz;T.xz=yaw*T.xz;
   if(mat==4096){
    int rgb=int(coat.x);
    C=vec3(rgb>>16,(rgb>>8)&255,rgb&255)/255.;
   }
   mat|=512;
  }
  if((mat&32768)!=0){
   int id=mat&255;
   if(coat.y<0.)C=C*.061+vec3(23.,24.,27.)/255.;
   else if(id==1)C=coat.y>0.?vec3(1.,.116,.073):C*(coat.z>0.?1.:.81);
   else if(id==2&&coat.y>0.)C=vec3(1.,.39,.225);
   else if(id==6&&coat.z>0.)C=vec3(.955,.978,1.);
   else if(id==10&&coat.y>0.)C=vec3(1.,.174,.094);
   mat=65536;
  }
 }
 C*=1.-.86*coat.w;
 P.y+=dot(P.xz,road.yz);
 P.xz=yaw*P.xz;
 P+=origin.xyz;
}
void main(){
 mat=int(code);C=color/255.;modelPoint=position;P=position;T=attr;windowStamp=int(attr.z);
 if(mode==2){gl_Position=vec4(position.xy,1.,1.);return;}
 if(code<0.){gl_Position=vec4(0.,0.,-2.,1.);return;}
 if(mode==5||mode==6)rigAirframe(P,T);
 if(mode==7)rigRival();
 vec3 localPosition=P;
 if(mode==1&&rigidShell.z>.5){
  // Orthogonal chassis rotation about the roll centre. Vertical
  // displacement alone shears the doors and pillars when cornering.
  vec2 c=inversesqrt(1.+rigidShell.xy*rigidShell.xy),s=c*rigidShell.xy;
  mat2 bank=mat2(c.x,s.x,-s.x,c.x),dive=mat2(c.y,-s.y,s.y,c.y);
  P.y-=.39;
  P.xy=bank*P.xy;P.yz=dive*P.yz;
  P.y+=.39+bodyFrame.y+dot(P.xz,bodyFrame.xz-rigidShell.xy);
  if((mat&4096)!=0){T.xy=bank*T.xy;T.yz=dive*T.yz;}
 }
 if(mode==1){localPosition=turn(P);if((mat&4096)!=0)T=turn(T);}
 if(mode==1||mode==4||mode==6)P=car+localPosition;
 if(lightPass==2)P.y=-P.y;
 if(mode==3){
  P=vec3(pose.x+position.x*pose.w+position.z*pose.z,position.y*length(pose.zw)+altitude+14.*smoothstep(1120.,1420.,pose.y)-4.*smoothstep(1804.,1954.,pose.y)+2.8*smoothstep(2410.,2550.,pose.y)+33.*smoothstep(2910.,3370.,pose.y)-11.*smoothstep(3370.,3626.,pose.y),pose.y+position.z*pose.w-position.x*pose.z);
  if((mat&0xd1000)==524288&&(mat&255)!=0){
   // Same packed placement and tangent as windowPose() in the CPU path.
   uvec2 lot=uvec2(ivec2(floor(pose.xy*8.+.5)))*uvec2(0x9e3779b9u,0x85ebca6bu);
   vec2 axis=(mat&1048576)!=0?pose.zw:vec2(pose.w,-pose.z);
   uvec2 pair=uvec2(floor(axis*(15./max(.0001,length(axis)))+15.5));
   windowStamp=int((((lot.x^lot.y)>>23)<<10)|(pair.x<<5)|pair.y);
  }
 }
 // Bend the leaf clusters in phase around the tree's anchored trunk.
 if(mode==3&&(mat&1024)!=0&&float(mat&255)>=wind.x&&float(mat&255)<=wind.y){
  float ph=time*1.85+dot(pose.xy,vec2(.132,.071));
  float amp=wind.z*clamp(position.y,0.,1.)*min(length(pose.zw),13.);
  P.xz+=amp*vec2(sin(ph)+.36*sin(2.84*ph+position.z*23.),.49*cos(.71*ph+position.x*7.));
 }
 if(lightPass==1){
  vec2 q=(P.xz+P.y*sunSlope-shadowBox.xy)/shadowBox.z;
  gl_Position=vec4(q,-P.y/256.,1.);
  return;
 }
 vec3 p=P-eye;
 if(mode==1||mode==4||mode==6)p.xz=localPosition.xz-localEye;
 float z=dot(p.xz,view.xy);
 vec3 q=vec3(view.y*p.x-view.x*p.z,view.w*p.y+view.z*z,view.w*z-view.z*p.y);
 
 if(flying==1)q.xy=mat2(bank.y,bank.x,-bank.x,bank.y)*q.xy;
 // In external flight views, trade unused centimetres at the lens
 // for precision at the distant runway. Cockpit controls remain near.
 float clipZ=flying==1?flightClip:.08;
 float zScale=flying==1?1.+clipZ/8900.:low==1?1.00029:low==3?1.000037:low==2?1.000047:1.000078;
 gl_Position=vec4(q.xy*2.*lens.z/lens.xy,zScale*q.z-2.*clipZ,q.z);
 // Separate distant lane paint from the asphalt in the 24-bit depth buffer.
 if(paintLine>0&&mat==(paintLine|256))gl_Position.z-=min(q.z,165.)*2.38e-7;
}`
const fragmentShader=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp usampler2D;
uniform int bodyFinish;
uniform vec4 duoPaint;
uniform vec4 axleLight;
uniform vec4 scuff,contactAxis;
uniform vec2 groundSlope;
uniform vec3 eye,car,paint,lens,bodyFrame;
uniform vec4 view;
uniform vec2 heading;
uniform float time;
uniform int mode,wet,brake,low;
uniform float cityGlow;
uniform ivec2 signals;
uniform sampler2DArray maps;
uniform usampler2D shadows,coast;
uniform highp usampler2DArray alpine;
uniform sampler2D boxes,env,livery;
uniform vec4 enamelBase;
uniform highp sampler2D street,ocean,beams;
uniform highp sampler2D castMap;
uniform int castCount;
uniform vec4 castBox[13];
uniform int seaPhase,mirrorOn,pavingID,flying;
uniform vec2 bank;
uniform ivec3 roadMaps;
uniform ivec2 groundMaps,groundFamily;
uniform int bladeMap,surfaceBase;
uniform ivec4 materialLayers;
uniform vec3 airports,runways[4];
uniform ivec2 waters;
uniform float surfaceY;
uniform highp sampler2D drainage,asphaltMirror,wakeMap;
uniform int lampsOn,glassPass,capturing,climate,glassShade,cabin;
in vec3 P,T,C,modelPoint;
flat in int mat,windowStamp;
out vec4 frag;
uniform vec4 cycle;
uniform vec3 solar,moon;
uniform vec2 moisture,indicators;
uniform highp sampler2D sunlightDepth;
uniform vec2 sunSlope;
uniform vec3 closeBox,outerBox;
uniform int lightPass;
uniform float shadowSize;
uniform float exposure;
#define sun (cycle.w>0.?solar:vec3(-.113,.165,.9798))
float sat(float a){return clamp(a,0.,1.);}
uniform vec3 baySize;
float sq(float x){return x*x;}
float ease(float v){return smoothstep(0.,1.,v);}
// Interior of the inspection bay, in car coordinates. Trace the same panels
// for camera rays, glass and body reflections. No extra cube-map captures.
float fold(float v){return abs(v-floor(v)-.5);}
float strip(float x,float w,float blur){return ease(.5+(w-abs(x))/blur);}
vec3 studioRay(vec3 p,vec3 d,bool reflection){
 float tx=(d.x>0.?10.-p.x:10.+p.x)/max(.0001,abs(d.x));
 float tz=(d.z>0.?12.-p.z:12.+p.z)/max(.0001,abs(d.z));
 float ty=(d.y>0.?6.8-p.y:p.y)/max(.0001,abs(d.y));
 float edge=min(tx,tz);
 vec3 hit=p+d*min(edge,ty);
 float a=hit.x,b=hit.z,h=hit.y;
 if(ty<edge&&d.y<0.){
  float r=sqrt(a*a+b*b);

 
  float shade=.087*ease((a+.34*b+3.)*.45)*ease((4.-a-.34*b)*.35);
  float grain=a*431.4+b*326.7;
  float grit=fold(grain*fold(grain*.027));
  float k=.255+.037*b/12.+shade+grit*.026;
  vec3 stone=vec3(.916,.977,1.06)*k;
  float seam=.14*strip(min(fold(a*.36),fold(b*.36)),.0019,.006);
  float rim=strip(r-3.96,.026,.025);
  float slab=strip(r,3.94,.012);
  vec3 color=stone*(1.-seam)*(1.-slab)+vec3(.316,.342,.38)*(1.+grit*.046-r*.023)*slab;
  color=color+vec3(.62,.58,.49)*rim+vec3(.042,.048,.059)*ease((r-4.)*.6);
  // Long, diffused patches of light from the high windows.
  float band=strip(a+.42*b+2.1,1.59,.74)+strip(a+.42*b-2.27,1.6,.69);
  color=color+vec3(.137,.115,.085)*(band*(.3+.7*ease((b+6.)*.115)));
  color=color+vec3(.08,.069,.053)*ease((abs(a)-5.)*.2);
  if(reflection)return color*.79;
  float dx=max(0.,abs(a)-baySize.x*.68),dz=max(0.,abs(b)-baySize.y*.79);
  float dx2=max(0.,abs(a+.23)-baySize.x*.88),dz2=max(0.,abs(b-.28)-baySize.y*.94);
  float ao=.75/(1.+(dx*dx+dz*dz)*4.3);
  float shadeCast=.46/(1.+(dx2*dx2+dz2*dz2)*2.2);
  float w=abs(a)-baySize.x*.83,t=abs(b)-baySize.z;
  float tire=.79/(1.+w*w*27.+t*t*19.);
  float heel=.56*strip(t,.173,.12)*strip(w,.096,.089);
  return color*((1.-ao)*(1.-shadeCast)*(1.-tire)*(1.-heel));
 }
 if(ty<edge){
  float panel=strip(a,3.8,.084)*strip(b,6.8,.086);
  float light=strip(fold(a*.37),.39,.046)*strip(b,5.6,.071);
  return vec3(.118,.13,.149)+vec3(.969,.973,1.)*(panel*(.3+.76*light));
 }
 float u=tx<tz?b:a;
 float inset=strip(u,8.2,.08);
 float foot=strip(h-.13,.13,.036);
 float wide=strip(u,7.44,.09);
 float reveal=strip(h-.317,.029,.032);
 float tint=strip(h-3.46,2.35,.089);
 float rib=fold(u*4.8);
 float veil=strip(rib,.082,.087);
 float vertical=.17+.14*ease(h*.44)+.095*strip(u,4.7,6.);
 float variant=.81+.19*fold(u*.142);
 vec3 stone=vec3(.956,.989,1.067)*(vertical*variant*(1.-veil*.19));
 stone=stone*(1.-.48*foot)+vec3(.17,.127,.084)/(.95+sq(h-.38)*2.7);
 vec3 wall=stone+vec3(.84,.593,.292)*(reveal*inset);
 if(tx<tz){
  float blind=strip(fold(u*.62),.024,.036);
  float panel=tint*wide;
  vec3 sky=mix(vec3(1.19,1.043,.836),vec3(.45,.623,.843),ease((h-1.)*.215));
  float rail=strip(h-4.81,.047,.037);
  float sill=strip(h-1.12,.096,.043);
  wall=mix(wall,sky,panel*(1.-.89*max(blind,rail)));
  wall=wall*(1.-sill*wide*.69);
 }else{
  float alcove=strip(h-3.31,2.31,.05)*inset;
  float wash=strip(u,6.3,4.4)*ease(h*.36);
  wall=mix(wall,vec3(.137,.155,.188)+vec3(.166,.175,.2)*wash,alcove);
  float fluted=strip(abs(u)-6.4,1.79,.03);
  wall=mix(wall,vec3(.245,.158,.113)*(.71+rib-veil*.47),fluted*alcove);
  float lamp=strip(abs(u)-4.735,.073,.055)*strip(h-3.28,2.18,.097);
  wall=wall+vec3(1.,.85,.65)*(lamp+.17/(1.+sq(abs(u)-4.735)*6.));
 }
 return wall;
}
vec3 studioPaint(vec3 p,vec3 n,vec3 d,vec3 base,int flags,int coating){
 float facing=abs(n.x*d.x+n.y*d.y+n.z*d.z);
 vec3 r=d-n*(2.*(n.x*d.x+n.y*d.y+n.z*d.z));
 vec3 env=studioRay(p,r,true);
 float f=sq(1.-min(facing,1.));
 float sky=sat(n.y*.63+.56);
 float key=sat(.58*n.x+.63*n.y-.51*n.z);
 float side=sat(-.71*n.x+.3*n.y+.61*n.z);
 float light=.43+.45*sky+.24*key+.17*side;
 float occ=.62+.38*ease(p.y*1.63);
 float catchLight=ease((env.y-.66)*2.8);
 if((flags&8192)!=0)return vec3(.023,.041,.061)+env*(.37+.37*f);
 if((flags&65536)!=0){
  float metallic=ease((base.z-.49)*4.8)*(1.-ease((base.x-.8)*5.));
  return (base*(light*(1.-metallic*.44))+env*(.037+.39*metallic+.082*f))*occ;
 }
 if((flags&16384)!=0){base=vec3(.039,.045,.058);coating=2;}
 if((flags&16384)==0&&p.y>duoPaint.w)base=duoPaint.rgb;
 if(coating==3)return vec3(.009,.011,.016)*light+env*(.009+.047*f);
 float sheen=coating==1?.112:coating==2?.04:.28;
 float streak=strip(abs(r.x)-.917,.041,.061)*strip(r.y-.25,.27,.056);
 vec3 pigment=base*(light*(1.-.075*f));
 vec3 shine=env*(sheen*(.54+f)+.068*f)+vec3(.88,.9,1.)*((catchLight*.29+streak*.53)*sheen);
 if(coating==4){
  float row=(p.x+p.z)*96.,col=(p.y*1.35+p.z-p.x)*96.;
  float twill=fold((floor(row)+floor(col))*.25+.125)>.24?fold(row):fold(col);
  pigment=(vec3(.07,.076,.084)+base*.064)*((.76+twill*.75)*light);
  shine=shine*.84;
 }
 if(coating==5){pigment*=.86;shine=shine*1.26+base*env*.12;}
 if(coating==6){pigment+=vec3(.16,.115,.035)*sky*(1.-f)+vec3(.04,.165,.29)*f;shine*=1.14;}
 if(coating==7){
  float chip=fract(dot(floor((p.xy+vec2(.58,-.92)*p.z)*vec2(241.,97.)),vec2(.3387,.719)));
  pigment=vec3(.095,.108,.121)*(.42+chip*chip)*light;shine*=.6+chip*.29;
 }
 if(coating==8){pigment=base*.067;shine=env*(.88+.15*f)+shine*.44;}
 vec3 c=(pigment+shine+env*base*(sheen*.57))*occ;
 vec3 peak=vec3(max(0.,c.x-.82),max(0.,c.y-.82),max(0.,c.z-.82));
 return c-peak+vec3(peak.x/(1.+5.*peak.x),peak.y/(1.+5.*peak.y),peak.z/(1.+5.*peak.z));
}
#ifndef QUICK
// Intersect the view ray with a moving cloud layer. Stop each march at
// the nearest road, wing, or building so the deck can be flown through.
vec3 flightCloud(vec3 color,vec3 dir,float farT){
 if(flying!=1||low==1||farT<40.)return color;
 bool rainCell=climate==3||climate==4;
 float base=rainCell?490.:865.,thickness=rainCell?570.:420.;
 float inv=1./(abs(dir.y)<.0001?.0001:dir.y);
 vec2 seg=(vec2(base,base+thickness)-eye.y)*inv;
 float begin=max(0.,min(seg.x,seg.y)),stop=min(min(max(seg.x,seg.y),farT),12500.);
 if(stop<=begin)return color;
 int count=low==3?12:low==2?9:6;
 float stepLen=(stop-begin)/float(count);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float transmit=1.;
 vec3 scatter=vec3(0.);
 vec3 light=climate>=6?vec3(.14,.18,.33):climate==5?vec3(.95,.52,.42):climate==0?vec3(1.,.795,.625):vec3(.95,.985,1.);
 vec3 dark=climate>=6?vec3(.019,.029,.061):rainCell?vec3(.135,.192,.279):vec3(.32,.369,.46);
 float sunward=pow(max(0.,dot(dir,sun)),8.);
 for(int j=0;j<12;j++){
  if(j>=count||transmit<.035)break;
  float t=begin+(float(j)+.27+jitter*.46)*stepLen;
  vec3 q=eye+t*dir;
  float y=(q.y-base)/thickness;
  vec2 uv=q.xz*.00021+vec2(.0028,-.00061)*time;
  vec2 noise=textureLod(maps,vec3(uv+y*.036,1.),1.).rg;
  float billow=textureLod(maps,vec3(uv*3.1+vec2(-.121,.09)*y,1.),.5).r;
  float amount=(noise.r-.46)*2.6+(billow-.48)*.75+(rainCell?.32:-.066);
  amount=max(0.,amount-.42*pow(abs(y*2.-1.),2.))*(1.-smoothstep(7700.,12500.,t));
  float opacity=1.-exp(-amount*min(420.,stepLen)*.009);
  float illumination=sat(.35+.73*y-.34*amount+.29*(noise.g-.4)+sunward*.45);
  if(rainCell)illumination*=.51;
  scatter+=mix(dark,light,illumination)*opacity*transmit;
  transmit*=1.-opacity;
 }
 return color*transmit+scatter;
}
#endif
vec3 weatherSky(vec3 r,int weather){
 float h=max(0.,r.y);
 vec2 uv=r.xz*vec2(.084,.12)/(h+.048)+vec2(.51+.0015*time,.22);
 vec3 layer=textureLod(maps,vec3(uv,1),0.).rgb;
 float cloud=layer.r;
 if(low!=1&&capturing==0&&h>.003){
  // Two layers advect at different rates and catch light along their edges.
  vec2 high=uv*vec2(2.07,2.34)-vec2(time*.0028,time*.0007);
  float fine=textureLod(maps,vec3(high,1),.7).r-.45;
  float edge=cloud-textureLod(maps,vec3(uv+.012*sun.xz,1),.7).r;
  cloud+=.22*fine;
  layer.g+=edge*.92;
 }
 if(weather>=6){
  vec3 v=r-(cycle.w>0.?moon:vec3(.271,.296,.916));
  float dst=dot(v,v),glow=weather==7?.0015/(.015+dst):dst<.00048?1.:.0032/(.01+dst);
  float a=sat(1.-h*2.);
  float stars=weather==6?textureLod(maps,vec3(.675*r.x+.315*r.z,.813*r.y,1.),0.).b*sat(4.*h)*sat((.62-cloud)*5.61):0.;
  return mix(vec3(.024,.039,.11),vec3(.267,.302,.459),a*a)+vec3(.68,.76,1.)*((cloud-.49)*.18)+vec3(.78,.87,1.)*glow+vec3(.81,.89,1.)*stars;
 }
 float f=sat(1.-h*2.18);
 float k=max(.00002,1.-dot(r,sun));
 if(weather==1){
  cloud+=(textureLod(maps,vec3(uv*vec2(2.43,2.71),1.),0.).r-.447)*.155;
  vec3 billow=mix(vec3(.67,.78,.87),vec3(1.04,1.04,1.02),sat(layer.g*1.55));
  return mix(mix(vec3(.11,.48,.79),vec3(.8,.92,.97),f*f),billow,smoothstep(.486,.693,cloud)*sat(h*10.))+vec3(1.,.96,.77)*.0012/k;
 }
 if(weather==2)return mix(vec3(.804,.827,.84),vec3(.59,.66,.74),h)+vec3((cloud-.46)*.09);
 if(weather==5)return mix(vec3(.066,.095,.247),vec3(.96,.5,.44),f*f*f*f)+vec3(.21,.17,.24)*(cloud-.29);
 if(weather==4)return mix(vec3(.094,.135,.22),vec3(.54,.603,.66),sat(1.-h*2.5))+vec3((cloud-.465)*.65);
 if(weather==3)return mix(vec3(.19,.27,.37),vec3(.69,.78,.84),sat(1.-h*1.8))+vec3((cloud-.45)*.27);
 vec3 c=mix(vec3(.126,.366,.638),vec3(1.,.528,.4),f*f);
 c=mix(c,vec3(1.,.799,.603),sat(1.-h*6.));
 c=mix(c,mix(vec3(1.,.516,.396),vec3(1.,.904,.733),smoothstep(.46,.74,cloud+(layer.g-.49)*.19)),smoothstep(.435,.695,cloud)*sat(h*13.)*.86);
 return c+vec3(.94,.52,.225)*(.012/(k+.012))+vec3(1.,.86,.529)*(.00055/k);
}
vec3 sky(vec3 r){
 vec3 c=weatherSky(r,cycle.w<.5?climate:int(cycle.x));
 if(cycle.w>.5&&cycle.x!=cycle.y)c=mix(c,weatherSky(r,int(cycle.y)),cycle.z);
 return c;
}
float depthSample(vec2 q,float height,highp usampler2D depthMap){
 if(textureSize(depthMap,0).y==3072)q=(q-.5)*.5;
 if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(textureSize(depthMap,0)-ivec2(2)))))return 1.;
 ivec2 u=ivec2(q);vec2 f=fract(q);
 vec4 h=vec4(texelFetch(depthMap,u,0).r,texelFetch(depthMap,u+ivec2(1,0),0).r,texelFetch(depthMap,u+ivec2(0,1),0).r,texelFetch(depthMap,u+ivec2(1),0).r);
 vec4 l=step(h,vec4(height));
 return mix(mix(l.x,l.y,f.x),mix(l.z,l.w,f.x),f.y);
}
float mountainDepth(vec2 q,float h,int k){
 ivec2 extent=textureSize(alpine,0).xy;
 if(extent.x==512)q=(q-.5)*.5;
 if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(extent-ivec2(2)))))return 1.;
 ivec3 u=ivec3(ivec2(q),k);vec2 f=fract(q);
 vec4 v=vec4(texelFetch(alpine,u,0).r,texelFetch(alpine,u+ivec3(1,0,0),0).r,texelFetch(alpine,u+ivec3(0,1,0),0).r,texelFetch(alpine,u+ivec3(1,1,0),0).r);
 v=step(v,vec4(h));return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}
float bakedLight(vec3 p){
 vec2 q=(p.xz+p.y*vec2(.55,-1.75))*vec2(2.80,3.28)+vec2(1536,2670);
 float h=p.y*350.+118.;
 if(p.x< -1503.&&p.z>=490.&&p.z<3550.){
  q=vec2(1174.,2404.)+(p.xz+vec2(3750.,-500.)+p.y*vec2(.55,-1.75))*vec2(.419,.5);
  return depthSample(q,h+2450.,coast);
 }
 if(p.z<8000.&&(p.z>=3615.||p.z< -700.||(p.z<1027.&&abs(p.x)>545.))){
  q=vec2(1664.+p.x+.55*p.y,(p.z>=3615.?4088.+.65*(p.z-3615.):3020.+p.z)-1.75*p.y);
  if(q.x>3324.)return 1.;
  h+=2450.; // same below-grade datum as coastUV
  return depthSample(q,h,coast);
 }
 if(p.z>=8000.){
  float k=floor((p.z-3627.)/432.);
  q=vec2(512.+(p.x+.72*(p.y-34.8))*1.76,68.+p.z-3627.-432.*k-(p.y-34.8)*1.85);
  return mountainDepth(q,h,int(k)%20);
 }
 if(p.z>=1027.)q=vec2(4608.,440.)+(p.xz-vec2(0.,1027.)+p.y*vec2(.55,-1.75))*vec2(.98,2.1);
 return depthSample(q,h,shadows);
}
// Two light-space cascades. The pixel centers stay fixed in world space
// as the car moves. Bilinear percentage-closer filtering keeps railings thin.
float comparison(vec2 st,float receiver){
 ivec2 uv=ivec2(floor(st));
 vec2 f=fract(st);
 vec4 d=vec4(texelFetch(sunlightDepth,uv,0).r,texelFetch(sunlightDepth,uv+ivec2(1,0),0).r,
  texelFetch(sunlightDepth,uv+ivec2(0,1),0).r,texelFetch(sunlightDepth,uv+ivec2(1,1),0).r);
 vec4 s=step(vec4(receiver),d);
 return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y);
}
float cascade(vec2 offset,float height,float layer){
 vec2 st=(offset*.5+vec2(.5,.5+layer))*shadowSize-.5;
 float depth=.5-(height+mix(.071,.19,layer))/512.;
 return comparison(st,depth);
}
// Only one baked and one projected lookup per receiver. Keep this outside
// material branches so drivers do not inline an entire shadow tree for each.
float shadow(vec3 p){
 float baked=bakedLight(p);
 if(shadowSize<1.||capturing!=0)return baked;
 vec2 proj=p.xz+sunSlope*p.y;
 vec2 q=(proj-closeBox.xy)/closeBox.z;
 bool outer=max(abs(q.x),abs(q.y))>.94;
 if(outer)q=(proj-outerBox.xy)/outerBox.z;
 float edge=max(abs(q.x),abs(q.y));
 if(edge>.98)return baked;
 return mix(cascade(q,p.y,outer?1.:0.),baked,smoothstep(.82,.98,edge)*float(outer));
}
// Indirect light uses the horizon gradient. The primary sky still renders
// the moving clouds, stars and time-of-day blend.
vec3 ambientSky(vec3 r){
 float h=sat(r.y*1.45);
 if(climate>=6)return mix(vec3(.26,.3,.45),vec3(.035,.055,.14),h);
 if(climate>=2&&climate<=4)return mix(vec3(.69,.74,.8),vec3(.3,.39,.52),h);
 return mix(climate==1?vec3(.83,.91,.99):vec3(1.,.73,.56),vec3(.19,.42,.76),h);
}
// Traverse the 21 m XZ grid. Intersect each occupied cell's building bounds.
vec3 bounce(vec3 p,vec3 r){
 vec3 inv=1./(r+vec3(1.e-7));
 vec2 st=sign(r.xz);
 vec2 cell=floor(p.xz/21.);
 vec2 edge=(21.*(cell+step(vec2(0),st))-p.xz)*inv.xz;
 vec2 delta=abs(inv.xz)*21.;
 int lim=low==1?4:low>=2?20:10;
 for(int i=0;i<lim;i++){
  ivec2 q=ivec2(cell)+ivec2(80,142);
  if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,ivec2(160,480))))break;
  vec4 b=texelFetch(boxes,q,0);
  if(b.w>0.){
   vec3 mn=vec3(b.x,b.z,b.y),mx=texelFetch(boxes,q+ivec2(160,0),0).xzy;
   vec3 a=(mn-p)*inv,c=(mx-p)*inv,d=min(a,c),e=max(a,c);
   float t=max(max(d.x,d.y),d.z);
   if(t>.015&&t<min(min(e.x,e.y),e.z)){
    vec3 v=p+r*t;
    vec3 m=b.w==255.?vec3(.63,.203,.127):textureLod(maps,vec3((v.x+v.z)/19.,-v.y/19.,b.w),1.7).rgb;
    if(climate>=6){
     vec3 accent=vec3(.64,.56,.5);
     return mix(m*.52+.26*accent,ambientSky(r),sat(.09+t*.002));
    }
    return mix(m,wet==1?vec3(.55,.64,.74):vec3(.96,.661,.49),sat(.09+t*.0015));
   }
  }
  if(edge.x<edge.y){edge.x+=delta.x;cell.x+=st.x;}else{edge.y+=delta.y;cell.y+=st.y;}
 }
 return r.y<0.?vec3(.178,.176,.215):ambientSky(r);
}
vec3 sceneReflection(vec3 p,vec3 r){
 vec3 a=abs(r);float d=max(a.x,a.z);
 if(d<a.y)return r.y<0.?vec3(.178,.176,.215):ambientSky(r);
 int f=a.x>a.z?(r.x>0.?1:3):(r.z>0.?0:2);
 float u=(f==0?r.x:f==1?-r.z:f==2?-r.x:r.z)/max(d,.0001);
 vec2 st=clamp(vec2(.5+.5*u,.5+.5*r.y/d),.003,.997);
 return textureLod(env,vec2(st.x,(float(f)+st.y)*.25),0.).rgb;
}
// Swash and the near-water surface use the same phase as seaBreak().
// The beach triangles intersect the water plane at this world Z.
const float tideLine=-2927.40;
float waveRunup(float x,float t){
 return 1.3*sin(1.16*t)+.33*sin(2.32*t+.3)+.74*(sin(x*.134+t*.27)+.37*cos(x*.537-t*1.16)+.17*sin(x*1.53));
}
// Sand and water meet along a straight triangle boundary. Share a moving
// strip of aerated water across it, so the visible edge follows each crest.
vec3 strandFoam(vec3 c,vec2 p,float range,float relief){
 float edge=p.y+2926.51-waveRunup(p.x,time);
 vec2 fizz=texture(maps,vec3(p*.261+vec2(.023,-.044)*time,float(materialLayers.w+1))).gb-.5;
 float froth=fizz.x+.34*fizz.y;
 float edgeDist=edge+.92*fizz.y-.38*relief;
 float run=1.-smoothstep(-.42,.42,edgeDist);
 float overlap=1.-smoothstep(.18,1.42,abs(p.y-tideLine));
 float lace=smoothstep(-.14,.38,froth+.071*edge);
 vec3 film=wet==1?vec3(.327,.514,.55):vec3(.347,.725,.731);
 vec3 white=vec3(.86,.936,.929)*(wet==1?.74:1.);
 vec3 wash=mix(film,white,lace)*(climate>=6?.25:1.);
 float incoming=run*(.86-.19*smoothstep(-.8,.1,edgeDist));
 vec3 bare=vec3(.615,.475,.36)*(climate>=6?.24:climate==5?.39:wet==1?.61:1.)*(1.+.16*fizz.y);
 float amount=(1.-smoothstep(94.,202.,range))*(1.-smoothstep(1.09,2.36,tideLine-p.y));
 vec3 edgeColor=mix(bare,wash,run);
 return mix(c,mix(mix(c,wash,incoming),edgeColor,overlap),amount);
}
float rectangleBank(vec2 p,vec2 center,vec2 radius){
 vec2 gap=abs(p-center)-radius;
 return length(max(gap,0.))+abs(min(max(gap.x,gap.y),0.));
}
// Read a filtered footprint instead of letting horizontal wave normals
// alias into bands at the horizon. Wave groups travel at different speeds.
vec3 water(vec3 d){
 vec2 p=P.xz;
 float meters=distance(eye,P),t=time*(wet==1?1.45:1.);
 float sight=1.-smoothstep(100.,1160.,meters);
 float pixel=max(length(dFdx(p)),length(dFdy(p)));
 float level=log2(max(.015,pixel)*float(textureSize(maps,0).x)*.0165);
 vec2 ch=mat2(.84,-.54,.54,.84)*p;
 vec2 wind=vec2(.94,.36);
 // Two wind trains and a shorter capillary component. The RGB texture
 // stores two slope components plus crest height from the same spectrum.
 float oceanID=float(max(1,materialLayers.w));
 vec3 swells=textureLod(maps,vec3(p*.0165-t*wind*.032,oceanID),max(level,0.)).rgb-.502;
 vec3 crossSea=textureLod(maps,vec3(ch*.053+t*vec2(.036,-.061)+swells.xy*.089,oceanID),max(0.,level+1.71)).rgb-.502;
 // If the image decoder is unavailable, fall back to the two channels
 // of the procedural sky field and keep the animated reflection.
 if(materialLayers.w==0){
  swells=vec3(swells.r,swells.g-.048,swells.r+.027);
  crossSea=vec3(crossSea.r,crossSea.g-.048,crossSea.r+.027);
 }
 vec2 fine=vec2(0.);
 if(low!=1&&meters<138.){
  fine=(textureLod(maps,vec3(p.yx*.226+vec2(-.109,.021)*t+crossSea.xy*.083,oceanID),max(0.,level+3.72)).rg-.502)*(1.-smoothstep(46.,138.,meters));
 }
 float beach=abs(p.y-tideLine)+max(0.,abs(p.x)-1500.);
 float bay=min(abs(p.y-178.),abs(p.y-509.))+max(0.,abs(p.x)-1500.);
 float mainland=min(abs(abs(p.x)-1500.)+max(abs(p.y-1770.)-4712.,0.),abs(p.y-6509.)+max(abs(p.x)-1500.,0.));
 float cape=rectangleBank(p,vec2(-2625.,2009.5),vec2(1125.,1500.5));
 float air=rectangleBank(vec2(min(abs(p.x-airports.x),abs(p.x-airports.y)),p.y),vec2(0.,airports.z+52.),vec2(2350.,2152.));
 float shore=min(min(beach,bay),min(mainland,min(cape,air)));
 float broken=swells.b*.73+crossSea.b*.37;
 float swash=1.-smoothstep(.15,7.4,beach);
 float front=beach+waveRunup(p.x,time);
 vec2 chop=.41*swells.xy+.29*(mat2(.84,.54,-.54,.84)*crossSea.xy)+.148*fine;
 chop*=mix(.29,wet==1?1.43:.87,sight);
 chop.y+=.046*swash*cos(front*1.52+broken*3.);
 vec3 n=normalize(vec3(chop.x,1.,chop.y)),r=reflect(d,n);
 r.y=abs(r.y);
 vec3 sky=ambientSky(r),shade=sky;
 if(seaPhase==1){
  vec2 at=gl_FragCoord.xy/lens.xy;
  at.y=1.-at.y;
  vec2 projected=at+chop*vec2(.046,.206);
  shade=texture(ocean,clamp(projected,.003,.997)).rgb;
  shade=mix(shade,sky,smoothstep(.433,.508,max(abs(projected.x-.5),abs(projected.y-.5))));
 }
 // Approximate depth from the island shore contours. Clear sand extends
 // further below water at the beach than at vertical quay walls.
 float depth=max(.025,(shore+broken*1.1)*mix(.252,.083,1.-smoothstep(55.,126.,beach)));
 float trans=exp2(-.74*depth);
 vec3 deep=wet==1?vec3(.046,.129,.163):vec3(.015,.119,.194);
 vec3 lagoon=wet==1?vec3(.149,.35,.38):vec3(.091,.592,.564);
 vec3 body=mix(deep,lagoon,trans)+vec3(.032,.141,.155)*(swells.b+crossSea.b*.21);
 float bubbles=.36+broken;
 if(materialLayers.w>0&&shore<41.&&meters<540.){
  vec3 ray=refract(d,n,.75);
  vec2 bottom=p+ray.xz*min(11.,depth/max(.32,-ray.y));
  vec3 spray=textureLod(maps,vec3(bottom*.259+chop*.24+vec2(.016,-.018)*t,oceanID+1.),max(0.,level+3.31)).rgb;
  bubbles=spray.g;
  if(low!=1&&beach<33.&&climate<5){
   vec3 sand=textureLod(maps,vec3(bottom*.24,float(groundMaps.y)),max(0.,level+3.6)).rgb;
   float caustic=max(0.,spray.r-.26);
   body=mix(body,sand*vec3(.77,1.03,.91),.46*trans*trans);
   body+=vec3(.16,.28,.23)*caustic*trans;
  }
 }
 if(climate>=6)body*=vec3(.42,.26,.33);
 float fres=.022+.931*pow(1.-sat(-dot(n,d)),4.65);
 vec3 c=mix(body,shade,max(.033,fres));
 if(climate<2){
  float peak=sat(dot(r,sun));
  float sparkle=mix(170.,970.,sight);
  c+=vec3(1.,.827,.60)*(pow(peak,sparkle)*(sight*1.44+.18)+.17*pow(peak,75.));
 }
 float burst=sin(front*1.56+broken*4.21+time*.93);
 float wash=(1.-smoothstep(.15,2.26,shore))*smoothstep(.19,.72,bubbles+broken*.47);
 float surf=swash*smoothstep(.49,.94,bubbles+.41*burst+.42*broken);
 float caps=smoothstep(.174,.324,broken)*smoothstep(-.01,.13,crossSea.b)*sight;
 float foam=max(max(wash,.81*surf),caps*(wet==1?.77:.35));
 c=mix(c,climate>=6?vec3(.18,.23,.34):vec3(.843,.942,.928),foam);
 if(materialLayers.w>0&&beach<2.4&&meters<202.)c=strandFoam(c,p,meters,0.);
 return mix(c,ambientSky(normalize(vec3(d.x,.014,d.z))),smoothstep(flying==1?1100.:270.,flying==1?11600.:1640.,meters)*.87);
}
uniform int roomFirst,dashSpeed,poolMap;
vec3 room(vec3 c,vec3 d,int id){
 bool airport=T.x>=128.,sash=T.y>=256.,office=!sash&&T.y>=128.;
 vec2 g=T.xy*(sash?3.:6.),q=fract(g);
 float border=(id==9||id==12)?.105:.043;
 vec2 xy=sash?(q-.5)*vec2(512./258.,512./327.)+.5:(q-vec2(border,.105))/vec2(1.-2.*border,.797);
 if(min(xy.x,xy.y)<0.||max(xy.x,xy.y)>1.)return c;
 vec2 tangent=(mat&1048576)!=0?vec2(0,1):vec2(1,0);
 if(windowStamp!=0)tangent=(vec2(float((windowStamp>>5)&31),float(windowStamp&31))-15.)/15.;
 float h=sat(abs(dot(d.xz,vec2(tangent.y,-tangent.x)))),dist=distance(P,eye);
 float grazing=sq(1.-h);
 // The outer pane stays in front of all furnishings and fabrics.
 float bars=sash?min(abs(xy.x-.5)-.023,abs(xy.y-.486)-.018):min(abs(xy.x-.5)-.009,abs(xy.y-.218)-.009);
 // Recess the glass behind the frame. Relative to the front opening,
 // the far reveal widens with the viewing angle and catches the sky.
 float rimLight=1.;
#ifndef QUICK
 if(surfaceBase>0&&capturing==0&&dist<103.){
  float frame=1.-smoothstep(35.,103.,dist);
  vec2 tilt=vec2(dot(d.xz,tangent),-d.y)/max(.32,h);
  vec2 inner=xy+tilt*(sash?.083:office?.029:.054);
  vec2 reveal=min(inner,1.-inner);
  float borderGap=min(reveal.x,reveal.y);
  float edge=min(min(xy.x,1.-xy.x),min(xy.y,1.-xy.y));
  float bevel=clamp(dist*.00042,.003,.031);
  float lip=1.-smoothstep(.009,.009+bevel,edge);
  float surround=1.-smoothstep(-bevel,.013+bevel,borderGap);
  float down=step(reveal.y,reveal.x)*step(.5,inner.y);
  float side=step(reveal.x,reveal.y);
  float shine=(.31+.32*side+.65*down)*(.44+.56*smoothstep(-bevel,.04,edge));
  vec3 liner=mix(c,vec3(c.r*1.26,c.g*1.12,c.b*.96),.66);
  liner=liner*shine+vec3(.12,.11,.09)*lip*down*(climate>=5?.15:1.);
  if(bars<0.||edge<.01||borderGap<.012){
   float barLip=1.-smoothstep(.0,.007+bevel,abs(bars));
   vec3 frameColor=c*(.49+.39*barLip+.22*lip);
   return mix(c*(bars<0.?.68:1.),mix(frameColor,liner,max(lip,surround)),frame);
  }
  rimLight-=frame*(.32*(1.-smoothstep(.012,.082,borderGap))+.17*(1.-smoothstep(.0,.048,bars)));
 }
#endif
 if(bars<0.)return c*.68;
 // Neighbouring bays share a household or office. Room contents, fabrics
 // and lights still vary from one opening to the next.
 uvec2 cell=uvec2(ivec2(floor(g)));
 uint building=uint(id)*0x27d4eb2du ^ uint(windowStamp)*0x165667b1u;
 uint unit=(cell.x>>1)*0x9e3779b9u ^ cell.y*0x85ebca6bu ^ building;
 unit^=unit>>16;unit*=0x7feb352du;unit^=unit>>15;
 uint seed=unit^(cell.x*0x9e3779b9u);
 seed^=seed>>16;seed*=0x7feb352du;seed^=seed>>15;seed*=0x846ca68bu;seed^=seed>>16;
 float power=float((seed>>16)&255u)/255.,temp=float(seed>>24)/255.;
 float opening=float((seed>>8)&255u)/255.;
 int style=int(seed&7u);
 // The room extends beyond its opening. The inset keeps the street
 // view of upper floors from becoming a wall of bright ceiling lights.
 vec2 origin=airport?xy:(xy-.5)*(sash?vec2(.58,.77):vec2(.81,.76))+vec2(.5,.53);
 vec2 dir=vec2(dot(d.xz,tangent),-d.y)/max(.08,h);
 dir*=airport?vec2(.56,.72):vec2(.34,.41)*(.82+.36*temp);
 vec2 ends=mix(origin,1.-origin,step(vec2(0),dir))/max(vec2(.00001),abs(dir));
 float t=min(1.,min(ends.x,ends.y));
 vec2 wall=clamp(origin+t*dir,0.,1.);
 // Permute each three-by-three patch. Any stride coprime to nine
 // visits every slot once, even when all bays share one office page.
 uint plan=(cell.x/3u)*0xbb67ae85u ^ (cell.y/3u)*0x3c6ef373u ^ building;
 int stride=1+int((plan>>16)&3u);if(stride>2)stride++;
 int slot=airport?int(seed&7u):(int(plan>>19)+int(cell.x+3u*cell.y)*stride)%9;
 int page=airport?3:office?2:int((seed>>15)&1u);
 bool flip=page<2&&(seed&0x4000u)!=0u;
 vec2 tile=vec2(float(slot%3),float(slot/3))+.045;
 vec3 interior;
 if(t>=.999){
  if(flip)wall.x=1.-wall.x;
  interior=textureLod(maps,vec3((tile+wall*.91)/3.,float(roomFirst+page)),clamp(log2(max(.01,dist)*.04333),0.,3.)).rgb;
 }else if(office||airport){
  float panel=1.-smoothstep(.022,.053,abs(t-.54));
  interior=wall.y<.001?mix(vec3(.5,.54,.58),vec3(.94,.96,.94),panel):wall.y>.999?vec3(.28,.31,.35):vec3(.36,.42,.5)*(.65+.45*t);
 }else if(wall.y<.001){
  vec2 offset=vec2((wall.x-.38-.23*temp)*1.34,t-.57);
  interior=vec3(.68,.57,.48)*(.58+.35*t)+vec3(.50,.42,.31)/(1.+68.*dot(offset,offset));
 }else if(wall.y>.999)interior=vec3(.34,.247,.2)*(.66+.24*t);
 else{
  float recess=1.-smoothstep(.12,.16,abs(t-.66));
  interior=mix(vec3(.47,.39,.35),vec3(.67,.57,.5),temp)*(.48+.44*t);
  if(wall.y>.22&&wall.y<.91)interior*=1.-recess*.48;
  if(wall.y>.91)interior*=.61;
 }
 if(airport)return mix(interior*vec3(.89+.12*temp,.98,1.05-.1*temp)*(.83+.38*power),c,.19+.42*grazing+.18*sat(dist*.006));
#ifndef QUICK
 // Close-up furniture slides against the wall with the observer. Read
 // the alpha silhouette only if the ray reaches its depth before a side.
 if(low>=2&&capturing==0&&dist<38.&&t>.43){
  vec2 front=origin+dir*.43;
  if(flip)front.x=1.-front.x;
  float mask=1.-textureLod(maps,vec3((tile+front*.91)/3.,float(roomFirst+page)),.55).a;
  vec3 finish=mix(vec3(.095,.13,.15),vec3(.24,.14,.085),temp);
  interior=mix(interior,finish,mask*1.33*(1.-smoothstep(15.,38.,dist)));
 }
#endif
 // Project near-window dressings a short distance behind the frame.
 // Fine folds and slats fade away before they become sub-pixel stripes.
 vec2 cloth=clamp(xy+dir*.083,0.,1.);
 float fine=1.-smoothstep(14.,62.,dist);
 if(style<3||office&&style==3){
  if(cloth.y<.24+.81*opening){
   float ridge=fract(cloth.y*22.);
   float slat=style==2?.91:.89+fine*(.23*(ridge-.5)-.25*(1.-smoothstep(.04,.17,ridge)));
   vec3 shade=office?vec3(.51,.57,.62):mix(vec3(.54,.49,.45),vec3(.72,.67,.59),temp);
   interior=mix(interior,shade*slat,style==2?.76:.92);
  }
 }else if(!office&&style<7){
  float width=.085+.39*opening+.18*sq(cloth.y-.62);
  if(cloth.x<width||1.-cloth.x<width*(.69+.47*temp)){
   float pleat=abs(fract(cloth.x*20.+.65*sq(cloth.y-.64))-.5);
   vec3 linen=mix(vec3(.35,.38,.41),vec3(.71,.55,.42),temp);
   interior=mix(interior,linen*(.86+fine*(pleat-.25)),style==6?.61:.91);
  }
 }
 // Stagger switches over sunset and gradually quieten the block after
 // dinner. The fixed-weather presets use the same evening and night states.
 float dusk=cycle.w>0.?1.-smoothstep(-.15,.19,solar.y):climate>=6?1.:climate==5?.81:0.;
 float late=cycle.w>0.?smoothstep(.60,.96,-solar.y):climate==7?1.:climate>=6?.34:0.;
 float occupancy=.62*float(unit&255u)/255.+.38*power;
 float threshold=office?.37+.29*dusk+.13*late:.91-.47*dusk+.29*late;
 float lit=smoothstep(threshold-.045,threshold+.045,occupancy);
 float light=(.36+.21*power)*(1.-.83*dusk)+lit*(.11+dusk*(.46+.14*temp));
 vec3 lampTint=office?vec3(.84+.14*temp,.94,1.-.12*temp):vec3(1.,.79+.15*temp,.58+.26*temp);
 interior*=mix(vec3(.83,.89,.98),lampTint,.37+.63*lit)*light;
 // Filter the reflected street and sky together, then attenuate the
 // interior at oblique angles and at a distance. No second scene trace.
 vec3 pane=c*vec3(.71,.79,.85);
 float up=sat(.42+1.64*d.y);
 vec3 sky=mix(vec3(.24,.26,.29),vec3(.32,.48,.64),up)*(1.-.78*dusk);
 pane=mix(pane,sky,.085+.26*grazing);
#ifndef QUICK
 // Reuse the car's four captured views. Skip during capture, in flight
 // and on the lower presets. Blend away before the atlas ends overhead.
 if(low>=2&&capturing==0&&flying==0&&dist<64.){
  vec2 r=2.*dot(d.xz,tangent)*tangent-d.xz;
  float reach=sat((max(abs(r.x),abs(r.y))-abs(d.y))*5.)*(1.-smoothstep(28.,64.,dist));
  vec3 opposite=sceneReflection(P,vec3(r.x,d.y,r.y));
  pane=mix(pane,min(opposite*vec3(.56,.66,.74),vec3(.43,.51,.59)),reach*(.20+.21*grazing));
 }
#endif
 float transmit=(.28+.105*opening+.14*lit*dusk)*(1.-.91*grazing)*(1.-.5*sat(dist*.006));
 return mix(pane,interior,transmit)*rimLight;
}
vec3 cityLight(vec3 c){
 float z=P.z;
 float h=14.*smoothstep(1120.,1420.,z)-4.*smoothstep(1804.,1954.,z)+2.8*smoothstep(2410.,2550.,z)+33.*smoothstep(2910.,3370.,z)-11.*smoothstep(3370.,3626.,z);
 vec3 s=texture(street,(P.xz*.5+vec2(800.5,335.5))/vec2(1600,2304)).rgb;
 float alt=P.y-h;
 if(z>3950.||z< -670.||abs(P.x)>1550.)s=vec3(0.);
 // Local pools from the sidewalks at forty-four metre intervals.
 if((z<178.&&(abs(P.x)>514.||z< -598.))||z>8000.){
  float dx=abs(abs(mod(P.x+84.,168.)-84.)-9.6);
  float dz=abs(mod(z+(z>8000.?-20907.-39.+21.:22.),z>8000.?42.:44.)-21.);
  float l=1./(1.+.036*dx*dx+.032*dz*dz);
  s+=vec3(.97,.677,.41)*l*l;
 }
 float district=cityGlow*(1.-smoothstep(112.,178.,z));
 s*=mix(vec3(1.),vec3(1.,1.075,1.17),district);
 return c*vec3(.2,.253,.412)+s*(c+.28)*sat(1.27-alt*.086);
}
// A decaying wave from an impact in each randomly offset cell. Derivatives of
// the radial wave perturb the normal, so rings catch the local reflected scene.
vec2 rainRing(vec2 p){
 vec2 cell=floor(p),uv=fract(p)-.5;
 vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
 seed+=dot(seed,seed.yzx+33.33);
 vec3 hash=fract((seed.xxy+seed.yzz)*seed.zyx);
 vec2 delta=uv-(hash.xy-.5)*.48;
 float age=fract(time*(1.31+.72*hash.x)+hash.z);
 float radius=length(delta);
 float wave=radius-age*.245;
 float mask=(1.-smoothstep(.13,.26,radius))*(1.-age)*(1.-smoothstep(.01,.047,abs(wave)));
 return delta/max(radius,.006)*sin(157.*wave)*mask;
}
vec3 soaked(vec3 base,vec3 d,float meters,bool pavement,float polish,vec3 grain){
 vec2 at=P.xz;
 float water=textureLod(drainage,at/64.+vec2(.5/256.),0.).r;
 float near=1.-smoothstep(12.,49.,meters);
 float grit=texture(maps,vec3(at*.334,2.)).g-.267;
 float broad=texture(maps,vec3(at*.042,1.)).r-.45;
 float depth=smoothstep(.37,.806,water+.19*broad+.48*grit+.18*(polish-1.)+(climate==4?.105:0.));
 vec2 rel=P.xz-car.xz;
 float wake=0.;
 if(!pavement&&low!=1&&max(abs(rel.x),abs(rel.y))<16.){
  wake=textureLod(wakeMap,.5+rel/32.,0.).r*(1.-smoothstep(12.,16.,max(abs(rel.x),abs(rel.y))));
  depth*=1.-.91*wake;
 }
 float puddle=depth*(pavement?.31:1.);
 float damp=climate==4?.81:.66;
 vec2 bump=(vec2(grit,broad)+grain.xz*1.52)*(.057-.047*puddle);
 if(near>.0&&low!=1){
  vec2 ring=rainRing(at*2.08);
  if(low>=2||climate==4)ring+=.62*rainRing(at.yx*2.61+3.7).yx;
  bump+=ring*(.012+.028*puddle)*near*moisture.y;
 }
 vec3 n=normalize(vec3(bump.x,1.,bump.y)),r=reflect(d,n);
 r.y=max(.007,r.y);
 float fr=pow(1.-sat(-dot(d,n)),3.);
 float strength=mix(.038,.175,puddle)+fr*mix(.17,.506,puddle);
 strength*=1.-.57*wake;
 if(pavement)strength*=.37;
 vec3 ref;
 if(mirrorOn==1){
  vec2 screen=gl_FragCoord.xy/lens.xy;
  vec2 st=vec2(screen.x,1.-screen.y)+bump*vec2(.22,.64)*(.42+.58*near);
  float blur=(1.-puddle)*.009+.0013;
  vec2 spread=vec2(.165,1.)*blur;
  ref=texture(asphaltMirror,st).rgb*.44+
      (texture(asphaltMirror,st+spread).rgb+texture(asphaltMirror,st-spread).rgb)*.28;
  if(low>=2)ref=mix(ref,(texture(asphaltMirror,st+2.23*spread).rgb+texture(asphaltMirror,st-2.23*spread).rgb)*.5,.24);
  // Blend to the surrounding environment outside the mirror frustum
  // and where a road changes grade in the distance.
  vec2 border=min(st,1.-st);
  float conf=smoothstep(0.,.039,min(border.x,border.y))*(1.-smoothstep(39.,92.,meters))*(1.-smoothstep(.14,.69,abs(P.y-surfaceY)));
  if(conf<1.)ref=mix(sceneReflection(P,r),ref,conf);
 }else{
  ref=sceneReflection(P,r);

 }
 vec3 substrate=base*mix(1.-.35*damp,.53,puddle)*vec3(.94,.992,1.042);
 ref=mix(ref,ambientSky(r),.23*smoothstep(30.,134.,meters));
 return mix(substrate,ref,strength*(1.-.32*smoothstep(45.,165.,meters)));
}
// Small drops sit in vehicle coordinates. Fade before individual highlights
// become subpixel so the finish does not glitter as the camera moves.
vec3 coatNormal(vec3 n,vec3 local,vec3 axis,float dist){
 vec3 a=abs(axis);
 vec2 uv=a.y>max(a.x,a.z)?local.xz:a.x>a.z?local.zy:local.xy;
 uv*=68.;
 vec2 cell=floor(uv);
 vec3 h=fract(cell.xyx*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.33);
 h=fract((h.xxy+h.yzz)*h.zyx);
 vec2 q=fract(uv)-.5+(h.xy-.5)*.49;
 float radius=.065+.178*h.z*h.z;
 float edge=1.-smoothstep(.37*radius,radius,length(q));
 float coverage=(1.-smoothstep(.062,.48,dist/lens.z*68.))*(1.-smoothstep(6.,12.,dist));
 vec3 tangent=a.y>max(a.x,a.z)?vec3(q.x,0.,q.y):a.x>a.z?vec3(0.,q.y,q.x):vec3(q,0.);
 vec3 offset=vec3(dot(heading.yx,tangent.xz),tangent.y,heading.y*tangent.z-heading.x*tangent.x);
 return normalize(n+offset*(.39*edge*coverage/radius));
}
// The vertex wind range also identifies thin, two-sided foliage.
uniform vec3 wind;
// Lock the microfinish to original vertices before steering, suspension or
// flight animation. Derivatives filter out the grain before it can sparkle.
#ifndef QUICK
vec3 enamelGrain(vec3 n,float strength){
 vec2 uv=vec2(modelPoint.x+.617*modelPoint.z,modelPoint.y+.847*modelPoint.z);
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 float close=1.-smoothstep(.004,.022,max(length(dx),length(dy)));
 vec3 grain=textureGrad(maps,vec3(uv*1.48,float(surfaceBase+14)),dx*1.48,dy*1.48).rgb-.502;
 return normalize(n+grain*strength*close);
}
#endif
// Surface detail uses the mesh UV frame, including mirrored panels, rotated
// instances and banked roads. Work in metres only when the mesh has no UVs.
#ifndef QUICK
vec3 surfaceLight(inout vec2 uv,int id,vec3 d,float sunlit,out vec3 sheen){
 sheen=vec3(0.);
 float dist=distance(P,eye),reach=low==1?29.:low>=2?106.:67.;
 vec3 px=dFdx(P),py=dFdy(P);
 vec2 ux=dFdx(uv),uy=dFdy(uv);
 if(surfaceBase==0||dist>=reach||id==roadMaps.x||id==pavingID||(mat&1024)!=0)return vec3(1.);
 bool plain=id==0;
 bool window=(mat&524288)!=0;
 if(plain&&((mode!=0&&mode!=3)||(mat&(512|65536|524288))!=0))return vec3(1.);
 vec4 tag=texelFetch(maps,ivec3(id,0,0),0);
 if(plain)tag=vec4(5./255.,.46,.81,.03137);
 if(window&&T.y>=256.)tag=vec4(6./255.,.87,.8,24./255.);
 if(tag.r==0.)return vec3(1.);
 int kind=int(tag.r*255.+.5)-1;
 float amp=tag.g*(1.-smoothstep(.34*reach,reach,dist));
 float repeats=floor(tag.a*255.+.5)*.125;
 vec3 n=cross(px,py);
 float area=dot(n,n);
 if(area<1.e-22)return vec3(1.);
 n*=inversesqrt(area);
 if(dot(n,d)>0.)n=-n;
 vec2 st=uv*repeats;
 ux*=repeats;uy*=repeats;
 if(plain){
  vec3 a=abs(n);
  vec3 u=a.x>max(a.y,a.z)?vec3(0,0,1):vec3(1,0,0);
  vec3 v=a.y>max(a.x,a.z)?vec3(0,0,-1):vec3(0,-1,0);
  st=vec2(dot(P,u),dot(P,v))*.52;
  ux=vec2(dot(px,u),dot(px,v))*.52;
  uy=vec2(dot(py,u),dot(py,v))*.52;
 }
 // Mask glazing and leave lettering, alpha cutouts and moving displays
 // untouched. The actual inset and mullions are shaded in room().
 if(window){
  bool sash=T.y>=256.;
  vec2 opening=abs(fract(T.xy*(sash?3.:6.))-.5);
  vec2 limit=sash?vec2(.285,.365):vec2((id==9||id==12)?.395:.457,.4);
  if(all(lessThan(opening,limit)))return vec3(1.);
 }
 float footprint=max(length(ux),length(uy));
 amp*=1.-smoothstep(.038,.15,footprint);
 if(amp<.01)return vec3(1.);
 float det=ux.x*uy.y-ux.y*uy.x;
 if(abs(det)<1.e-14)return vec3(1.);
 vec3 u=normalize((px*uy.y-py*ux.y)*sign(det));
 vec3 v=normalize((py*ux.x-px*uy.x)*sign(det));
 float layer=float(surfaceBase+kind);
 vec3 info=textureGrad(maps,vec3(st,layer),ux,uy).rgb;
 float facing=sat(-dot(n,d)),nl=dot(n,sun);
 float detail=low==1?0.:1.-smoothstep(9.,low>=2?43.:27.,dist);
 // A bounded two-step height intersection. Use pre-offset gradients to
 // prevent shimmer between mip levels or at grazing angles.
 if(detail>0.&&!window&&!plain&&kind<=11&&kind!=4){
  float heightScale=kind==0?.039:kind==1||kind==2||kind==11?.026:kind==3||kind==10?.017:.009;
  vec2 ray=vec2(dot(u,d),dot(v,d))*(amp*detail*heightScale/max(.42,facing));
  vec2 shift=(.5-info.b)*ray;
  info=textureGrad(maps,vec3(st+shift,layer),ux,uy).rgb;
  if(low>=2){
   shift=mix(shift,(.5-info.b)*ray,.55);
   info=textureGrad(maps,vec3(st+shift,layer),ux,uy).rgb;
  }
  st+=shift;
  uv+=shift/repeats;
 }
 vec2 slope=(info.rg-.502)*1.88;
 float elevation=info.b-.502;
 float cavity=max(-elevation,0.);
 float rough=tag.b;
 // Layered cladding, cast metal ribs, recessed panels and stamped grates
 // have extra relief at the edges painted into their colour textures.
 if((kind==12||kind==14)&&detail>0.&&!window){
  vec2 stepUV=vec2(max(.0026,footprint*.62),0.);
  vec2 dx=ux/repeats,dy=uy/repeats;
  float center=textureGrad(maps,vec3(uv,float(id)),dx,dy).g;
  vec2 edge=center-vec2(textureGrad(maps,vec3(uv+stepUV,float(id)),dx,dy).g,
                        textureGrad(maps,vec3(uv+stepUV.yx,float(id)),dx,dy).g);
  slope=slope*.54+clamp(edge*1.6,-.49,.49)*detail;
 }
 // Two scales on solid-colour planes prevent obvious repetition on
 // large structures. Darken worn concrete along the base of walls.
 float mottling=0.;
 if((kind==0||kind==1||kind==2||kind==10||kind==11)&&detail>0.){
  // A fine second pass keeps pores and bark ridges readable at arm's length.
  vec3 pores=textureGrad(maps,vec3(st*4.37,layer),ux*4.37,uy*4.37).rgb-.502;
  slope+=.87*detail*pores.xy;
  mottling+=.32*detail*pores.z;
 }
 if((plain||kind==4)&&low!=1){
  vec3 broad=textureGrad(maps,vec3(st*.193+vec2(.13,.41),layer),ux*.193,uy*.193).rgb;
  mottling=(broad.b-.5)*.19;
  // A fine aggregate above the pigment avoids large cloudy patches.
  if(detail>0.){
   vec3 grit=textureGrad(maps,vec3(st*3.8,float(surfaceBase+9)),ux*3.8,uy*3.8).rgb-.502;
   mottling+=detail*.36*grit.z;
   slope+=detail*.92*grit.xy;
  }
  slope+=.24*(broad.rg-.502);
  if(!window&&abs(n.y)<.38)mottling-=.28*(1.-smoothstep(.04,.82,abs(P.y)+.25*broad.b));
 }
 vec3 bump=normalize(n+amp*(u*slope.x+v*slope.y));
 float visibility=climate>=5?.09:climate>=2?.27:sunlit;
 float change=dot(bump,sun)-nl;
 float directional=change*smoothstep(-.33,.38,nl)*visibility;
 float sky=(bump.y-n.y)*.58;
 float shade=1.+sky+.8*directional+amp*(mottling+.31*elevation-.72*cavity);
 // Compressed grooves collect more rain and dirt than exposed faces.
 if(kind==10||kind==0||kind==3)shade-=.19*amp*(1.-smoothstep(-.35,-.07,elevation));
 if(low>=2&&detail>0.&&nl>.04&&rough>.57){
  vec2 rayStep=vec2(dot(sun,u),dot(sun,v))*.014;
  float ridge=textureGrad(maps,vec3(st+rayStep,layer),ux,uy).b;
  shade-=amp*visibility*detail*.42*max(0.,ridge-info.b-.13*nl);
 }
 if(window&&detail>0.&&(kind==5||kind==10)){
  // Mortar lines follow the actual staggered courses in each facade.
  vec2 courses=T.y>=256.?vec2(16.,64.):kind==5?vec2(54.,120.):vec2(12.,30.);
  vec2 brick=T.xy*courses;
  vec2 footprint=max(abs(dFdx(brick))+abs(dFdy(brick)),vec2(.001));
  brick.x+=mod(floor(brick.y),2.)*.5;
  vec2 joint=abs(fract(brick+.5)-.5);
  vec2 line=1.-smoothstep(vec2(.014,.033),vec2(.032,.077)+footprint,joint);
  float mortar=max(line.x,line.y)*(1.-smoothstep(.12,.47,max(footprint.x,footprint.y)));
  shade*=1.-.34*detail*mortar;
 }
 float film=wet==1&&mode!=1?moisture.x*(.43+.57*max(n.y,0.)):0.;
 rough=clamp(rough+.15*elevation-.32*film,.14,.98);
 float gloss=1.-rough;
 vec3 r=reflect(d,bump);
 float shine=pow(sat(dot(r,sun)),12.+sq(gloss)*146.)*sat(dot(bump,sun))*visibility;
 float rim=sq(1.-facing);
 sheen=amp*(vec3(1.,.90,.74)*shine*(.069+.53*sq(gloss))+
       vec3(.69,.82,1.)*(.036+.117*film)*gloss*(.38+rim)*sat(.53+.47*r.y));
 return clamp(vec3(shade)*(1.-film*amp*(.1+cavity*.35)),.48,1.5);
}
#endif
vec3 renderSurface(float sunlit){
 if(mode==2){
  vec2 uv=(gl_FragCoord.xy-vec2(0.,float(max(0,capturing-1))*lens.y)-.5*lens.xy)/lens.z;
  if(flying==1)uv=mat2(bank.y,-bank.x,bank.x,bank.y)*uv;
  float z=view.w+uv.y*view.z;
  if(baySize.x>0.)return studioRay(eye,normalize(vec3(uv.x*view.y+z*view.x,uv.y*view.w-view.z,z*view.y-uv.x*view.x)),false);
#ifdef QUICK
  return ambientSky(normalize(vec3(uv.x*view.y+z*view.x,uv.y*view.w-view.z,z*view.y-uv.x*view.x)));
#else
  vec3 ray=normalize(vec3(uv.x*view.y+z*view.x,uv.y*view.w-view.z,z*view.y-uv.x*view.x));
  return flightCloud(sky(ray),ray,12500.);
#endif
 }
 vec3 d=normalize(P-eye);
#ifdef QUICK
 if((mat&2048)!=0)return mix(vec3(.09,.26,.33),ambientSky(reflect(d,vec3(0.,1.,0.))),.58);
#else
 if((mat&2048)!=0)return water(d);
#endif
 if(mat==(4096|65536|512|64)||mode==5||mode==6){
  vec3 lacquer=C;
  if(mode==5||mode==6){
   lacquer=enamelBase.xyz;
   if(enamelBase.w>.5)lacquer*=texture(livery,C.xy*255.).rgb;
   if(enamelBase.w<0.)lacquer=mix(vec3(.062,.14,.21),lacquer,.18);
  }
  vec3 n=normalize(T+vec3(0.,1.e-6,0.));
#ifndef QUICK
  if((mode==5||mode==6)&&surfaceBase>0&&low!=1&&distance(P,eye)<73.&&enamelBase.w>=0.){
   // Faint lap joints on the painted skin. Material and livery boundaries
   // remain intact, including windows, markings and the cockpit.
   vec3 face=abs(cross(dFdx(modelPoint),dFdy(modelPoint)));
   vec2 skin=face.y>max(face.x,face.z)?modelPoint.xz:face.x>face.z?modelPoint.zy:modelPoint.xy;
   vec2 panel=skin*vec2(.54,.79);
   vec2 fw=max(fwidth(panel),vec2(.0002));
   vec2 line=abs(fract(panel+.5)-.5);
   vec2 seam=(1.-smoothstep(vec2(.0012),.004+fw,line))*min(vec2(1.),.008/fw);
   float join=max(seam.x,seam.y)*(1.-smoothstep(14.,58.,distance(P,eye)));
   lacquer*=1.-.167*join;
   n=enamelGrain(n,.031);
  }
#endif
  vec3 r=reflect(d,n);
  float grazing=pow(1.-clamp(abs(dot(n,d)),0.,1.),2.35);
  float day=climate>=6?.245:climate==5?.62:climate>=2?.76:1.;
  float metal=smoothstep(.23,.44,lacquer.r)*(1.-smoothstep(.58,.83,lacquer.r));
  float glint=climate>=2?0.:.00195/(.00195+max(0.,1.-dot(r,sun)));
  float windowPane=(mat&8192)!=0||lacquer.r<.1&&lacquer.b>.17&&lacquer.b<.30?1.:0.;
  vec3 hemi=mix(vec3(.22,.25,.29),vec3(.72,.83,.92),clamp(.56+.5*r.y,0.,1.));
  vec3 sheen=mix(hemi,vec3(.97,.7,.49),max(0.,1.-abs(r.y)*3.6)*(climate==0?.4:.04));
  vec3 enamel=lacquer*(.54+.19*n.y+.285*max(0.,dot(n,sun)))*vec3(1.,.992,.982);
  return (enamel+sheen*(.039+.097*metal+.115*windowPane+.172*grazing)+vec3(.85,.75,.66)*glint)*day;
 }
 if(mat==(65536|524288)){
  float side=(T.x-.5)*1.58;
  return sceneReflection(P,vec3(heading.y*side-heading.x,(.5-T.y)*.421-.072,-heading.x*side-heading.y))*vec3(.82,.92,.99)+vec3(.017,.024,.036);
 }
 if((mat&262144)!=0)return signals[(mat>>21)&1]==((mat>>19)&3)?C*1.2:vec3(.12,.1,.11);
 if(cabin==1&&(mat&4096)!=0&&(mat&1048576)!=0)return vec3(.102,.11,.141);
 if((mat&4096)!=0){
  vec3 n=normalize(T);
  if(baySize.x>0.){
   vec3 signY=lightPass==2?vec3(1.,-1.,1.):vec3(1.);
   return studioPaint(P*signY,n,d*signY,(mat&65536)!=0?C:paint,mat,bodyFinish);
  }
#ifndef QUICK
  if(surfaceBase>0&&(mode==1||mode==7)&&low!=1&&(mat&8192)==0&&distance(P,eye)<15.){
   n=enamelGrain(n,(mat&65536)!=0?.049:.023);
  }
#endif
  if(mode==1&&(mat&4194304)==0){
   vec2 right=vec2(heading.y,-heading.x);
   vec3 local=vec3(dot(P.xz-car.xz,right),P.y-bodyFrame.y,dot(P.xz-car.xz,heading));
   local.y-=dot(local.xz,bodyFrame.xz);
   vec3 axis=vec3(dot(n.xz,right),n.y,dot(n.xz,heading));
   n=normalize(n-vec3(groundSlope.x,0.,groundSlope.y)*n.y);
   if(wet==1&&low!=1&&n.y>-.15&&distance(P,eye)<12.)n=coatNormal(n,local,axis,distance(P,eye));
  }
  vec3 r=reflect(d,n);
  float fr=pow(max(0.,1.-abs(dot(d,n))),2.6);
  vec3 refl=sceneReflection(P,r);
#ifndef QUICK
  if(mode==1&&low!=1&&r.y>max(abs(r.x),abs(r.z)))refl=bounce(P,r);
#endif
  if((mat&65536)!=0){
   float metal=smoothstep(.52,.73,C.b)*(1.-smoothstep(.79,.94,C.r));
   float illumination=.42+.235*n.y+(climate>=5?.22:climate>=2?.5:sunlit)*(.13+.44*max(dot(n,sun),0.));
   float floorFade=mix(.67,1.,smoothstep(.04,.76,P.y-bodyFrame.y));
   return (C*illumination*(1.-.34*metal)+refl*(.032+.345*metal+.109*fr))*floorFade;
  }
  if((mat&8192)!=0)return vec3(.017,.037,.064)+refl*(glassShade==2&&mode==1?.44:.7);
  float lit=climate>=5?.1:climate>=2?.33:sunlit;
  vec3 col=(mat&16384)!=0?vec3(.048,.052,.072):(mat&512)!=0?C:paint;
  if(mode==1&&(mat&(512|16384))==0&&P.y-bodyFrame.y-dot(bodyFrame.xz,vec2(dot(P.xz-car.xz,heading.yx*vec2(1.,-1.)),dot(P.xz-car.xz,heading)))>duoPaint.w)col=duoPaint.rgb;
  float h=max(0.,dot(r,sun));
  vec3 spec=vec3(1.,.79,.49)*(1.5*pow(h,760.)+.29*pow(h,71.))*lit;
  if((mat&131072)!=0)return .09+.94*refl+spec;
  float highlight=smoothstep(.32,.88,dot(refl,vec3(.28,.59,.13)));
  vec2 bodyUV=vec2(dot(P.xz-car.xz,heading.yx*vec2(1.,-1.)),dot(P.xz-car.xz,heading));
  float flake=0.;
  if(surfaceBase>0&&(mode==1||mode==7)){
   vec2 point=modelPoint.xz+modelPoint.y*vec2(.72,.935);
   flake=(texture(maps,vec3(point*1.29,float(surfaceBase+14))).r-.502)*.61;
  }else if(surfaceBase==0)flake=textureLod(maps,vec3(bodyUV*.49,2.),1.).g-.27;
  float film=wet==1&&mode==1?moisture.x*smoothstep(-.12,.58,n.y):0.;
  // GGX clear coat over a pigmented base, softened at grazing angles.
  vec3 v=-d,hv=normalize(v+sun);
  float nl=sat(dot(n,sun)),nv=max(.02,sat(dot(n,v))),nh=sat(dot(n,hv));
  float rough=clamp(.255+.08*flake-film*.096,.14,.32);
  int coatMode=(mat&512)!=0?((mat&32)!=0?2:1):mode==1&&(mat&16384)==0?bodyFinish:0;
  if(coatMode==1)rough=.46-film*.1;
  if(coatMode==2)rough=.73-film*.13;
  float a2=rough*rough*rough*rough,k=(rough+1.)*(rough+1.)*.125;
  float distribution=a2/(3.14159*pow(1.+nh*nh*(a2-1.),2.));
  float vis=.25/max(.0001,(nv*(1.-k)+k)*(nl*(1.-k)+k));
  float fres=.04+.96*pow(1.-sat(dot(hv,v)),5.);
  float ggx=distribution*vis*fres*nl*lit;
  if(climate<2)spec=.28*spec+min(1.9,ggx)*vec3(1.,.89,.73);else spec*=.12;
  vec3 base=col*max(.115,(climate>=6?.088:.268)+.361*n.y+.373*lit*max(dot(n,sun),0.)+.151*lit);
  vec3 finish=base*(1.-.09*film)+refl*(vec3(.17,.18,.21)+col*.446)*(.77+fr)+refl*(.24*highlight+.30*fr+.112*film)+spec+.037*flake;
  if(coatMode==1||coatMode==2){
   float sheen=coatMode==1?.23:.052;
   finish=base*(1.12-.11*film)+refl*(sheen*(.43+fr)+film*.15)+vec3(.9,.87,.84)*ggx+.035*fr;
  }else if(coatMode==3){
   finish=vec3(.009,.011,.016)*(.66+nl)+refl*(.012+.049*fr+film*.06);
  }else if(coatMode==4){
   float height=P.y-bodyFrame.y-dot(bodyFrame.xz,bodyUV);
   vec2 thread=vec2(bodyUV.x+bodyUV.y,height*1.4+bodyUV.x-bodyUV.y)*76.;
   float twill=mod(floor(thread.x)+floor(thread.y),4.)<2.?thread.x:thread.y;
   float fiber=(.5-abs(fract(twill)-.5))*(1.-smoothstep(2.,7.,distance(P,eye)));
   finish=(vec3(.053,.061,.077)+col*.048)*(.87+fiber*1.42+nl*.31)+refl*(.126+.41*fr+.11*film)+spec*.34;
  }
  if(coatMode==5)finish=base*.81+refl*(.26+col*.49)*(.94+fr)+.17*flake*nl+spec*1.21;
  if(coatMode==6)finish+=mix(vec3(.138,.077,.021),vec3(.039,.139,.245),sqrt(fr))*(.46+nl*.54);
  if(coatMode==7){
   vec2 fiber=bodyUV+vec2(.38,-.63)*(P.y-bodyFrame.y);
   float chip=fract(dot(floor(fiber*vec2(241.,97.)),vec2(.3387,.719)));
   chip=mix(chip,.5,smoothstep(1.,4.,length(P-eye)));
   finish=vec3(.086,.094,.116)*(.49+chip*chip+nl*.8)+refl*(.103+.37*fr+.097*chip)+spec*.6;
  }
  if(coatMode==8)finish=refl*(.91+.16*fr)+col*.058+spec*.86;
  vec3 peak=max(finish-.81,vec3(0.));
  return min(finish,vec3(.81))+peak/(1.+4.8*peak);
 }
 if((mat&32768)!=0){
  float side=dot(P.xz-car.xz,vec2(heading.y,-heading.x));
  if((mat&65536)!=0){
   int lensType=mat&255;
   if(lensType==1)return brake==1?vec3(1.,.116,.073):C*(lampsOn==1?1.:.81);
   if(lensType==2)return brake==1?vec3(1.,.39,.225):C;
   if(lensType==3&&side*indicators.x>0.)return vec3(1.,.645,.081);
   if(lensType==4&&indicators.y>.5)return vec3(.93,.96,1.);
   if(lensType==6&&lampsOn==1)return vec3(.955,.978,1.);
   if(lensType==10&&brake==1)return vec3(1.,.174,.094);
   return C;
  }
  if(side*indicators.x>.66)return vec3(1.,.685,.102);
  if(indicators.y>.5&&abs(side)>.38&&abs(side)<.59)return vec3(.906,.953,1.);
  return brake==1?vec3(1.,.41,.28):C;
 }
 vec3 c=C;int id=mat&255;
 vec2 uv=T.xy;
 if((mat&2097152)!=0)return textureLod(maps,vec3(uv,float(id)),0.).rgb;
#ifndef QUICK
 vec3 finishLight;
 vec3 reliefGain=surfaceLight(uv,id,d,sunlit,finishLight);
#endif
 if(id!=0){vec4 texel=texture(maps,vec3(uv,float(id)),-.38*(1.-smoothstep(14.,48.,distance(P,eye))));if((mat&1024)!=0&&texel.a<.263)discard;c*=texel.rgb;}
#ifndef QUICK
 c=c*reliefGain+finishLight;
#endif
 if(waters.x>0&&id==waters.y){
  vec2 bend=vec2(0.);
  if(low!=1&&materialLayers.w>0){
   bend=texture(maps,vec3(uv*vec2(1.8,.53)-vec2(.03,.59)*time,float(materialLayers.w))).rg-.502;
   uv.x+=.073*bend.r+.017*bend.g;
  }
  vec3 f=texture(maps,vec3(uv-vec2(0.,time*1.21),float(id))).rgb;
  vec3 g=texture(maps,vec3(uv*vec2(1.85,1.325)+vec2(.19,-time*1.86),float(id))).rgb;
  float crest=smoothstep(.59,.89,g.g+.56*bend.y);
  vec3 plunging=C*(f*.51+g*.432)*mix(vec3(.76,.93,1.02),vec3(1.18,1.09,1.08),crest);
  return (plunging+vec3(.19,.22,.23)*crest)*(climate>=6?.18:wet==1?.61:1.);
 }
 if(waters.x>0&&id==waters.x){
  vec2 a=texture(maps,vec3(P.xz*vec2(.16,.52)+time*vec2(.078,-.057),1.)).rg-vec2(.456);
  if(materialLayers.w>0&&low!=1){
   vec3 flicker=texture(maps,vec3(P.xz*.138+vec2(-.093,.036)*time,float(materialLayers.w))).rgb-.502;
   a+=flicker.rg*.76;
   c*=1.+.28*flicker.b;
  }
  vec3 r=reflect(d,normalize(vec3(a.x*.164,1.,a.y*.155)));
  vec3 reflected=capturing==0?sceneReflection(P,r):ambientSky(r);
  vec3 lake=mix(c*(climate>=6?.18:1.),reflected,.24+.61*pow(sat(1.+d.y),2.));
  if(climate<2)lake+=vec3(.88,.74,.53)*pow(sat(dot(r,sun)),347.)*.68;
  return lake;
 }
 if(id==poolMap){
  vec2 a=texture(maps,vec3(uv.yx*.44+time*vec2(.051,-.022),float(id))).rg-vec2(.14,.72);
  if(materialLayers.w>0&&low!=1){
   vec3 ripple=texture(maps,vec3(P.xz*.22+time*vec2(.08,.036),float(materialLayers.w))).rgb-.502;
   vec3 returnFlow=texture(maps,vec3(P.zx*.15-time*vec2(.055,.035),float(materialLayers.w))).rgb-.502;
   a+=.28*(ripple.xy+returnFlow.yx);
   float caustic=1.-smoothstep(.018,.15,abs(ripple.z+returnFlow.z));
   c*=1.+.26*caustic-.09;
  }
  vec3 r=reflect(d,normalize(vec3(a.x*.43,1.,a.y*.38)));
  c=mix(c,ambientSky(r),.12+.58*pow(sat(1.+d.y),3.));
  c+=vec3(.89,.64,.35)*pow(sat(dot(r,sun)),176.);
 }
 if((mat&65536)!=0){
  if(mode==1&&cabin==1){
   float light=climate>=6?.51:climate>=3?.75:.98;
   float up=smoothstep(.53,1.13,P.y-bodyFrame.y);
   c*=mix(vec3(.6,.64,.71),vec3(1.07,1.03,.99),up)*light;
  }
  return c;
 }
 float lit=sunlit;
 if(wet==1)lit=.22+lit*.19;
 if((mat&512)==0){
  if(climate==2)lit=.39+.08*lit;
  if(climate==1)c*=vec3(1.,1.066,1.17);
  if(climate==5){lit=.06;c*=vec3(.57,.61,.77);}
  if(climate==4)c*=vec3(.69,.78,.83);
 }
 if((mat&512)==0)c*=mix(vec3(.543,.639,.852),vec3(1.145,1.023,.881),lit);
#ifndef QUICK
 // Neighbouring alpha gives thin outer leaves a sunward rim and separates
 // overlapping leaf clusters without offsetting the silhouette.
 if(surfaceBase>0&&(mat&1024)!=0&&float(id)>=wind.x&&float(id)<=wind.y&&low!=1&&distance(P,eye)<39.){
  vec2 span=vec2(.0041,.0032);
  vec4 edge=texture(maps,vec3(uv+span,float(id)));
  vec4 back=texture(maps,vec3(uv-span,float(id)));
  float nearLeaf=1.-smoothstep(9.,39.,distance(P,eye));
  float fold=clamp(edge.g-back.g,-.43,.43);
  float rim=1.-min(edge.a,back.a);
  c*=1.+nearLeaf*(.52*fold-.084+.18*rim);
  if(climate<5)c+=nearLeaf*lit*(.031*rim+max(fold,0.)*(wet==1?.145:.048))*vec3(.91,1.,.66);
 }
#endif
 // Light through leaf blades warms the sunward edge of the canopy. The
 // forward-scattering lobe is evaluated only for masked leaves. Reuse the scene
 // shadow and sun direction so night, clouds and overlapping boughs dim it.
 if((mat&1024)!=0&&float(id)>=wind.x&&float(id)<=wind.y&&climate<5){
  float forward=sat(dot(d,sun));
  float scatter=sq(sq(forward))*(.28+.72*sq(forward));
  float radiance=lit*scatter*smoothstep(-.04,.074,sun.y);
  c*=vec3(1.)+radiance*vec3(.57,.40,.118)*sat(1.18-c.g);
 }
 if(id>=5&&id<=13){
  vec3 n=normalize(cross(dFdx(P),dFdy(P)));
  vec3 r=reflect(d,n);vec3 k=min(vec3(1.),ambientSky(r));
  c=mix(c,k,.31*smoothstep(.16,.56,c.b)*smoothstep(3.,40.,P.y));
 }
 if(climate>=6&&(mat&512)==0)c=cityLight(c);
 if((mat&524288)!=0){
  float range=low==3?490.:low==1?160.:326.,dist=distance(P,eye);
  if(dist<range)c=mix(room(c,d,id),c,smoothstep(low==3?350.:low==2?250.:low==1?94.:196.,range,dist));
 }
 bool north=abs(P.x)<11.2&&(P.z>1420.&&P.z<1804.||P.z>3684.&&P.z<4004.),west=abs(P.z-2140.)<8.5&&P.x> -1050.&&P.x< -710.;
 bool tunnel=(north||west)&&P.y<(P.z>3600.?54.:north?23.:19.);
 if(tunnel&&(mat&512)==0){
  if(climate>=6)c*=1.95;
  float t=fract((north?P.z-1420.:P.x+1050.)*.125-.38)-.5;
  c=c*vec3(1.35,1.02,.68)*(.55+1.28*t*t)+vec3(.167,.12,.085)*t*t;
 }
 // A second, metre-scaled rock face keeps small boulders and tall cuts
 // at the same grain scale, regardless of the UVs on the coarse meshes.
 if(id==groundFamily.x&&groundFamily.x>0&&low!=1&&distance(P,eye)<290.){
  vec3 face=abs(cross(dFdx(P),dFdy(P)));
  vec2 cut=face.y>max(face.x,face.z)?P.xz:face.x>face.z?P.zy:P.xy;
  vec3 detail=texture(maps,vec3(cut*.281,float(id)),-.23).rgb;
  float strata=texture(maps,vec3(cut*vec2(.007,.056),1.)).r-.47;
  c*=1.+(detail-vec3(.565,.534,.506))*.91+strata*.68;
  c*=mix(vec3(.57,.68,.66),vec3(1.),smoothstep(-5.88,-4.54,P.y+.72*strata));
 }
 bool coastTile=id==groundMaps.y;
 bool roughGrass=id==groundMaps.x;
 if(groundMaps.x>0&&(coastTile||roughGrass||id==3)){
  vec2 local=P.xz*mat2(.618,.786,-.786,.618);
  float dist=distance(P,eye);
  float broad=texture(maps,vec3(local*(roughGrass?.0058:.0141),1.)).r-.47;
  float fade=low==1?0.:1.-smoothstep(33.,low>=2?139.:82.,dist);
  if(coastTile){
   // Height from the aerial scan shifts the detail and tilts each crest.
   // At the top of the tide these wind ridges flatten into wet sand.
   float shelf=P.z-tideLine;
   float wetSand=1.-smoothstep(.94,12.6+14.*broad,shelf);
   float relief=0.;
   vec2 ripple=vec2(0.);
   if(fade>0.&&materialLayers.y>0){
    vec3 dune=texture(maps,vec3(P.xz*.157+vec2(.031,.049)*broad,float(materialLayers.y)),-.24).rgb-.5;
    relief=dune.z;
    ripple=dune.xy*fade*(1.-.76*wetSand);
    float grit=texture(maps,vec3(local*.82+d.xz*relief*.064,float(id)),-.33).g-.74;
    c*=1.+fade*(grit*.99+.094*relief)+lit*dot(sun.xz,ripple)*(.86-1.12*broad);
   }else if(fade>0.)c*=1.+(texture(maps,vec3(local*.82,float(id))).g-.73)*fade;
   c*=1.+broad*.51;
   if(P.z< -2822.&&abs(P.x)<1501.){
    // Remove the coarse strand color steps before the continuous tide.
    if(C.r-C.b>.008)c/=max(.85,C.r);
    else if(fade>0.){
     // Compacted tire strips have neutral tints. Retain their fade and
     // add tread shadows plus a narrow bank of displaced sand.
     float flank=abs(fract(uv.x/.095)-.5);
     float tread=sin(uv.y*145.+flank*8.);
     c*=1.+(.073*tread+.182*smoothstep(.33,.49,flank))*fade*sat(4.*(1.-C.r));
    }
    if(shelf<17.&&materialLayers.w>0&&dist<202.){
     vec3 r=reflect(d,normalize(vec3(ripple.x,1.,ripple.y-.068)));
     vec3 sky=ambientSky(vec3(r.x,abs(r.y),r.z));
     float fres=pow(sat(1.+d.y),3.);
     c=mix(c,c*vec3(.699,.636,.57)+(.047+.30*fres)*sky,wetSand);
     if(shelf<5.4)c=strandFoam(c,P.xz,dist,relief);
    }else c*=mix(vec3(1.),vec3(.79,.749,.739),wetSand);
   }
  }else{
   // Broad dry runs are oblique to field boundaries and continuous from
   // one terrain sector into the next. The underlying crop tints survive.
   c*=1.+broad*(roughGrass?.81:.52);
   if(materialLayers.z>0&&low!=1){
    vec2 soilUV=local*.036+vec2(.074,-.059)*broad;
    float run=texture(maps,vec3(soilUV,1.)).r-.47;
    float erosion=smoothstep(.079,.354,broad+run*.68);
    c*=1.+run*.44;
    c*=mix(vec3(.988,.945,1.018),vec3(1.28,1.01,.85),erosion*(roughGrass?1.:.55));
    if(fade>0.){
     vec3 loam=texture(maps,vec3(local*.213,float(materialLayers.z)),-.26).rgb;
     float detail=texture(maps,vec3(local.yx*.544,float(groundMaps.x)),-.32).g-.72;
     float exposed=sat(erosion+.74*(loam.g-.46))*(roughGrass?.83:.32)*fade;
     // Soil replaces foliage in the bare patches. It inherits the light
     // on the field, so wet mud stays shaded under trees and at night.
     vec3 dirt=loam*(wet==1?vec3(.69,.63,.59):vec3(.99,.95,.96))*(c.g/.424);
     c=mix(c,dirt,exposed);
     c*=1.+fade*(detail*1.22+.41*(loam.g-.43));
    }
   }else if(fade>0.)c*=1.+(texture(maps,vec3(local*.57,float(id))).g-(roughGrass?.72:.45))*fade;
   // Resolve distinct blades near the camera. View-dependent offsets give
   // the leaning tips depth above dark roots. Use the same derivatives on
   // both taps so the pattern converges cleanly at highway speed.
   if(bladeMap>0&&dist<45.){
    vec2 meadow=local*(roughGrass?.674:.97);
    float detailFade=1.-smoothstep(6.,low==1?18.:45.,dist);
    vec2 dx=dFdx(meadow),dy=dFdy(meadow);
    float shade=texture(maps,vec3(local.yx*.093,1.)).g-.46;
    vec2 drift=vec2(broad*.39,shade*.42);
    vec3 stem=textureGrad(maps,vec3(meadow+drift,float(bladeMap)),dx,dy).rgb;
    if(low!=1&&dist<24.){
     vec2 look=(d.xz*mat2(.618,.786,-.786,.618))/max(.26,abs(d.y));
     vec2 lift=look*(roughGrass?.039:.023)*(1.-smoothstep(8.,24.,dist));
     vec3 tips=textureGrad(maps,vec3(meadow+drift-lift*(.58+stem.g*.42),float(bladeMap)),dx,dy).rgb;
     stem=mix(stem,tips,smoothstep(.32,.84,tips.y)*.79);
    }
    float straw=smoothstep(.29,.87,stem.b+.27*shade+.42*broad);
    float blade=(stem.r-.63)*1.37+(stem.g-.55)*.26+shade*.37;
    float rim=pow(1.-abs(d.y),3.)*lit*max(0.,stem.g-.48);
    vec3 warm=vec3(1.43,1.056,.74);
    vec3 tint=mix(vec3(.947,1.056,.988),warm,straw);
    c*=mix(vec3(1.),tint*clamp(1.+blade,.32,1.95),detailFade);
    c+=vec3(.16,.19,.066)*rim*detailFade;
   }
  }
 }
 if((mat&256)!=0){
  vec2 off=P.xz-car.xz;
  vec3 grain=vec3(0.,1.,0.);
  float polish=1.;
  if(materialLayers.x>0&&id==groundFamily.y&&low!=1&&distance(P,eye)<72.){
   vec3 chips=texture(maps,vec3(P.xz*.44,float(materialLayers.x)),-.25).rgb;
   float wear=1.-smoothstep(.24,.49,chips.g+.18*chips.r);
   c*=1.-(wear*.56+.082*chips.b)*(1.-smoothstep(22.,72.,distance(P,eye)));
  }
  if(low!=1&&roadMaps.y>0&&(id==roadMaps.x||id==pavingID)){
   float dist=distance(P,eye);
   vec4 sampleMat=texture(maps,vec3(uv,float(id==roadMaps.x?roadMaps.y:roadMaps.z)),-.29);
   float close=1.-smoothstep(16.,low>=2?88.:51.,dist);
   vec2 slope=(sampleMat.rg-.502)*.86*close;
   grain=normalize(vec3(slope.x,1.,slope.y));
   polish=clamp(1.+(.79-sampleMat.b)*2.36*close,.57,1.58);
   c*=1.-(1.-sampleMat.a)*.55*close+lit*dot(sun.xz,slope)*.91;
   vec2 a=P.xz*mat2(.873,.487,-.487,.873);
   float aged=texture(maps,vec3(a*.017,1.)).r-.47;
   if(id==pavingID&&surfaceBase>0&&close>0.){
    // The narrow concrete arrises and damp recess share one world grid,
    // so adjoining footpath quads never break up a slab.
    vec2 slab=abs(fract(P.xz/1.56+.5)-.5)*1.56;
    float joint=min(slab.x,slab.y);
    float aa=min(.038,.00085*dist);
    float gap=1.-smoothstep(.005,.012+aa,joint);
    float bevel=1.-smoothstep(.009,.027+aa,joint);
    vec2 edge=slab.x<slab.y?vec2(1.,0.):vec2(0.,1.);
    edge*=sign(fract(P.xz/1.56)-.5);
    float power=close*(1.-smoothstep(7.,28.,dist));
    c*=1.+power*(.16*(bevel-gap)*dot(edge,normalize(sun.xz+vec2(.001)))-.41*gap);
    grain=normalize(grain+vec3(edge.x,0.,edge.y)*power*bevel*.37);
    polish*=1.+.24*power*gap;
   }
   c*=1.+aged*.41;
   if(id==roadMaps.x){
    // Align the rubber with the local roadway. Runway touchdown zones
    // use long paired deposits instead of the street's 4.5 m wheel paths.
    float x=abs(P.x),z=P.z;
    float ap=min(abs(P.x-airports.x),abs(P.x-airports.y));
    bool airport=ap<2350.&&abs(z-airports.z-52.)<2152.;
    float strip=0.,threshold=0.;
    if(airport)for(int j=0;j<4;j++){
     vec3 rw=runways[j];
     float side=abs(z-airports.z-rw.x);
     if(side<rw.z*.5&&ap<rw.y*.5){
      strip=side;
      threshold=rw.y*.5-ap;
      break;
     }
    }
    bool deck=(mat&1048576)!=0||(x<432.&&z>178.&&z<509.);
    bool track=P.x< -1500.&&z>=509.&&z<3510.;
    bool town=x<515.&&z> -597.&&z<178.;
    bool suburban=x<1440.&&z>=509.&&z<1028.;
    bool freeway=x<11.||abs(x-420.)<11.;
    float wear=0.,weather=.66;
    if(threshold>0.){
     float end=smoothstep(144.,273.,threshold)*(1.-smoothstep(440.,829.,threshold));
     float tread=abs(strip-3.93-aged*.73);
     wear=(.43+.57*end)*(1.-smoothstep(.22,2.71,tread));
     c*=vec3(.874,.89,.917)*(1.-wear*.25);
     weather=.32;
    }else if(deck){
     float gap=abs(mod(z+8.,16.)-8.);
     c*=vec3(1.28,1.27,1.24)*(1.-.385*(1.-smoothstep(.027,.085,gap))*close);
     weather=.3;
    }else if(track){
     wear=.56*(1.-smoothstep(.27,1.23,abs(abs((uv.x-1.)*8.+aged*3.)-.94)));
     weather=.27;
     c*=vec3(.84,.855,.895);
    }else if(town||suburban){
     vec2 lanes=abs(mod(P.xz-vec2(0.,suburban?516.:0.)+42.,84.)-42.);
     float tread=abs(abs(mod(min(lanes.x,lanes.y),4.5)-2.25)-.91+.25*aged);
     wear=(1.-smoothstep(.04,.61,tread))*smoothstep(8.,16.,max(lanes.x,lanes.y));
     if(suburban){
      bool estate=P.x>587.;
      c*=estate?vec3(.876,.887,.911):vec3(1.145,1.09,1.04);
      weather=estate?.21:.62;
     }
    }else if(airport){
     weather=.33;c*=vec3(1.115,1.123,1.128);
    }else if(freeway){
     weather=.39;c*=vec3(.89,.91,.93);
     float tread=abs(abs(mod(x,4.5)-2.25)-.87+.29*aged);
     wear=1.-smoothstep(0.,.67,tread);
    }else{
     weather=1.;c*=vec3(1.17,1.10,1.04);
    }
    if(materialLayers.x>0){
     vec3 distress=texture(maps,vec3(a*.071,float(materialLayers.x)),-.25).rgb;
     float stain=smoothstep(.38,.78,distress.b+.34*aged);
     weather*=sat(.68+2.6*aged);
     c*=1.+weather*((distress.r-.48)*.86-.219*stain+.42*(distress.g-.51));
     polish+=weather*(.63*stain+.54*(distress.b-.29));
     wear*=.84+.34*distress.g;
    }
    if(close>0.){
     float aggregate=texture(maps,vec3(a*.697,float(id)),-.36).g-.29;
     c*=1.+aggregate*1.28*close;
    }
    c*=1.-.128*wear;polish+=.246*wear;
   }
  }
  if(wet==1&&!tunnel&&((mat&131072)!=0||id==pavingID)){
#ifdef QUICK
   c=mix(c*.78,sceneReflection(P,reflect(d,grain)),.32*moisture.x);
#else
   c=mix(c,soaked(c,d,distance(P,eye),id==pavingID,polish,grain),moisture.x);
#endif
  }else if((mat&131072)!=0){
   if(cityGlow>0.&&P.z<178.&&!tunnel){
    float rip=texture(maps,vec3(P.xz*.126,1)).r-.46;
    vec3 r=reflect(d,normalize(vec3((c.r-.28)*.092,1.,rip*.072)));
    float shine=cityGlow*(1.-smoothstep(113.,178.,P.z))*(1.-smoothstep(14.,68.,distance(P,eye)));
    float glint=.042+.18*pow(sat(1.+d.y),4.);
    c+=max(vec3(0.),sceneReflection(P,r)-.10)*glint*shine*(.72+sat(3.*rip));
   }else if(climate<2&&!tunnel){
    float spec=max(0.,dot(reflect(d,grain),sun));
    c+=vec3(.629,.351,.145)*pow(spec,clamp(polish*164.,92.,285.))*lit*polish*clamp((c.r-.074)*4.68,0.,1.31)+vec3(.095,.077,.086)*sat(1.+d.y*3.);
   }
  }
  vec2 right=vec2(heading.y,-heading.x);
  float along=dot(off,heading),side=abs(dot(off,right));
  float layer=(mat&1048576)!=0?1.:0.;
  float delta=abs(P.y-bodyFrame.y-dot(off,groundSlope));
  bool sameRoad=layer==axleLight.w;
  vec2 tire=vec2(side-axleLight.x,abs(along)-axleLight.y);
  if(flying==0&&sameRoad&&delta<.85)c*=1.-.71*sat(1.-dot(tire,tire)*7.);
  if(flying==0&&lampsOn==1&&along>1.65&&along<63.&&delta<1.1+along*.041&&(sameRoad||delta<.48)){
   float t=along-1.65;
   vec2 r=vec2(side-axleLight.z-.036*t,side+axleLight.z+.036*t);
   vec2 u=r/(.52+.122*t),v=r/(1.18+.29*t);
   vec2 lobes=.7*exp2(-1.64*u*u)+.29*exp2(-1.65*v*v);
   if(contactAxis.z+contactAxis.w>0.)
    lobes*=1.-(dot(off,right)<0.?contactAxis.zw:contactAxis.wz);
   float gain=smoothstep(.0,2.65,t)*(1.-smoothstep(31.,61.,t))/(1.+.0021*t*t);
   c+=vec3(.79,.819,.85)*gain*(lobes.x+lobes.y)*(climate>3||tunnel?.89:.39);
  }
  if(flying==0&&max(abs(off.x),abs(off.y))<63.8){
   vec4 light=textureLod(beams,vec2(off.x/128.+.5,(off.y/128.+.5+layer)*.5),0.);
   c=c*(1.-light.a)+light.rgb;
  }

 }
 // Spill the two low beams onto nearby walls, signs and shop fronts.
 if(flying==0&&lampsOn==1&&mode!=1&&capturing==0&&(mat&768)==0){
  vec2 q=P.xz-car.xz;
  float l=dot(q,heading),y=P.y-bodyFrame.y-dot(q,groundSlope);
  if(l>1.9&&l<48.&&y>-.42&&y<3.5){
   float side=abs(dot(q,vec2(heading.y,-heading.x)));
   float cone=(side-axleLight.z)/(.58+l*.205);
   float cutoff=1.-smoothstep(.74+l*.017,1.14+l*.034,y);
   float gain=cutoff*exp2(-cone*cone*1.66)*smoothstep(1.9,3.,l)*(1.-smoothstep(20.,48.,l))/(1.+.006*l*l);
   gain*=1.-(dot(q,vec2(heading.y,-heading.x))<0.?contactAxis.z:contactAxis.w);
   c+=vec3(.66,.71,.78)*gain*(climate>=5||tunnel?.88:.27);
  }
 }
 // Receive aircraft shadows on the actual landing surface. Vertices
 // above the apron, emissive lights and the aircraft itself stay clear.
 if(castCount>0&&abs(P.y-34.86)<.14){
  float shade=0.;
  for(int i=0;i<castCount;i++){
   vec4 box=castBox[i];
   vec2 uv=(P.xz-box.xy)*box.z+.5;
   if(box.w<=0.||any(lessThanEqual(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))continue;
   float side=i==0?512.:128.;
   vec2 origin=i==0?vec2(0.):vec2(float((i-1)%4)*128.,512.+float((i-1)/4)*128.);
   vec2 st=(origin+clamp(uv*side,.5,side-.5))/vec2(512.,896.);
   shade=max(shade,textureLod(castMap,st,0.).r*box.w);
  }
  c*=1.-vec3(1.,.93,.82)*shade;
 }
 // Long clear sightlines across the eastern lakes. The city retains
 // its shorter blend, which conceals the edge of streamed blocks.
 float density=flying==1?.000061:low==1?.00205:wet==1?(low>=2?.00086:.0011):low==3?.000256:low==2?.000344:.00048;
 if(flying==0&&eye.x>airports.y+2150.){
  float reach=smoothstep(4350.,6250.,eye.x-airports.y)*smoothstep(4200.,5950.,P.x-airports.y);
  density=mix(density,wet==1?.00068:low==1?.00024:low==3?.000132:.000177,reach);
 }
 float fog=sat((distance(P,eye)-12.)*density);fog*=1.53-.53*fog;
 if(climate>=6)return mix(c,vec3(.169,.208,.349),sat(fog*1.5));
 if(climate==2){float z=distance(P,eye);return mix(c,vec3(.804,.827,.84),sat(z/(z+93.)*1.33));}
 if(climate==4)return mix(c,vec3(.522,.588,.655),sat(fog*1.65));
 if(climate==5)return mix(c,vec3(.56,.443,.60),sat(fog*1.42));
 if(climate==1)return mix(c,vec3(.8,.92,.97),fog);
 return mix(c,wet==1?vec3(.605,.69,.771):vec3(1.,.737,.574),fog);
}
void main(){
 if(mode==8){
  // Depth-tested race smoke and flame slices, sorted back to front.
  vec4 puff=texture(maps,vec3(T.xy,float(mat)));
  frag=vec4(C*puff.rgb,T.z*puff.a);
  return;
 }
 if(lightPass==1){
  if((mat&8192)!=0||(mat&2048)!=0)discard;
  if((mat&1024)!=0&&texture(maps,vec3(T.xy,float(mat&255))).a<.31)discard;
  frag=vec4(1.);
  return;
 }
 bool glass=(mat&8192)!=0;
 if(glass!=(glassPass==1))discard;
 if(mirrorOn<0&&mode!=2&&(P.y<surfaceY+.09||(mat&256)!=0))discard;
 if(seaPhase<0&&mode!=2&&((mat&2048)!=0||P.y< -5.99))discard;
 float sunlit=1.;
 if(baySize.x==0.&&mode!=2&&(mat&512)==0&&climate<5)sunlit=shadow(P);
 if(capturing!=0&&mode!=2){
  if((mat&262144)!=0){
   frag=vec4(signals[(mat>>21)&1]==((mat>>19)&3)?C*1.2:vec3(.08),1.);return;
  }
  if((mat&2048)!=0){frag=vec4(.17,.33,.44,1.);return;}
  if((mat&4096)!=0){frag=vec4(C*.78,1.);return;}
  int id=mat&255;
  vec4 q=vec4(C,1.);
  if(id!=0)q*=texture(maps,vec3(T.xy,float(id)));
  if((mat&1024)!=0&&q.a<.26)discard;
  vec3 tint=q.rgb*((mat&512)!=0?vec3(1.):mix(vec3(.56,.65,.84),vec3(1.1,1.,.93),wet==1?.25:sunlit));
  if(climate>=6&&(mat&512)==0)tint=cityLight(tint);
  if(climate==5&&(mat&512)==0)tint*=vec3(.46,.5,.65);
  if((mat&524288)!=0&&distance(P,eye)<45.)tint=room(tint,normalize(P-eye),id);
  frag=vec4(tint,1.);return;
 }
 vec3 rgb=renderSurface(sunlit);
 if(scuff.z>.035&&mode==1&&mat==4096){
  // Paint transfer follows the strongest impact in body space. Narrow
  // lines expose substrate at the centre and fade at grazing distances.
  vec2 local=vec2(dot(P.xz-car.xz,vec2(heading.y,-heading.x)),dot(P.xz-car.xz,heading));
  float u=dot(local-scuff.xy,vec2(contactAxis.y,-contactAxis.x));
  float y=abs(P.y-bodyFrame.y)-dot(local,bodyFrame.xz)-.505;
  float across=max(abs(u)-scuff.w*.52,0.)/(.18+scuff.z*.48);
  float zone=1.-smoothstep(.2,1.,across*across+y*y*8.1+dot(local-scuff.xy,contactAxis.xy)*.19);
  zone*=1.-smoothstep(.57,.97,abs(dot(local-scuff.xy,contactAxis.xy)));
  if(zone>0.){
   float wave=y+.043*u+.009*sin(u*12.+sin(y*26.));
   float ridges=.5+.5*sin(wave*287.+3.*sin(wave*64.));
   float scrape=zone*min(1.,.32+scuff.z)*(1.-smoothstep(10.,23.,distance(P,eye)));
   vec3 worn=mix(rgb*.43+vec3(.045),vec3(.53,.53,.51)*(.58+.42*sunlit),smoothstep(.69,.975,ridges));
   rgb=mix(rgb,worn,scrape*(.27+.63*ridges));
  }
 }
 if(lightPass==2){
  vec3 ray=normalize(P-eye);
  float falloff=.245/(1.+4.8*P.y*P.y);
  rgb=mix(studioRay(eye,ray,false),min(rgb,vec3(.91)),falloff);
 }
#ifndef QUICK
 if(flying==1&&mode!=2)rgb=flightCloud(rgb,normalize(P-eye),distance(P,eye));
#endif
 if(baySize.x==0.&&climate<2){
  vec2 uv=(gl_FragCoord.xy-vec2(0.,float(max(0,capturing-1))*lens.y)-.5*lens.xy)/lens.z;
  if(flying==1)uv=mat2(bank.y,-bank.x,bank.x,bank.y)*uv;
  float z=view.w+uv.y*view.z;
  vec3 r=normalize(vec3(uv.x*view.y+z*view.x,uv.y*view.w-view.z,z*view.y-uv.x*view.x));
  rgb+=vec3(1.,.495,.125)*.00136/max(.005,1.006-dot(r,sun))*smoothstep(5.,95.,distance(P,eye));
 }
 float alpha=1.;
 if(glass){float fr=1.-abs(dot(normalize(P-eye),normalize(T)));alpha=((mat&512)!=0?.24:glassShade==2?.82:glassShade==1?.327:.127)+.48*fr*fr;}
 if(glass&&(mode==5||mode==6)){
  float fresnel=1.-abs(dot(normalize(P-eye),normalize(T)));
  alpha=min(.94,-enamelBase.w+.54*fresnel*fresnel);
 }
 if(capturing==0&&exposure>0.){
  rgb*=exposure;
  vec3 hi=max(rgb-.824,vec3(0.));
  rgb=min(rgb,vec3(.824))+hi/(1.+3.65*hi);
 }
 frag=vec4(rgb,alpha);
}`
async function graphics(stage=async()=>{},compact=false,register=()=>{}){
 const surface=$('gpu')
 const gl=surface.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
 register(gl)
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<(compact?4096:6144))return null
 // Software GL can queue multiple seconds of triangles on systems without
 // hardware acceleration. Prefer the depth-culled WebAssembly renderer there.
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 if(info&&/swiftshader|llvmpipe|softpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))return null
 await stage('COMPILING LIGHTING',87)
 // Query capabilities before asking the driver to link any large programs.
 const msSupported=!compact&&gl.getParameter(gl.MAX_SAMPLES)>=4
 let ext=gl.getExtension('EXT_texture_filter_anisotropic')
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const multi=gl.getExtension('WEBGL_multi_draw')
 const maxFiltering=ext?gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT):1
 const parallel=gl.getExtension('KHR_parallel_shader_compile')
 // Submit compilation before uploading the world. Avoid link-status and
 // location queries (both may block the main thread) while the GPU works.
 function link(source,vertex=vertexShader){
  const program=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,source]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,code);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program);gl.flush()
  return program
 }
 const quick=()=>link(fragmentShader.replace('#version 300 es','#version 300 es\n#define QUICK 1'))
 const backup=parallel?quick():null
 const full=link(fragmentShader)
 // Filter the 3D image only. Text, gauges and map stay on the overlay.
 const edgeVertex=`#version 300 es
 layout(location=0) in vec3 position;
 void main(){gl_Position=vec4(position.xy,0.,1.);}`
 const edgeFragment=`#version 300 es
 precision highp float;
 uniform highp sampler2D frameColor;
 out vec4 color;
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){
  vec2 px=1./vec2(textureSize(frameColor,0)),uv=gl_FragCoord.xy*px;
  vec3 base=texture(frameColor,uv).rgb;
  float m=luma(base);
  float nw=luma(textureOffset(frameColor,uv,ivec2(-1,1)).rgb);
  float ne=luma(textureOffset(frameColor,uv,ivec2(1,1)).rgb);
  float sw=luma(textureOffset(frameColor,uv,ivec2(-1,-1)).rgb);
  float se=luma(textureOffset(frameColor,uv,ivec2(1,-1)).rgb);
  float lo=min(m,min(min(nw,ne),min(sw,se))),hi=max(m,max(max(nw,ne),max(sw,se)));
  if(hi-lo<max(.037,hi*.105)){color=vec4(base,1.);return;}
  vec2 tangent=vec2(sw+se-nw-ne,nw+sw-ne-se);
  float damp=max(.008,(nw+ne+sw+se)*.03125);
  tangent=clamp(tangent/(min(abs(tangent.x),abs(tangent.y))+damp),-7.,7.)*px;
  vec3 a=.5*(texture(frameColor,uv-tangent/6.).rgb+texture(frameColor,uv+tangent/6.).rgb);
  vec3 b=.5*a+.25*(texture(frameColor,uv-.5*tangent).rgb+texture(frameColor,uv+.5*tangent).rgb);
  float y=luma(b);
  color=vec4(mix(base,y<lo||y>hi?a:b,.86),1.);
 }`
 const edge=link(edgeFragment,edgeVertex)
 const edgeTarget=gl.createFramebuffer(),pixels=gl.createTexture(),edgeDepth=gl.createRenderbuffer()
 let edgeW=0,edgeH=0,edgeOK=true,edgeLoc
 // Resolve subpixel geometry before the contrast filter. Keep the other
 // passes single-sampled and release the extra buffers on lower tiers.
 let ms=null,msFailed=false
 function dropSamples(){
  if(!ms)return
  gl.deleteFramebuffer(ms.fb)
  gl.deleteRenderbuffer(ms.rgb);gl.deleteRenderbuffer(ms.z)
  ms=null
 }
 function beginSamples(){
  const wants=msSupported&&!msFailed&&w*h<=3700000&&(profile()===4||profile()<0&&ultra)
  if(!wants){dropSamples();return}
  if(ms&&ms.w===w&&ms.h===h){gl.bindFramebuffer(gl.FRAMEBUFFER,ms.fb);return}
  dropSamples()
  ms={w,h,fb:gl.createFramebuffer(),rgb:gl.createRenderbuffer(),z:gl.createRenderbuffer()}
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms.fb)
  for(const [buf,fmt,point] of [[ms.rgb,gl.RGBA8,gl.COLOR_ATTACHMENT0],[ms.z,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){
   gl.bindRenderbuffer(gl.RENDERBUFFER,buf)
   gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,fmt,w,h)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,point,gl.RENDERBUFFER,buf)
  }
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
   gl.bindFramebuffer(gl.FRAMEBUFFER,edgeTarget);dropSamples();msFailed=true
  }
 }
 function startEdges(){
  if(!edgeOK)return false
  if(edgeLoc===undefined){
   if(parallel&&!ready(edge))return false
   if(!linked(edge)){edgeOK=false;return false}
   edgeLoc=gl.getUniformLocation(edge,'frameColor')
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,edgeTarget)
  if(edgeW!==w||edgeH!==h){
   edgeW=w;edgeH=h
   gl.activeTexture(gl.TEXTURE13);gl.bindTexture(gl.TEXTURE_2D,pixels)
   for(let key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
   for(let key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pixels,0)
   gl.bindRenderbuffer(gl.RENDERBUFFER,edgeDepth)
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,edgeDepth)
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);edgeOK=false;return false
   }
  }
  beginSamples()
  return true
 }
 function resolveEdges(){
  if(ms){
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,edgeTarget)
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.disable(gl.DEPTH_TEST);gl.useProgram(edge)
  gl.uniform1i(edgeLoc,13);bind(back);gl.drawArrays(gl.TRIANGLES,0,3)
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
 }
 const samplers=[],u={},names='baySize axleLight groundSlope rigidShell bodyFinish duoPaint eye car localEye bodyFrame view lens heading mode paintLine flying bank wet cityGlow time brake low signals paint maps shadows coast alpine boxes env glassPass capturing climate glassShade cabin roomFirst poolMap dashSpeed lampsOn street ocean beams seaPhase mirrorOn surfaceY pavingID roadMaps groundMaps bladeMap surfaceBase groundFamily materialLayers airports runways waters drainage asphaltMirror wakeMap cycle solar moon wind moisture exposure indicators lightPass shadowBox sunSlope sunlightDepth closeBox outerBox shadowSize scuff contactAxis flightClip livery enamelBase airPose rivalRig castMap castBox castCount'.split(' ')
 for(const key of names)u[key]=key
 function textureUnit(index,target,loc){
  let t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(target,t);samplers.push([loc,index])
  for(let flt of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,flt,gl.NEAREST)
  return t
 }
 let tex=gl.TEXTURE_2D_ARRAY;textureUnit(0,tex,u.maps)
 const side=compact?256:512
 // Layer zero is never a colour texture. A single row maps the final,
 // dynamically allocated material IDs to profile, strength, roughness and UV
 // repeat. All other texels in this layer are unused, even during capture.
 const withSurfaces=typeof reliefAtlas!=='undefined'&&reliefAtlas&&
  images.length+16<=gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS)
 const surfaceBase=withSurfaces?images.length:0
 gl.texStorage3D(tex,compact?9:10,gl.RGBA8,side,side,images.length+(withSurfaces?16:0))
 if(withSurfaces){
  const lookup=new Uint8Array(256*4)
  function assign(id,slot,strength,roughness,repeats=1){
   if(id>0&&id<256)lookup.set([slot+1,round(255*strength),round(255*roughness),round(8*repeats)],id*4)
  }
  assign(rockTex,0,1,.79);assign(bark,1,.95,.86);assign(ringBark,2,.88,.81)
  assign(shingles,3,.96,.68);assign(stucco,4,.68,.87)
  for(let i=0;i<glass.length;i++){
   const brick=i===3||i===4,masonry=i===2||i===7
   assign(glass[i],brick?5:masonry?10:14,brick?.84:masonry?.66:.22,brick?.82:masonry?.75:.36,brick?5:2)
  }
  assign(lawn,6,.52,.85);assign(fieldTex,6,.73,.86);assign(beachSand,7,.59,.86)
  assign(stone,10,.97,.78);assign(hedging,11,.92,.8)
  assign(cedar,12,.83,.68);assign(siding,12,.56,.55);assign(walnut,12,.79,.47)
  assign(dashWalnut,12,.49,.29);assign(hideGrain,13,.69,.66)
  assign(weave,14,.48,.43);assign(freightFinish,14,.72,.52)
  assign(rollup,14,.38,.48);assign(vent,14,.59,.49)
  assign(ironCover,14,.74,.54);assign(drainageGrid,14,.58,.5)
  assign(tiles,15,.91,.43);assign(frontage,4,.46,.76,5)
  for(let i=1;i<images.length;i++)if(images[i].relief)assign(i,...images[i].relief)
  gl.texSubImage3D(tex,0,0,0,0,256,1,1,gl.RGBA,gl.UNSIGNED_BYTE,lookup)
 }
 const aux=document.createElement('canvas');aux.width=aux.height=side
 const b=aux.getContext('2d',{willReadFrequently:true})
 const staging=document.createElement('canvas')
 const stagePixels=staging.getContext('2d',{willReadFrequently:true})
 function upload(i,live=false){
  let source=images[i]
  if(source.signArt&&side>256){
   b.clearRect(0,0,side,side)
   b.save();b.scale(side/256,side/256);source.signArt(b,256);b.restore();source=aux
  }else if(!live&&source.width>=side){
   // The smaller atlas can use the prefiltered mip level directly.
   let start=E.surface(i)
   for(let n=source.width;n>side;n>>=1)start+=4*n*n
   source=new Uint8Array(E.memory.buffer,start,side*side*4)
  }else if(source.width!==side){
   if(!live){
    const n=source.width
    if(staging.width!==n||staging.height!==n)staging.width=staging.height=n
    const pixels=new Uint8ClampedArray(E.memory.buffer,E.surface(i),4*n*n)
    stagePixels.putImageData(new ImageData(pixels,n,n),0,0)
    source=staging
   }
   b.clearRect(0,0,side,side);b.drawImage(source,0,0,side,side);source=aux
  }
  gl.texSubImage3D(tex,0,0,0,i,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,source)
 }
 for(let i=1;i<images.length;i++){
  if(i%6===1)await stage('LOADING MATERIALS',89+floor(4*i/images.length))
  upload(i)
  if(i!==panelTex)images[i]=null
 }
 // Keep one independent mip chain per tile. Reuse the diffuse upload
 // canvas. In compact mode this adds 5.33 MiB including all mip levels.
 if(withSurfaces){
  for(let i=0;i<16;i++){
   if(i%4===0)await stage('LIGHTING SURFACES',93)
   b.drawImage(reliefAtlas,i%4*320,(i>>2)*320,320,320,0,0,side,side)
   gl.texSubImage3D(tex,0,0,0,surfaceBase+i,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,aux)
  }
  reliefAtlas=null
 }
 gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(tex)
 if(ext)gl.texParameterf(tex,ext.TEXTURE_MAX_ANISOTROPY_EXT,maxFiltering)
 textureUnit(6,gl.TEXTURE_2D,u.beams)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,384,768)
 for(let flt of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,flt,gl.LINEAR)
 const liveLights=new Uint8Array(E.memory.buffer,E.beams(),384*384*8)
 textureUnit(4,gl.TEXTURE_2D,u.street)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1600,2304,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(E.memory.buffer,E.lightfield(),1600*2304*4))
 for(let flt of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,flt,gl.LINEAR)
 // Halve each axis on phones. The upper median of each 2×2 block
 // preserves solid occluders without turning one leaf into four. Reuse
 // one strip for the city, coast and streamed mountain shadow tiles.
 const stepShadow=compact?2:1
 const smallerDepths=compact?new Uint16Array(3072*192):null
 function shadowRows(ptr,width,rows){
  const src=new Uint16Array(E.memory.buffer,ptr,width*rows)
  if(!compact)return src
  let j=0
  for(let y=0;y<rows;y+=2)for(let i=y*width;i<(y+1)*width;i+=2){
   const a=src[i],b=src[i+1],c=src[i+width],d=src[i+width+1]
   smallerDepths[j++]=max(min(a,b),min(c,d),min(max(a,b),max(c,d)))
  }
  return smallerDepths.subarray(0,j)
 }
 async function shadowAtlas(width,ptr,progress){
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.R16UI,width/stepShadow,6144/stepShadow)
  for(let y=0;y<6144;y+=384){
   if(y%768===0)await stage('LOADING SHADOWS',progress)
   const rows=shadowRows(ptr+y*width*2,width,384)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,y/stepShadow,width/stepShadow,384/stepShadow,gl.RED_INTEGER,gl.UNSIGNED_SHORT,rows)
  }
 }
 textureUnit(8,gl.TEXTURE_2D,u.coast)
 await shadowAtlas(3328,E.coastShadows(),93)
 textureUnit(7,gl.TEXTURE_2D_ARRAY,u.alpine)
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.R16UI,1024/stepShadow,568/stepShadow,SLOTS)
 textureUnit(1,gl.TEXTURE_2D,u.shadows)
 await shadowAtlas(6144,E.atlas(),94)
 let grid=new Float32Array(320*480*4)
 for(let z of [256,430])for(let x of [-11.95,11.95])rayBoxes.push([x-2,-7,z-2.4,255,x+2,65,z+2.4,0])
 for(let [a,b,c,id,d,e,f] of rayBoxes)for(let i=floor(a/21);i<=floor(d/21);i++)for(let j=floor(c/21);j<=floor(f/21);j++){
   let idx=((j+142)*320+i+80)*4;grid.set([a,c,b+E.ground(c),id],idx);grid.set([d,f,e+E.ground(f),0],idx+640)
 }
 textureUnit(2,gl.TEXTURE_2D,u.boxes)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,320,480,0,gl.RGBA,gl.FLOAT,grid)
 let lastPanel=-1,size=320
 const atlas=textureUnit(3,gl.TEXTURE_2D,u.env)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,4*size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 const target=gl.createFramebuffer(),depth=gl.createRenderbuffer(),indices=gl.createBuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,target)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,atlas,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,size,4*size)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Reflection framebuffer')
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 const placeholder=textureUnit(3,gl.TEXTURE_2D,u.env)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 const seaTex=textureUnit(5,gl.TEXTURE_2D,u.ocean)
 for(let v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 textureUnit(11,gl.TEXTURE_2D,u.wakeMap)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,384,384)
 for(let v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR)
 textureUnit(9,gl.TEXTURE_2D,u.drainage)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,filmTile)
 for(let v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR)
 const roadMirror=textureUnit(10,gl.TEXTURE_2D,u.asphaltMirror)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 for(let v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR)
 for(let v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE)
 const roadTarget=gl.createFramebuffer(),roadDepth=gl.createRenderbuffer()
 let mirrorW=0,mirrorH=0

 const seaTarget=gl.createFramebuffer(),seaDepth=gl.createRenderbuffer()
 let seaW=0,seaH=0
 const faceBuffers=Array.from({length:4},()=>gl.createBuffer()),faceCounts=new Uint32Array(4)
 const mainIndices=gl.createBuffer()
 let clipped=null,mainCount=0
 function cityPass(X,Z,A,B,C){
  if(X>7800&&!endless)return
  let k=w*.5/f
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mainIndices)
  if(!clipped||abs(X-clipped.X)>6||abs(Z-clipped.Z)>6||abs(A-clipped.A)+abs(B-clipped.B)>.047||abs(abs(C)-clipped.C)>.03||abs(k-clipped.k)>.05||clipped.low!==low||clipped.ultra!==ultra||clipped.superUltra!==superUltra){
   clipped={X,Z,A,B,C:abs(C),k,low,ultra,superUltra}
   mainCount=E.visibleCity(X,Z,A,B,k*1.13+.115,abs(C)+.055)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(E.memory.buffer,E.elements(),mainCount),gl.DYNAMIC_DRAW)
  }
  bind(fixed);gl.uniform1i(u.mode,0)
  gl.drawElements(gl.TRIANGLES,mainCount,gl.UNSIGNED_INT,0)
 }
 let lastSea=null
 let prevProbe=-1,lastX=1e4,lastZ=1e4,numIndices=0
 const fixed=gl.createBuffer(),cityStride=compact?96:120
 function bind(buf){
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  const packed=compact&&buf===fixed,stride=packed?32:40
  for(let i=0;i<4;i++){
   gl.vertexAttribPointer(i,i===3?1:3,packed&&i===2?gl.UNSIGNED_BYTE:gl.FLOAT,false,stride,i===3?stride-4:i*12)
   gl.enableVertexAttribArray(i)
  }
 }
 // Static tint originates as three bytes. Compact it in the engine's
 // scratch buffer, preserving float positions, normals, UVs and flags.
 function cityData(start,end){
  const v=pack(start,end,0,0)
  if(!compact)return v
  const words=new Uint32Array(v.buffer,v.byteOffset,v.length)
  let j=0
  for(let i=0;i<v.length;i+=10){
   for(let k=0;k<6;k++)words[j++]=words[i+k]
   words[j++]=v[i+6]|v[i+7]<<8|v[i+8]<<16
   words[j++]=words[i+9]
  }
  return words.subarray(0,j)
 }
 function pack(start,end,veh,hood){
  let p=E.pack(start,end,veh,hood)
  return new Float32Array(E.memory.buffer,p,E.batchSize()*30)
 }
 let chunk=0
 for(let item of catalog){
  if(chunk++%16===0)await stage("PREPARING SCENERY",95)
  item.vbo=gl.createBuffer();bind(item.vbo)
  gl.bufferData(gl.ARRAY_BUFFER,pack(item.start,item.end,0,0),gl.STATIC_DRAW)
  if(item.farEnd){
   item.farVbo=gl.createBuffer();bind(item.farVbo)
   gl.bufferData(gl.ARRAY_BUFFER,pack(item.farStart,item.farEnd,0,0),gl.STATIC_DRAW)
  }
  item.ibo=gl.createBuffer()
  item.scratch=new Float32Array(item.transforms.length)
 }
 // Static scenery stays in 128 m cells. Reuse one nearby list for all
 // four reflection views. Streaming freeway props change independently.
 for(let item of catalog){
  item.cells=new Map()
  item.margin=0
  item.reflections=[]
  for(let i=0;i<item.islandCount;i+=4){
   let t=item.transforms,key=floor(t[i]/128)+256*floor(t[i+1]/128)
   let entries=item.cells.get(key)
   if(!entries)item.cells.set(key,entries=[])
   entries.push(i)
   item.margin=max(item.margin,item.radius*hypot(t[i+2],t[i+3]))
  }
 }
 function gatherReflections(X,Z){
  if(X>2500&&!endless)return
  for(let item of catalog){
   let list=item.reflections,m=item.margin,reach=(superUltra?206:ultra?154:86)+m
   // The planar pass can reuse the probe list from a chase camera.
   let d=24+ceil(hypot(reach,reach+m*(1+w/f)+16))
   list.length=0
   if(!endless)for(let i=floor((X-d)/128);i<=floor((X+d)/128);i++)for(let j=floor((Z-d)/128);j<=floor((Z+d)/128);j++){
    let cell=item.cells.get(i+256*j)
    if(cell)for(let index of cell)list.push(index)
   }
   for(let i=item.islandCount;i<item.transforms.length;i+=4)list.push(i)
  }
 }
 function scenery(X,Z,A,B,probe=false,shadowReach=0){
  if(X>(probe?2500:4900)&&!endless)return
  gl.uniform1i(u.mode,3)
  gl.enableVertexAttribArray(4);gl.vertexAttribDivisor(4,1);gl.enableVertexAttribArray(5);gl.vertexAttribDivisor(5,1)
  const pressure=profile()===1?.32:profile()===2?.18:typeof autoRatio==='number'?max(0,1-autoRatio):0
  const threshold=(shadowReach?65:probe?112:low?78:balanced?57:superUltra?27:ultra?34:42)*(1+pressure*2)
  // Keep landmark visibility. Small street props need not follow the skyline
  // draw distance, particularly when the frame budget is already stretched.
  const horizon=(superUltra?2850:2100)*(1-pressure)
  const focus=shadowReach?shadowSide*.56:probe?size*.5:f
  const efficient=profile()===1,medium=profile()===2
  for(let item of catalog){
   let n=0,t=item.transforms
   if(item.scratch.length<t.length*1.25)item.scratch=new Float32Array(5*(t.length/4+512))
   let end=item.scratch.length,buf=item.scratch,selected=probe&&(X-x)**2+(Z-z)**2<400?item.reflections:null
   let count=selected?selected.length:t.length/4
   for(let j=selected||!endless?0:item.islandCount/4;j<count;j++){
    let i=selected?selected[j]:4*j
    let dx=t[i]-X,dz=t[i+1]-Z,r=item.radius*sqrt(t[i+2]**2+t[i+3]**2)
    let d=dx*A+dz*B
    if(shadowReach){
     if(max(abs(dx),abs(dz))>shadowReach+r+32)continue
    }else if(d< -r-12||d>(probe?superUltra?206:ultra?154:86:item.range<0?-item.range*(low?.52:superUltra?1.52:1):low?min(425,item.range):efficient&&r<18?min(500,item.range):medium&&r<12?min(760,item.range):ultra&&r>12?max(item.range,horizon):item.range)+r||abs(dx*B-dz*A)>max(0,d)*(probe?1:.53*w/f)+r*(1+w/f)+16)continue
    let far=item.farVbo&&(probe||shadowReach||d-r>35)&&(d-r)*threshold>r*focus
    let j0=far?(end-=5):n
    if(!far)n+=5
    buf[j0]=t[i];buf[j0+1]=t[i+1];buf[j0+2]=t[i+2];buf[j0+3]=t[i+3];buf[j0+4]=t[i+1]< -2822?E.ground(t[i+1]):t[i+1]<3627?0:E.ground(t[i+1])-34.8
   }
   function instances(buffer,from,to,triangles){
    bind(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,item.ibo)
    gl.bufferData(gl.ARRAY_BUFFER,buf.subarray(from,to),gl.DYNAMIC_DRAW)
    gl.vertexAttribPointer(4,4,gl.FLOAT,false,20,0);gl.vertexAttribPointer(5,1,gl.FLOAT,false,20,16)
    gl.drawArraysInstanced(gl.TRIANGLES,0,3*triangles,(to-from)/5)
   }
   if(n)instances(item.vbo,0,n,item.end-item.start)
   if(end<buf.length)instances(item.farVbo,end,buf.length,item.farEnd-item.farStart)
  }
  gl.vertexAttribDivisor(4,0);gl.disableVertexAttribArray(4);gl.vertexAttribDivisor(5,0);gl.disableVertexAttribArray(5)
 }
 // Allocate this depth target only for the two highest presets. The
 // precomputed island shadow atlases are always available at long range.
 // Query finished frames only. Never pull a synchronous result from the GPU.
 const profile=()=>typeof automatic!=='undefined'&&automatic?tune.tier:-1
 const timings=[]
 let sampleCount=0
 function timerStart(){
  if(!timer)return null
  if(timings.length&&gl.getQueryParameter(timings[0],gl.QUERY_RESULT_AVAILABLE)){
   if(gl.getParameter(timer.GPU_DISJOINT_EXT)){
    while(timings.length)gl.deleteQuery(timings.pop())
    gpuFrameMs=0
   }else{
    const q=timings.shift(),ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
    gl.deleteQuery(q)
    if(ms>0&&Number.isFinite(ms))gpuFrameMs=gpuFrameMs?gpuFrameMs*.8+ms*.2:ms
   }
  }
  if(timings.length>4||sampleCount++%6)return null
  const q=gl.createQuery()
  if(q)gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
  return q
 }
 const shadowTarget=gl.createFramebuffer()
 const solarMap=textureUnit(12,gl.TEXTURE_2D,u.sunlightDepth)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1,1,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 let shadowSide=0,shadowOK=true
 const roadHeight=v=>x>1250&&!endless&&typeof Lands!=='undefined'?Lands.height(x,v):E.ground(v)
 function sunPass(){
  gl.uniform1f(u.shadowSize,0)
  // Streamed blocks have no Pacifica shadow atlas. Give them a local
  // projection on standard settings as well as the full cascades.
  if((!ultra&&(low||staticEnd<=dynamicStart))||!shadowOK||climate>=2||rain)return
  const target=typeof preset!=='undefined'&&preset==='cinema'?2048:superUltra?1536:ultra?1024:640
  gl.activeTexture(gl.TEXTURE12)
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget)
  if(shadowSide!==target){
   gl.bindTexture(gl.TEXTURE_2D,solarMap)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,target,target*2,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,solarMap,0)
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
   shadowSide=target
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,placeholder);shadowOK=false;return
   }
  }
  gl.bindTexture(gl.TEXTURE_2D,placeholder)
  gl.uniform1i(u.lightPass,1)
  const [sx,sz]=projectedSun(),height=roadHeight(z)
  gl.uniform2f(u.sunSlope,sx,sz)
  gl.clear(gl.DEPTH_BUFFER_BIT)
  for(let k=0;k<2;k++){
   let extent=k?(superUltra?151:114):(superUltra?44:35),grid=2*extent/target
   let a=round((x+sx*height)/grid)*grid,b=round((z+sz*height)/grid)*grid
   gl.uniform3f(k?u.outerBox:u.closeBox,a,b,extent)
   gl.uniform3f(u.shadowBox,a,b,extent)
   gl.viewport(0,k*target,target,target)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
   bind(fixed);gl.uniform1i(u.mode,0)
   gl.drawElements(gl.TRIANGLES,numIndices,gl.UNSIGNED_INT,0)
   scenery(x,z,0,1,true,extent)
   bind(dyn)
   const shadowEnd=x>1540&&!endless?E.size():glassEnd
   drawPrefix(a,b,sx,sz,0,-extent)
   drawMoving(staticEnd,shadowEnd)
   drawRivals(false,a,0,b,0,0,0,0,extent)
   if(typeof Dispatch!=='undefined'&&Dispatch.state.car>=16)continue
   drawCar()
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,solarMap)
  gl.uniform1i(u.lightPass,0);gl.uniform1f(u.shadowSize,target)
 }
 const dyn=gl.createBuffer(),back=gl.createBuffer()
 // Reuse the airport and neighborhood mesh across shadow, reflection and
 // main passes. A new buffer upload is needed only after a cell change.
 const streamed=gl.createBuffer()
 let built=-1,staticEnd=0,glassCount=0
 const streamGlass=gl.createBuffer()
 // A single upload survives the probe, road mirror, two cascades and
 // the main camera. The glass subset uses its own staging buffer.
 const moving=gl.createBuffer(),carMesh=gl.createBuffer()
 // A body commonly contains 40k–75k triangles. Keep the rigid shell in
 // VRAM. Its suspension is a vertex transform, not an 8MB upload every frame.
 const shellMesh=gl.createBuffer(),shellGlass=gl.createBuffer()
 let glassShellSize=0
 function rigidRange(range){
  const first=range[0]
  return typeof edition!=='undefined'&&edition&&edition.shellEnd>first&&edition.shellEnd<=range[1]&&edition.shellEnd-first<=100000&&
    !(typeof dents!=='undefined'&&dents.length)&&!(typeof runningGear!=='undefined'&&runningGear.flip)
 }
 function rigidDraw(count){
  gl.uniform3f(u.rigidShell,bayView?0:roll+shock,bayView?0:dive+punch,1)
  gl.drawArrays(gl.TRIANGLES,0,count)
  gl.uniform3f(u.rigidShell,0,0,0)
 }
 let uploaded=false,carCount=-1,cachedShell=null,bayView=false,carResident=false
 function drawRivals(glass,X,Y,Z,A,B,C,D,extent){
  if(typeof RivalModels!=='undefined'&&RivalModels.submit(gl,u,glass,X,Y,Z,A,B,C,D,extent))bind(dyn)
 }
 function drawMoving(start,end,mode=0){
  if(end<=start)return
  bind(moving)
  if(!uploaded){
   const n=E.size()
   if(n-staticEnd<=60000)gl.bufferData(gl.ARRAY_BUFFER,pack(staticEnd,n,0,0),gl.DYNAMIC_DRAW)
   else{
    gl.bufferData(gl.ARRAY_BUFFER,(n-staticEnd)*120,gl.DYNAMIC_DRAW)
    for(let j=staticEnd;j<n;j+=60000)
     gl.bufferSubData(gl.ARRAY_BUFFER,120*(j-staticEnd),pack(j,min(j+60000,n),0,0))
   }
   uploaded=true
  }
  gl.uniform1i(u.mode,mode)
  gl.drawArrays(gl.TRIANGLES,3*(start-staticEnd),3*(end-start))
  bind(dyn)
 }
 const castMap=textureUnit(15,gl.TEXTURE_2D,u.castMap)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,512,896)
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
 const hangarBuffers=new WeakMap()
 const whiteSkin=textureUnit(14,gl.TEXTURE_2D,u.livery)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]))
 function skinBuffers(s){
  if(hangarBuffers.has(s))return hangarBuffers.get(s)
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  const vertices=gl.createBuffer(),indices=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
  gl.bufferData(gl.ARRAY_BUFFER,s.vertices,gl.STATIC_DRAW)
  // Float position and UV, signed normalized normal, hinge and weight.
  const channel=(loc,n,format,normalized,stride,offset)=>{
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,format,normalized,stride,offset)
  }
  channel(0,3,gl.FLOAT,false,24,0)
  channel(2,2,gl.FLOAT,false,24,12)
  channel(1,3,gl.BYTE,true,24,20)
  channel(4,1,gl.UNSIGNED_BYTE,false,24,23)
  channel(5,1,gl.UNSIGNED_SHORT,true,2,s.nv*24)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,s.order,gl.STATIC_DRAW)
  const maps=s.images.map(image=>{
   const map=gl.createTexture(),target=gl.TEXTURE_2D
   gl.bindTexture(target,map);gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   if(ext)gl.texParameterf(target,ext.TEXTURE_MAX_ANISOTROPY_EXT,min(maxFiltering,8))
   gl.generateMipmap(target)
   image.close?.()
   return map
  })
  // Keep one copy on the GPU. The selected flight model can include
  // multiple 4K sheets, so release compressed bytes and decoded bitmaps.
  s.vertices=s.order=null;s.images=[]
  s.dispose=()=>{
   for(const texture of maps)gl.deleteTexture(texture)
   gl.deleteVertexArray(vao);gl.deleteBuffer(vertices);gl.deleteBuffer(indices)
   hangarBuffers.delete(s)
  }
  const buffers={vao,maps};hangarBuffers.set(s,buffers)
  return buffers
 }
 function drawAirframes(glazing=false){
  if(!AirModels.submissions.length)return
  gl.activeTexture(gl.TEXTURE14)
  for(const {coat,rig,local,gear,rotor} of AirModels.submissions){
   if(glazing&&!coat.glass)continue
   const {vao,maps}=skinBuffers(coat)
   gl.bindVertexArray(vao)
   gl.vertexAttrib1f(3,33554432|(glazing?8192:0))
   gl.uniform1i(u.mode,local?6:5)
   gl.uniform4fv(u.airPose,rig)
   let first=0
   for(const [size,slot,r,g,b,alpha,variant] of coat.batches){
    const offset=first*4;first+=size
    if((alpha<1)!==glazing||variant&&variant!==gear&&variant!==rotor)continue
    gl.bindTexture(gl.TEXTURE_2D,maps[slot]||whiteSkin)
    gl.uniform4f(u.enamelBase,r,g,b,glazing?-alpha:+(slot>=0))
    gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_INT,offset)
   }
  }
  gl.bindVertexArray(null)
  bind(dyn)
 }
 function drawCar(){
  carResident=true
  const range=carRanges[vehicle],end=range[1]
  let first=range[0]
  gl.uniform1i(u.mode,1)
  if(rigidRange(range)){
   const split=edition.shellEnd
   bind(shellMesh)
   if(cachedShell!==range){
    gl.bufferData(gl.ARRAY_BUFFER,120*(split-first),gl.STATIC_DRAW)
    for(let i=first;i<split;i+=50000)
     gl.bufferSubData(gl.ARRAY_BUFFER,120*(i-first),pack(i,min(i+50000,split),0,0))
    // Keep just the transparent triangles for the second pass. Reusing
    // the identical transform also prevents seams at the window edges.
    const panes=pack(first,split,0,2)
    glassShellSize=panes.length/10
    if(glassShellSize){
     bind(shellGlass);gl.bufferData(gl.ARRAY_BUFFER,panes,gl.STATIC_DRAW);bind(shellMesh)
    }
    cachedShell=range
   }
   rigidDraw(3*(split-first))
   first=split
  }
  bind(carMesh)
  if(carCount<0){
   if(end-first>60000){
    gl.bufferData(gl.ARRAY_BUFFER,120*(end-first),gl.DYNAMIC_DRAW)
    for(let j=first;j<end;j+=50000)gl.bufferSubData(gl.ARRAY_BUFFER,120*(j-first),pack(j,min(j+50000,end),1,0))
   }else gl.bufferData(gl.ARRAY_BUFFER,pack(first,end,1,0),gl.DYNAMIC_DRAW)
   carCount=3*(end-first)
  }
  gl.drawArrays(gl.TRIANGLES,0,carCount)
  bind(dyn)
 }
 function streamPrefix(){
  const cache=typeof Lands==='undefined'?null:Lands.cache
  staticEnd=cache?cache.end:dynamicStart
  if(!cache){
   if(compact&&built!==-1){
    // On return to Pacifica the streamed island is no longer drawn.
    for(const buffer of [streamed,streamGlass]){
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,0,gl.STATIC_DRAW)
    }
    built=-1;glassCount=0
   }
   return
  }
  if(cache.epoch===built)return
  built=cache.epoch
  glassCount=E.glassTriangles()
  if(glassCount){
   bind(streamGlass)
   gl.bufferData(gl.ARRAY_BUFFER,120*glassCount,gl.STATIC_DRAW)
   let off=0
   for(let j=dynamicStart;j<staticEnd;j+=50000){
    const data=pack(j,min(j+50000,staticEnd),0,2)
    if(data.length)gl.bufferSubData(gl.ARRAY_BUFFER,off,data)
    off+=data.byteLength
   }
  }
  bind(streamed)
  gl.bufferData(gl.ARRAY_BUFFER,120*(staticEnd-dynamicStart),gl.STATIC_DRAW)
  for(let i=dynamicStart;i<staticEnd;i+=50000){
   gl.bufferSubData(gl.ARRAY_BUFFER,120*(i-dynamicStart),pack(i,min(i+50000,staticEnd),0,0))
  }
 }
 const offsets=new Int32Array(4096),sizes=new Int32Array(4096)
 function drawPrefix(px,pz,ax,az,slope,limit){
  if(staticEnd<=dynamicStart)return
  bind(streamed);gl.uniform1i(u.mode,0)
  if(px===undefined)gl.drawArrays(gl.TRIANGLES,0,3*(staticEnd-dynamicStart))
  else{
   const addr=E.streamRanges(px,pz,ax,az,slope,limit),n=E.rangeCount()
   const runs=new Int32Array(E.memory.buffer,addr,n*2)
   for(let i=0;i<n;i++){offsets[i]=runs[2*i];sizes[i]=runs[2*i+1]-offsets[i]}
   if(n&&multi?.multiDrawArraysWEBGL)multi.multiDrawArraysWEBGL(gl.TRIANGLES,offsets,0,sizes,0,n)
   else if(n>28)gl.drawArrays(gl.TRIANGLES,0,3*(staticEnd-dynamicStart))
   else for(let i=0;i<n;i++)gl.drawArrays(gl.TRIANGLES,offsets[i],sizes[i])
  }
  bind(dyn)
 }
 bind(fixed);gl.bufferData(gl.ARRAY_BUFFER,worldEnd*cityStride,gl.STATIC_DRAW)
 for(let i=0;i<trailBase;i+=40000){
  if(i%80000===0)await stage('UPLOADING CITY',96+floor(2*i/trailBase))
  gl.bufferSubData(gl.ARRAY_BUFFER,i*cityStride,cityData(i,min(trailBase,i+40000)))
 }
 bind(back);let q=new Float32Array(30);q[0]=q[1]=q[11]=q[20]=-1;q[10]=q[21]=3
 gl.bufferData(gl.ARRAY_BUFFER,q,gl.STATIC_DRAW)
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 const linked=p=>gl.getProgramParameter(p,gl.LINK_STATUS)
 const ready=p=>gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)
 let prog=full
 if(parallel){
  // Give richer effects a short grace period, then use the lighter GPU path.
  const beginLinkWait=performance.now()
  while(!ready(full)||!linked(full)){
   const elapsed=performance.now()-beginLinkWait
   if(elapsed>=140&&ready(backup)&&linked(backup)){prog=backup;break}
   if(elapsed>=8000||(ready(full)&&ready(backup)&&!linked(full)&&!linked(backup)))
    throw Error('GPU programs unavailable')
   await stage('FINISHING LIGHTING',97)
  }
  if(prog===full)gl.deleteProgram(backup)
 }else if(!linked(full)){
  gl.deleteProgram(full);prog=quick()
  if(!linked(prog))throw Error(gl.getProgramInfoLog(prog))
 }
 // A fast shader can cover the first frames while the full program
 // compiles. Never abandon the full shader just because linking took longer.
 let upgrading=parallel&&prog===backup
 function activate(){
 gl.useProgram(prog)
 for(const key of names)u[key]=gl.getUniformLocation(prog,key)
 for(const [key,index] of samplers)gl.uniform1i(u[key],index)
 gl.uniform1i(u.paintLine,striping)
 gl.uniform1i(u.pavingID,paving)
 gl.uniform3i(u.roadMaps,asphalt,tarRelief,slabRelief)
 gl.uniform2i(u.groundMaps,fieldTex,beachSand)
 gl.uniform1i(u.bladeMap,typeof turfAtlas==='undefined'?0:turfAtlas)
 gl.uniform1i(u.surfaceBase,surfaceBase)
 gl.uniform2i(u.groundFamily,rockTex,striping)
 gl.uniform4i(u.materialLayers,...materialLayers.slice(0,4))
 if(typeof Transit!=='undefined')gl.uniform3f(u.airports,Transit.P,Transit.U,Transit.Z)
 else gl.uniform3f(u.airports,4100,16974.752,3964)
 if(typeof Aviation!=='undefined'&&Aviation.runways)gl.uniform3fv(u.runways,Aviation.runways.slice(0,4).flat())
 gl.uniform2i(u.waters,reedLake,fallingWater)
 }
 activate()
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU setup failed')
 surface.hidden=false
 return (X,Y,Z,A,B,C,D,mode,brake)=>{
  if(upgrading&&ready(full)){
   upgrading=false
   if(linked(full)){
    prog=full;activate();prevProbe=-1;lastSea=null;lastX=1e6
    gl.deleteProgram(backup)
   }else gl.deleteProgram(full)
  }
  uploaded=false;carCount=-1;bayView=mode===3
  let dent=null
  if(typeof dents!=='undefined')for(const q of dents)if(!dent||q[4]>dent[4])dent=q
  if(dent&&!runningGear.flip){
   gl.uniform4f(u.scuff,dent[0],dent[1],dent[4],dent[6])
   gl.uniform4f(u.contactAxis,dent[2],dent[3],runningGear.lamps&1,(runningGear.lamps>>1)&1)
  }else{
   gl.uniform4f(u.scuff,0,0,0,0)
   gl.uniform4f(u.contactAxis,0,0,0,0)
  }
  if(surface.width>w)surface.width=w
  if(surface.height!==h)surface.height=h
  if(surface.width!==w)surface.width=w
  if(mode===3){
   // The inspection bay uses one car pass, one backdrop and a glass pass.
   // Keep all stream buffers and reflection probe state intact for resume.
   const spec=edition.spec
   gl.uniform3f(u.baySize,spec.width,spec.len,spec.wb*.5)
   gl.uniform3f(u.bodyFrame,0,0,0)
   gl.uniform1i(u.lightPass,0);gl.uniform1i(u.flying,0);gl.uniform1i(u.capturing,0)
   gl.uniform1i(u.glassPass,0);gl.uniform1i(u.mirrorOn,0);gl.uniform1i(u.seaPhase,0)
   gl.uniform1f(u.exposure,0);gl.uniform1f(u.shadowSize,0)
   gl.uniform3f(u.eye,X,Y,Z);gl.uniform3f(u.car,0,0,0);gl.uniform2f(u.localEye,X,Z)
   gl.uniform4f(u.view,A,B,C,D);gl.uniform3f(u.lens,w,h,f);gl.uniform2f(u.heading,0,1)
   gl.uniform1i(u.climate,0);gl.uniform1i(u.wet,0);gl.uniform1i(u.cabin,0)
   gl.uniform1i(u.glassShade,glassShade);gl.uniform1i(u.brake,+brake)
   gl.uniform1i(u.lampsOn,inspectionLight===1?1:0)
   gl.uniform2f(u.indicators,inspectionLight===3?1:0,+(inspectionLight===4))
   gl.uniform4f(u.duoPaint,...coatSetup());gl.uniform1i(u.bodyFinish,finishMode);gl.uniform3f(u.paint,(paint>>16)/255,(paint>>8&255)/255,(paint&255)/255)
   const edges=startEdges()
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   drawCar()
   // Mirror only the inspection mesh into the polished floor. Reuse the
   // uploaded vertices and depth test, without a second render target.
   gl.uniform1i(u.lightPass,2);drawCar();gl.uniform1i(u.lightPass,0)
   bind(back);gl.uniform1i(u.mode,2);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   gl.uniform1i(u.glassPass,1);drawCar()
   gl.disable(gl.BLEND)
   if(edges)resolveEdges()
   gl.uniform3f(u.baySize,0,0,0)
   return
  }
  const query=timerStart()
  streamPrefix()
  const flying=typeof Dispatch!=='undefined'&&!!Dispatch.plane
  if(compact&&flying&&carResident){
   for(const buffer of [shellMesh,shellGlass,carMesh]){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,0,gl.STATIC_DRAW)
   }
   cachedShell=null;glassShellSize=0;carResident=false
  }
  gl.uniform1i(u.flying,+flying)
  if(typeof AirModels!=='undefined'&&AirModels.shade)AirModels.shade.upload(gl,u,castMap)
  if(flying){
   const plane=Dispatch.plane,bank=[0,2,3,4,5].includes(plane.camera)?plane.roll:0
   gl.uniform2f(u.bank,sin(bank),cos(bank))
   gl.uniform1f(u.flightClip,[0,2,3,5].includes(plane.camera)?.08:clamp((Y-34.8)*.024,.08,1.72))
  }
  if(changedPatches.size){
   bind(fixed);gl.activeTexture(gl.TEXTURE7)
   for(let slot of changedPatches){
    let patch=horizon[slot];if(!patch)continue
    gl.bufferSubData(gl.ARRAY_BUFFER,patch.first*cityStride,cityData(patch.first,patch.last))
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,slot,1024/stepShadow,568/stepShadow,1,gl.RED_INTEGER,gl.UNSIGNED_SHORT,shadowRows(E.shadeTile(slot),1024,568))
   }
   changedPatches.clear();clipped=null;lastX=1e6
  }
  let phase=(islandHour-6)*Math.PI/12
  gl.uniform4f(u.cycle,skyShow,skyNext,skyBlend,+!!dayMode)
  gl.uniform3f(u.solar,-.187,Math.sin(phase)*.964,-Math.cos(phase)*.964)
  gl.uniform3f(u.moon,.24,-Math.sin(phase)*.93,Math.cos(phase)*.93)
  gl.uniform3f(u.wind,sprays[0],planting,climate===4?.022:rain?.011:.0058)
  gl.uniform2f(u.indicators,clock%.72<.36?turnSwitch:0,+(speed<-.16))
  gl.uniform2f(u.moisture,surfaceFilm,downpour)
  gl.uniform1f(u.exposure,exposureLevel)
  if(surfaceFilm>.01&&!low){
   buildWake()
   gl.activeTexture(gl.TEXTURE11)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,384,384,gl.RED,gl.UNSIGNED_BYTE,wakePixels)
  }
  gl.activeTexture(gl.TEXTURE6)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,384,x>1750&&z>4300&&z<4500?768:384,gl.RGBA,gl.UNSIGNED_BYTE,liveLights)
  gl.uniform1i(u.lampsOn,+headlight());gl.uniform1i(u.dashSpeed,round(abs(speed)*2.237));gl.uniform1i(u.roomFirst,apartments[0]);gl.uniform1i(u.poolMap,lagoon);gl.uniform1i(u.glassPass,0)
  gl.uniform1f(u.cityGlow,cityExposure());gl.uniform1f(u.time,clock);gl.uniform1i(u.wet,+(surfaceFilm>.01));gl.uniform1i(u.low,superUltra?3:ultra?2:+low);gl.uniform1i(u.climate,renderClimate());gl.uniform1i(u.cabin,+(cam===2));gl.uniform1i(u.glassShade,cam===2?0:glassShade)
  gl.uniform3f(u.car,x,0,z)
  let slope=onUpperRoad()?0:.5*(roadHeight(z+1)-roadHeight(z-1))
  const east=x>1250&&!endless&&typeof Lands!=='undefined'?.5*(Lands.height(x+1,z)-Lands.height(x-1,z)):0
  const current=models[vehicle]
  gl.uniform4f(u.axleLight,current.hub??.91,current.wb*.5,edition?.beam??.81,+onUpperRoad())
  gl.uniform2f(u.groundSlope,east,slope)
  gl.uniform3f(u.bodyFrame,roll+shock+curbRoll-slope*sin(yaw)+east*cos(yaw),hop+curb+roadHeight(z),dive+punch+curbPitch+slope*cos(yaw)+east*sin(yaw))
  if(cam===2&&panelSerial!==lastPanel){
   gl.activeTexture(gl.TEXTURE0)
   upload(panelTex,true)
   lastPanel=panelSerial
  }
  let wanted=typeof preset!=='undefined'&&preset==='cinema'?640:superUltra?512:ultra?384:low?160:balanced?224:288
  if(size!==wanted){
   size=wanted;lastX=1e4;gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,atlas)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,4*size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,size,4*size);prevProbe=-1
  }
  gl.uniform1i(u.seaPhase,0)
  gl.uniform1i(u.mirrorOn,0);gl.uniform2i(u.signals,lights(0),lights(1))
  const probeUpdated=!flying&&prevProbe!==probeSerial
  if(probeUpdated){
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,placeholder)
   gl.bindFramebuffer(gl.FRAMEBUFFER,target)
   const full=prevProbe<0||abs(x-lastX)>16||abs(z-lastZ)>16||prevProbe+1!==probeSerial
   if(full)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
   if(abs(x-lastX)>11||abs(z-lastZ)>11){
    for(let k=0;k<4;k++){
     faceCounts[k]=x>2500&&!endless?0:E.faceElements(x,z,k)
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faceBuffers[k])
     gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(E.memory.buffer,E.elements(),faceCounts[k]),gl.DYNAMIC_DRAW)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
    lastX=x;lastZ=z;numIndices=x>2500&&!endless?0:E.collect(x,z)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(E.memory.buffer,E.elements(),numIndices),gl.DYNAMIC_DRAW)
   }
   gl.uniform3f(u.eye,x,1.19+roadHeight(z),z);gl.uniform3f(u.lens,size,size,size*.5)
   let r=min(E.size(),staticEnd+76000)
   gatherReflections(x,z)
   // Clear only the face being replaced. Alternate opposite pairs for
   // higher settings so nearby reflections keep moving every frame.
   const count=full?4:low||balanced||profile()===3||typeof autoRatio==="number"&&autoRatio<.94?1:2
   if(!full)gl.enable(gl.SCISSOR_TEST)
   for(let part=0;part<count;part++){
    const k=full?part:count===1?probeSerial%4:probeSerial%2+2*part
    if(!full){gl.scissor(0,k*size,size,size);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
    let a=[0,1,0,-1][k],b=[1,0,-1,0][k]
    gl.uniform1i(u.capturing,k+1)
    gl.uniform4f(u.view,a,b,0,1);gl.viewport(0,k*size,size,size)
    bind(back);gl.uniform1i(u.mode,2);gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faceBuffers[k])
    bind(fixed);gl.uniform1i(u.mode,0);gl.drawElements(gl.TRIANGLES,faceCounts[k],gl.UNSIGNED_INT,0)
    drawPrefix(x,z,a,b,1.02,superUltra?225:ultra?176:low?90:138);drawMoving(staticEnd,r)
    scenery(x,z,a,b,true)
   }
   if(!full)gl.disable(gl.SCISSOR_TEST)
   gl.uniform1i(u.capturing,0)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,atlas)
   prevProbe=probeSerial
  }
  gl.uniform1i(u.lampsOn,+headlight());gl.uniform1i(u.dashSpeed,round(abs(speed)*2.237));gl.uniform1i(u.roomFirst,apartments[0]);gl.uniform1i(u.poolMap,lagoon);gl.uniform1i(u.glassPass,0)
  // The sea mirror contains static scenery. Waves still animate every frame.
  const seaVisible=nearSea(A,B)
  const seaKey=seaVisible?[X,Y,Z,A,B,C,D,w,h,f,climate,skyShow,low,ultra,superUltra]:null
  const reuseSea=seaVisible&&lastSea&&clock-lastSea.time<.16&&seaKey.every((v,i)=>v===lastSea.key[i])
  if(reuseSea)gl.uniform1i(u.seaPhase,1)
  if(seaVisible&&!reuseSea){
   lastSea={key:seaKey,time:clock}
   const k=min((superUltra?1120:ultra?900:balanced?512:704)/w,1344/h),sw=max(1,round(w*k)),sh=max(1,round(h*k))
   gl.activeTexture(gl.TEXTURE5);gl.bindFramebuffer(gl.FRAMEBUFFER,seaTarget)
   if(sw!==seaW||sh!==seaH){
    seaW=sw;seaH=sh;gl.bindTexture(gl.TEXTURE_2D,seaTex)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,seaTex,0)
    gl.bindRenderbuffer(gl.RENDERBUFFER,seaDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,sw,sh)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,seaDepth)
   }
   gl.bindTexture(gl.TEXTURE_2D,placeholder)
   gl.viewport(0,0,sw,sh);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform1i(u.seaPhase,-1);gl.uniform1i(u.capturing,1)
   gl.uniform3f(u.eye,X,-12-Y,Z);gl.uniform4f(u.view,A,B,-C,D);gl.uniform3f(u.lens,sw,sh,f*k)
   bind(back);gl.uniform1i(u.mode,2);gl.drawArrays(gl.TRIANGLES,0,3)
   cityPass(X,Z,A,B,-C);scenery(X,Z,A,B,true);drawPrefix()
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,seaTex)
   gl.uniform1i(u.seaPhase,1);gl.uniform1i(u.capturing,0)
  }
  // Reflect only the nearby world above the local road plane. The ocean has
  // its own target and the sloped roads use the direction map instead.
  let plane=roadHeight(z)
  let reflectRoad=!flying&&surfaceFilm>.01&&!low&&!interiorZone(x,z)&&!endless&&(z<3620||staticEnd>dynamicStart)&&abs(roadHeight(z+25)-roadHeight(z-25))<.06
  if(reflectRoad){
   let scale=min(1,(superUltra?1060:ultra?840:balanced?480:640)/w,980/h)
   let tw=max(1,round(w*scale)),th=max(1,round(h*scale))
   gl.activeTexture(gl.TEXTURE10);gl.bindFramebuffer(gl.FRAMEBUFFER,roadTarget)
   if(tw!==mirrorW||th!==mirrorH){
    mirrorW=tw;mirrorH=th
    gl.bindTexture(gl.TEXTURE_2D,roadMirror)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,tw,th,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,roadMirror,0)
    gl.bindRenderbuffer(gl.RENDERBUFFER,roadDepth)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,tw,th)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,roadDepth)
   }
   gl.bindTexture(gl.TEXTURE_2D,placeholder)
   gl.viewport(0,0,tw,th);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform1i(u.mirrorOn,-1);gl.uniform1f(u.surfaceY,plane)
   gl.uniform1i(u.capturing,1)
   gl.uniform3f(u.eye,X,2*plane-Y,Z);gl.uniform4f(u.view,A,B,-C,D);gl.uniform3f(u.lens,tw,th,f*scale)
   bind(back);gl.uniform1i(u.mode,2);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
   bind(fixed);gl.uniform1i(u.mode,0);gl.drawElements(gl.TRIANGLES,numIndices,gl.UNSIGNED_INT,0)
   bind(dyn)
   drawPrefix(X,Z,A,B,w*.65/f+.42,225)
   let end=min(glassEnd,staticEnd+76000)
   drawMoving(staticEnd,end)
   drawRivals(false,X,2*plane-Y,Z,A,B,-C,D)
   scenery(X,Z,A,B,true)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,roadMirror)
   gl.uniform1i(u.capturing,0)
  }
  gl.uniform2f(u.heading,sin(yaw),cos(yaw))
  if(!flying)sunPass();else gl.uniform1f(u.shadowSize,0)
  const smoothEdges=startEdges()
  gl.uniform1i(u.mirrorOn,+reflectRoad)
  gl.viewport(0,0,w,h)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(u.localEye,X-x,Z-z)
  gl.uniform3f(u.eye,X,Y,Z);gl.uniform3f(u.car,x,0,z);gl.uniform4f(u.view,A,B,C,D);gl.uniform3f(u.lens,w,h,f);gl.uniform2f(u.heading,sin(yaw),cos(yaw))
  gl.uniform1f(u.cityGlow,cityExposure());gl.uniform1f(u.time,clock);gl.uniform1i(u.wet,+(surfaceFilm>.01));gl.uniform1i(u.low,superUltra?3:ultra?2:+low);gl.uniform1i(u.climate,renderClimate());gl.uniform1i(u.cabin,+(cam===2));gl.uniform1i(u.glassShade,cam===2?0:glassShade);gl.uniform1i(u.brake,+brake)
  gl.uniform2i(u.signals,lights(0),lights(1));gl.uniform4f(u.duoPaint,...coatSetup());gl.uniform1i(u.bodyFinish,finishMode);gl.uniform3f(u.paint,(paint>>16)/255,(paint>>8&255)/255,(paint&255)/255)
  cityPass(X,Z,A,B,C)
  scenery(X,Z,A,B)
  bind(dyn)
  let glazing=0
  function batch(a,b,m){if(b<=a)return;if(b-a>50000){batch(a,a+50000,m);batch(a+50000,b,m);return;}gl.uniform1i(u.mode,m);gl.bufferData(gl.ARRAY_BUFFER,pack(a,b,+(m===1),glazing+Number(m===1&&mode===2)),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,3*E.batchSize())}
  if(flying||abs(C)>.49||D-abs(C)*h*.5/f<.29)drawPrefix()
  else drawPrefix(X,Z,A,B,(w*.5/f)/(D-abs(C)*h*.5/f)+.12,0)
  if(flying){
   drawMoving(staticEnd,Lands.localFirst)
   drawMoving(Lands.localFirst,E.size(),4)
  }else drawMoving(staticEnd,E.size())
  drawAirframes()
  if(!flying)drawRivals(false,X,Y,Z,A,B,C,D)
  if(mode===2)batch(...carRanges[vehicle],1)
  else if(mode!==1)drawCar()
  bind(back);gl.uniform1i(u.mode,2);gl.drawArrays(gl.TRIANGLES,0,3)
  bind(dyn)
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  glazing=2;gl.uniform1i(u.glassPass,1)
  drawAirframes(true)
  if(!flying)drawRivals(true,X,Y,Z,A,B,C,D)
  if(staticEnd>dynamicStart&&glassEnd>=staticEnd&&glassCount){
   bind(streamGlass);gl.uniform1i(u.mode,0)
   gl.drawArrays(gl.TRIANGLES,0,3*glassCount);bind(dyn)
  }
  batch(staticEnd,glassEnd,0)
  if(mode!==1){
   const range=carRanges[vehicle]
   if(mode!==2&&range===cachedShell&&rigidRange(range)){
    if(glassShellSize){bind(shellGlass);gl.uniform1i(u.mode,1);rigidDraw(glassShellSize);bind(dyn)}
    batch(edition.shellEnd,range[1],1)
   }else batch(range[0],range[1],1)
  }
  if(!flying&&typeof race!=='undefined'&&race?.bots?.length&&!race.waiting&&typeof RivalFX!=='undefined'&&RivalFX.vertices){
   bind(dyn);RivalFX.composite(gl,u)
  }
  gl.disable(gl.BLEND)
  if(smoothEdges)resolveEdges()
  if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);timings.push(query)}
 }
}

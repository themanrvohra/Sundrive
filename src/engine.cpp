// Sundrive • compact perspective rasterizer with a directional depth atlas
// and single-bounce ray tracing for the vehicle clear coat and glass.
using U=unsigned;
inline float lo(float a,float b){return a<b?a:b;}
inline float hi(float a,float b){return a>b?a:b;}
inline float sat(float a){return lo(hi(a,0),1);}
inline float sq(float a){return a*a;}
inline float absf(float a){return __builtin_fabsf(a);}
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float b)const{return {x*b,y*b,z*b};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V unit()const{return *this*(1/__builtin_sqrtf(dot(*this)+1e-15f));}
};
inline float ease(float x){float a=sat(x);return a*a*(3-2*a);}
constexpr int STREAM=20, PATCH=432, SPAN=1024;
static float upland[STREAM*2];
static const float heights[16]={0,0,9,9,-3,-2,10,16,16,9,5,5,2,3,0,0};
extern "C" void setHill(int k,float elevation){upland[k%(STREAM*2)]=elevation;}
extern "C" float ground(float z){
 if(z< -2822)return -2.25f*ease((-z-2822)/27)-3.95f*ease((-z-2891)/43);
 if(z>=3627){
  float a=(z-3627)/216;int k=int(a);
  if(z<6800)return 34.8f+heights[k]*(1-ease(a-k))+heights[k+1]*ease(a-k);
  return 34.8f+upland[k%40]*(1-ease(a-k))+upland[(k+1)%40]*ease(a-k);
 }
 if(z<=1120)return 0;
 return 14*ease((z-1120)/300)-4*ease((z-1804)/150)+2.8f*ease((z-2410)/140)+33*ease((z-2910)/460)-11*ease((z-3370)/256);
}
inline V mix(V a,V b,float w){return a+(b-a)*w;}
inline U rgb(V c){return 0xff000000u|(U)lo(255,hi(0,c.x))|((U)lo(255,hi(0,c.y))<<8)|((U)lo(255,hi(0,c.z))<<16);}
inline V un(U c){return {float(c&255),float((c>>8)&255),float((c>>16)&255)};}
inline V color(int c){return un((c<<16)|(c&65280)|((c>>16)&255));}
constexpr int cap=3300000;
static U pix[cap],glassData[cap],pool[32*1024*1024];
static float dep[cap];
struct Texture {U *data[11];int size;};
static Texture tex[256]; static int head=0;
struct Vertex{V p,t;};
struct Tri{Vertex a,b,c; V tint; int mat;};
static Tri tris[2010000];static int count=0;
struct Block{int i,end; V p;float r,lim;};
static Block groups[74000];static int nGroup=0;
static int streamGroup=0;
extern "C" void reserveHorizon(){
 streamGroup=nGroup;
 for(int i=0;i<STREAM;i++)groups[nGroup++]={0,0,{0,0,0},0,0};
}
extern "C" void roadBlock(int slot,int start,int end,float x,float z,float radius){
 groups[streamGroup+slot]={start,end,{x,62,z},radius,4200};
}
struct Box{V a,b;int id;};
static Box buildings[6000],local[4][10]; static int nb,nl[4];
static V params[cap];static int owner[cap];static unsigned char mipLevel[cap];
constexpr int SW=6144,SH=6144;
static unsigned short depths[SW*SH];
constexpr int LPAD=68, LHEIGHT=PATCH+LPAD*2;
static unsigned short scenic[STREAM][SPAN*LHEIGHT];
static unsigned short island[3328*6144];
extern "C" unsigned short* coastShadows(){return island;}
// The west peninsula uses the blank central rectangle of the coast atlas.
// Keeping all three corners on one sheet avoids projection seams at the inlet.
inline bool peninsulaUV(V p){return p.x< -1503&&p.z>=490&&p.z<3550;}
inline bool extension(V p){return peninsulaUV(p)|| p.z>=3615||p.z< -700||(p.z<1027&&absf(p.x)>545);}
// Reserve seven metres under grade in the unsigned coastal shadow map.
inline V coastUV(V p){
 if(peninsulaUV(p))return {1174+.419f*(3750+p.x+.55f*p.y),2404+.5f*(p.z-500-1.75f*p.y),350*(p.y+7)};
 return {1664+p.x+.55f*p.y,(p.z>=3615?4088.f+.65f*(p.z-3615):3020.f+p.z)-1.75f*p.y,350*(p.y+7)};}
static int baking=-1;
static float datum=0;
extern "C" unsigned short* shadeTile(int slot){return scenic[slot];}
extern "C" void prepareShadow(int slot,float z){
 baking=slot;datum=z;
 if(slot>=0)__builtin_memset(scenic[slot],0,sizeof(scenic[slot]));
}
inline V ruralShadow(V p,float base){
 return {512+(p.x+.72f*(p.y-34.8f))*1.76f,LPAD+p.z-base-(p.y-34.8f)*1.85f,p.y*350};
}
static int W,H;static float F,K,L,sy,cy,sp,cp,sa,ca;
static V eye,car,paint;
static int bodyFinish=0;
static V twoTone;
static float belt=100;
extern "C" void accent(float r,float g,float b,float h){twoTone=V{r,g,b};belt=h;}
extern "C" void setFinish(int v){bodyFinish=v;}
static V sun={-.113f,.165f,.9798f},moon={.271f,.296f,.916f};
static float contact[4],trackWidth=.92f,baseRadius=.363f,camber=0,camberPitch=0;
static float waterLoad=1,skyRatio=-1;
static int skyA,skyB,adaptive=0,reverseLights=0,indicator=0;
extern "C" void suspensionPose(float fl,float fr,float rl,float rr,float track,float radius,float bank,float pitch){
 contact[0]=fl;contact[1]=fr;contact[2]=rl;contact[3]=rr;
 trackWidth=track;baseRadius=radius;camber=bank;camberPitch=pitch;
}
extern "C" void conditionsNow(int reduced,float film,int a,int b,float progress,float phaseS,float phaseC,int back,int blink){
 adaptive=reduced;waterLoad=film;skyA=a;skyB=b;skyRatio=progress;reverseLights=back;indicator=blink;
 sun=progress<0?V{-.113f,.165f,.9798f}:V{-.187f,phaseS*.964f,-phaseC*.964f}.unit();
 moon=progress<0?V{.271f,.296f,.916f}:V{.24f,-phaseS*.93f,phaseC*.93f}.unit();
}
static float sunVis,clockTime,bodyRoll,bodyPitch,spinS,spinC,wheelS,wheelC,wheelBase;
static float wheelSin[4],wheelCos[4];static bool perTire=false;
extern "C" void tireRoll(int index,float s,float c){
 if(U(index)<4){wheelSin[index]=s;wheelCos[index]=c;perTire=true;}
}
static float wheelTurnS,wheelTurnC;extern "C" void helm(float s,float c){wheelTurnS=s;wheelTurnC=c;}
static int pond=-1,falls=-1;
extern "C" void freshwater(int a,int b){pond=a;falls=b;}
static int tar=-1,slab=-1,tarMap=0,slabMap=0;
extern "C" void roadMaterials(int a,int b,int c,int d){tar=a;slab=b;tarMap=c;slabMap=d;}
static int climate=0,glazing=1,cabin=0,maxed=0;
extern "C" void atmosphere(int mode,int tint,int inside){climate=mode;glazing=tint;cabin=inside;}
static int deck=0;static float helmY=.882f,hoodY=.91f,beamWidth=.81f;
static float grade=0;static float noseC=1,noseS=0;extern "C" void incline(float v,float s,float c){grade=v;noseS=s;noseC=c;}
static int ultra=0,PS=192;static float lift;static int rain,lean,signalState[2],which;
extern "C" {
void *memcpy(void* a,const void*b,unsigned n){auto d=(char*)a;auto s=(const char*)b;for(unsigned i=0;i<n;i++)d[i]=s[i];return a;}
void *memset(void*a,int b,unsigned n){auto d=(char*)a;for(unsigned i=0;i<n;i++)d[i]=b;return a;}
U *allocTex(int id,int p){
 auto&t=tex[id]; t.size=p;
 for(int i=0;i<=p;i++){t.data[i]=pool+head;head+=1<<(2*(p-i));}
 if(head>32*1024*1024)__builtin_trap();
 return t.data[0];
}
U *surface(int id){return tex[id].data[0];}
void mip(int id){
 auto&t=tex[id];
 for(int l=1;l<=t.size;l++){
  int s=1<<(t.size-l); U *p=t.data[l-1],*d=t.data[l];
  for(int y=0;y<s;y++)for(int x=0;x<s;x++){
   int k=4*y*s+2*x;U a=p[k],b=p[k+1],c=p[k+s*2],e=p[k+s*2+1];
   d[y*s+x]=(((a>>2)&0x3f3f3f3f)+((b>>2)&0x3f3f3f3f)+((c>>2)&0x3f3f3f3f)+((e>>2)&0x3f3f3f3f))|0x03010101;
  }
 }
}
void building(float x,float z,float w,float d,float h,int id){if(nb>=6000)__builtin_trap();buildings[nb++]={{x-w*.5f,0,z-d*.5f},{x+w*.5f,h,z+d*.5f},id};}
int size(){return count;}
static_assert(sizeof(Tri)==22*sizeof(float),"Update horizon.js vertex writer");
Tri *appendDistrict(int n){
 if(n<1||n>2010000-count)return nullptr;
 Tri *dest=tris+count;count+=n;return dest;
}
void begin(float x,float y,float z,float r,float limit){if(nGroup>=74000)__builtin_trap();groups[nGroup]={count,count,{x,y,z},r,limit};}
void end(){groups[nGroup++].end=count;}
void raiseSurface(int start,int fixed){
 for(int i=start;i<count;i++){
  auto &t=tris[i];if(t.mat&2048)continue;
  t.a.p.y+=ground(t.a.p.z);t.b.p.y+=ground(t.b.p.z);t.c.p.y+=ground(t.c.p.z);
 }
 if(fixed)for(int j=0;j<nGroup;j++)groups[j].p.y+=ground(groups[j].p.z);
}
void tri(float x,float y,float z,float u,float v,float a,float b,float c,float s,float t,float i,float j,float k,float l,float m,int col,int mat,float nx,float ny,float nz){
 if(count>=2010000)__builtin_trap();
 tris[count++]={{{x,y,z},{u,v,nx}},{{a,b,c},{s,t,ny}},{{i,j,k},{l,m,nz}},color(col),mat};
}
}
struct Dent{float a,b,x,z,p,reach,rim,width,span;};
static Dent dents[12];static int nDent=0,strongestDent=0;
static float flipS=0,flipC=1,flipY=0,bentWheel[4],flatWheel[4];
static int deadLamps=0;
extern "C" void clearDamage(){
 nDent=strongestDent=0;flipS=flipY=0;flipC=1;deadLamps=0;
 for(int i=0;i<4;i++)flatWheel[i]=bentWheel[i]=0;
}
extern "C" void crashPose(float s,float c,float foot,int lamps,
 float a,float b,float d,float e,float u,float v,float w,float x){
 flipS=s;flipC=c;flipY=foot;deadLamps=lamps;
 bentWheel[0]=a;bentWheel[1]=b;bentWheel[2]=d;bentWheel[3]=e;
 flatWheel[0]=u;flatWheel[1]=v;flatWheel[2]=w;flatWheel[3]=x;
}
extern "C" void dent(float a,float b,float x,float z,float p,float r,float span){
 if(nDent>=12)return;
 const bool sill=absf(z)<.65f;
 const float radius=hi(.42f,r);
 if(!nDent||p>dents[strongestDent].p)strongestDent=nDent;
 dents[nDent++]={a,b,x,z,p,1/radius,sill?.182f:.474f,1/(.43f+.69f*p),span};
}
extern "C" void elevation(float y){lift=y;}
inline V cross3(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
// A smooth pressure field in the frame of the clipped contact patch. The
// shared vertex position determines displacement on paint, trim, lights
// and window seals alike. This makes seams independent of tessellation.
inline Vertex crush(Vertex v,int mat,bool backing,const Dent *field=dents,int size=nDent){
 if(mat&4194304)return v;
 V p=v.p,delta={},A={},B={},C={};
 float sum=0;V scaleGrad={};
 for(int j=0;j<size;j++){
  const auto &d=field[j];
  const float u=p.x-d.a,z=p.z-d.b;
  const float deep=(u*d.x+z*d.z)*d.reach;
  const float tang=u*d.z-z*d.x;
  // Long, sparsely tessellated door liners need a broader support field
  // so their edges cannot protrude through the denser outer door sheet.
  const bool liner=backing&&absf(d.z)<.65f;
  const float width=d.width*(liner?.39f:1.f),height=liner?.71f:1.04f;
  const float edge=hi(0,absf(tang)-d.span)*width;
  const float y=(p.y-.54f)*height;
  const float w=1-deep*deep-edge*edge-y*y;
  if(w<=0)continue;
  // Broad sheet-metal buckling above the sill. No hash functions or
  // sawtooth folds that turn shared triangles into a cloud of spikes.
  const float amplitude=d.rim*d.p*(liner?1.19f:1.f);
  const float depth=w*w*amplitude;
  const float buckle=sat((p.y-.26f)*1.55f);
  // The bonnet gathers into a smooth fold behind the bumper. Use the
  // same frame and weight for the sheet metal, lamp seals and badge.
  const float pitch=deep-.323f;
  const float ridge=d.z<-.6f?hi(0,1-9*sq(pitch)):0;
  const float bend=.34f+.29f*d.p*sq(ridge);
  const V direction={d.x,bend*buckle-.057f,d.z};
  delta=delta+direction*depth;
  // Derivative of the deformation field for the inverse-transpose normal.
  const float e=edge*width*(tang<0?-1.f:1.f);
  V grad=V{deep*d.reach*d.x+e*d.z,y*height,deep*d.reach*d.z-e*d.x}*(-4*w*amplitude);
  A=A+direction*grad.x;
  B=B+direction*grad.y;
  if(buckle>0&&buckle<1)B.y+=1.55f*bend*depth;
  C=C+direction*grad.z;
  const float slope=-36*.29f*d.p*ridge*pitch*depth*buckle*d.reach;
  A.y+=slope*d.x;C.y+=slope*d.z;
  sum+=depth;scaleGrad=scaleGrad+grad;
 }
 if(sum<=0)return v;
 // Repeated contacts saturate smoothly before the bumper crosses the axle.
 const float gain=1/__builtin_sqrtf(1+sq(sum*1.73f));
 v.p=p+delta*gain;v.p.y=hi(.035f,v.p.y);
 if(mat&4096){
  const float j=-sq(1.73f)*sum*gain*gain*gain;
  A=A*gain+delta*(j*scaleGrad.x);A.x+=1;
  B=B*gain+delta*(j*scaleGrad.y);B.y+=1;
  C=C*gain+delta*(j*scaleGrad.z);C.z+=1;
  v.t=(cross3(B,C)*v.t.x+cross3(C,A)*v.t.y+cross3(A,B)*v.t.z).unit();
 }
 return v;
}
// Bake once per impact from an untouched copy. The driving and showroom
// renderers then consume exactly the same mesh without a per-frame loop.
extern "C" Tri *carStorage(int begin,int end){
 if(begin<0||end>count||end<=begin)return nullptr;
 return tris+begin;
}
extern "C" void foldBody(int begin,int end){
 if(!carStorage(begin,end))return;
 for(int k=begin;k<end;k++){
  auto &face=tris[k];
  if(face.mat&32768){
   const auto center=(face.a.p+face.b.p+face.c.p)*(1.f/3);
   const int side=center.x>0,index=(center.z>0?0:2)+side;
   if(deadLamps&(1<<index)){
    face.mat=65536;
    face.tint=face.tint*.061f+V{23,24,27};
   }
  }
  const bool liner=face.mat==65536&&face.tint.x<55;
  face.a=crush(face.a,face.mat,liner);face.b=crush(face.b,face.mat,liner);face.c=crush(face.c,face.mat,liner);
 }
}
inline Vertex deform(Vertex v,int mat){
 if(flipY>0&&(mat&4096)){
  float x=v.t.x,y=v.t.y;
  v.t.x=flipC*x-flipS*y;v.t.y=flipS*x+flipC*y;
 }
 return v;
}
// Only textured suites use this attribute. A stable instance seed and
// the horizontal tangent of the opening travel with its UVs, so a
// rotated copy has the right sight line and different tenants.
inline bool windowFace(int mat){return (mat&0xd1000)==524288&&(mat&255);}
inline float windowPose(float x,float z,float s,float c,float scale,int mat){
 const U lot=(U(int(__builtin_floorf(x*8.f+.5f)))*0x9e3779b9u ^ U(int(__builtin_floorf(z*8.f+.5f)))*0x85ebca6bu)>>23;
 const float k=15.f/hi(.0001f,scale);
 const int a=int(__builtin_floorf((mat&1048576?s:c)*k+15.5f));
 const int b=int(__builtin_floorf((mat&1048576?c:-s)*k+15.5f));
 return float((lot<<10)|(a<<5)|b);
}
extern "C" void pose(int first,float x,float y,float z,float s,float c){
 float scale=__builtin_sqrtf(s*s+c*c);
 for(int i=first;i<count;i++){
  auto &t=tris[i];
  auto move=[&](V &p){p={x+c*p.x+s*p.z,y+scale*p.y,z+c*p.z-s*p.x};};
  move(t.a.p);move(t.b.p);move(t.c.p);
  if(windowFace(t.mat)&&(x||z||s||c<0))t.a.t.z=t.b.t.z=t.c.t.z=windowPose(x,z,s,c,scale,t.mat);
  if(t.mat&4096){auto rotate=[&](V &p){p={c*p.x+s*p.z,p.y*scale,c*p.z-s*p.x};};rotate(t.a.t);rotate(t.b.t);rotate(t.c.t);}
 }
}
// The same rig is used by commuters, airport traffic and circuit rivals.
// Resolve a lamp here instead of referencing the player's brake uniform.
// Stream a compact donor through one scratch area. We never allocate all
// the garage models in the fixed triangle arena at the same time.
static unsigned char streetData[160000];
static Vertex streetVertices[10000];
// Reuse a scratch field per vehicle. The player's deformation and light
// masks are independent, even if the two cars share a garage model.
static Dent streetDents[4];
extern "C" void motorDent(int index,float hx,float hz,float dx,float dz,float power,float patch){
 if(index<0||index>=4)return;
 streetDents[index]={hx,hz,dx,dz,power,1.f/(.63f+.48f*power),absf(dz)<.65f?.18f:.45f,1.f/(.42f+.68f*power),patch};
}
extern "C" unsigned char *streetSlot(){return streetData;}
extern "C" void motorBody(int bytes,float x,float z,float s,float c,int paintRGB,int brake,int indicator,int dark,float bounce,
 int matte,int hitCount,int plateID){
 if(hitCount<0||hitCount>4)return;
 auto word=[](int k){return int(streetData[k])+(int(streetData[k+1])<<8);};
 int n=word(0),f=word(2),ix=4+9*n,material=ix+6*f;
 if(n>10000||4+9*n+7*f!=bytes||bytes>160000||count+f>=2010000)return;
 const V paint=color(paintRGB);
 const V tone[6]={paint,color(0x273c50),color(0x181a22),color(0xbabdc2),color(0x851728),color(0x666b74)};
 for(int i=0;i<n;i++){
  int k=4+i*6,l=4+6*n+3*i;
  float u=short(word(k))*.00025f,v=short(word(k+2))*.00025f,d=short(word(k+4))*.00025f;
  const auto *normal=(const signed char*)(streetData+l);
  Vertex pt={{u,v,d},{normal[0]/126.f,normal[1]/126.f,normal[2]/126.f}};
  if(hitCount)pt=crush(pt,4096,false,streetDents,hitCount);
  const V &p=pt.p,&r=pt.t;
  streetVertices[i]={{x+c*p.x+s*p.z,p.y+bounce,z+c*p.z-s*p.x},{c*r.x+s*r.z,r.y,c*r.z-s*r.x}};
 }
 for(int i=0;i<f;i++,ix+=6){
  int a=word(ix),b=word(ix+2),d=word(ix+4),m=streetData[material+i];
  if(a>=n||b>=n||d>=n)continue;
  Tri &t=tris[count++];t.a=streetVertices[a];t.b=streetVertices[b];t.c=streetVertices[d];
  if(m==6){
   // Plate corners deform with the same bumper. Their two texture
   // coordinates stay in the original packet, independent of car pose.
   auto uv=[&](int j){
    int k=4+6*n+3*j;
    return V{streetData[k]/126.f,streetData[k+1]/126.f,0};
   };
   t.mat=65536|(plateID&255);t.tint=color(0xffffff);
   t.a.t=uv(a);t.b.t=uv(b);t.c.t=uv(d);
  }else if(m<10){
   // Normals are already in world space, including trim and upholstery.
   t.mat=m==0?(4096|512|(matte?32:0)):m==1?(4096|8192|512):(4096|65536|512);
   t.tint=tone[m<6?m:2];
  }else{
   bool flash=short(word(4+a*6))*indicator>0;
   t.mat=512;
   switch(m-10){
    case 1: case 2: case 10:t.tint=color(brake?0xff4132:dark?0xef0715:0xa61522);break;
    case 3:t.tint=color(flash?0xffaa28:0x77371a);break;
    case 5: case 6:t.tint=color(dark?0xf9faff:0xc2cdda);break;
    case 7:t.tint=color(0x590910);break;
    default:t.tint=color(0x282831);
   }
  }
 }
}
extern "C" void rimBody(int first,int last,float x,float z,float s,float c,float scale,float rs,float rc){
 if(count+last-first>=2010000)return;
 for(int i=first;i<last;i++){
  Tri &t=tris[count++];t=tris[i];
  auto rotate=[&](V &p){
   float v=p.y-.338f,d=p.z*rc-v*rs;
   p={x+c*p.x+s*d,scale*(.338f+v*rc+p.z*rs),z+c*d-s*p.x};
  };
  rotate(t.a.p);rotate(t.b.p);rotate(t.c.p);
 }
}

extern "C" void instance(int first,int last,float x,float z,float s,float c){
 int start=count;if(count+last-first>=2010000)return;
 __builtin_memcpy(tris+count,tris+first,(last-first)*sizeof(Tri));count+=last-first;
 pose(start,x,0,z,s,c);
}
extern "C" void rewind(int n){count=n;}
extern "C" void settings(float t,int wet,int low,int ns,int ew,float roll,float pitch,float ss,float cc,float ws,float wc,float wb,int model){
 clockTime=t;rain=wet;lean=low==1;ultra=low>=2;maxed=low==3;PS=adaptive?(maxed?192:ultra?160:lean?96:128):maxed?448:ultra?320:lean?128:192;signalState[0]=ns;signalState[1]=ew;bodyRoll=roll;bodyPitch=pitch;spinS=ss;spinC=cc;wheelS=ws;wheelC=wc;wheelBase=wb;which=model;
}
extern "C" unsigned short *atlas(){return depths;}
inline U fetch(int id,int lod,float u,float v){
 Texture &t=tex[id];int p=t.size-lod,s=1<<p;
 return t.data[lod][(((int)__builtin_floorf(v*s)&(s-1))<<p)+((int)__builtin_floorf(u*s)&(s-1))];
}
inline V projectSun(V p){
 if(p.z>=1027)return {4608+(p.x+.55f*p.y)*.98f,440+(p.z-1027-p.y*1.75f)*2.1f,350*p.y};return {(p.x+p.y*.55f)*2.80f+1536,(p.z-p.y*1.75f)*3.28f+2670,p.y*350};}
// Reuse a projected silhouette for each tree species, branching pattern
// and rotation. Alpha-tested leaves still use their original texture.
constexpr int TW=100,TH=136;
static unsigned short canopy[216][TW*TH];
// Non-empty intervals in the baked masks. Eight-bit endpoints cover TW.
struct CanopySpan{unsigned char first,end;};
static CanopySpan canopyRows[216][TH];
static int casting=-1;
// A small player-centered depth atlas for the streamed districts. Heights
// are relative to the airport datum so the shore fits the same 16 bits.
constexpr int LOCAL=1024;
static unsigned short localDepth[LOCAL*LOCAL];
static bool tileLight=false,castingLocal=false;
static float lightX,lightZ,slopeX,slopeZ;
inline V districtUV(V p){
 float h=p.y-34.8f;
 return {LOCAL*.5f+(p.x-lightX+h*slopeX)*4,LOCAL*.5f+(p.z-lightZ+h*slopeZ)*4,hi(0,1024+h*335)};
}
inline V leafProjection(V p){return {40+40*(p.x+p.y*.55f),110+40*(p.z-p.y*1.75f),p.y*30000};}
extern "C" void bake(int first){
 for(int q=first;q<count;q++){
  const Tri&t=tris[q];if(t.mat&8192 || t.mat&256 || t.mat&512 || t.mat&2048)continue;
  if(!castingLocal&&(t.a.p.z>=1027)!=(t.b.p.z>=1027)||(t.a.p.z>=1027)!=(t.c.p.z>=1027))continue;
  bool outer=baking<0&&extension(t.a.p);V a,b,c;
  if(!castingLocal&&baking<0&&(t.a.p.z>=3615)!=(t.b.p.z>=3615))continue;
  if(!castingLocal&&baking<0&&(t.a.p.z>=3615)!=(t.c.p.z>=3615))continue;
  if(!castingLocal&&baking<0&&casting<0&&
     (peninsulaUV(t.a.p)!=peninsulaUV(t.b.p)||peninsulaUV(t.a.p)!=peninsulaUV(t.c.p)))continue;
  if(castingLocal){
   a=districtUV(t.a.p);b=districtUV(t.b.p);c=districtUV(t.c.p);
   if(hi(a.z,hi(b.z,c.z))<1124)continue;
  }
  else if(casting>=0){a=leafProjection(t.a.p);b=leafProjection(t.b.p);c=leafProjection(t.c.p);}
  else if(outer){a=coastUV(t.a.p);b=coastUV(t.b.p);c=coastUV(t.c.p);}
  else if(baking>=0){a=ruralShadow(t.a.p,datum);b=ruralShadow(t.b.p,datum);c=ruralShadow(t.c.p,datum);}
  else{a=projectSun(t.a.p);b=projectSun(t.b.p);c=projectSun(t.c.p);}
  float det=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);if(absf(det)<.01f)continue;
  int x0=hi(0,lo(a.x,lo(b.x,c.x))),x1=lo((castingLocal?LOCAL:casting>=0?TW:baking>=0?SPAN:outer?3328:SW)-1,hi(a.x,hi(b.x,c.x)));
  int y0=hi(0,lo(a.y,lo(b.y,c.y))),y1=lo((castingLocal?LOCAL:casting>=0?TH:baking>=0?LHEIGHT:SH)-1,hi(a.y,hi(b.y,c.y)));
  float dx=(c.y-a.y)/det,dy=(a.x-c.x)/det,ex=(a.y-b.y)/det,ey=(b.x-a.x)/det;
  for(int y=y0;y<=y1;y++){
   int left=x0,right=x1;
   if(x1-x0>18){
    float l=1e6f,r=-1e6f;
    auto slice=[&](V u,V v){
     if((u.y<=y&&v.y>=y)||(v.y<=y&&u.y>=y)){
      if(absf(u.y-v.y)<.0001f){l=lo(l,lo(u.x,v.x));r=hi(r,hi(u.x,v.x));return;}
      float x=u.x+(v.x-u.x)*(y-u.y)/(v.y-u.y);l=lo(l,x);r=hi(r,x);
     }
    };
    slice(a,b);slice(b,c);slice(c,a);left=hi(x0,l-1);right=lo(x1,r+1);
   }
   float u=(left-a.x)*dx+(y-a.y)*dy,v=(left-a.x)*ex+(y-a.y)*ey;
   for(int x=left;x<=right;x++,u+=dx,v+=ex){
    if(u<0||v<0||u+v>1)continue;
    if((t.mat&1024)&&fetch(t.mat&255,0,t.a.t.x+(t.b.t.x-t.a.t.x)*u+(t.c.t.x-t.a.t.x)*v,t.a.t.y+(t.b.t.y-t.a.t.y)*u+(t.c.t.y-t.a.t.y)*v)<0x80000000u)continue;
    auto &r=castingLocal?localDepth[y*LOCAL+x]:casting>=0?canopy[casting][y*TW+x]:baking>=0?scenic[baking][y*SPAN+x]:outer?island[y*3328+x]:depths[y*SW+x]; r=hi(r,lo(65535,a.z+(b.z-a.z)*u+(c.z-a.z)*v));
   }
  }
 }
}
extern "C" void leafMap(int index,int start,int end,float s,float c){
 int base=count;instance(start,end,0,0,s,c);casting=index;bake(base);casting=-1;count=base;
 // Pay once per rotation. A tree stamp then skips sky and empty scanlines.
 for(int y=0;y<TH;y++){
  const auto *row=canopy[index]+y*TW;
  int first=0,end=TW;
  while(first<end&&!row[first])++first;
  while(end>first&&!row[end-1])--end;
  canopyRows[index][y]={(unsigned char)first,(unsigned char)end};
 }
}
extern "C" void treeShadow(int index,float x,float z,float height){
 float h=ground(z);V p={x,h,z};bool sea=extension(p);
 float scaleX=sea?1.f:z>=1027?.98f:2.8f,scaleY=sea?(z>=3615?.65f:1):z>=1027?2.1f:3.28f;
 if(peninsulaUV(p)){scaleX=.419f;scaleY=.50f;}
 V q=sea?coastUV(p):projectSun(p);
 float sx=40/(height*scaleX),sy=40/(height*scaleY);
 int width=sea?3328:SW;
 int xl=hi(0,q.x-40/sx),xr=lo(width,q.x+60/sx+1),yl=hi(0,q.y-110/sy),yr=lo(SH,q.y+26/sy+1);
 auto tile=sea?island:depths;
 const float texel=1.f/sx;
 for(int j=yl;j<yr;j++){
  int v=110+(j-q.y)*sy;if(U(v)>=TH)continue;
  auto span=canopyRows[index][v];if(span.first==span.end)continue;
  // Conservative bounds only. Account for truncation toward zero at u=0
  // and leave a pixel at each end for rounding in the inverse projection.
  int left=hi(xl,q.x+(span.first-41)*texel-1);
  int right=lo(xr,q.x+(span.end-40)*texel+2);
  for(int i=left;i<right;i++){
   int u=40+(i-q.x)*sx;if(U(u)>=TW)continue;
   U sample=canopy[index][v*TW+u];if(!sample)continue;
   auto &d=tile[j*width+i];d=hi(d,lo(65535,q.z+sample*height*(350.f/30000)));
  }
 }
}
inline float lookupShadow(V s,int layer=-1){
 int x=s.x,y=s.y;
 int stride=layer==-3?LOCAL:layer==-2?3328:layer<0?SW:SPAN;
 if(U(x)>=stride-1||U(y)>=(layer==-3?LOCAL:layer<0?SH:LHEIGHT)-1)return 1;
 auto d=(layer==-3?localDepth:layer==-2?island:layer<0?depths:scenic[layer])+y*stride+x;float z=s.z+115,fx=s.x-x,fy=s.y-y;
 return ((d[0]<z)*(1-fx)+(d[1]<z)*fx)*(1-fy)+((d[stride]<z)*(1-fx)+(d[stride+1]<z)*fx)*fy;
}
inline float shadow(V p){
 int layer=-1;V q;
 if(tileLight&&p.x>1500){layer=-3;q=districtUV(p);}
 else if(p.z<8000&&extension(p)){layer=-2;q=coastUV(p);}
 else if(p.z>=8000){
  int k=int((p.z-3627)/PATCH);layer=k%STREAM;
  q=ruralShadow(p,3627+PATCH*k);
 }else q=projectSun(p);
 float s=lookupShadow(q,layer);
 if(lean||adaptive||sq(p.x-eye.x)+sq(p.z-eye.z)>32400)return s;
 float r=maxed?.93f:.67f;
 float a=lookupShadow(q+V{r,.38f,0},layer)+lookupShadow(q-V{r,.38f,0},layer)
  +lookupShadow(q+V{-.38f,r,0},layer)+lookupShadow(q-V{-.38f,r,0},layer);
 if(!ultra)return .42f*s+.145f*a;
 return .25f*s+.1375f*a+.05f*(lookupShadow(q+V{1.57f,-.6f,0},layer)+lookupShadow(q-V{1.57f,-.6f,0},layer)
  +lookupShadow(q+V{.6f,1.57f,0},layer)+lookupShadow(q-V{.6f,1.57f,0},layer));
}
inline V filtered(int id,int lod,float u,float v){
 int n=1<<(tex[id].size-lod),mask=n-1;auto p=tex[id].data[lod];
 float a=u*n-.5f,b=v*n-.5f;int x=__builtin_floorf(a),y=__builtin_floorf(b);a-=x;b-=y;
 int l=x&mask,r=(x+1)&mask,t=(y&mask)*n,k=((y+1)&mask)*n;
 return mix(mix(un(p[t+l]),un(p[t+r]),a),mix(un(p[k+l]),un(p[k+r]),a),b);
}
// RGB irradiance from the actual lamps and shopfronts, sampled on the street.
static U street[1600*2304];
extern "C" U* lightfield(){return street;}
extern "C" void light(float x,float z,float rad,int tint){
 x=x*.5f+800;z=z*.5f+335;rad*=.5f;
 int l=hi(0,x-rad),r=lo(1599,x+rad),t=hi(0,z-rad),b=lo(2303,z+rad);
 V c=color(tint);
 for(int j=t;j<=b;j++)for(int i=l;i<=r;i++){
  float d=(sq(x-i)+sq(z-j))/sq(rad),f=sq(sat(1-d))/(1+d*4);
  U& v=street[j*1600+i];v=rgb(un(v)+c*f);
 }
}
inline V atNight(V c,V p){
 float a=p.x*.5f+800,b=p.z*.5f+335;
 V tint=c*V{.20f,.253f,.412f};
 if(climate==8){
  float u=p.x*.5f+p.z*.074f,band=absf(u-__builtin_floorf(u*.1f)*10-5)*.2f;
  V glow=mix({9,170,255},{255,17,122},band);
  return tint+glow*(c*.0029f+V{.12f,.12f,.12f})*sat(1.1f-(p.y-ground(p.z))*.061f);
 }
 if(a<0||a>=1599||b<0||b>=2303)return tint;
 auto q=street+int(b)*1600+int(a);a-=int(a);b-=int(b);
 V s=mix(mix(un(*q),un(q[1]),a),mix(un(q[1600]),un(q[1601]),a),b);
 return tint+s*(c*.0039f+V{.28f,.28f,.28f})*sat(1.27f-(p.y-ground(p.z))*.086f);
}
inline V skyColor(V d,bool clouds,int climate){
 if(climate>=6){
  float y=sat(d.y),dst=sq(d.x-moon.x)+sq(y-moon.y)+sq(d.z-moon.z);
  float u=d.x/(y+.1f),v=d.z/(y+.1f);
  V layer=filtered(1,0,.084f*u+clockTime*.001f,.12f*v);
  float n=layer.x;
  float stars=climate==6&&clouds?filtered(1,0,.675f*d.x+.315f*d.z,.813f*d.y).z*sat(4*y)*sat((158-n)*.022f):0;
  float glow=climate==7?.0015f/(.015f+dst):dst<.00048f?1.f:.0032f/(.01f+dst);
  if(climate==8)return mix({7,5,29},{121,37,119},sq(sat(1-y*2)))+V{101,221,255}*glow;
  return mix({6,10,28},{68,77,117},sq(sat(1-y*2)))+V{.68f,.76f,1}*((n-125)*.18f)+V{198,222,255}*glow+V{.81f,.89f,1}*stars;
 }
 float y=sat(d.y),a=sat(1-2.3f*y),dist=hi(.00001f,1-d.dot(sun));
 if(climate==1||climate==2||climate==5){
  float u=.5f+d.x*.084f/(y+.055f)+.0016f*clockTime,v=.2f+d.z*.125f/(y+.055f);
  V layer=filtered(1,0,u,v);
  float n=layer.x+(filtered(1,0,2.43f*u,2.71f*v).x-114)*.155f;
  if(climate==2)return mix({205,211,214},{150,169,188},y)+V{1,1,1}*((n-118)*.09f);
  if(climate==5)return mix({17,24,63},{245,128,112},sq(sq(a)))+V{.85f,.7f,.98f}*((n-76)*.25f);
  V clear=mix({28,123,201},{203,234,247},a*a);
  V billow=mix({171,198,221},{265,264,260},sat(layer.y*.0061f));
  return mix(clear,billow,ease((n-124)*.019f)*sat(y*10)) + V{255,241,195}*(.0012f/dist);
 }
 V c=mix({49,117,172},{255,159,131},a*a);
 c=mix(c,{255,222,171},sat(1-y*6));
 if(clouds){
  float g=1/(y+.045f);V n=filtered(1,0,d.x*g*.085f+.5f+clockTime*.001f,d.z*g*.12f+.23f);
  float w=sat((n.x-117)*.028f)*sat(y*12);
  c=mix(c,mix({255,156,129},{255,229,175},sat((n.x-130)*.024f+(n.y-125)*.004f)),w*.89f);
 }
 if(climate==3||climate==4){
 float cloud=filtered(1,0,d.x*.61f+clockTime*.001f,d.z*.59f-y*.4f).x;
 if(climate==4)return mix({24,34,55},{138,154,169},sat(1-y*2.5f))+V{1,1,1}*((cloud-120)*.65f);
 return mix({73,93,124},{195,208,218},sat(1-y*1.9f)) + V{1,1,1}*((cloud-120)*.39f);
 }
 return c+V{138,94,42}*(.012f/(dist+.012f))+V{255,220,142}*(.00072f/dist);
}
inline V sky(V d,bool clouds){
 if(skyRatio<0||!clouds||skyA==skyB)return skyColor(d,clouds,climate);
 return mix(skyColor(d,true,skyA),skyColor(d,true,skyB),skyRatio);
}
inline V trace(V o,V r){
 float nearest=450; int hit=-1; V inv={1/(r.x+1e-9f),1/(r.y+1e-9f),1/(r.z+1e-9f)};
 int dir=(r.x>0)+2*(r.z>0);
 Box* boxes=local[dir];
 for(int i=0;i<nl[dir];i++){
  V a=(boxes[i].a-o)*inv,b=(boxes[i].b-o)*inv;
  float t=hi(hi(lo(a.x,b.x),lo(a.y,b.y)),lo(a.z,b.z));
  float e=lo(lo(hi(a.x,b.x),hi(a.y,b.y)),hi(a.z,b.z));
  if(t>0 && t<nearest && t<e){nearest=t;hit=i;}
 }
 if(hit<0)return r.y<0?V{54,51,62}:sky(r,false);
 V p=o+r*nearest;
 V q=un(fetch(boxes[hit].id,2,(p.x+p.z)/18,-p.y/19));
 if(climate>=6){
  V lamps=climate==8?(p.x>o.x?V{19,182,255}:V{250,28,158}):V{163,143,129};
  return mix(q*.52f+lamps*.26f,sky(r,false),sat(.09f+nearest*.002f));
 }
 return mix(q,V{255,174,112},.12f+nearest*.002f);
}
inline V chassis(V p,int mat){
 if(mat&8388608){
  float a=p.x+.39f,b=p.y-helmY;
  float y=b*wheelTurnC-a*wheelTurnS;
  float weight=(mat&1048576)?sat((p.z-.082f)/.213f):1.f;
  p.x+=weight*(a*wheelTurnC+b*wheelTurnS-a);p.y+=weight*(y-b);p.z+=weight*(y-b)*.26f;
 }
 if(mat&4194304){
  // Each tire rests on its own road sample. Its caliper turns with the
  // knuckle but never spins with the rotor (wheel + bit 20).
  int slot=(p.z>0?0:2)+(p.x>0);
  float radius=baseRadius,z=p.z>0?wheelBase*.5f:-wheelBase*.5f,a=p.y-radius,b=p.z-z;
  if(!(mat&1048576)){
   float c=perTire?wheelCos[slot]:spinC,s=perTire?wheelSin[slot]:spinS;
   p.y=radius+a*c-b*s;p.z=z+a*s+b*c;
  }
  float hubX=p.x>0?trackWidth:-trackWidth;
  p.y+=contact[slot]-camber*hubX-camberPitch*z;
  if(z>0){
   float l=p.x-hubX,m=p.z-z;
   float ratio=wheelS/hi(.15f,wheelC-(hubX/wheelBase)*wheelS);
   float k=1/__builtin_sqrtf(1+ratio*ratio);
   p.x=hubX+k*(l+ratio*m);p.z=z+k*(m-ratio*l);
  }
  if(bentWheel[slot]>0||flatWheel[slot]>0){
   const float lean=bentWheel[slot]*(hubX>0?1:-1);
   const float toe=lean*.067f;
   const float a=p.x-hubX,b=p.y-radius,l=p.z-z;
   p.x+=l*toe-.17f*lean*b;
   p.y+=.17f*lean*a-flatWheel[slot]*radius*.19f;
   p.z-=toe*a+(.057f*bentWheel[slot])*(z>0?1:-1);
   p.y=hi(.009f,p.y);
  }
 }else{
  const float c=1/__builtin_sqrtf(1+bodyRoll*bodyRoll),d=1/__builtin_sqrtf(1+bodyPitch*bodyPitch);
  const float h=p.y-.39f,bank=(h+p.x*bodyRoll)*c;
  p.x=(p.x-h*bodyRoll)*c;
  p.y=.39f+(bank+p.z*bodyPitch)*d;
  p.z=(p.z-bank*bodyPitch)*d;
 }
 if(flipY>0){
  const float x=p.x,y=p.y;
  p.x=flipC*x-flipS*y;p.y=flipY+flipS*x+flipC*y;
 }
 p.y+=lift+grade*(p.z*noseC-p.x*noseS);
 return p;
}
static int packed;extern "C" int batchSize(){return packed;}
extern "C" float *pack(int start,int end,int vehicle,int hood){
 float* dst=(float*)pix;
 for(int i=start;i<end;i++){
  auto &t=tris[i];float mat=t.mat;
  if(hood>=2 && !(t.mat&8192))continue;
  if((hood&1)&&(t.a.p.z<.61f||t.b.p.z<.61f||t.c.p.z<.61f||t.a.p.y>hoodY||t.b.p.y>hoodY||t.c.p.y>hoodY))mat=-1;
  auto put=[&](Vertex a){if(vehicle)a=deform(a,t.mat);V p=vehicle?chassis(a.p,t.mat):a.p;*dst++=p.x;*dst++=p.y;*dst++=p.z;*dst++=a.t.x;*dst++=a.t.y;*dst++=a.t.z;*dst++=t.tint.x;*dst++=t.tint.y;*dst++=t.tint.z;*dst++=mat;};
  put(t.a);put(t.b);put(t.c);
 }
 packed=(dst-(float*)pix)/30;return (float*)pix;
}
inline V world(V p){return {car.x+ca*p.x+sa*p.z,car.y+p.y,car.z+ca*p.z-sa*p.x};}
static bool flying=false;
static float bankS=0,bankC=1;
extern "C" void flightView(int enabled,float s,float c){flying=enabled;bankS=s;bankC=c;}
// Preserve the JS double-precision eye offset before world positions are
// narrowed to float32. Project close meshes in a moving local frame.
static V relativeEye;
static int relativeFirst=2010000;
static bool hasRelative=false;
extern "C" void localCamera(float dx,float dz,int first){
 relativeEye={dx,0,dz};relativeFirst=first;hasRelative=first>=0;
}
inline V orientCamera(V a){
 float z=a.z*cy+a.x*sy;
 float u=a.x*cy-a.z*sy,v=a.y*cp+z*sp;
 return {u*bankC-v*bankS,u*bankS+v*bankC,z*cp-a.y*sp};
}
inline V camera(V p){return orientCamera(p-eye);}
inline V dir(float x,float y){
 float u=x;x=x*bankC+y*bankS;y=y*bankC-u*bankS;
 float z=cp+y*sp;
 return {x*cy+z*sy,y*cp-sp,z*cy-x*sy};
}
struct Screen{float x,y,d;V t;};
inline Screen project(Vertex a){float d=1/a.p.z;return {K+F*a.p.x*d,L-F*a.p.y*d,d,a.t*d};}

static bool oceanPass=false;static U mirrorSea[1024*768];static int seaW=0,seaH=0;
static U probe[4*448*448];static int face=-1;
extern "C" U* environment(){return probe;}
static V baySize;
extern "C" void displayBay(float halfWidth,float halfLength,float axle){baySize={halfWidth,halfLength,axle};}
// Interior of the inspection bay, in car coordinates. Trace the same panels
// for camera rays, glass and body reflections. No extra cube-map captures.
inline float fold(float v){return absf(v-__builtin_floorf(v)-.5f);}
inline float strip(float x,float w,float blur){return ease(.5f+(w-absf(x))/blur);}
V studioRay(V p,V d,bool reflection){
 float tx=(d.x>0.f?10.f-p.x:10.f+p.x)/hi(.0001f,absf(d.x));
 float tz=(d.z>0.f?12.f-p.z:12.f+p.z)/hi(.0001f,absf(d.z));
 float ty=(d.y>0.f?6.8f-p.y:p.y)/hi(.0001f,absf(d.y));
 float edge=lo(tx,tz);
 V hit=p+d*lo(edge,ty);
 float a=hit.x,b=hit.z,h=hit.y;
 if(ty<edge&&d.y<0.f){
  float r=__builtin_sqrtf(a*a+b*b);

 
  float shade=.087f*ease((a+.34f*b+3.f)*.45f)*ease((4.f-a-.34f*b)*.35f);
  float grain=a*431.4f+b*326.7f;
  float grit=fold(grain*fold(grain*.027f));
  float k=.255f+.037f*b/12.f+shade+grit*.026f;
  V stone=V{.916f,.977f,1.06f}*k;
  float seam=.14f*strip(lo(fold(a*.36f),fold(b*.36f)),.0019f,.006f);
  float rim=strip(r-3.96f,.026f,.025f);
  float slab=strip(r,3.94f,.012f);
  V color=stone*(1.f-seam)*(1.f-slab)+V{.316f,.342f,.38f}*(1.f+grit*.046f-r*.023f)*slab;
  color=color+V{.62f,.58f,.49f}*rim+V{.042f,.048f,.059f}*ease((r-4.f)*.6f);
  // Long, diffused patches of light from the high windows.
  float band=strip(a+.42f*b+2.1f,1.59f,.74f)+strip(a+.42f*b-2.27f,1.6f,.69f);
  color=color+V{.137f,.115f,.085f}*(band*(.3f+.7f*ease((b+6.f)*.115f)));
  color=color+V{.08f,.069f,.053f}*ease((absf(a)-5.f)*.2f);
  if(reflection)return color*.79f;
  float dx=hi(0.f,absf(a)-baySize.x*.68f),dz=hi(0.f,absf(b)-baySize.y*.79f);
  float dx2=hi(0.f,absf(a+.23f)-baySize.x*.88f),dz2=hi(0.f,absf(b-.28f)-baySize.y*.94f);
  float ao=.75f/(1.f+(dx*dx+dz*dz)*4.3f);
  float shadeCast=.46f/(1.f+(dx2*dx2+dz2*dz2)*2.2f);
  float w=absf(a)-baySize.x*.83f,t=absf(b)-baySize.z;
  float tire=.79f/(1.f+w*w*27.f+t*t*19.f);
  float heel=.56f*strip(t,.173f,.12f)*strip(w,.096f,.089f);
  return color*((1.f-ao)*(1.f-shadeCast)*(1.f-tire)*(1.f-heel));
 }
 if(ty<edge){
  float panel=strip(a,3.8f,.084f)*strip(b,6.8f,.086f);
  float light=strip(fold(a*.37f),.39f,.046f)*strip(b,5.6f,.071f);
  return V{.118f,.13f,.149f}+V{.969f,.973f,1.f}*(panel*(.3f+.76f*light));
 }
 float u=tx<tz?b:a;
 float inset=strip(u,8.2f,.08f);
 float foot=strip(h-.13f,.13f,.036f);
 float wide=strip(u,7.44f,.09f);
 float reveal=strip(h-.317f,.029f,.032f);
 float tint=strip(h-3.46f,2.35f,.089f);
 float rib=fold(u*4.8f);
 float veil=strip(rib,.082f,.087f);
 float vertical=.17f+.14f*ease(h*.44f)+.095f*strip(u,4.7f,6.f);
 float variant=.81f+.19f*fold(u*.142f);
 V stone=V{.956f,.989f,1.067f}*(vertical*variant*(1.f-veil*.19f));
 stone=stone*(1.f-.48f*foot)+V{.17f,.127f,.084f}*(1.f/(.95f+sq(h-.38f)*2.7f));
 V wall=stone+V{.84f,.593f,.292f}*(reveal*inset);
 if(tx<tz){
  float blind=strip(fold(u*.62f),.024f,.036f);
  float panel=tint*wide;
  V sky=mix(V{1.19f,1.043f,.836f},V{.45f,.623f,.843f},ease((h-1.f)*.215f));
  float rail=strip(h-4.81f,.047f,.037f);
  float sill=strip(h-1.12f,.096f,.043f);
  wall=mix(wall,sky,panel*(1.f-.89f*hi(blind,rail)));
  wall=wall*(1.f-sill*wide*.69f);
 }else{
  float alcove=strip(h-3.31f,2.31f,.05f)*inset;
  float wash=strip(u,6.3f,4.4f)*ease(h*.36f);
  wall=mix(wall,V{.137f,.155f,.188f}+V{.166f,.175f,.2f}*wash,alcove);
  float fluted=strip(absf(u)-6.4f,1.79f,.03f);
  wall=mix(wall,V{.245f,.158f,.113f}*(.71f+rib-veil*.47f),fluted*alcove);
  float lamp=strip(absf(u)-4.735f,.073f,.055f)*strip(h-3.28f,2.18f,.097f);
  wall=wall+V{1.f,.85f,.65f}*(lamp+.17f/(1.f+sq(absf(u)-4.735f)*6.f));
 }
 return wall;
}
V studioPaint(V p,V n,V d,V base,int flags,int coating){
 float facing=absf(n.x*d.x+n.y*d.y+n.z*d.z);
 V r=d-n*(2.f*(n.x*d.x+n.y*d.y+n.z*d.z));
 V env=studioRay(p,r,true);
 float f=sq(1.f-lo(facing,1.f));
 float sky=sat(n.y*.63f+.56f);
 float key=sat(.58f*n.x+.63f*n.y-.51f*n.z);
 float side=sat(-.71f*n.x+.3f*n.y+.61f*n.z);
 float light=.43f+.45f*sky+.24f*key+.17f*side;
 float occ=.62f+.38f*ease(p.y*1.63f);
 float catchLight=ease((env.y-.66f)*2.8f);
 if((flags&8192)!=0)return V{.023f,.041f,.061f}+env*(.37f+.37f*f);
 if((flags&65536)!=0){
  float metallic=ease((base.z-.49f)*4.8f)*(1.f-ease((base.x-.8f)*5.f));
  return (base*(light*(1.f-metallic*.44f))+env*(.037f+.39f*metallic+.082f*f))*occ;
 }
 if((flags&16384)!=0){base=V{.039f,.045f,.058f};coating=2;}
 if(!(flags&16384)&&p.y>belt)base=twoTone;
 if(coating==3)return V{.009f,.011f,.016f}*light+env*(.009f+.047f*f);
 float sheen=coating==1?.112f:coating==2?.04f:.28f;
 float streak=strip(absf(r.x)-.917f,.041f,.061f)*strip(r.y-.25f,.27f,.056f);
 V pigment=base*(light*(1.f-.075f*f));
 V shine=env*(sheen*(.54f+f)+.068f*f)+V{.88f,.9f,1.f}*((catchLight*.29f+streak*.53f)*sheen);
 if(coating==4){
  float row=(p.x+p.z)*96.f,col=(p.y*1.35f+p.z-p.x)*96.f;
  float twill=fold((__builtin_floorf(row)+__builtin_floorf(col))*.25f+.125f)>.24f?fold(row):fold(col);
  pigment=(V{.07f,.076f,.084f}+base*.064f)*((.76f+twill*.75f)*light);
  shine=shine*.84f;
 }
 if(coating==5){pigment=pigment*.86f;shine=shine*1.26f+base*env*.12f;}
 if(coating==6){pigment=pigment+V{.16f,.115f,.035f}*(sky*(1-f))+V{.04f,.165f,.29f}*f;shine=shine*1.14f;}
 if(coating==7){
  float h=__builtin_floorf((p.x+.58f*p.z)*241.f)*.3387f+__builtin_floorf((p.y-.92f*p.z)*97.f)*.719f,chip=h-__builtin_floorf(h);
  pigment=V{.095f,.108f,.121f}*((.42f+chip*chip)*light);shine=shine*(.6f+chip*.29f);
 }
 if(coating==8){pigment=base*.067f;shine=env*(.88f+.15f*f)+shine*.44f;}
 V c=(pigment+shine+env*base*(sheen*.57f))*occ;
 V peak={hi(0.f,c.x-.82f),hi(0.f,c.y-.82f),hi(0.f,c.z-.82f)};
 return c-peak+V{peak.x/(1.f+5.f*peak.x),peak.y/(1.f+5.f*peak.y),peak.z/(1.f+5.f*peak.z)};
}
inline V reflectCity(V p,V d){
 float t=hi(absf(d.x),absf(d.z));
 if(t<.001f||absf(d.y)>t)return trace(p,d);
 int f=absf(d.x)>absf(d.z)?(d.x>0?1:3):(d.z>0?0:2);
 float u=(f==0?d.x:f==1?-d.z:f==2?-d.x:d.z)/t;
 int x=lo(PS-1,hi(0,(u+1)*(.5f*PS))),y=lo(PS-1,hi(0,(1-d.y/t)*(.5f*PS)));
 auto q=probe+(f*PS+y)*PS+x;
 if(lean||x==PS-1||y==PS-1)return un(*q);
 float fx=(u+1)*(.5f*PS)-x,fy=(1-d.y/t)*(.5f*PS)-y;
 return mix(mix(un(*q),un(q[1]),fx),mix(un(q[PS]),un(q[PS+1]),fx),fy);
}
static int dashSpeed;extern "C" void speedo(int speed){dashSpeed=speed;}
static int roomFirst;extern "C" void setRooms(int id){roomFirst=id;}
// Consecutive pixels on a scan line usually hit the same room. Keep
// one layout and light calculation, keyed by the full pane and sky state.
struct RoomPlan{
 U ix,iy;int tag,kind,weather,style,slot,page;
 float phase,power,temp,opening,dusk,transmit;
 bool flip;
 V tint,fabric;
};
inline const RoomPlan& roomPlan(U ix,U iy,int tag,int id,bool office,bool airport){
 static RoomPlan last;
 int kind=id|(office?256:0)|(airport?512:0);
 float phase=skyRatio>=0?sun.y:2.f;
 if(last.ix==ix&&last.iy==iy&&last.tag==tag&&last.kind==kind&&last.weather==climate&&last.phase==phase)return last;
 U building=U(id)*0x27d4eb2du ^ U(tag)*0x165667b1u;
 U unit=(ix>>1)*0x9e3779b9u ^ iy*0x85ebca6bu ^ building;
 unit^=unit>>16;unit*=0x7feb352du;unit^=unit>>15;
 U seed=unit^(ix*0x9e3779b9u);
 seed^=seed>>16;seed*=0x7feb352du;seed^=seed>>15;seed*=0x846ca68bu;seed^=seed>>16;
 float power=((seed>>16)&255)/255.f,temp=(seed>>24)/255.f,opening=((seed>>8)&255)/255.f;
 int style=seed&7;
 U plan=(ix/3)*0xbb67ae85u ^ (iy/3)*0x3c6ef373u ^ building;
 int stride=1+int((plan>>16)&3u);if(stride>2)stride++;
 int slot=airport?seed&7:((plan>>19)+(ix+3*iy)*stride)%9,page=airport?3:office?2:(seed>>15)&1;
 bool flip=page<2&&(seed&0x4000u);
 float dusk=skyRatio>=0?1-ease((sun.y+.15f)/.34f):climate>=6?1.f:climate==5?.81f:0.f;
 float late=skyRatio>=0?ease((-sun.y-.60f)/.36f):climate==7?1.f:climate>=6?.34f:0.f;
 float occupancy=.62f*(unit&255)/255.f+.38f*power;
 float threshold=office?.37f+.29f*dusk+.13f*late:.91f-.47f*dusk+.29f*late;
 float lit=ease((occupancy-threshold+.045f)/.09f);
 float light=(.36f+.21f*power)*(1-.83f*dusk)+lit*(.11f+dusk*(.46f+.14f*temp));
 V cast=office?V{.84f+.14f*temp,.94f,1-.12f*temp}:V{1,.79f+.15f*temp,.58f+.26f*temp};
 V tint=mix({.83f,.89f,.98f},cast,.37f+.63f*lit)*light;
 V fabric=office?V{130,145,158}:style<3?mix({138,125,115},{184,171,150},temp):mix({89,97,105},{181,140,107},temp);
 last={ix,iy,tag,kind,climate,style,slot,page,phase,power,temp,opening,dusk,.28f+.105f*opening+.14f*lit*dusk,flip,tint,fabric};
 return last;
}
inline V room(V uv,V ray,V c,int id,int lod,float depth,int mat){
 bool airport=uv.x>=128.f,sash=uv.y>=256.f,office=!sash&&uv.y>=128.f;
 float x=uv.x*(sash?3.f:6.f),y=uv.y*(sash?3.f:6.f);
 U ix=U(__builtin_floorf(x)),iy=U(__builtin_floorf(y));x-=ix;y-=iy;
 float border=(id==9||id==12)?.105f:.043f;
 float u=sash?(x-.5f)*(512.f/258)+.5f:(x-border)/(1-2*border);
 float v=sash?(y-.5f)*(512.f/327)+.5f:(y-.105f)/.797f;
 if(u<0||u>1||v<0||v>1)return c;
 const int tag=int(uv.z/depth+.5f);
 float tx=tag?(float((tag>>5)&31)-15.f)/15.f:mat&1048576?0.f:1.f;
 float tz=tag?(float(tag&31)-15.f)/15.f:mat&1048576?1.f:0.f;
 V d=ray.unit();
 float h=sat(absf(d.x*tz-d.z*tx)),grazing=sq(1-h);
 if(sash?absf(u-.5f)<.023f||absf(v-.486f)<.018f:absf(u-.5f)<.009f||absf(v-.218f)<.009f)return c*.68f;
 const auto& plan=roomPlan(ix,iy,tag,id,office,airport);
 float temp=plan.temp,opening=plan.opening;
 int style=plan.style,slot=plan.slot,page=plan.page;
 float ox=airport?u:(u-.5f)*(sash?.58f:.81f)+.5f;
 float oy=airport?v:(v-.5f)*(sash?.77f:.76f)+.53f;
 float k=1.f/hi(.08f,h),reach=.82f+.36f*temp;
 float dx=(d.x*tx+d.z*tz)*k*(airport?.56f:.34f*reach),dy=-d.y*k*(airport?.72f:.41f*reach);
 float t=lo(1,lo((dx>=0?1-ox:ox)/hi(.00001f,absf(dx)),(dy>=0?1-oy:oy)/hi(.00001f,absf(dy))));
 float a=sat(ox+t*dx),b=sat(oy+t*dy);
 V interior;
 if(t>=.999f){
  if(plan.flip)a=1-a;
  float s=((slot%3)+a*.91f+.045f)/3,r=((slot/3)+b*.91f+.045f)/3;
  int mip=int(lo(3,lod+(sash?0:1)));
  interior=maxed&&!adaptive&&depth<48?filtered(roomFirst+page,mip,s,r):un(fetch(roomFirst+page,mip,s,r));
 }else if(office||airport){
  float panel=1-ease((absf(t-.54f)-.022f)/.031f);
  interior=b<.001f?mix(V{128,138,148},V{240,245,240},panel):b>.999f?V{71,79,89}:V{92,107,128}*(.65f+.45f*t);
 }else if(b<.001f){
  float offset=sq((a-.38f-.23f*temp)*1.34f)+sq(t-.57f);
  interior=V{173,145,122}*(.58f+.35f*t)+V{128,107,79}*(1.f/(1+68*offset));
 }else if(b>.999f)interior=V{87,63,51}*(.66f+.24f*t);
 else{
  float recess=1-ease((absf(t-.66f)-.12f)/.04f);
  interior=mix({120,99,89},{171,145,128},temp)*(.48f+.44f*t);
  if(b>.22f&&b<.91f)interior=interior*(1-recess*.48f);
  if(b>.91f)interior=interior*.61f;
 }
 if(airport)return mix(interior*V{.89f+.12f*temp,.98f,1.05f-.1f*temp}*(.83f+.38f*plan.power),c,.19f+.42f*grazing+.18f*sat(depth*.006f));
 if(ultra&&face<0&&depth<38&&t>.43f){
  float x=ox+dx*.43f,y=oy+dy*.43f;
  if(plan.flip)x=1-x;
  U front=fetch(roomFirst+page,depth<18?0:1,((slot%3)+x*.91f+.045f)/3,((slot/3)+y*.91f+.045f)/3);
  float mask=1.f-(front>>24)/255.f;
  V finish=mix({24,33,38},{61,36,22},temp);
  interior=mix(interior,finish,mask*1.33f*(1-ease((depth-15)/23)));
 }
 float cx=sat(u+dx*.083f),cy=sat(v+dy*.083f),fine=1-ease((depth-14)/48);
 if(style<3||(office&&style==3)){
  if(cy<.24f+.81f*opening){
   float ridge=cy*22;ridge-=__builtin_floorf(ridge);
   float slat=style==2?.91f:.89f+fine*(.23f*(ridge-.5f)-.25f*(1-ease((ridge-.04f)/.13f)));
   interior=mix(interior,plan.fabric*slat,style==2?.76f:.92f);
  }
 }else if(!office&&style<7){
  float width=.085f+.39f*opening+.18f*sq(cy-.62f);
  if(cx<width||1-cx<width*(.69f+.47f*temp)){
   float pleat=cx*20.f+.65f*sq(cy-.64f);pleat=absf(pleat-__builtin_floorf(pleat)-.5f);
   interior=mix(interior,plan.fabric*(.86f+fine*(pleat-.25f)),style==6?.61f:.91f);
  }
 }
 interior=interior*plan.tint;
 V pane=c*V{.71f,.79f,.85f};
 V reflected=mix({61,66,74},{82,122,163},sat(.42f+1.64f*d.y))*(1-.78f*plan.dusk);
 pane=mix(pane,reflected,.085f+.26f*grazing);
 if(ultra&&!adaptive&&!flying&&face<0&&depth<64){
  float lateral=2*(d.x*tx+d.z*tz);
  V r={lateral*tx-d.x,d.y,lateral*tz-d.z};
  float reach=sat((hi(absf(r.x),absf(r.z))-absf(d.y))*5)*(1-ease((depth-28)/36));
  if(reach>0){
   V opposite=reflectCity(eye,r)*V{.56f,.66f,.74f};
   pane=mix(pane,{lo(opposite.x,110),lo(opposite.y,130),lo(opposite.z,150)},reach*(.20f+.21f*grazing));
  }
 }
 float transmit=plan.transmit*(1-.91f*grazing)*(1-.5f*sat(depth*.006f));
 return mix(pane,interior,transmit);
}
// A local mask for the selected aircraft, then a dozen smaller ones
// for nearby traffic. Both renderers sample the same masks on the actual
// receiving surface, including runway paint and pavement aggregate.
namespace airCast {
using Byte=unsigned char;
constexpr int mainSide=512,side=128,slots=13;
struct Pt{float x,y;};
struct Patch{float x,z,scale,gain;};
static Pt points[1536];
static unsigned short indices[6144];
static Patch bounds[slots];
static Byte tiles[mainSide*mainSide+(slots-1)*side*side],tmp[mainSide*mainSide];
static int count;
inline int dim(int slot){return slot?side:mainSide;}
inline Byte *tile(int slot){return slot?tiles+mainSide*mainSide+(slot-1)*side*side:tiles;}
inline void swap(Pt &a,Pt &b){Pt t=a;a=b;b=t;}
// The projection contains overlapping faces. Fill once without blending,
// including both windings of thin wings, flaps and stabilizers.
inline void triangle(Byte *mask,int n,Pt a,Pt b,Pt c){
 if(a.y>b.y)swap(a,b);
 if(a.y>c.y)swap(a,c);
 if(b.y>c.y)swap(b,c);
 int y=hi(0,__builtin_ceilf(a.y)),end=lo(n,__builtin_ceilf(c.y));
 if(y>=end)return;
 float slope=(c.x-a.x)/(c.y-a.y);
 auto span=[&](Pt p,Pt q,int stop){
  if(y>=stop)return;
  float m=(q.x-p.x)/(q.y-p.y);
  for(;y<stop;y++){
   float u=a.x+(y-a.y)*slope,v=p.x+(y-p.y)*m;
   int left=hi(0,__builtin_ceilf(lo(u,v))),right=lo(n,__builtin_ceilf(hi(u,v)));
   if(right>left)__builtin_memset(mask+y*n+left,255,right-left);
  }
 };
 span(a,b,lo(end,__builtin_ceilf(b.y)));span(b,c,end);
}
// Two sliding windows give a tent filter at constant cost. Running
// column sums avoid strided writes and four full passes on mobile.
static void blur(const Byte *from,Byte *to,int n,int r,float strength){
 int sum[mainSide+2*(mainSide/8+1)]={};
 const int k=2*r+1;
 const float scale=strength/(k*k);
 int *col=sum+r+1;
 for(int y=0;y<r;y++)for(int i=0;i<n;i++)col[i]+=from[n*y+i];
 for(int y=0;y<n;y++){
  const Byte *row=from+n*y;
  if(y+r<n)for(int i=0;i<n;i++)col[i]+=row[n*r+i];
  if(y>r)for(int i=0;i<n;i++)col[i]-=row[i-n*(r+1)];
  int s=0;
  for(int i=0;i<r;i++)s+=col[i];
  for(int i=0;i<n;i++){
   s+=col[i+r]-col[i-r-1];
   to[i]=Byte(s*scale+.5f);
  }
  to+=n;
 }
}
extern "C" Pt *airPoints(){return points;}
extern "C" unsigned short *airIndices(){return indices;}
extern "C" Patch *airBounds(int total){count=total>=0&&total<=slots?total:0;return bounds;}
extern "C" Byte *airMask(int slot){return slot>=0&&slot<slots?tile(slot):nullptr;}
extern "C" void airProject(int slot,int faces,int radius,float direct){
 if(slot<0||slot>=slots||faces<0||faces>2048)return;
 int n=dim(slot);Byte *dst=tile(slot);
 __builtin_memset(dst,0,n*n);
 if(direct<.001f)return;
 for(int i=0;i<faces*3;i+=3){
  if(indices[i]>=1536||indices[i+1]>=1536||indices[i+2]>=1536)continue;
  triangle(dst,n,points[indices[i]],points[indices[i+1]],points[indices[i+2]]);
 }
 int r=lo(n/8,hi(0,radius));
 if(r){
  blur(dst,tmp,n,r,1);blur(tmp,dst,n,r,direct);
 }else for(int i=0;i<n*n;i++)dst[i]=Byte(dst[i]*direct);
}
// Soft ambient occlusion under the fuselage, engine nacelles and the
// individual wheel contact patches, independent of the sun position.
extern "C" void airContact(int slot,float x,float z,float a,float b,float w,float d,float strength){
 if(slot<0||slot>=slots||w<=0||d<=0||strength<=0)return;
 int n=dim(slot);Byte *dst=tile(slot);
 float W=absf(b)*w+absf(a)*d,D=absf(a)*w+absf(b)*d;
 int u0=hi(0,x-W),u1=lo(n,x+W+1),v0=hi(0,z-D),v1=lo(n,z+D+1);
 for(int j=v0;j<v1;j++)for(int i=u0;i<u1;i++){
  float u=((i-x)*b-(j-z)*a)/w,v=((i-x)*a+(j-z)*b)/d;
  float k=hi(0,1-u*u-v*v);
  auto &p=dst[n*j+i];
  p=Byte(p+(255-p)*(k*k*strength));
 }
}
inline V receive(V c,V p){
 if(!count||absf(p.y-34.86f)>.14f)return c;
 float value=0;
 for(int i=0;i<count;i++){
  Patch q=bounds[i];
  float u=(p.x-q.x)*q.scale+.5f,v=(p.z-q.z)*q.scale+.5f;
  if(u<=0||u>=1||v<=0||v>=1||q.gain<=0)continue;
  int n=dim(i);
  float x=u*n-.5f,y=v*n-.5f;
  if(x<0||x>=n-1||y<0||y>=n-1)continue;
  auto b=tile(i)+(int)y*n+(int)x;
  float dx=x-(int)x,dy=y-(int)y;
  float lo=b[0]+dx*(b[1]-b[0]),hiRow=b[n]+dx*(b[n+1]-b[n]);
  value=hi(value,(lo+dy*(hiRow-lo))*(q.gain/255.f));
 }
 return c*(V{1,1,1}-V{1,.93f,.82f}*value);
}
}
// Local light texture shared by both renderers. One texel per 33 cm.
constexpr int LS=384;
// Traffic below the departures road has independent lights and contact shadows.
static U mobile[2*LS*LS];

extern "C" void vehicleFrame(int upper,float pivot,float hood,float halfLights){
 deck=upper;helmY=pivot;hoodY=hood;beamWidth=halfLights;
}
static float originX,originZ;
extern "C" U *beams(){return mobile;}
extern "C" void clearBeams(float x,float z){
 originX=x;originZ=z;
 __builtin_memset(mobile,0,(z>4300&&z<4500&&x>1750)?sizeof(mobile):sizeof(mobile)/2);
}
// type 0 is parked, 1 is traffic, 2 is player.
extern "C" void beam(float x,float z,float a,float b,int type,int stopping,int dark,float len){
 const bool upper=type==3||(type==2&&deck);
 if(type==3)type=1;
 float u=x-originX,v=z-originZ;
 float radius=dark&&type==1?25:8;
 if(absf(u)>radius+64||absf(v)>radius+64)return;
 int x0=hi(0,192+3*(u-radius)),x1=lo(384,193+3*(u+radius));
 int z0=hi(0,192+3*(v-radius)),z1=lo(384,193+3*(v+radius));
 float fade=sat((68-hi(absf(u),absf(v)))*.086f);
 if(fade<=0)return;
 for(int j=z0;j<z1;j++)for(int i=x0;i<x1;i++){
  float dx=(i-191.5f)/3-u,dz=(j-191.5f)/3-v;
  float side=absf(dx*b-dz*a),fwd=dx*a+dz*b;
  if(side>5.9f||fwd< -9)continue;
  float occ=type==2?0:sat(1.1f-2.5f*(sq(hi(0,absf(fwd)-1.81f))+sq(hi(0,side-.6f))))*.71f;
  float rear=0,head=0;
  if(type&&fwd< -len+.3f&&(type!=2||(!flipY&&!(deadLamps&(dx*b-dz*a>0?8:4))))){
   float d=hi(.0f,-len-fwd),s=(side-.69f)/(.776f+.14f*d);
   float intensity=dark?(stopping?140:52):stopping?48:7;
   rear=intensity*sat((-fwd-len+.3f)*2.3f)*sat(1-d*.158f)*sat(1-s*s)/(1+d*d*.47f);
  }
  if(dark&&type==1&&fwd>1.94f&&fwd<24){
   float l=fwd-1.94f;
   head=115*sat(l*.37f)*sq(sat(1-sq((side-.73f)/(1.06f+.205f*l))))*sq(sat(1-l*.046f));
  }
  if(!(occ+rear+head))continue;
  U& val=mobile[(upper?LS*LS:0)+j*384+i];V col=un(val)+(V{1,.10f,.046f}*rear+V{.93f,.978f,1}*head)*fade;
  val=(rgb(col)&0xffffff)|(U(hi(val>>24,occ*255*fade))<<24);
 }
}
inline V lightRoad(V c,V p,bool upper){
 float x=191.5f+3*(p.x-originX),z=191.5f+3*(p.z-originZ);
 if(x<0||z<0||x>=383||z>=383)return c;
 auto row=mobile+(upper?LS*LS:0)+(int)z*384+(int)x;
 if(!(row[0]|row[1]|row[384]|row[385]))return c;
 float a=x-(int)x,b=z-(int)z;
 auto apply=[&](U val){return c*(1-(val>>24)*.00392157f)+un(val);};
 return mix(mix(apply(row[0]),apply(row[1]),a),mix(apply(row[384]),apply(row[385]),a),b);
}
// Sun streaks broaden toward the horizon. Use footprint-scaled coherent
// swells at altitude so the surface doesn't alias into television noise.
inline V offshore(V p,V ray,float z){
 V d=ray.unit();float time=clockTime*.0041f;
 float u=p.x*.00049f,v=p.z*.00066f;
 int l=z>7300?4:z>2700?3:z>1600?2:1;
 V base=filtered(1,l,u+time,v-time*.68f);
 V broad=filtered(1,l,v*.47f+time*.59f,u*.35f);
 float rip=(un(fetch(1,l,p.x*.0016f+time,p.z*.0079f-time*1.2f)).x-117)*.00081f;
 float swell=(base.x-118)*.00114f,cross=(broad.x-112)*.00087f;
 V n=V{swell+rip,1,cross+rip*.75f}.unit(),r=d-n*(2*n.dot(d));r.y=absf(r.y);
 float grazing=1-sat(-n.dot(d));
 V skyTint=sky(V{d.x,.012f,d.z}.unit(),false);
 V reflected=mix(sky(r,false),skyTint,ease((z-1100.f)/3200.f));
 V water=climate>=6?V{4,14,29}:rain?V{29,58,76}:V{7,60,84};
 water=water+V{.044f,.17f,.213f}*((broad.x-110)+.51f*(base.y-110));
 float fresnel=.116f+.59f*sq(sq(grazing));
 V color=mix(water,reflected,fresnel);
 if(climate<2){
  float peak=hi(.00001f,1-r.dot(sun));
  color=color+V{243,173,93}*(.00163f/(peak+.00083f)+.00091f/(peak+.0052f));
 }
 return mix(color,skyTint,ease((z-1000.f)/11000.f));
}

static float lightCar;
static int brake,lampsOn;extern "C" void lamps(int enabled){lampsOn=enabled;}
inline V abrasion(V p,V base){
 const Dent &d=dents[strongestDent];
 float x=(p.x-car.x)*ca-(p.z-car.z)*sa,z=(p.x-car.x)*sa+(p.z-car.z)*ca;
 const float y=absf(p.y-lift)-.505f-x*bodyRoll-z*bodyPitch;
 x-=d.a;z-=d.b;
 const float u=x*d.z-z*d.x,depth=absf(x*d.x+z*d.z);
 const float across=hi(0,absf(u)-.52f*d.span)/(.18f+d.p*.48f);
 const float zone=1-sq(across)-8*sq(y)-depth*.19f;
 if(zone<=0||depth>.97f||d.p<.035f)return base;
 const float lane=(y+.047f*u+.024f*u*u)*38;
 const float cut=1-sat(absf(lane-__builtin_floorf(lane)-.5f)*4);
 V scrape=mix(base*.41f+V{12,13,14},V{136,137,134}*(.54f+.46f*lightCar),cut);
 return mix(base,scrape,sat(zone*1.36f)*sat((.97f-depth)*2.5f)*(.157f+.49f*cut)*sat(.32f+d.p));
}
inline V shade(V p,V t,V tint,int mat,float z,V ray,int lod){
 int id=mat&255;
 if(mat==(4096|65536|512|64)){
  // Airframe enamel is a dielectric. Interpolate smooth sky irradiance
  // rather than mirroring the urban reflection box on every white panel.
  V n=t.unit(),d=ray.unit();V r=d-n*(2.f*d.dot(n));
  float grazing=sq(1-sat(absf(n.dot(d)))),lit=sat(n.dot(sun));
  float day=climate>=6?.245f:climate==5?.62f:climate>=2?.76f:1.f;
  float metal=sat((tint.x-48.f)/64)*sat((209-tint.x)/50);
  float glint=climate>=2?0:.00175f/(.00175f+hi(0,1-r.dot(sun)));
  float glass=tint.x<25&&tint.z>43&&tint.z<75?1.f:0.f;
  V hemi=mix({59,65,71},{186,212,233},sat(.56f+.5f*r.y));
  V sheen=mix(hemi,V{242,173,115},sat(1-absf(r.y)*3.6f)*(climate==0?.40f:.04f));
  V light=tint*(.54f+.191f*n.y+.285f*lit)*V{1,.992f,.982f};
  return (light+sheen*(.039f+.097f*metal+.115f*glass+.172f*grazing)+V{216,187,162}*glint)*day;
 }
 if(mat==(65536|524288)){
  float lateral=(t.x-.5f)*1.58f;
  return reflectCity(p,V{ca*lateral-sa,(.5f-t.y)*.421f-.072f,-sa*lateral-ca})*V{.82f,.92f,.99f}+V{4,6,9};
 }
 if(mat&262144)return signalState[(mat>>21)&1]==((mat>>19)&3)?tint:V{36,33,33};
 if(cabin&&(mat&4096)&&(mat&1048576))return V{26,28,36};
 if(mat&4096){
  V n=(mat&512)?t:V{ca*t.x+sa*t.z,t.y,ca*t.z-sa*t.x}; n=n.unit();
  if(!(mat&512))n=V{n.x-n.y*(ca*bodyRoll+sa*bodyPitch),n.y,n.z-n.y*(ca*bodyPitch-sa*bodyRoll)}.unit();
  V d=ray.unit();float nd=absf(n.dot(d)); V r=d-n*(2*d.dot(n));
  if(baySize.x>0){
   V color=studioPaint(p,n,d,((mat&65536)?tint:paint)*(1.f/255),mat,bodyFinish)*255;
   return nDent&&!flipY&&mat==4096?abrasion(p,color):color;
  }
  V refl=reflectCity(p,r);float fr=sq(1-nd);
  if(mat&65536){
   // Factory trim and upholstery have their own albedo and gloss.
   float metal=sat((tint.z-134)*.021f),sunlight=climate>=5?.24f:climate>=2?.54f:lightCar;
   float illumination=.44f+.24f*n.y+sunlight*(.14f+.41f*hi(0,n.dot(sun)));
   float floorFade=.73f+.27f*sat((p.y-lift)*1.45f);
   return (tint*(illumination*(1-.32f*metal))+refl*(.033f+.32f*metal+.095f*fr))*floorFade;
  }
  if(mat&8192)return V{4,10,15}+refl*((mat&512)?.7f:glazing==2?.44f:.73f);
  float lit=hi(n.dot(sun),0);
  V base=(mat&16384)?V{16,18,22}:(mat&512)?tint:paint;
  if(!(mat&(512|16384))&&belt<99){
   float x=(p.x-car.x)*ca-(p.z-car.z)*sa,z=(p.x-car.x)*sa+(p.z-car.z)*ca;
   if(p.y-car.y-bodyRoll*x-bodyPitch*z>belt)base=twoTone*255.f;
  }
  float strength=(climate>=6?.07f:climate==5?.135f:.275f)+.37f*n.y+.37f*lit*lightCar+.146f*lightCar;
  V spec=V{255,199,140}*((climate>=2?.000027f:.00145f)/hi(.00024f,1-r.dot(sun)));
  if(mat&131072)return refl*.93f+V{24,24,28}+spec;
  V coat=V{.17f,.18f,.21f}+base*.00175f;
  float glint=sat((refl.x+refl.y+refl.z-309.f)*.002f);
  V finish=base*hi(.11f,strength)+refl*coat*(.77f+fr)+refl*(.24f*glint+.27f*fr+waterLoad*.09f*sat(n.y))+spec;
  const int coatMode=(mat&512)?((mat&32)?2:1):((mat&16384)?0:bodyFinish);
  if(coatMode){
   float wetCoat=waterLoad*.1f*sat(n.y);
   if(coatMode==3)finish=V{2,3,4}*(.66f+lit)+refl*(.012f+.049f*fr+wetCoat);
   else if(coatMode==4){
    float x=(p.x-car.x)*ca-(p.z-car.z)*sa,z=(p.x-car.x)*sa+(p.z-car.z)*ca;
    float u=(x+z)*76,v=(1.4f*(p.y-car.y-bodyRoll*x-bodyPitch*z)+x-z)*76;
    int parity=int(__builtin_floorf(u)+__builtin_floorf(v))&3;
    float thread=parity<2?u:v;
    float fiber=(.5f-absf(thread-__builtin_floorf(thread)-.5f))*sat(1.35f-.023f*ray.dot(ray));
    finish=(V{14,16,19}+base*.048f)*(.87f+fiber*1.42f+lit*.31f)+refl*(.126f+.41f*fr+wetCoat)+spec*.34f;
   }else if(coatMode==5)finish=finish*.94f+refl*.125f+spec*.22f;
   else if(coatMode==6)finish=finish+mix(V{35,20,5},V{10,35,62},__builtin_sqrtf(fr))*(.46f+.54f*lit);
   else if(coatMode==7){
    float x=(p.x-car.x)*ca-(p.z-car.z)*sa,z=(p.x-car.x)*sa+(p.z-car.z)*ca;
    float h=__builtin_floorf((x+.38f*(p.y-car.y))*241.f)*.3387f+__builtin_floorf((z-.63f*(p.y-car.y))*97.f)*.719f,chip=h-__builtin_floorf(h);
    finish=V{22,24,30}*(.49f+chip*chip+lit*.8f)+refl*(.103f+.37f*fr+.097f*chip)+spec*.6f;
   }else if(coatMode==8)finish=refl*(.91f+.16f*fr)+base*.058f+spec*.86f;
   else{
    float sheen=coatMode==1?.23f:.052f;
    finish=base*hi(.12f,strength*1.12f)+refl*(sheen*(.43f+fr)+wetCoat)+V{9,9,9}*fr+spec*sheen;
   }
  }
  if(nDent&&!flipY&&mat==4096)finish=abrasion(p,finish);
  auto highlight=[](float c){float x=hi(0,c-211);return lo(211,c)+x/(1+.021f*x);};
  return {highlight(finish.x),highlight(finish.y),highlight(finish.z)};
 }
 if(mat&32768){
  float side=(p.x-car.x)*ca-(p.z-car.z)*sa;
  if(mat&65536){
   if(id==1)return brake?V{255,30,19}:tint*(lampsOn?1.f:.81f);
   if(id==2)return brake?V{255,100,57}:tint;
   if(id==3&&side*indicator>0)return {255,164,21};
   if(id==4&&reverseLights)return {237,245,255};
   if(id==6&&lampsOn)return {244,249,255};
   if(id==10&&brake)return {255,44,24};
   return tint;
  }
  if(side*indicator>.66f)return {255,174,26};
  if(reverseLights&&absf(side)>.38f&&absf(side)<.59f)return {231,243,255};
  return brake?V{255,119,75}:tint;
 }
 if(id==falls){
  float phase=clockTime*1.21f;
  float n=filtered(id,lod,t.x,t.y-phase).x;
  float fine=filtered(id,lod,1.85f*t.x+.19f,1.325f*t.y-1.54f*phase).x;
  return V{.84f,1.04f,1.13f}*((n*.59f+fine*.51f)*(climate>=6?.18f:rain?.61f:1))*tint*(1/255.f);
 }
 V c=tint;
 if(id){
  if(mat&2097152)lod=0;
  U s=fetch(id,lod,t.x,t.y);
  
  c=(maxed&&!adaptive&&z<74&&!(mat&1024)?filtered(id,lod,t.x,t.y):un(s))*tint*(1/255.f);if(mat&1024)c=c*(.76f+float(s>>24)*.0015f);
 }
 if(mat&65536)return c;
 if(mat&2048){
  if(flying&&z>135)return offshore(p,ray,z);
  V d=ray.unit();float a=clockTime*.027f;
  float wave=(un(fetch(1,1,p.x*.012f+a,p.z*.099f)).x-116)*.0011f;
  float wave2=(un(fetch(1,1,p.z*.018f-a,p.x*.113f+a)).x-116)*.0008f;
  V n=V{wave,1,wave2}.unit(),r=d-n*(2*n.dot(d));r.y=absf(r.y);
  V col;
  if(seaW>0&&face<0){
   V v=camera(p);
   float u=(.5f+F*v.x/(W*v.z)+wave*.026f)*seaW;
   float q=(.5f+F*v.y/(H*v.z)+wave2*.076f)*seaH;
   int i=lo(seaW-1,hi(0,u)),j=lo(seaH-1,hi(0,q));
   col=un(mirrorSea[j*seaW+i]);
  }else col=trace(p,r);
  float contrast=sat(1-absf(z)*.0021f);col=mix(sky(V{d.x,.015f,d.z}.unit(),false)*.66f,col,contrast);
  float sunSpot=1/(.001f+sq(r.x-sun.x)+sq(r.y-sun.y)+sq(r.z-sun.z));
  float shore=absf(p.x)<1510?lo(absf(p.z+2928),lo(absf(p.z-178),absf(p.z-509))):500.f;
  float tide=filtered(1,2,.005f*p.x+.26f*a,.008f*p.z-.13f*a).y/255.f-.46f;
  float depth=1.f/(1.f+hi(0,shore+tide*6)*.072f);
  float facing=1.f-sat(-n.dot(d));
  V body=mix({4,42,68},{12,132,139},depth)+V{10,39,42}*(tide+wave);
  if(rain)body=body*.7f;
  if(climate>=6)body=body*V{.48f,.26f,.31f};
  V sea=mix(body,col,.127f+.68f*sq(sq(facing)))+V{1,.74f,.39f}*(climate>=2?0:sunSpot*.21f);
  float foam=ease(1-shore*.32f+wave*4+tide)*ease(.47f+wave2*12+wave*4);
  return mix(sea,climate>=6?V{60,82,116}:V{209,232,231},foam*.87f);
 }
 if(id==pond){
  V d=ray.unit();
  V n=V{(un(fetch(1,1,p.x*.16f+clockTime*.077f,p.z*.72f)).x-113)*.00082f,1,
        (un(fetch(1,1,p.z*.15f,p.x*.28f-clockTime*.063f)).x-113)*.00062f}.unit();
  V r=d-n*(2*n.dot(d));
  V reflected=sky(r,false);
  if(face<0)reflected=mix(reflected,reflectCity(p,r),.68f);
  return mix(c*(climate>=6?.18f:1.f),reflected,.25f+.56f*sq(sat(1+d.y)));
 }
 float sunlit=1;
 if(!(mat&512)){
  sunlit=shadow(p);
  if(climate==2)sunlit=.39f+.08f*sunlit;
  if(rain)sunlit=.22f+sunlit*.17f;
  if(climate==1)c=c*V{1,1.066f,1.17f};
  if(climate==5){sunlit=.06f;c=c*V{.57f,.61f,.77f};}
  if(climate==4)c=c*V{.69f,.78f,.83f};
  c=c*mix({.56f,.63f,.82f},{1.14f,1.015f,.89f},sunlit);
 }
 if(id>=5&&id<=13){
  float v=sat((p.y-7)*.028f)*sat((c.z-43)*.014f);
  V r=ray.unit();
  c=mix(c,rain?V{143,167,193}:V{254,175,116},v*.28f*sat(1.25f-r.y));
 }
 if(climate>=6&&!(mat&512))c=atNight(c,p);
 if((mat&524288)&&z<(adaptive||lean?96:maxed?490:326)){
  float blend=adaptive||lean?(z-64)/32:maxed?(z-350)/140:ultra?(z-250)/76:(z-196)/130;
  c=mix(room(t,ray,c,id,lod,z,mat),c,ease(blend));
 }
 bool north=absf(p.x)<11.2f&&(p.z>1420&&p.z<1804||p.z>3684&&p.z<4004),west=absf(p.z-2140)<8.5f&&p.x> -1050&&p.x< -710;
 bool tunnel=(north||west)&&p.y<(p.z>3600?54:north?23:19);
 if(tunnel&&!(mat&512)){
  if(climate>=6)c=c*1.95f;
  float t=(north?p.z-1420:p.x+1050)*.125f-.38f;
  float v=absf(t-__builtin_floorf(t)-.5f);
  c=c*V{1.35f,1.02f,.68f}*(.55f+.32f*v*v*4)+V{14,10,7}*(v*v*3);
 }
 if(mat&256){
  float dx=p.x-car.x,dz=p.z-car.z;
  float occ=1;
  // Grain slopes modulate direct light. Keep aggregate detail below the
  // pixel footprint out of the specular field as it recedes.
  float gx=0,gz=0,polish=1;
  if(!lean&&face<0&&(id==tar||id==slab)&&z<(adaptive?23:57)){
   U n=fetch(id==tar?tarMap:slabMap,lod,t.x,t.y);
   float weight=sat((adaptive?23-z:57-z)*.074f);
   gx=(int(n&255)-128)*.0036f*weight;
   gz=(int((n>>8)&255)-128)*.0036f*weight;
   polish=1+(201-int((n>>16)&255))*.009f*weight;
   occ*=1-(255-int(n>>24))*.0021f*weight;
   occ+=sat(sunlit)*(sun.x*gx+sun.z*gz)*.79f;
  }
  float along=dx*sa+dz*ca,side=absf(dx*ca-dz*sa);
  float tire=sq(side-trackWidth)+sq(absf(along)-wheelBase*.5f);
  bool upper=(mat&1048576)!=0;
  float delta=absf(p.y-(lift+grade*(along*noseC-(dx*ca-dz*sa)*noseS)));
  if(!flying&&upper==bool(deck)&&delta<.85f)occ*=1-.71f*sat(1-tire*7);
  if(!flying&&lampsOn&&!(deadLamps&(dx*ca-dz*sa>0?2:1))&&along>2&&along<56&&delta<1.1f+along*.041f&&(upper==bool(deck)||delta<.48f)){
   float distance=along-2;
   float lens=side-beamWidth-.036f*distance;
   float t=lens/(.51f+.13f*distance),b=lens/(1.2f+.28f*distance);
   float cone=(.78f/sq(1+t*t)+.32f/sq(1+b*b))*ease(distance*.42f)*ease((56-along)*.04f)/(1+.0018f*distance*distance);
   c=c+V{138,138,126}*(cone*(climate>=4||tunnel?.84f:.43f));
  }
  if(mat&131072){
   float m=(c.x-68)*.032f;V d=ray.unit();
   float spec=.0028f/(sq(d.x-sun.x+m*.035f-gx*.24f)+sq(d.y+sun.y)*.65f+sq(d.z-sun.z-gz*.21f)+.0035f);
   if((rain||climate==8)&&!tunnel){
    V up=V{d.x-gx*.08f,-d.y+.018f*m,d.z-gz*.08f}.unit();float blend=sat((z-14)/54);
    V reflected=(adaptive||lean||z<14)?reflectCity(p,up):z>68?trace(p,up):mix(reflectCity(p,up),trace(p,up),blend*blend*(3-2*blend));
    c=mix(c,mix(c*.51f,reflected,.06f+.45f*sq(sat(1+d.y))),climate==8?1:waterLoad);
   }else if(climate<2&&!tunnel)c=c+V{189,106,45}*(spec*sunlit*polish*hi(0,1+m*.86f))+V{55,43,47}*(sat(1+d.y*3)*.65f);
  }
  c=(flying?c:lightRoad(c,p,upper))*occ;
 }
 c=airCast::receive(c,p);
 float density=flying?.000063f:lean?.00205f:rain?(ultra?.00086f:.0011f):maxed?.000256f:ultra?.000344f:.00048f;
 // Match the highland clear-air blend in the GPU renderer.
 if(!flying&&eye.x>14300){
  float reach=ease((eye.x-16500)/1900)*ease((p.x-16350)/1750);
  density+=((rain?.00068f:lean?.00024f:maxed?.000132f:.000177f)-density)*reach;
 }
 float fog=sat((z-18)*density);fog=fog*(1.49f-.49f*fog);
 if(flying&&climate<2)return mix(c,climate?V{188,213,226}:V{207,178,156},fog);
 if(climate==8)return mix(c,{74,29,92},sat(fog*1.29f));
 if(climate>=6)return mix(c,{43,53,89},sat(fog*1.5f));
 if(climate==2)return mix(c,{205,211,214},sat(z/(z+(flying?1900:93))*1.33f));
 if(climate==4)return mix(c,{133,150,167},sat(fog*1.65f));
 if(climate==5)return mix(c,{143,113,153},sat(fog*1.42f));
 if(climate==1)return mix(c,{203,234,247},fog);
 if(rain)return mix(c,{158,181,198},fog);
 return mix(c,{255,186,144},fog);
}
static bool glassPass=false;
static void raster(Screen a,Screen b,Screen c,int index,int mat){
 // Flat interpolation keeps the packed lot identifier exact even on
 // very long scan lines. room() cancels the final depth multiplication.
 if(windowFace(mat))a.t.z=b.t.z=c.t.z=__builtin_floorf(a.t.z/a.d+.5f);
 if(a.y>b.y){Screen t=a;a=b;b=t;}if(a.y>c.y){Screen t=a;a=c;c=t;}if(b.y>c.y){Screen t=b;b=c;c=t;}
 float area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 if(absf(area)<.025f||c.y<0||a.y>=H||__builtin_ceilf(a.y)==__builtin_ceilf(c.y)||hi(a.x,hi(b.x,c.x))<0||lo(a.x,lo(b.x,c.x))>=W)return;
 float u=(c.y-a.y)/area,v=(a.y-b.y)/area;
 V tx=(b.t-a.t)*u+(c.t-a.t)*v;
 float dx=(b.d-a.d)*u+(c.d-a.d)*v;
 int y0=hi(0,__builtin_ceilf(a.y)),y1=lo(H,__builtin_ceilf(c.y));
 float longStep=(c.x-a.x)/(c.y-a.y),invY=1/(c.y-a.y);
 int id=(mat&32768)?0:mat&255;
 for(int y=y0;y<y1;y++){
  float l=a.x+longStep*(y-a.y),r=y<b.y?a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y):b.x+(c.x-b.x)*(y-b.y)/(c.y-b.y);
  int x0=hi(0,__builtin_ceilf(lo(l,r))),x1=lo(W,__builtin_ceilf(hi(l,r)));
  if(x0>=x1)continue;
  float k=(y-a.y)*invY,dd=a.d+(c.d-a.d)*k+dx*(x0-l);
  V tt=mix(a.t,c.t,k)+tx*(x0-l);
  int lod=0;
  if(id){
   float rate=hi(absf(tx.x*dd-tt.x*dx),absf(tx.y*dd-tt.y*dx))/(dd*dd);
   if(mat&1024){float v=absf((c.t.y-a.t.y)*dd-tt.y*(c.d-a.d))*invY/(dd*dd);rate=hi(rate*.8f,v*.78f);}
   if(mat&256)rate*=hi(1, .31f*F/(absf(y-L+F*sp/cp)+1));
   union {float f;int i;}bits={rate};lod=lo(tex[id].size,hi(0,tex[id].size+(bits.i>>23)-127));
  }
  
  for(int x=x0;x<x1;x++,dd+=dx,tt=tt+tx){
   int i=y*W+x;if(dd<=dep[i])continue;
   if(oceanPass&&(eye.y+6.f)*dd+((L-y)/F)*cp-sp<.001f)continue;
   if((mat&1024)&&fetch(id,lod,tt.x/dd,tt.y/dd)<0x43000000u)continue;
   if(glassPass){
    float z=1/dd;V ray=dir((x-K)/F,(L-y)/F),n=(tt*z).unit();
    if(!(mat&512))n={ca*n.x+sa*n.z,n.y,ca*n.z-sa*n.x};
    float fr=1-absf(n.dot(ray.unit()));
    V coat=shade(eye+ray*z,tt*z,index<0?V{}:tris[index].tint,mat,z,ray,lod);
    float smoky=(mat&512)?1.f:cabin?.33f:float(glazing);
    V transmit=mix({.984f,.993f,1},{.74f,.835f,.93f},smoky);
    if(smoky>1.5f)transmit=transmit*.38f;
    pix[i]=rgb(mix(un(glassData[i])*transmit,coat,(mat&512?.22f:.116f+smoky*.124f)+.483f*fr*fr));
    dep[i]=dd;continue;
   }
   dep[i]=dd;owner[i]=index;params[i]=tt;mipLevel[i]=lod;
  }
 }
}
struct Prop{int first,last;float x,z,s,c,h,r,range,elev;int farFirst,farLast;};
static Prop props[74000];static int numProps=0;
extern "C" int propCount(){return numProps;}
extern "C" void trimProps(int n){numProps=n;}
extern "C" void place(int a,int b,float x,float z,float s,float c,float h,float r,float range,int farFirst,int farLast){
 if(numProps>=74000)__builtin_trap();
 props[numProps++]={a,b,x,z,s,c,h,r,range,ground(z),farFirst,farLast};
}
static inline void projectTriangle(Vertex a,Vertex b,Vertex c,int i,int mat){
  if(hi(a.p.z,hi(b.p.z,c.p.z))<.09f)return;
  if(a.p.y*F>L*a.p.z&&b.p.y*F>L*b.p.z&&c.p.y*F>L*c.p.z)return;
  if(a.p.y*F< -L*a.p.z&&b.p.y*F< -L*b.p.z&&c.p.y*F< -L*c.p.z)return;
  if(a.p.x*F < -K*a.p.z && b.p.x*F < -K*b.p.z && c.p.x*F < -K*c.p.z)return;
  if(a.p.x*F > K*a.p.z && b.p.x*F > K*b.p.z && c.p.x*F > K*c.p.z)return;
  constexpr float near=.09f;
  if(lo(a.p.z,lo(b.p.z,c.p.z))>=near){raster(project(a),project(b),project(c),i,mat);return;}

  Vertex list[]={a,b,c,a},out[5];int n=0;
  for(int j=0;j<3;j++){
   Vertex q=list[j],s=list[j+1];
   if(q.p.z>=near)out[n++]=q;
   if((q.p.z>=near)!=(s.p.z>=near)){
    float w=(near-q.p.z)/(s.p.z-q.p.z);out[n++]={mix(q.p,s.p,w),mix(q.t,s.t,w)};
   }
  }
  for(int j=2;j<n;j++)raster(project(out[0]),project(out[j-1]),project(out[j]),i,mat);
}
// A grid uses independent poses over four immutable, indexed garage meshes.
// Keep this out of the 2.01M scene triangles. Weld only identical attributes,
// including material, tint, UV and normal. No triangle is dropped or decimated.
constexpr int gridSize=24, gridCars=4, gridV=65536, gridF=64000;
struct GridPoint {Vertex v; U tint; float mat;};
struct GridMesh {
 GridPoint vertices[gridV];
 unsigned short indices[gridF*3];
 int faces,solid,n,opaque;
};
static GridMesh grids[gridCars];
static union {Vertex view[gridV]; int table[2*gridV];} workGrid;
static float poses[gridSize][64];
static int gridCount;
extern "C" float *rivalPoses(int size){
 gridCount=(U(size)<=gridSize)?size:0;
 return poses[0];
}
extern "C" GridPoint *rivalVertices(int slot){return grids[slot].vertices;}
extern "C" unsigned short *rivalIndices(int slot){return grids[slot].indices;}
extern "C" int rivalGlass(int slot){return grids[slot].faces-grids[slot].solid;}
extern "C" int bakeRival(int slot,int begin,int end){
 if(U(slot)>=gridCars||!carStorage(begin,end)||end-begin>gridF)return -1;
 GridMesh &m=grids[slot];
 m.faces=m.solid=m.n=m.opaque=0;
 __builtin_memset(workGrid.table,0,sizeof workGrid.table);
 for(int pane=0;pane<2;pane++){
  for(int i=begin;i<end;i++){
   const Tri &t=tris[i];
   if(bool(t.mat&8192)!=bool(pane))continue;
   const Vertex corners[]={t.a,t.b,t.c};
   for(int j=0;j<3;j++){
    GridPoint p={corners[j],rgb(t.tint),float(t.mat)};
    U bits[8],h=2166136261u;
    __builtin_memcpy(bits,&p,sizeof p);
    for(U b:bits)h=(h^b)*16777619u;
    h=(h^(h>>16))&(2*gridV-1);
    while(workGrid.table[h]){
     const auto &q=m.vertices[workGrid.table[h]-1];
     if(q.mat==p.mat&&q.tint==p.tint&&q.v.p.x==p.v.p.x&&q.v.p.y==p.v.p.y&&q.v.p.z==p.v.p.z&&q.v.t.x==p.v.t.x&&q.v.t.y==p.v.t.y&&q.v.t.z==p.v.t.z)break;
     h=(h+1)&(2*gridV-1);
    }
    if(!workGrid.table[h]){
     if(m.n==gridV)return -2;
     m.vertices[m.n]=p;
     workGrid.table[h]=++m.n;
    }
    m.indices[m.faces*3+j]=workGrid.table[h]-1;
   }
   m.faces++;
  }
  if(!pane){m.solid=m.faces;m.opaque=m.n;}
 }
 return m.n;
}
// Negative raster owners encode a grid slot and face. The material is
// resolved per visible sample, preserving every car's own lights and paint.
static inline V gridTint(int owner,int &mat){
 int code=~owner;
 const float *u=poses[code>>16];
 const auto &m=grids[int(u[15])];
 const auto &p=m.vertices[m.indices[3*(code&65535)]];
 mat=int(p.mat);
 V tint=mat==4096?color(int(u[28])):un(p.tint);
 if(mat&4096)mat|=512;
 if(mat&32768){
  int id=mat&255;
  bool brake=u[29]>0;
  if(u[29]<0)tint=tint*.061f+V{23,24,27};
  else if(id==1)tint=brake?V{255,30,19}:tint*(u[30]?1.f:.81f);
  else if(id==2&&brake)tint={255,100,57};
  else if(id==6&&u[30])tint={244,249,255};
  else if(id==10&&brake)tint={255,44,24};
  mat=65536;
 }
 return tint*(1-.86f*u[31]);
}
static void drawRivals(){
 for(int car=0;car<gridCount;car++){
  const float *u=poses[car];
  if(U(u[15])>=gridCars)continue;
  const auto &m=grids[int(u[15])];
  const V origin={u[0],u[1],u[2]},d=camera(origin);
  if(d.z< -4||absf(d.x)>K/F*hi(0,d.z)+4*(1+K/F)||absf(d.y)>L/F*hi(0,d.z)+4*(1+L/F))continue;
  const float ss=u[3],cs=u[4],roll=u[12],pitch=u[13];
  const float cr=1/__builtin_sqrtf(1+roll*roll),cp=1/__builtin_sqrtf(1+pitch*pitch);
  int hits=0;
  for(int j=32;j<64&&u[j+4]>0;j+=8){
   motorDent(hits++,u[j],u[j+1],u[j+2],u[j+3],u[j+4],u[j+5]);
  }
  auto yaw=[&](V q)->V{return {q.x*cs+q.z*ss,q.y,q.z*cs-q.x*ss};};
  auto suspension=[&](V q)->V{
   float bank=(q.y+q.x*roll)*cr;
   return {(q.x-q.y*roll)*cr,(bank+q.z*pitch)*cp,(q.z-bank*pitch)*cp};
  };
  for(int j=glassPass?m.opaque:0,last=glassPass?m.n:m.opaque;j<last;j++){
   const GridPoint &q=m.vertices[j];
   Vertex v=q.v;
   const int mat=int(q.mat);
   V p=v.p;
   if(mat&4194304){
    int k=(p.z>0?0:2)+(p.x>0);
    float hub=p.x>0?u[10]:-u[10],axle=p.z>0?u[9]:-u[9];
    if(!(mat&1048576)){
     float y=p.y-u[11],z=p.z-axle;
     p.y=u[11]+y*u[20+k]-z*u[16+k];
     p.z=axle+y*u[16+k]+z*u[20+k];
    }
    p.y+=u[24+k];
    if(axle>0){
     float ratio=u[7]/hi(.15f,u[8]-hub/(2*u[9])*u[7]);
     float c=1/__builtin_sqrtf(1+ratio*ratio),x=p.x-hub,z=p.z-axle;
     p.x=hub+c*(x+ratio*z);p.z=axle+c*(z-ratio*x);
    }
   }else{
    if(hits)v=crush(v,mat,false,streetDents,hits);
    p=suspension(v.p-V{0,.39f,0});
    p.y+=.39f+u[14];
    if(mat&4096)v.t=yaw(suspension(v.t));
   }
   p.y+=p.x*u[5]+p.z*u[6];
   v.p=orientCamera((origin-eye)+yaw(p));
   workGrid.view[j]=v;
  }
  for(int i=glassPass?m.solid:0,end=glassPass?m.faces:m.solid;i<end;i++){
   const auto *ix=m.indices+3*i;
   int mat=int(m.vertices[ix[0]].mat);
   if(mat&4096)mat|=512;
   projectTriangle(workGrid.view[ix[0]],workGrid.view[ix[1]],workGrid.view[ix[2]],~((car<<16)|i),mat);
  }
 }
}
static void draw(int start,int end,bool vehicle,bool hood=false,Prop *prop=nullptr,bool reflected=false){
 float scale=prop?__builtin_sqrtf(prop->s*prop->s+prop->c*prop->c):1;

 for(int i=start;i<end;i++){
  auto &t=tris[i];if(bool(t.mat&8192)!=glassPass||oceanPass&&(t.mat&2048))continue; Vertex a=t.a,b=t.b,c=t.c;
  if(hood&&(a.p.z<.61f||b.p.z<.61f||c.p.z<.61f||a.p.y>hoodY||b.p.y>hoodY||c.p.y>hoodY))continue;
  if(vehicle){
   auto moving=[&](Vertex v)->Vertex{
    v=deform(v,t.mat);V p=chassis(v.p,t.mat);
    v.p=hasRelative?V{ca*p.x+sa*p.z,p.y,ca*p.z-sa*p.x}:world(p);
    return v;
   };
   a=moving(a);b=moving(b);c=moving(c);
   if(reflected){a.p.y=-a.p.y;b.p.y=-b.p.y;c.p.y=-c.p.y;}
  }
  if(prop){
   auto placeVertex=[&](V v)->V{return {prop->x+v.x*prop->c+v.z*prop->s,v.y*scale+prop->elev,prop->z+v.z*prop->c-v.x*prop->s};};
   a.p=placeVertex(a.p);b.p=placeVertex(b.p);c.p=placeVertex(c.p);
   if(windowFace(t.mat))a.t.z=b.t.z=c.t.z=windowPose(prop->x,prop->z,prop->s,prop->c,scale,t.mat);
  }
  if(hasRelative&&(vehicle||(flying&&i>=relativeFirst))){
   V delta={relativeEye.x,eye.y,relativeEye.z};
   a.p=orientCamera(a.p-delta);b.p=orientCamera(b.p-delta);c.p=orientCamera(c.p-delta);
  }else{a.p=camera(a.p);b.p=camera(b.p);c.p=camera(c.p);}
  projectTriangle(a,b,c,i,t.mat);
 }
}
// Cached spatial bounds over the streamed geometry. Index once per change
// of neighborhood, then reuse it for mirrors, shadows and the forward view.
// The vertex buffer remains contiguous on the GPU.
struct TileRun { int first,end; V center,half; bool glass; };
static constexpr int RUN=112,MAXRUN=4096;
static TileRun tiles[MAXRUN];
static int firstTile,lastTile,tileCount;
static int ranges[2*MAXRUN],numRanges;
static int streamGlassCount=0;
extern "C" int glassTriangles(){return streamGlassCount;}
extern "C" void clearStream(){streamGlassCount=0;tileCount=0;tileLight=false;numRanges=0;}
extern "C" void indexStream(int start,int end,float x,float z,float sx,float sz,int shadows){
 clearStream();if(start<0||end<=start||end>count||end-start>RUN*MAXRUN)return;
 firstTile=start;lastTile=end;
 for(int i=start;i<end;i+=RUN){
  V low=tris[i].a.p,high=low;bool glass=false;
  auto expand=[&](V p){
   low={lo(low.x,p.x),lo(low.y,p.y),lo(low.z,p.z)};
   high={hi(high.x,p.x),hi(high.y,p.y),hi(high.z,p.z)};
  };
  int k=i+RUN>end?end:i+RUN;
  for(int j=i;j<k;j++){
   const auto &t=tris[j];expand(t.a.p);expand(t.b.p);expand(t.c.p);
   if(t.mat&8192){glass=true;++streamGlassCount;}
  }
  tiles[tileCount++]={i,k,(low+high)*.5f,(high-low)*.5f,glass};
 }
 if(shadows){
  tileLight=true;
  lightX=__builtin_floorf(x*4)*.25f;lightZ=__builtin_floorf(z*4)*.25f;
  slopeX=sx;slopeZ=sz;
  memset(localDepth,0,sizeof(localDepth));
  castingLocal=true;bake(start);castingLocal=false;
 }
}
extern "C" int *streamRanges(float x,float z,float ax,float az,float slope,float limit){
 // Positive limit is a mirror radius. Negative limit is the sun camera
 // footprint. Zero is the main view with no additional distance cut.
 numRanges=0;
 for(int j=0;j<tileCount;j++){
  auto &g=tiles[j];auto b=g.half;
  float dx=g.center.x-x,dz=g.center.z-z;
  if(limit<0){
   if(absf(dx+ax*g.center.y)>b.x+absf(ax)*b.y-limit ||
      absf(dz+az*g.center.y)>b.z+absf(az)*b.y-limit)continue;
  }else{
   if(limit>0&&(absf(dx)>limit+b.x||absf(dz)>limit+b.z))continue;
   float a=absf(ax),c=absf(az),far=dx*ax+dz*az+b.x*a+b.z*c;
   if(far<0||absf(dx*az-dz*ax)>far*slope+b.x*c+b.z*a)continue;
  }
  int first=3*(g.first-firstTile),last=3*(g.end-firstTile);
  // Batch across very small gaps to reduce driver overhead.
  if(numRanges&&first-ranges[numRanges*2-1]<=RUN*6)ranges[numRanges*2-1]=last;
  else{ranges[2*numRanges]=first;ranges[2*numRanges+1]=last;++numRanges;}
 }
 return ranges;
}
extern "C" int rangeCount(){return numRanges;}
static void drawStream(int first,int last,bool mirror=false){
 if(!tileCount||first!=firstTile||last<lastTile){draw(first,last,false);return;}
 float a=absf(sy),c=absf(cy),p=absf(sp),q=absf(cp);
 for(int j=0;j<tileCount;j++){
  auto &g=tiles[j];if(glassPass&&!g.glass)continue;
  auto b=g.half;V d=camera(g.center);
  float rz=a*b.x+c*b.z,depth=d.z+q*rz+p*b.y;
  float dx=c*b.x+a*b.z,dy=p*rz+q*b.y;
  if(depth<.09f||absf(d.x)>K/F*depth+absf(bankC)*dx+absf(bankS)*dy||absf(d.y)>L/F*depth+absf(bankS)*dx+absf(bankC)*dy)continue;
  if(mirror&&d.z-q*rz-p*b.y>(lean||adaptive?112:ultra?195:156))continue;
  draw(g.first,g.end,false);
 }
 draw(lastTile,last,false);
}

// Reject a whole mesh only if every pixel of its projected bounds is nearer.
static bool occluded(V d,float r){
 if(d.z<=2*r)return false;
 float fx=K+F*d.x/d.z,fy=L-F*d.y/d.z;
 float u=r*(F+absf(fx-K))/(d.z-r),v=r*(F+absf(fy-L))/(d.z-r);
 int b=hi(0,fx-u-1),e=lo(W,fx+u+2),t=hi(0,fy-v-1),l=lo(H,fy+v+2);
 float near=1/(d.z-r);
 for(int y=t;y<l;y++)for(int x=b;x<e;x++)if(dep[y*W+x]<near)return false;
 return true;
}
static int nextDraw[74000];
static int propLinks[74000];
static void scenery(bool probeView){
 if(eye.x>10800.f)return;
 int bins[80]={};
 const float threshold=probeView?94:lean?75:adaptive?(ultra?43:58):maxed?9:ultra?15:28;
 for(int i=0;i<numProps;i++){
  auto &o=props[i];V d=camera({o.x,o.h+o.elev,o.z});float r=o.r;
  if(d.z< -r||d.z>(probeView?(adaptive?72.f:maxed?206:ultra?152.f:lean?72.f:108.f):o.range<0?-o.range*(lean?.52f:maxed?1.52f:1):lean?lo(355,o.range):ultra?hi(o.range,maxed?2850:2100):o.range)+r||absf(d.x)>K/F*hi(0,d.z)+r*(1+K/F)||absf(d.y)>L/F*hi(0,d.z)+r*(1+L/F))continue;
  int slot=lo(79,hi(0,d.z*.13f));
  propLinks[i]=bins[slot];bins[slot]=i+1;
 }
 // Near opaque facades act as occluders for the trees behind them.
 for(int head:bins)for(int i=head-1;i>=0;i=propLinks[i]-1){
  auto &o=props[i];V d=camera({o.x,o.h+o.elev,o.z});
  if(occluded(d,o.r))continue;
  bool far=o.farLast && (d.z-o.r)*threshold>o.r*F;
  draw(far?o.farFirst:o.first,far?o.farLast:o.last,false,false,&o);
 }
}
// Index nearby city geometry once per cell. The GPU renders the four horizontal
// environment faces into an atlas without crossing back into CPU memory.
// Actual extents keep tall towers from acquiring equally wide footprints.
// The moving highway slots use their dynamic bounds instead.
struct Bounds { V center,half; };
static Bounds bounds[74000];
static int buckets[160],nextGroup[74000];
static bool measured=false;
static void measureCity(){
 for(int j=0;j<nGroup;j++){
  const auto &g=groups[j];
  if(g.end<=g.i)continue;
  V low=tris[g.i].a.p,high=low;
  auto include=[&](V p){
   low={lo(low.x,p.x),lo(low.y,p.y),lo(low.z,p.z)};
   high={hi(high.x,p.x),hi(high.y,p.y),hi(high.z,p.z)};
  };
  for(int i=g.i;i<g.end;i++){
   const Tri &t=tris[i];include(t.a.p);include(t.b.p);include(t.c.p);
  }
  bounds[j]={(low+high)*.5f,(high-low)*.5f};
 }
 measured=true;
}
extern "C" int visibleCity(float x,float z,float a,float b,float halfWidth,float tilt){
 if(!measured)measureCity();
 int n=0;
 for(int &head:buckets)head=-1;
 for(int j=0;j<nGroup;j++){
  const auto &g=groups[j];
  if(g.end<=g.i)continue;
  Bounds box=bounds[j];
  if(streamGroup>0&&j>=streamGroup&&j<streamGroup+STREAM)box={g.p,{g.r,g.r,g.r}};
  float u=box.center.x-x,v=box.center.z-z,depth=u*a+v*b;
  float reach=absf(a)*box.half.x+absf(b)*box.half.z;
  float side=absf(b)*box.half.x+absf(a)*box.half.z;
  float near=depth-reach-10;
  if(near>(lean?570:maxed?4400:ultra?3420:2360))continue;
  if(g.lim<550&&near>g.lim*(maxed?2.f:ultra?1.55f:1.12f)+24)continue;
  float far=depth+reach+10+(absf(box.center.y)+box.half.y+18)*tilt;
  if(far<0||absf(u*b-v*a)>far*halfWidth+side+10)continue;
  int slot=int(lo(159,hi(0,near/24)));
  nextGroup[j]=buckets[slot];buckets[slot]=j;
 }
 // Front to back improves early depth rejection on crowded avenues.
 for(int head:buckets)for(int j=head;j!=-1;j=nextGroup[j]){
  const auto &g=groups[j];
  for(int k=g.i*3;k<g.end*3 && n<cap;k++)pix[n++]=k;
 }
 return n;
}
extern "C" int collect(float x,float z){
 int n=0;
 for(int j=0;j<nGroup;j++){
  auto &b=groups[j];
  if(sq(b.p.x-x)+sq(b.p.z-z)>sq((maxed?225:ultra?176.f:lean?88.f:136.f)+b.r))continue;
  for(int k=b.i*3;k<b.end*3 && n<cap;k++)pix[n++]=k;
 }
 return n;
}
// Cache separate, padded 90-degree lists for the four reflection faces.
extern "C" int faceElements(float x,float z,int face){
 int n=0;
 for(int j=0;j<nGroup;j++){
  auto &b=groups[j];
  float dx=b.p.x-x,dz=b.p.z-z;
  float r=b.r+17.f;
  if(dx*dx+dz*dz>sq((maxed?225:ultra?176.f:lean?88.f:136.f)+b.r))continue;
  float depth=face==0?dz:face==1?dx:face==2?-dz:-dx;
  float width=face&1?dz:dx;
  if(depth< -r||absf(width)>depth+1.415f*r)continue;
  for(int k=b.i*3;k<b.end*3&&n<cap;k++)pix[n++]=k;
 }
 return n;
}
extern "C" U* elements(){return pix;}
extern "C" void capture(int f,float x,float z,int begin,int end,int wet){
 W=H=PS;K=L=F=PS/2;eye={x,1.17f+(tileCount?lift:ground(z)),z};car=eye;face=f;rain=wet;
 sy=f==1?1:f==3?-1:0;cy=f==0?1:f==2?-1:0;sp=0;cp=1;
 memset(dep,0,W*H*4);
 if(x<=10800.f)for(int i=0;i<nGroup;i++){
  auto &g=groups[i];V d=camera(g.p);
  if(d.z< -g.r||d.z>(adaptive?76:maxed?206:ultra?152:lean?71:96)+g.r||absf(d.x)>d.z+1.42f*g.r||absf(d.y)>d.z+1.42f*g.r)continue;
  if(adaptive&&d.z>g.lim+g.r)continue;
  draw(g.i,g.end,false);
 }
 if(end>begin)drawStream(begin,end,true);
 scenery(true);
 for(int y=0;y<PS;y++)for(int x=0;x<PS;x++){
  int i=y*PS+x;V r=dir((x-K)/F,(L-y)/F);V v;
  if(!dep[i])v=sky(r.unit(),true);
  else{
   auto &t=tris[owner[i]];float z=1/dep[i];int m=t.mat;
   if(m&4096)v=t.tint*.72f;
   else if(m&2048)v={59,97,107};
   else v=shade(eye+r*z,params[i]*z,t.tint,m&(~131072),z,r,mipLevel[i]);
  }
  probe[f*PS*PS+i]=rgb(v);
 }
 face=-1;
}
extern "C" void planar(int w,int h,float f,float x,float y,float z,float a,float b,float ps,float pc,int begin,int end){
 seaW=w;seaH=h;
 if(!w||!h||w>1024||h>768){seaW=0;return;}
 oceanPass=true;W=w;H=h;K=.5f*w;L=.5f*h;F=f;eye={x,-12-y,z};sy=a;cy=b;sp=-ps;cp=pc;
 memset(dep,0,w*h*4);
 if(x<=10800.f)for(int i=0;i<nGroup;i++){
  auto &g=groups[i];V d=camera(g.p);
  if(d.z<-g.r||d.z>905+g.r||absf(d.x)>K/F*hi(0,d.z)+g.r*(1+K/F)||absf(d.y)>L/F*hi(0,d.z)+g.r*(1+L/F))continue;
  draw(g.i,g.end,false);
 }
 drawStream(begin,end);scenery(true);
 for(int j=0;j<h;j++)for(int k=0;k<w;k++){
  int i=j*w+k;V r=dir((k-K)/F,(L-j)/F);
  if(!dep[i])mirrorSea[i]=rgb(sky(r.unit(),true));else{
   auto&t=tris[owner[i]];float z=1/dep[i];
   mirrorSea[i]=rgb((t.mat&4096)?t.tint*.61f:shade(eye+r*z,params[i]*z,t.tint,t.mat&~131072,z,r,mipLevel[i]));
  }
 }
 oceanPass=false;
}
extern "C" U* render(int w,int h,float f,float x,float y,float z,float ss,float cc,float ps,float pc,float cx,float cz,float sinA,float cosA,int col,int carStart,int carEnd,int dynStart,int mode,int stop,int glassEnd){
 W=w;H=h;K=w*.5f;L=h*.5f;F=f;eye={x,y,z};car={cx,0,cz};sy=ss;cy=cc;sp=ps;cp=pc;sa=sinA;ca=cosA;paint=color(col);brake=stop;
 memset(dep,0,w*h*4);
 for(int j=0;j<4;j++){
  nl[j]=0;if(x>10800.f)continue; float distances[10];
  float ax=(j&1)?1:-1,az=(j&2)?1:-1;
  for(int i=0;i<nb;i++){
   Box b=buildings[i];V q=(b.a+b.b)*.5f-car;
   if(q.x*ax<-(b.b.x-b.a.x)*.5f-3||q.z*az<-(b.b.z-b.a.z)*.5f-3)continue;
   float d=q.x*q.x+q.z*q.z;if(d>220000)continue;
   int k=nl[j];if(k==10 && d>=distances[9])continue;
   if(k==10)k=9;else nl[j]++;
   while(k>0&&distances[k-1]>d){local[j][k]=local[j][k-1];distances[k]=distances[k-1];k--;}
   distances[k]=d;local[j][k]=b;
  }
 }

 lightCar=climate>=5?.105f:climate>=2?.33f:shadow(car+V{0,1+(tileCount?lift:ground(cz)),0});if(mode!=1)draw(carStart,carEnd,true,mode==2);
 if(baySize.x>0)draw(carStart,carEnd,true,false,nullptr,true);
 if(baySize.x<=0){
 drawStream(dynStart,count);
 if(!flying)drawRivals();
 // Coarse front-to-back order builds a depth buffer early in dense streets.
 int heads[192]={};
 if(x<=10800.f)for(int i=nGroup-1;i>=0;i--){
  auto &g=groups[i];V d=camera(g.p);
  if(d.z<-g.r||d.z>(lean?565:maxed?4300:ultra?3300:2050)+g.r||absf(d.x)>K/F*hi(0,d.z)+g.r*(1+K/F)||absf(d.y)>L/F*hi(0,d.z)+g.r*(1+L/F))continue;
  int k=lo(191,hi(0,(d.z-g.r)*.09f));
  nextDraw[i]=heads[k];heads[k]=i+1;
 }
 for(int h:heads)for(int i=h-1;i>=0;i=nextDraw[i]-1){
  auto &g=groups[i];
  if((lean||adaptive)&&g.lim<420&&camera(g.p).z>g.lim+g.r)continue;
  if(g.end-g.i>18&&occluded(camera(g.p),g.r))continue;
  draw(g.i,g.end,false);
 }
 scenery(false);
 V sd=camera(eye+sun);int sx=K+F*sd.x/sd.z,sz=L-F*sd.y/sd.z;
 sunVis=sd.z>0&&U(sx)<U(W)&&U(sz)<U(H)&&!dep[sz*W+sx];
 }else sunVis=false;
 // Keep coverage and geometry at full resolution. On the light preset,
 // shade alternate samples only on continuous spans of a single triangle.
 auto sample=[](int i,V r){
  if(!dep[i])return baySize.x>0?rgb(studioRay(eye,r.unit(),false)*255):rgb(sky(r.unit(),true));
  float z=1/dep[i];
  V p=eye+r*z;
  if(owner[i]<0){
   int mat;V tint=gridTint(owner[i],mat);
   return rgb(shade(p,params[i]*z,tint,mat,z,r,mipLevel[i]));
  }
  auto&t=tris[owner[i]];
  if(baySize.x>0&&p.y<0){
   V reflection=shade({p.x,-p.y,p.z},params[i]*z,t.tint,t.mat,z,{r.x,-r.y,r.z},mipLevel[i]);
   return rgb(mix(studioRay(eye,r.unit(),false)*255,reflection,.245f/(1+4.8f*p.y*p.y)));
  }
  return rgb(shade(p,params[i]*z,t.tint,t.mat,z,r,mipLevel[i]));
 };
 // Shade even rows first. Reconstruct interior samples vertically only
 // where both neighbours belong to this exact triangle. Preserve thin
 // features, car panels and all silhouette edges at raster resolution.
 for(int j=0;j<H;j++){
  if(adaptive&&(j&1)&&j+1<H)continue;
  V r=dir(-K/F,(L-j)/F),step={(bankC*cy-bankS*sp*sy)/F,-bankS*cp/F,(-bankC*sy-bankS*sp*cy)/F};
  int i=j*W,last=i+W;
  if((lean||adaptive)&&W>4){
   pix[i]=sample(i,r);i++;r=r+step;
   for(;i+1<last;i+=2,r=r+step+step){
    U x=pix[i-1],y=sample(i+1,r+step);
    pix[i+1]=y;
    bool smooth=!dep[i]?(!dep[i-1]&&!dep[i+1]):
     (dep[i-1]&&dep[i+1]&&owner[i-1]==owner[i]&&owner[i+1]==owner[i]);
    pix[i]=smooth?(x&y)+(((x^y)&0xfefefefeu)>>1):sample(i,r);
   }
  }
  for(;i<last;i++,r=r+step)pix[i]=sample(i,r);
 }
 if(adaptive)for(int j=1;j+1<H;j+=2){
  V r=dir(-K/F,(L-j)/F),step={(bankC*cy-bankS*sp*sy)/F,-bankS*cp/F,(-bankC*sy-bankS*sp*cy)/F};
  for(int i=j*W,last=i+W;i<last;i++,r=r+step){
   bool same=dep[i]?dep[i-W]&&dep[i+W]&&owner[i-W]==owner[i]&&owner[i+W]==owner[i]&&owner[i]>=0&&!(tris[owner[i]].mat&(4096|2097152)):!dep[i-W]&&!dep[i+W];
   if(same){U a=pix[i-W],b=pix[i+W];pix[i]=(a&b)+(((a^b)&0xfefefefeu)>>1);}
   else pix[i]=sample(i,r);
  }
 }
 __builtin_memcpy(glassData,pix,w*h*4);glassPass=true;
 if(mode!=1)draw(carStart,carEnd,true,mode==2);
 if(baySize.x<=0){
  drawStream(dynStart,glassEnd>dynStart?glassEnd:count);
  if(!flying)drawRivals();
 }
 glassPass=false;
 if(!lean&&!adaptive){
  // Smooth high-contrast triangle boundaries without blurring the whole frame.
  for(int i=W+1;i<w*h-W-1;i++){
   U a=pix[i],b=pix[i+1],c=pix[i+W];int l=(a>>8)&255;
   if(absf(l-int((b>>8)&255))>46||absf(l-int((c>>8)&255))>46)
    pix[i]=rgb(un(a)*.62f+(un(b)+un(c)+un(pix[i-1])+un(pix[i-W]))*.095f);
  }
 }
 return pix;
}
extern "C" int materialAt(int x,int y){int p=y*W+x;if(!dep[p])return -1;if(owner[p]>=0)return tris[owner[p]].mat;int mat;gridTint(owner[p],mat);return mat;}
extern "C" float visibleSun(){return sunVis;}

// Film and wheel displacement share the same drainage data as the tire model.
// Keep the road test and sampling in the rasterizer, avoiding per-pixel JS calls.
static unsigned char wetMap[256*256],tracks[384*384];
extern "C" unsigned char *drainage(){return wetMap;}
extern "C" unsigned char *trackFilm(){return tracks;}
static inline float filmLevel(float x,float z){
 float u=x*4,v=z*4;
 int i=__builtin_floorf(u),j=__builtin_floorf(v);
 float s=u-i,t=v-j;
 int a=(j&255)*256,b=((j+1)&255)*256,l=i&255,r=(i+1)&255;
 return ((1-t)*((1-s)*wetMap[a+l]+s*wetMap[a+r])+t*((1-s)*wetMap[b+l]+s*wetMap[b+r]))/255.f;
}
extern "C" void dampRoad(int concrete,int useTracks,float amount,int storm){
 float height=eye.y-ground(eye.z);
 int start=hi(0,L-F*sp/hi(.01f,cp)+height*F/66);
 constexpr int asphalt=256|131072;
 auto mat=[](int i){return dep[i]&&owner[i]>=0?tris[owner[i]].mat:-1;};
 for(int j=start;j<H-3;j++){
  float v=(L-j)/F,t=height/(sp-v*cp);
  if(t<.15f||t>69)continue;
  float q=t*(cp+v*sp),dx=cy*t/F,dz=-sy*t/F;
  float px=eye.x+sy*q-dx*K,pz=eye.z+cy*q-dz*K;
  float range=amount*sat((66-t)*.032f);
  int smudge=W*(t<12?3:1);
  for(int i=0;i<W;i+=8){
   int n=j*W+i,m=mat(n),end=lo(i+8,W);
   bool curb=m==concrete;
   if(!curb&&(m<0||(m&asphalt)!=asphalt))continue;
   if(mat(n+end-i-1)!=m||mat(n+(end-i)/2)!=m)continue;
   float water=filmLevel(px+dx*i,pz+dz*i);
   float slope=(filmLevel(px+dx*end,pz+dz*end)-water)/(end-i);
   float blend=(!curb&&mat(n+smudge)==m)?range*.29f:0;
   for(int a=i;a<end;a++,n++,water+=slope){
    if(mat(n)!=m)continue;
    float depth=sat((water-.32f)*2.02f+(storm?.16f:0));
    float gain=1+range*(curb?-.12f-depth*.27f:-.24f+.26f*depth);
    if(!curb&&t<26&&useTracks){
     int k=192+(px+dx*a-car.x)*12,l=192+(pz+dz*a-car.z)*12;
     if(U(k)<384&&U(l)<384)
      gain*=1-.18f*(tracks[l*384+k]/255.f)*sat((192-hi(absf(k-192),absf(l-192)))/48.f);
    }
    pix[n]=rgb(mix(un(pix[n]),un(pix[n+smudge]),blend*(1-depth))*gain+V{.5f,.5f,.5f});
   }
  }
 }
}

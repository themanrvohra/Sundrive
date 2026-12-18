"""Optional Linux/Mesa smoke test. Draw a flat road with controlled reflection inputs."""
import ctypes as c,os
os.environ['EGL_PLATFORM']='surfaceless'
E=c.CDLL('libEGL.so.1')
G=c.CDLL('libGLESv2.so.2')
P=c.c_void_p
I=c.c_int
E.eglGetDisplay.restype=P
D=P(E.eglGetDisplay(0))
assert E.eglInitialize(D,None,None)
assert E.eglBindAPI(0x30a0)
cfg=P()
n=I()
assert E.eglChooseConfig(D,(I*5)(0x3040,64,0x3033,1,0x3038),c.byref(cfg),1,c.byref(n)) and n.value
E.eglCreateContext.restype=P
ctx=P(E.eglCreateContext(D,cfg,None,(I*3)(0x3098,3,0x3038)))
assert E.eglMakeCurrent(D,None,None,ctx)
program=G.glCreateProgram()
for stage,source in zip([0x8b31,0x8b30],open('src/gpu.js').read().split(chr(96))[1:4:2]):
 sh=G.glCreateShader(stage)
 G.glShaderSource(sh,1,c.byref(c.c_char_p(source.encode())),None)
 G.glCompileShader(sh)
 G.glGetShaderiv(sh,0x8b81,c.byref(n))
 log=c.create_string_buffer(2048)
 G.glGetShaderInfoLog(sh,2048,None,log)
 assert n.value,log.value
 G.glAttachShader(program,sh)
G.glLinkProgram(program)
G.glGetProgramiv(program,0x8b82,c.byref(n))
G.glGetProgramInfoLog(program,2048,None,log)
assert n.value,log.value
print('GLES3 shaders compiled and linked')
G.glUseProgram(program)
F=c.c_float
def check():
 err=G.glGetError()
 assert not err,hex(err)
def loc(key):return G.glGetUniformLocation(program,key.encode())
def uni(k,v):G.glUniform1i(loc(k),v)
def vec(k,*values):getattr(G,'glUniform%df'%len(values))(loc(k),*map(F,values))
def bind(t=3553):
 n=I();G.glGenTextures(1,c.byref(n));G.glBindTexture(t,n)
 for f in (10240,10241):G.glTexParameteri(t,f,9728)
 return n.value
W,H=320,200
target=bind()
G.glTexStorage2D(3553,1,32856,W,H)
fb=I();G.glGenFramebuffers(1,c.byref(fb));G.glBindFramebuffer(36160,fb)
G.glFramebufferTexture2D(36160,36064,3553,target,0)
assert G.glCheckFramebufferStatus(36160)==36053
check()
for i,name in enumerate('maps shadows boxes env street ocean beams alpine coast drainage asphaltMirror wakeMap sunlightDepth castMap livery'.split()):
 G.glActiveTexture(33984+i);uni(name,i)
 t=35866 if i in (0,7) else 3553
 bind(t)
 integer=i in (1,7,8)
 fmt=(0x8234,0x8d94,5123) if integer else (32856,6408,5121)
 data=(c.c_ubyte*512)()
 if name=='maps':c.memset(data,86,512)
 if name=='drainage':c.memset(data,197,512)
 if t==3553:G.glTexImage2D(t,0,fmt[0],4,4,0,*fmt[1:],data)
 else:G.glTexImage3D(t,0,fmt[0],4,4,4,0,*fmt[1:],data)
 check()
G.glViewport(0,0,W,H)
vec('moisture',1,1);vec('eye',0,2,0);vec('view',0,1,.198669,.9800666);vec('heading',0,1)
vec('lens',W,H,175);uni('poolMap',99);uni('pavingID',4);uni('mirrorOn',1)
buf=I();G.glGenBuffers(1,c.byref(buf));G.glBindBuffer(34962,buf)
V=(F*18)(-110,0,.5,110,0,.5,110,0,120,-110,0,.5,110,0,120,-110,0,120)
G.glBufferData(34962,c.c_ssize_t(c.sizeof(V)),V,35044)
G.glEnableVertexAttribArray(0);G.glVertexAttribPointer(0,3,5126,0,12,None)
G.glVertexAttrib3f(2,F(84),F(82),F(80));G.glVertexAttrib1f(3,F(256|131072))
check()
def render(wet,mirror,wake):
 uni('wet',wet);uni('climate',wet*3)
 for slot,v in [(10,mirror),(11,wake)]:
  G.glActiveTexture(33984+slot)
  G.glTexSubImage2D(3553,0,0,0,4,4,6408,5121,bytes([v,25,81,255])*16)
 G.glClear(0x4000);G.glDrawArrays(4,0,6);check()
 pixels=(c.c_ubyte*(4*W*H))()
 G.glReadPixels(0,0,W,H,6408,5121,pixels)
 check()
 return bytes(pixels)[::4]
def delta(a,b):return sum(abs(x-y)>3 for x,y in zip(a,b))
dry=render(0,60,0);wet=render(1,60,0);hot=render(1,244,0);tracks=render(1,244,255)
assert dry==render(0,244,255)
for name,a,b in [('rain',dry,wet),('mirror',wet,hot),('wake',hot,tracks)]:
 count=delta(a,b)
 print(name,count)
 assert count>5000

# The same mesh now carries car paint. Pitching its surface must change the
# highlights. Choose a sloped normal that looks upward into the sky.
uni('mode',1)
G.glVertexAttrib1f(3,F(4096))
G.glVertexAttrib3f(1,F(.1),F(.8),F(-.6))
vec('paint',.94,.14,.08)
flat=render(0,60,0)
vec('bodyFrame',.07,0,-.05)
pitched=render(0,60,0)
print('paint tilt',delta(flat,pitched))
assert flat!=pitched

# Cast a raised canopy onto the same road using the production shadow pass.
# The two scales use one depth texture as in Ultra. Compare the resulting
# pixels with an empty depth target, then move the sun across the canopy.
uni('mode',0)
vec('bodyFrame',0,0,0)
G.glVertexAttrib1f(3,F(256|131072))
G.glActiveTexture(33996)
size=256
depth=bind()
G.glTexImage2D(3553,0,0x81a6,size,2*size,0,0x1902,5125,None)
shadow=I()
G.glGenFramebuffers(1,c.byref(shadow))
G.glBindFramebuffer(36160,shadow)
G.glFramebufferTexture2D(36160,36096,3553,depth,0)
G.glDrawBuffers(1,c.byref(I(0)))
G.glReadBuffer(0)
assert G.glCheckFramebufferStatus(36160)==36053
check()
canopy=(F*18)(-2.4,3,2,2.4,3,2,2.4,3,21,-2.4,3,2,2.4,3,21,-2.4,3,21)
def shadeTest(slope,cast=True):
 G.glActiveTexture(33996);G.glBindTexture(3553,0)
 G.glBindFramebuffer(36160,shadow)
 G.glBufferData(34962,c.c_ssize_t(c.sizeof(canopy)),canopy,35044)
 G.glEnable(2929);G.glClear(256)
 uni('lightPass',1);vec('sunSlope',slope,0)
 for k,extent in enumerate([8,37]):
  G.glViewport(0,k*size,size,size)
  vec('shadowBox',0,7,extent)
  vec(['closeBox','outerBox'][k],0,7,extent)
  if cast:G.glDrawArrays(4,0,6)
  check()
 G.glDisable(2929)
 G.glBindFramebuffer(36160,fb)
 G.glBindTexture(3553,depth)
 G.glViewport(0,0,W,H)
 uni('lightPass',0);vec('shadowSize',size)
 G.glBufferData(34962,c.c_ssize_t(c.sizeof(V)),V,35044)
 return render(0,0,0)
clear=shadeTest(0,False);left=shadeTest(-.78);right=shadeTest(.78)
print('occlusion and moving cascade',delta(clear,left),delta(left,right))
assert delta(clear,left)>1600 and delta(left,right)>2700
assert sum(clear)>sum(left) and sum(clear)>sum(right)

# Activate a mobile contact shadow on one level at a time. No channel from
# the upper roadway should be visible in the ground-level sample or vice versa.
vec('shadowSize',0)
def roadShadow(upper,stamp):
 G.glActiveTexture(33990)
 black=bytes([0,0,0,218])*8
 clear=bytes(32)
 pixels=(black if stamp==0 else clear)+(black if stamp==1 else clear)
 G.glTexSubImage2D(3553,0,0,0,4,4,6408,5121,pixels)
 G.glVertexAttrib1f(3,F(256|131072|(upper<<20)))
 return render(0,0,0)
for layer in range(2):
 baseline=roadShadow(layer,-1)
 assert baseline==roadShadow(layer,1-layer)
 assert delta(baseline,roadShadow(layer,layer))>5000
print('Both bridge levels isolate contact shadows')
# Verify material, lamp and reflection outputs with the production fragment
# program. Stay independent of browser-specific MSAA and postprocessing.
uni('mode',1);vec('baySize',1,2.3,1.35)
G.glVertexAttrib1f(3,F(4096))
G.glVertexAttrib3f(1,F(.1),F(.8),F(-.6))
finishes=[]
for i in range(5):
 uni('bodyFinish',i)
 finishes.append(render(0,0,0))
assert len(set(finishes))==5
uni('lightPass',2)
assert delta(render(0,0,0),finishes[-1])>5000
uni('lightPass',0)
G.glVertexAttrib3f(2,F(74),F(31),F(32))
for lamp,control in [(2,'brake'),(6,'lampsOn'),(3,'turn'),(4,'reverse')]:
 G.glVertexAttrib1f(3,F(98304|lamp))
 before=render(0,0,0)
 if lamp in [2,6]:uni(control,1)
 else:vec('indicators',int(lamp==3),int(lamp==4))
 after=render(0,0,0)
 assert delta(after,before)>6000 and sum(after)>sum(before),control
 if lamp in [2,6]:uni(control,0)
 else:vec('indicators',0,0)
print('Studio finishes, polished floor, brake lights, turn, reverse and low beams passed')


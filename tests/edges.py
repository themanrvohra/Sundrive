"""Render a high contrast diagonal and ensure only edge pixels change."""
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
for stage,source in zip([0x8b31,0x8b30],open('src/gpu.js').read().split(chr(96))[5:8:2]):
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
bind()
for f in (10240,10241):G.glTexParameteri(3553,f,9729)
for f in (10242,10243):G.glTexParameteri(3553,f,33071)
raw=bytes([v for y in range(H) for x in range(W) for v in ([255 if y>x*.33+38 else 0]*3+[255])])
G.glTexImage2D(3553,0,32856,W,H,0,6408,5121,c.c_char_p(raw))
G.glViewport(0,0,W,H)
verts=(F*9)(-1,-1,0,3,-1,0,-1,3,0)
G.glVertexAttribPointer(0,3,5126,0,0,verts)
G.glEnableVertexAttribArray(0)
G.glDrawArrays(4,0,3);check()
out=(c.c_ubyte*len(raw))()
G.glReadPixels(0,0,W,H,6408,5121,out);check()
changes=[i//4 for i in range(0,len(raw),4) if raw[i]!=out[i]]
print('filtered pixels',len(changes))
assert len(changes)>100 and all(abs(i//W-(i%W)*.33-38)<4 for i in changes)
# Draw a real triangle with four coverage samples per pixel, then resolve.
ms=I();G.glGenFramebuffers(1,c.byref(ms));G.glBindFramebuffer(36160,ms)
for fmt,attachment in [(32856,36064),(33190,36096)]:
 rb=I();G.glGenRenderbuffers(1,c.byref(rb));G.glBindRenderbuffer(36161,rb)
 G.glRenderbufferStorageMultisample(36161,4,fmt,W,H)
 G.glFramebufferRenderbuffer(36160,attachment,36161,rb)
check()
assert G.glCheckFramebufferStatus(36160)==36053
G.glClearColor(F(0),F(0),F(0),F(1));G.glClear(16384)
G.glTexImage2D(3553,0,32856,1,1,0,6408,5121,c.c_char_p(bytes([255]*4)))
verts[3]=1;verts[7]=1
G.glDrawArrays(4,0,3)
G.glBindFramebuffer(36009,fb)
G.glBlitFramebuffer(0,0,W,H,0,0,W,H,16384,9728)
G.glBindFramebuffer(36160,fb)
G.glReadPixels(0,0,W,H,6408,5121,out);check()
partial=sum(0<x<255 for x in out[::4])
assert partial>100,partial
print('multisampled boundary pixels',partial)

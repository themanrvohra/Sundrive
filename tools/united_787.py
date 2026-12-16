"""United repaint of mudkipz321's Boeing 787-9 using harshut's MAX 9 livery.

Both original meshes are CC BY 4.0. See B7879Mudkip.json and United737MAX9.json.
python united_787.py B7879Mudkip.glb United737MAX9.glb flight-12.bin flight-12-lod.bin
Dependencies: numpy, meshoptimizer 0.2.30a0 and shapely >= 2.1
"""
import sys,struct,json,hashlib
from pathlib import Path
from collections import defaultdict
import numpy as np, meshoptimizer as mesh, shapely as sh
def load(path,digest,gear=False):
 p=Path(path)
 assert hashlib.sha256(p.read_bytes()).hexdigest()==digest
 b=p.read_bytes();n=int.from_bytes(b[12:16],'little')
 js=json.loads(b[20:20+n]);start=n+28
 def read(i):
  a=js['accessors'][i];v=js['bufferViews'][a['bufferView']]
  num={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
  d=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
  return np.ndarray(buffer=b,offset=start+v.get('byteOffset',0)+a.get('byteOffset',0),dtype=d,shape=(a['count'],num),strides=(v.get('byteStride',d.itemsize*num),d.itemsize))
 parts=[]
 a=js["animations"][0] if gear else {"channels":[]}
 for c in a["channels"]:
  s=a["samplers"][c["sampler"]];target=c["target"];js["nodes"][target["node"]][target["path"]]=read(s["output"])[-1].tolist()
 def process(idx,A,source):
  node=js['nodes'][idx]
  if 'matrix' in node:
   A=A@np.array(node['matrix']).reshape(4,4).T
  else:
   x,y,z,w=node.get('rotation',[0,0,0,1])
   R=np.eye(4);R[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*w*z,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*w*x,1-2*x*x-2*y*y]])@np.diag(node.get('scale',[1,1,1]))
   R[:3,3]=node.get('translation',[0,0,0]);A=A@R
  if 'mesh' in node:
   for m in js['meshes'][node['mesh']]['primitives']:
    if m.get('mode',4)!=4:continue
    v=read(m['attributes']['POSITION'])@A[:3,:3].T+A[:3,3]
    f=read(m['indices']).reshape(-1,3).copy()
    if np.linalg.det(A[:3,:3])<0:f=f[:,::-1]
    parts.append((idx,source,m['material'],v,f))
  for child in node.get('children',[]):process(child,A,child if idx==5 else source)
 for i in js['scenes'][0]['nodes']:process(i,np.eye(4),0)
 V=np.vstack([v for _,_,_,v,_ in parts]);mx=V.max(0);mn=V.min(0);dims=mx-mn;mid=(mx+mn)/2
 return parts,mid,dims
def unit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def simplify(v,f,n,low):
 if len(f)>n:
  f=np.ascontiguousarray(f.ravel(),dtype=np.uint32)
  dst=np.empty_like(f)
  k=mesh.simplify(dst,f,v,target_index_count=n*3,target_error=.06 if low else .0075)
  if low and k>6*n:
   k=mesh.simplify_sloppy(dst,f,v,target_index_count=n*3,target_error=.08)
  if k>=3:f=dst[:k]
 ix,f=np.unique(f,return_inverse=True)
 return v[ix],f.reshape(-1,3)
def smooth_normals(v,f):
 t=v[f];normals=unit(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]))
 n=np.zeros_like(v)
 for j in range(3):np.add.at(n,f[:,j],normals)
 return unit(n)
parts,mid,dims=load(sys.argv[1],'3172cccc9aa16738f21f45e12dea8e90d3d7511cf97aa03710be60f7254d9b42',True)
marks,org,extent=load(sys.argv[2],'e085719324b6eee71add10df0dc7dea4a830b06fb2b2c018f2f996cc1dbeab9c')
S,L,H=60.1,62.8,17.
white,pearl,pewter,steel,graphite,ink=0xf3f5fa,0xd5dde6,0x8a95a3,0x606a74,0x29303a,0x111d2e
united,gold,glass=0x0a2869,0xe8b653,0x122137
paint=[pearl,pewter,0x11141a,0x888f95,0x535963,0x252a32,graphite,pewter,pearl,white,pewter,0x8a98ae,0x58657b,pearl,0xc8d0da,white,0x3f4048,steel,glass,0xf4544e,pearl,pewter,0x1f2225,0xbec7cf,united,united,0xc4ccd8,0xe9eef4,0x23bf77]
hub,h=9.237,3.067
def transform(v):
 return (v-mid)[:,[2,1,0]]*[S,H,-L]/dims[[2,1,0]]+[0,H*.5,0]
def normals(p):
 x,y,z=p.T
 cen=5.27+.036*np.maximum(0,-z-14)-.072*np.maximum(0,z-24)
 return unit(np.column_stack([x,y-cen,.42*np.maximum(0,z-24)-.17*np.maximum(0,-z-15)]))
def sheet(ids):
 # Sample the exact skin coordinates on the side of the airframe.
 q=np.vstack([transform(v)[f] for i,_,m,v,f in parts if i in ids])
 t=q[q[:,:,0].mean(1)>0]
 valid=abs(np.linalg.det(t[:,1:,1:]-t[:,:1,1:]))>1e-9
 t=t[valid];surfaces=sh.polygons(t[:,:,1:]);tree=sh.STRtree(surfaces)
 mats=np.linalg.inv(t[:,1:,1:]-t[:,:1,1:])
 def radius(yz):
  pi,fi=tree.query(sh.points(yz),predicate='intersects')
  xy=np.einsum('ij,ijk->ik',yz[pi]-t[fi,0,1:],mats[fi])
  q=t[fi,0,0]+np.sum(xy*(t[fi,1:,0]-t[fi,:1,0]),axis=1)
  r=np.zeros(len(yz));np.maximum.at(r,pi,q)
  return r
 return radius
body=sheet([170]);fin=sheet([193,194,196])
def livery(groups,low):
 # Warp the MAX 9 vector graphics to the new fuselage curvature and fin sweep.
 for g,m in [(133,31),(1230,32)]:
  tri=np.vstack([(v-org)[f] for idx,j,k,v,f in marks if (j,k)==(g,m)])
  p=tri.reshape(-1,3)
  x,y,z=p.T;side=-np.sign(x)
  if g==133:
   Y=6.28+.0099*(y+257.22)
   Z=13.77+.0123*(z-1109.95)
   X=body(np.column_stack([Y,Z]))+.057
   tag,c=500,united
  else:
   u=(y+143.84)/545.45
   front=-1813.2-449.1*u
   back=-2564.4-140.8*u
   along=np.clip((z-back)/(front-back),0,1)
   Y=8.63+7.19*u
   leading=np.interp(Y,[8.63,9.,9.8,10.6,14.5,15.8],[-19.52,-20.02,-21.04,-21.9,-25.83,-27.24])
   trailing=-27.39-.393*(Y-8.63)
   Z=leading-(1-along)*(leading-trailing)-.055
   X=fin(np.column_stack([Y,Z]))+.037
   tag,c=501,gold
  q=np.column_stack([X*side,Y,Z]).reshape(-1,3,3)
  q=q[(X.reshape(-1,3).min(1)>.058)]
  groups[tag,0,c].append((q.reshape(-1,3),np.arange(q.size//3).reshape(-1,3)))
 if low:return
 def stamp(geom,c,lift=.024):
  geom=sh.get_parts(sh.constrained_delaunay_triangles(geom))
  tri=sh.get_coordinates(geom).reshape(-1,4,2)[:,:3,:]
  yz=tri.reshape(-1,2)
  r=body(yz)
  assert r.min()>.15
  for s in [-1,1]:
   p=np.column_stack([s*(r+lift),yz])
   groups[502,0,c].append((p,np.arange(len(p)).reshape(-1,3)))
 intervals=[(14.,24.02,13),(-.04,11.78,16),(-11.05,-.77,14),(-20.92,-13.37,11)]
 for a,b,n in intervals:
  for z in np.linspace(a,b,n):
   # Oval dimmable window with a subtly lighter reveal.
   for pad,col,depth in [(.029,0xa3aebd,.016),(0,glass,.028)]:
    stamp(sh.box(5.37,z-.053,5.52,z+.053).buffer(.121+pad,quad_segs=2),col,depth)
 for center in [25.15,12.84,-12.22,-22.11]:
  # Divide the doors into short sections so they follow the fuselage curve.
  bounds=sh.box(4.32,center-.38,6.01,center+.38).buffer(.132,quad_segs=3)
  frame=bounds.difference(bounds.buffer(-.044,quad_segs=3))
  for a in np.arange(4.1,6.18,.28):
   stamp(frame.intersection(sh.box(a,center-1,a+.28,center+1)),0x727e8c)
  stamp(sh.Point(5.54,center).buffer(.092,quad_segs=3),glass)
  stamp(sh.box(4.91,center-.145,4.96,center+.145),steel)
  stamp(sh.box(6.21,center-.135,6.265,center+.135),0xa32739)
def paint_body(v,f):
 # The 787 launch livery follows a wave from nose to tail. Intersect
 # the actual hull instead of adding an overlapping flat stripe.
 def height(q):
  z=q[:,:,2];return q[:,:,1]-(3.37+.00105*z**2+.00345*np.maximum(0,-z-10)**2)
 for lo,hi,color in [(-50,-.073,0xc5cdd6),(-.073,.073,0xc29b57),(.073,50,white)]:
  p=v[f];d=height(p);p=p[(d.max(1)>lo)&(d.min(1)<hi)]
  for h,sign in [(lo,1),(hi,-1)]:
   inside=(height(p)-h)*sign>=0
   pieces=[p[np.all(inside,axis=1)]]
   for k in range(3):
    a,b,c=k,(k+1)%3,(k+2)%3
    for keep in [True,False]:
     q=p[(inside[:,a]==keep)&(inside[:,b]!=keep)&(inside[:,c]!=keep)]
     if not len(q):continue
     def side(j):
      df=q[:,j]-q[:,a];u=height(q);return q[:,a]+df*((h-u[:,a])/(u[:,j]-u[:,a]))[:,None]
     B,C=side(b),side(c)
     if keep:pieces.append(np.stack([q[:,a],B,C],axis=1))
     else:
      pieces.append(np.stack([B,q[:,b],q[:,c]],axis=1))
      pieces.append(np.stack([B,q[:,c],C],axis=1))
   p=np.concatenate(pieces)
  yield color,p.reshape(-1,3),np.arange(p.size//3).reshape(-1,3)
def convert(low):
 groups=defaultdict(list)
 for idx,g,m,v,f in parts:
  p=transform(v);c=paint[m];role=0
  if 25<=idx<=110 or 123<=idx<=132 or 176<=idx<=191:
   role=1
   if 176<=idx<=191:p[:,1]-=.367*np.clip((2.27-p[:,1])/.95,0,1)
  elif 113<=idx<=120:role=2
  if idx in (151,157,159,161,166,174,199):continue # Internal hardware
  if low and role==1 and idx not in (25,28,37,46,53,64,71,78,176,179,183):continue
  if low and idx in (168,172,218,220,147,149):continue
  if low and (idx<23 or idx in (41,43,47,68,72,163,182,185,189,191,205,216,201,203,207) or role==2):continue
  if idx==163:c=graphite
  if idx in (135,138,165):c=0xbcc3ce
  if idx in (193,196):c=united
  if idx in (155,163):p+=normals(p)*.012
  if idx==170 and not low:
   shell,inv=np.unique(p.round(5).astype('f4'),axis=0,return_inverse=True)
   v0,fi=simplify(shell,inv.ravel()[f],7750,False)
   for col,q,tri in paint_body(v0,fi):groups[idx,0,col].append((q,tri))
  elif idx in (140,141):
   x,y,z=p[f].mean(1).T;rad=np.hypot(abs(x)-hub,y-h)
   rim=z>10.15
   inner=~rim&(rad<1.4)&(z>6.0)
   for col,ok in [(0xc2c8ce,rim),(0x171f2a,inner),(white,~(rim|inner))]:
    if ok.any():groups[idx,0,col].append((p,f[ok]))
  else:groups[idx,role,c].append((p,f))
 livery(groups,low)
 xyz=[];faces=[];cols=[];stats=defaultdict(int);total=0
 for (m,role,c),bits in groups.items():
  vi=[];fi=[];k=0
  for v,f in bits:vi.append(v);fi.append(f+k);k+=len(v)
  p,inv=np.unique(np.vstack(vi).round(5).astype('f4'),axis=0,return_inverse=True)
  f=inv.ravel()[np.vstack(fi)]
  f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,2]!=f[:,0])]
  f=f[np.unique(np.sort(f,axis=1),axis=0,return_index=True)[1]]
  if not len(f):continue
  ratio=.089
  if m==170:ratio=1
  if m in (155,193,194,196,210,214):ratio=.21
  if m in (115,120):ratio=.24
  if m in (46,71,41,43,47,68,72,25,28,163,205):ratio=.019
  if m==198:ratio=.057
  if m==212:ratio=.032
  if m>=500:ratio=1
  if low:
   ratio=.007 if role else .012
   if m in (170,155,193,196):ratio=.050
   if m==198:ratio=.009
   if m==212:ratio=.006
   if m==500:ratio=.88
   if m==501:ratio=.15
   if m in (37,64,176):ratio=.045
   if m in (193,196):ratio=.035
   if m==155:ratio=.024
   if m in (46,71):ratio=.004
  p,f=simplify(p,f,max(6 if low else 12,int(len(f)*ratio)),low)
  if not len(f):continue
  n=smooth_normals(p,f)
  x,y,z=p.T;X=abs(x)
  if m in (155,163,170,500,502):n=normals(p)
  if m in (193,194,196,501):n=unit(np.column_stack([np.sign(x),x*0+.025,x*0+.07]))
  if m in (198,210,214,209):n=unit(np.column_stack([-(.08+.18*(X/30)**2)*np.sign(x),x*0+1,n[:,2]*.22]))
  if m in (140,141) and c!=0x171f2a:n=unit(np.column_stack([x-np.sign(x)*hub,y-h,n[:,2]*.25]))
  if m>=500:
   q=p[f];rev=(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])*n[f[:,0]]).sum(1)<0
   f[rev]=f[rev,::-1]
  roles=np.full(len(p),role);weight=np.zeros(len(p))
  if m in (198,201,203,207):
   e=1.98-.40*X-z
   roles[:]=5;roles[(e>0)&(X<19.8)]=3;roles[(e>0)&(X>=19.8)]=4
   weight=np.clip(e,0,1.53)
  if m in (209,210,214):
   e=-z-(24.25+.48*X)
   roles[e>0]=6;weight=np.clip(e,0,1.28)
  if m in (193,194,196,501):
   e=-z-(25.88+.33*(y-8))
   roles[e>0]=7;weight=np.clip(e,0,1.16)
  xyz.append(np.column_stack([p,n,roles,weight]))
  faces.append(f+total);cols.append(np.full(len(f),c));total+=len(p);stats[m]+=len(f)
 P=np.vstack(xyz);F=np.vstack(faces);C,I=np.unique(np.concatenate(cols),return_inverse=True)
 print('coarse' if low else 'detail',P.shape,F.shape,np.ptp(P[:,:3],axis=0),dict((m,n) for m,n in stats.items() if n>500 or m>=500))
 assert max(len(P),len(F))<65536 and len(C)<256
 scale=1000
 assert np.max(abs(P[:,:3]))*scale<32767 and np.isfinite(P).all()
 return b''.join([struct.pack('<4s4H',b'AIR1',len(P),len(F),len(C),scale),C.astype('<u4').tobytes(),np.rint(P[:,:3]*scale).astype('<i2').tobytes(),F.astype('<u2').tobytes(),np.rint(P[:,3:6]*127).astype('i1').tobytes(),P[:,6].astype('u1').tobytes(),np.rint(np.clip(P[:,7]*255*9/L,0,255)).astype('u1').tobytes(),I.astype('u1').tobytes()])
if __name__=='__main__':
 for low,arg in enumerate(sys.argv[3:5]):Path(arg).write_bytes(convert(bool(low)))

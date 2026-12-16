"""Convert Avaiator's CC BY 4.0 DC-10 to two independent AIR1 payloads.

python united_dc10.py UnitedDC10.glb flight-14.bin flight-14-lod.bin
Dependencies: numpy, pillow, meshoptimizer 0.2.30a0, shapely >= 2.1
Use the source file and credits recorded in UnitedDC10.json.
"""
from pathlib import Path
import sys,struct,hashlib,json,io
from collections import defaultdict
import numpy as np
from PIL import Image
import meshoptimizer as mesh
import shapely as sh
p=Path(sys.argv[1])
assert hashlib.sha256(p.read_bytes()).hexdigest()=="1301cbb7544a7fef6399a560b827ba41492c49b00e65a7d625d09dd95397a7a4"
b=p.read_bytes();n=int.from_bytes(b[12:16],'little')
js=json.loads(b[20:20+n]);start=n+28
def read(i):
 a=js['accessors'][i];v=js['bufferViews'][a['bufferView']]
 num={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 d=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
 return np.ndarray(buffer=b,offset=start+v.get('byteOffset',0)+a.get('byteOffset',0),dtype=d,shape=(a['count'],num),strides=(v.get('byteStride',d.itemsize*num),d.itemsize))
parts=[]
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
def albedo(mat):
 t=mat.get('pbrMetallicRoughness',{}).get('baseColorTexture',{})
 if not t:return
 t=js['textures'][t['index']]['source'];image=js['images'][t]
 v=js['bufferViews'][image['bufferView']];offset=start+v.get('byteOffset',0)
 return Image.open(io.BytesIO(b[offset:offset+v['byteLength']])).convert('RGB')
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
S,L,H=47.3,55.5,17.7
mid[1]=mn[1]
navy,gray,metal,dark,silver=0x202943,0x929db1,0x8d949e,0x152133,0xc3c8d0
white,blue,red=0xf5f7ff,0x205395,0xd7351c
paint=[navy,0x565a62,0x737881,0x4a5058,0x423f42,navy,0x626771,metal,silver,gray,navy,navy,metal,metal,navy,gray,0x545c68,0x292e35,0x8a929b,metal,white,0x1c2027,navy,navy,0x162b37,metal]
def smooth_normals(v,f):
 t=v[f];normals=unit(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]))
 n=np.zeros_like(v)
 for j in range(3):np.add.at(n,f[:,j],normals)
 return unit(n)
def skin_normals(p):
 x,y,z=p.T
 cy=5.53+.097*np.maximum(0,-z-9)-.12*np.maximum(0,z-22)
 return unit(np.column_stack([x,y-cy,.38*np.maximum(0,z-22)-.14*np.maximum(0,-z-8)]))
def shape(mask,tol=.67):
 # Vectorize the authored texture using union of horizontal coverage runs.
 mask=np.pad(mask.astype('i1'),((0,0),(1,1)))
 y,x=np.where(np.diff(mask,axis=1)!=0)
 geom=sh.union_all(sh.box(x[::2],y[::2],x[1::2],y[1::2]+1))
 return sh.simplify(geom,tol)
def titles():
 # The source lettering is just 12 texels high. Reconstruct each cap as
 # strokes in its original UV region so narrow serifs survive at full size.
 paths={
  'U':['1,10 1,3 2,1 4,0 6,0 8,1 9,3 9,10'],
  'N':['1,0 1,10 9,0 9,10'],
  'I':['5,0 5,10'],
  'T':['0,9 0,10 10,10 10,9','5,10 5,0'],
  'E':['9,9 9,10 1,10 1,0 9,0 9,1','1,5 8,5'],
  'D':['1,0 1,10 5,10 8,9 9,7 9,3 8,1 5,0 1,0'],
  'A':['0,0 5,10 10,0','2,3 8,3'],
  'R':['1,0 1,10 6,10 8,9 9,8 9,7 8,6 6,5 1,5','5,5 9,0'],
  'L':['1,10 1,0 9,0 9,1'],
  'S':['9,9 7,10 3,10 1,9 1,7 3,6 7,4 9,3 9,1 7,0 3,0 1,1']}
 out=[];offset=0
 for i,letter in enumerate('UNITED AIRLINES'):
  if letter==' ':offset+=7;continue
  h=15 if i in (0,7) else 10.8
  w=(14 if i in (0,7) else 10.6) if letter!='I' else 6
  lines=[]
  for stroke in paths[letter]:
   pts=[tuple(map(float,q.split(','))) for q in stroke.split()]
   lines.append(sh.LineString(pts).buffer(.81,cap_style='square',join_style='bevel'))
   for a,b in (pts[0],pts[-1]):
    if b in (0,10):lines.append(sh.box(a-1.9,b-.5,a+1.9,b+.5))
  glyph=sh.union_all(lines)
  for side in (1,-1):
   u0=120+offset if side==1 else 350-offset
   out.append(sh.transform(glyph,lambda xy: np.column_stack([u0+side*w*xy[:,0]/10,(412 if side==1 else 43)+side*h*xy[:,1]/10])))
  offset+=w+4.7
 return sh.union_all(out)

def livery(m,low):
 tex=np.asarray(albedo(js['materials'][m])).astype('i4')
 r,g,b=tex.transpose(2,0,1);y,x=np.indices(r.shape)
 if m==9:
  # Cabin glazing, emergency exits and original two-sided United titles.
  if low:return
  windows=[]
  for j in [59.5,397.5]:
   use=np.flatnonzero((r[int(j)]<96)&(b[int(j)]<130)&(np.arange(1024)>118)&(np.arange(1024)<815))
   for run in np.split(use,np.flatnonzero(np.diff(use)>1)+1):
    if len(run)<3:continue
    i=run.mean()+.5
    windows.append(sh.box(i-.95,j-2,i+.95,j+2).buffer(1.86,quad_segs=2))
  yield dark,sh.union_all(windows)
  yield white,titles()
  for a,b in [(90,107),(281,305),(515,537),(817,839)]:
   for y0,y1 in ((47,78),(379,408)):
    bounds=sh.box(a,y0+3,b,y1-3).buffer(2.1,quad_segs=2)
    yield 0x586171,bounds.difference(bounds.buffer(-1.2,quad_segs=2))
    yield white,bounds.difference(bounds.buffer(-.49,quad_segs=2))
    yield 0x193344,sh.Point((a+b)*.5,y0+9 if y0==41 else y1-9).buffer(2.1,quad_segs=2)
  # Dark windscreen apertures on the nose.
  for q in [[(37,60),(46,48),(54,48),(49,64)],[(50,64),(55,48),(66,48),(66,65)]]:
   yield 0x10273d,sh.Polygon(q)
   yield 0x10273d,sh.Polygon([(x,458-y) for x,y in q])
 elif m==10:
  # Tail striping and the original tulip.
  logo=(((y>=171)&(y<=237)&(x>=325)&(x<=397))|((y>=412)&(y<=479)&(x>=219)&(x<=289)))
  if not low:
   stripes=[]
   for j in [83,103,118,134,152,168,183,199,215,228,241,256,324,344,360,376,393,409,425,440,456,470,482,497]:
    q=np.flatnonzero((b[j]>85)&(r[j]<55)&(g[j]<65))
    if len(q)>4:stripes.append(sh.box(q.min(),j-2.8,q.max(),j+2.8))
   yield 0x214e8d,sh.union_all(stripes)
  else:
   for corners in [[(325,171),(363,171),(397,237),(354,237)],[(219,479),(259,479),(289,412),(249,412)]]:
    u,v,w,t=corners
    yield red,sh.Polygon(corners)
    yield blue,sh.Polygon([u,((u[0]+v[0])*.5,v[1]),((w[0]+t[0])*.5,t[1]),t])
    yield white,sh.Polygon(corners).boundary.buffer(2,quad_segs=1)
   return
  yield silver,shape((r>79)&(g>98)&~logo,1.3)
  yield white,shape((g>143)&(b>145)&logo,.77)
  yield red,shape((r>90)&(g<80)&logo,.85)
  yield 0x2374a9,shape((r<62)&(g>65)&(b>105)&logo,.85)
def decals(idx,m,v,f,low):
 # Intersect each vector shape with the UV triangles that carry it and
 # reconstruct the true 3D positions by barycentric interpolation.
 prim=js['meshes'][js['nodes'][idx]['mesh']]['primitives'][0]
 uv=read(prim['attributes']['TEXCOORD_0']).astype('f8')*(1024 if m==9 else 512)
 uvtri=uv[f];surfaces=sh.polygons(uvtri);tree=sh.STRtree(surfaces)
 for layer,(color,geom) in enumerate(livery(m,low)):
  seg=sh.get_parts(geom)
  gi,fi=tree.query(seg,predicate='intersects')
  pieces,ids=sh.get_parts(sh.intersection(surfaces[fi],seg[gi]),return_index=True)
  ok=sh.area(pieces)>.005
  clipped,ix=sh.get_parts(sh.constrained_delaunay_triangles(pieces[ok]),return_index=True)
  if not len(clipped):continue
  source=fi[ids[ok][ix]]
  Q=sh.get_coordinates(clipped).reshape(-1,4,2)[:,:3,:]
  uv0=uvtri[source];t=v[f[source]]
  xy=(Q-uv0[:,0:1])@np.linalg.inv(uv0[:,1:]-uv0[:,0:1])
  pts=(t[:,0:1]+xy@(t[:,1:]-t[:,0:1])).reshape(-1,3)
  normals=skin_normals(pts) if m==9 else unit(np.column_stack([np.sign(pts[:,0]),pts[:,0]*0+.03,pts[:,0]*0]))
  if m==10 and color in (white,red,0x2374a9):lift=.026
  elif m==9 and color==white:lift=.023
  else:lift=.014
  if low:lift=.066 if color==white else .048 if color==blue else .030
  pts+=normals*lift
  yield color,pts,np.arange(len(pts)).reshape(-1,3)
def paint_body(v,f):
 # Preserve the dark belly and cheatline as continuous strips on the hull.
 for lo,hi,color in [(-50,4.58,navy),(4.58,4.75,0x19467f),(4.75,4.84,0x60252c),(4.84,5.035,red),(5.035,50,gray)]:
  p=v[f];p=p[(p[:,:,1].max(1)>lo)&(p[:,:,1].min(1)<hi)]
  for h,sign in [(lo,1),(hi,-1)]:
   inside=(p[:,:,1]-h)*sign>=0
   pieces=[p[np.all(inside,axis=1)]]
   for k in range(3):
    a,b,c=k,(k+1)%3,(k+2)%3
    for keep in [True,False]:
     q=p[(inside[:,a]==keep)&(inside[:,b]!=keep)&(inside[:,c]!=keep)]
     if not len(q):continue
     def side(j):
      df=q[:,j]-q[:,a];return q[:,a]+df*((h-q[:,a,1])/df[:,1])[:,None]
     B,C=side(b),side(c)
     if keep:pieces.append(np.stack([q[:,a],B,C],axis=1))
     else:
      pieces.append(np.stack([B,q[:,b],q[:,c]],axis=1))
      pieces.append(np.stack([B,q[:,c],C],axis=1))
   p=np.concatenate(pieces)
  yield color,p.reshape(-1,3),np.arange(p.size//3).reshape(-1,3)
def convert(low):
 groups=defaultdict(list)
 for idx,_,m,v,f in parts:
  if idx==45:continue  # Inverted duplicate of the radome.
  v=(v-mid)*[S/dims[0],H/dims[1],L/dims[2]]
  gear=(m==13 or 16<=m<=23 and idx<=313)
  rotor=m in (16,17) and idx>=317
  if gear and np.mean(v[:,2])<0:
   v[:,1]-=.355*np.clip((3.4-v[:,1])/1.8,0,1)
  role=1 if gear else 2 if rotor else 0
  c=paint[m]
  if gear and m==16:c=0x58636c
  if rotor and m==16:c=0x606675
  if low and (m in (12,14,15,20,22,23) or rotor and m==16):continue
  if m==9:
   if low:
    h=v[f].mean(1)[:,1]
    for col,ok in [(gray,h>=5),(navy,h<5)]:groups[m,0,col].append((v,f[ok]))
   else:
    for col,pos,tri in paint_body(v,f):groups[m,0,col].append((pos,tri))
  elif m in (5,0):
   center=v[f].mean(1);x,y,z=center.T
   rad=np.hypot(np.abs(x)-(8.376 if m==5 else 0),y-(2.681 if m==5 else 10.053))
   rim=z>(7.10 if m==5 else -14.38)
   inner=(rad<(1.10 if m==5 else 1.09))&~rim
   for col,ok in [(silver,rim),(0x11151d,inner),(navy,~(rim|inner))]:
    if ok.any():groups[m,0,col].append((v,f[ok]))
  else:groups[m,role,c].append((v,f))
  if m in (9,10):
   for col,pos,tri in decals(idx,m,v,f,low):groups[m+100,0,col].append((pos,tri))
 xyz=[];faces=[];cols=[];stats=defaultdict(int);total=0
 for (m,role,c),bits in groups.items():
  vi=[];fi=[];k=0
  for v,f in bits:vi.append(v);fi.append(f+k);k+=len(v)
  p,inv=np.unique(np.vstack(vi).round(5).astype('f4'),axis=0,return_inverse=True)
  f=inv.ravel()[np.vstack(fi)]
  f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,2]!=f[:,0])]
  f=f[np.unique(np.sort(f,axis=1),axis=0,return_index=True)[1]]
  if not len(f):continue
  ratio=1
  if low and m<100:ratio=.24 if m==9 else .23 if m in (7,8,10,25) else .068 if role else .115
  elif role==1:ratio=.48
  p,f=simplify(p,f,max(9,int(len(f)*ratio)),low)
  if not len(f):continue
  n=smooth_normals(p,f)
  x,y,z=p.T;X=abs(x)
  if m in (9,109):n=skin_normals(p)
  if m in (10,110):n=unit(np.column_stack([np.sign(x),x*0+.024,x*0+.03]))
  if m in (7,8,25):n=unit(np.column_stack([-.1*np.sign(x),x*0+1,n[:,2]*.16]))
  if m in (0,5) and c==navy:
   center=0 if m==0 else 8.376;h=10.053 if m==0 else 2.681
   n=unit(np.column_stack([x-np.sign(x)*center,y-h,n[:,2]*.26]))
  if m in (109,110):
   q=p[f]
   rev=(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])*n[f[:,0]]).sum(1)<0
   f[rev]=f[rev,::-1]
  roles=np.full(len(p),role);weight=np.zeros(len(p))
  if m in (7,25,12):
   e=1.48-.50*X-z
   roles[:]=5;roles[(e>0)&(X<15.7)]=3;roles[(e>0)&(X>=15.7)]=4
   weight=np.clip(e,0,1.45)
  if m==8:
   e=-z-(19.5+.45*X)
   roles[e>0]=6;weight=np.clip(e,0,1.45)
  if m in (10,110):
   e=-z-(24.9+.14*(y-10))
   roles[e>0]=7;weight=np.clip(e,0,1.32)
  xyz.append(np.column_stack([p,n,roles,weight]))
  faces.append(f+total);cols.append(np.full(len(f),c));total+=len(p);stats[m]+=len(f)
 P=np.vstack(xyz);F=np.vstack(faces);C,I=np.unique(np.concatenate(cols),return_inverse=True)
 print('coarse' if low else 'detail',P.shape,F.shape,np.ptp(P[:,:3],axis=0),dict(stats))
 assert max(len(P),len(F))<65536 and len(C)<256
 # The game camera looks down +Z. Swap handedness, including normals.
 P[:,0]*=-1;P[:,3]*=-1;F=F[:,::-1]
 scale=1100
 assert np.max(abs(P[:,:3]))*scale<32767
 return b''.join([struct.pack('<4s4H',b'AIR1',len(P),len(F),len(C),scale),C.astype('<u4').tobytes(),np.rint(P[:,:3]*scale).astype('<i2').tobytes(),F.astype('<u2').tobytes(),np.rint(P[:,3:6]*127).astype('i1').tobytes(),P[:,6].astype('u1').tobytes(),np.rint(np.clip(P[:,7]*255*9/L,0,255)).astype('u1').tobytes(),I.astype('u1').tobytes()])
if __name__=='__main__':
 for low,arg in enumerate(sys.argv[2:4]):Path(arg).write_bytes(convert(bool(low)))

import numpy as np,json,hashlib
from pathlib import Path
import sys,struct,meshoptimizer as mesh
p=Path(sys.argv[1])
assert hashlib.sha256(p.read_bytes()).hexdigest()=="e085719324b6eee71add10df0dc7dea4a830b06fb2b2c018f2f996cc1dbeab9c"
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
 else:assert len(set(node)&set(['translation','rotation','scale']))==0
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

# Preserve the original United fuselage lettering, winglets and tail globe.
# SketchUp exports two sides of the same skin under different materials.
# Keep the painted surface and remove its coincident reverse winding.
from collections import defaultdict
L=42.11; S=35.9; mid[1]=mn[1]
paint={2:0xb4bcc6,3:0xd6dadd,4:0xf0f3f6,7:0x838993,8:0x161c26,9:0xe8e7e3,11:0x181b22,14:0xbdc0c5,15:0xe7ebee,16:0xa1aabb,17:0xf1f5fa,18:0x818999,19:0x102236,20:0x8893a6,22:0x112035,23:0x151923,24:0x788492,27:0xadb6c2,29:0x374252,31:0x092669,32:0xe8b653,33:0x991c32,41:0xc3cad3,43:0x5a6774,49:0x3d5465,50:0x293744,55:0x2d9960,59:0x2b3037,65:0x545865,67:0x191d29,69:0x2e3239}
def color(i):
 c=js['materials'][i]['pbrMetallicRoughness'].get('baseColorFactor',[.72,.74,.76])
 return paint.get(i,sum(round(255*x)<<(16-8*j) for j,x in enumerate(c[:3])))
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
def convert(low):
 groups=defaultdict(list)
 for idx,g,m,v,f in parts:
  if low and (np.ptp(v,axis=0).max()<52 or g==95 or m in (35,36,37,38,39,48,49,50,54,55,57)):continue
  if g==133 and m==4 and len(f)>1000:continue
  if g==1230 and m==41:continue
  if g in (2037,2519) and m in (54,55,57) and len(f)>200:continue
  v=(v-mid)*[-S/dims[0],L/dims[2],L/dims[2]]
  if g==1061:v[:,1]=(v[:,1]-.288)*1.155
  if g==133 and m in (31,33,19,22,23,24,32):
   radial=unit(v[:,0:2]-[0,3.59])
   v[:,:2]+=(.018 if m in (31,33) else .009)*radial
  if g==1230 and m in (31,32):v[:,0]+=np.sign(v[:,0])*(.022 if m==32 else .009)
  if g in [2037,2519] and m in [31,32]:v[:,0]+=np.sign(v[:,0])*(.011 if m==32 else .005)
  groups[g,m].append((v,f[:,::-1]))
 total=0;xyz=[];faces=[];cols=[];stats=defaultdict(int)
 for (g,m),bits in groups.items():
  vi=[];fi=[];start=0
  for v,f in bits:vi.append(v);fi.append(f+start);start+=len(v)
  p,ids=np.unique(np.vstack(vi).round(5).astype('f4'),axis=0,return_inverse=True)
  f=ids.ravel()[np.vstack(fi)]
  f=f[np.unique(np.sort(f,axis=1),axis=0,return_index=True)[1]]
  if g==133:
   target=.51
   if m in (31,32,33):target=1
   if m in (35,36,37,38,39):target=.12
  elif g in (6,95,1061):target=.16 if m!=11 else .14
  elif g==1230:target=.85
  elif g in (2037,2519):target=.26 if m not in (31,32) else .51
  else:target=.38
  if low:target=.025 if g==133 else .013 if g in (6,95,1061) else .021
  if low and g==133 and m==31:target=.65
  p,f=simplify(p,f,max(10,int(len(f)*target)),low)
  if not len(f):continue
  q=p[f]
  fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])
  n=np.zeros_like(p)
  for i in range(3):np.add.at(n,f[:,i],unit(fn))
  n=unit(n)
  x,y,z=p.T; X=np.abs(x)
  if g==133:
   outward=np.column_stack((x,y-3.56,np.sign(z)*np.maximum(0,np.abs(z)-16)*.26))
   n[np.einsum('ij,ij->i',n,outward)<0]*=-1
   if m in [31,32,19,22,33,17,4,15,18,8,20,24,27]:
    # Derive one continuous skin normal across SketchUp's split seams.
    outward[:,1]=y-3.54-np.maximum(0,-z-12.7)*.122+np.maximum(0,z-16.6)*.146
    outward[:,2]=np.maximum(0,z-16.6)*.278-np.maximum(0,-z-12.7)*.088
    n=unit(outward)
  if g in (2037,2519):
   pod=(np.abs(X-5.02)<1.31)&(y<2.72)&(z>1.45)
   n[pod]=unit(np.column_stack((x-np.sign(x)*5.02,y-1.54,np.maximum(0,z-5.4)*3-np.maximum(0,2.25-z)))[pod])
   wing=(~pod)&(y>1.71)&(X<16.0)
   n[wing]=unit(np.column_stack((-.114*np.sign(x),np.ones_like(x),np.clip(n[:,2]*.135,-.15,.15)))[wing])
  if g in (1035,1048):n[:]=unit(np.column_stack((-.15*np.sign(x),np.ones_like(x),.03*np.ones_like(x))))
  if g==1230 and m in (31,32,41,17):n[:]=unit(np.column_stack((np.sign(x),y*0+.05,z*0+.05)))
  if g==1230:n[n[:,0]*x<0]*=-1
  role=np.zeros(len(p));weight=np.zeros(len(p))
  if g in (6,1061,95):role[:]=1
  if g in (1035,1048):
   e=-z-(L*.401+X*.47)
   role[e>0]=6;weight=np.maximum(e,0)
  if g==1230:
   e=-z-(L*.417+np.maximum(0,y-6.7)*.37)
   role[e>0]=7;weight=np.maximum(e,0)
  if g in (2037,2519):
   # Keep intake and pylons rigid, deform only trailing-edge vertices.
   panel=(X>1.92)&(y>2.25)&~((X<6.65)&(z>1.6))
   hinge=1.31-.35*X
   trailing=(hinge-z>0)&panel
   role[panel]=5
   role[trailing&(X<11.8)]=3;role[trailing&(X>=11.8)]=4
   weight[trailing]=np.minimum(1.18,(hinge-z)[trailing])
  xyz.append(np.column_stack((p,n,role,weight)))
  faces.append(f+total);cols.append(np.full(len(f),color(m)))
  total+=len(p);stats[g]+=len(f)
 P=np.vstack(xyz);F=np.vstack(faces);C,I=np.unique(np.concatenate(cols),return_inverse=True)
 print('coarse' if low else 'detail',P.shape,F.shape,np.ptp(P[:,:3],axis=0),dict(stats))
 assert max(len(P),len(F))<65536
 scale=1450
 return b''.join([struct.pack('<4s4H',b'AIR1',len(P),len(F),len(C),scale),C.astype('<u4').tobytes(),np.rint(P[:,:3]*scale).astype('<i2').tobytes(),F.astype('<u2').tobytes(),np.rint(P[:,3:6]*127).astype('i1').tobytes(),P[:,6].astype('u1').tobytes(),np.rint(np.clip(P[:,7]*255*9/L,0,255)).astype('u1').tobytes(),I.astype('u1').tobytes()])
if __name__=='__main__':
 high,far=convert(False),convert(True)
 if len(sys.argv)==4:
  Path(sys.argv[2]).write_bytes(high)
  Path(sys.argv[3]).write_bytes(far)
  sys.exit(0)
 dest=Path('dist/aircraft/flight-7.bin')
 dest.write_bytes(high)
 lod=Path('src/air-lod.pack')
 data=lod.read_bytes();pos=0
 for _ in range(7):pos+=4+struct.unpack_from('<I',data,pos)[0]
 end=pos+4+struct.unpack_from('<I',data,pos)[0]
 lod.write_bytes(data[:pos]+struct.pack('<I',len(far))+far+data[end:])


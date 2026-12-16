"""Compile the user-provided KOElkast1007 model for SunDrive's cabin renderer.
Use an authorized copy of the specific Sketchfab asset. No source archive is shipped.
python3 tools/x7-cabin.py path/to/bmw_x7_m60i.zip dist/coach/x7.sdc
"""
from pathlib import Path
import numpy as np
from collections import defaultdict
import sys,struct,json,zipfile,gzip,re
archive=zipfile.ZipFile(sys.argv[1])
assert b'5664218111d345c6b79c64ae48c6dd8b' in archive.read('license.txt')
asset=json.loads(archive.read('scene.gltf'))
raw=archive.read('scene.bin')
def read(i):
 a=asset['accessors'][i];v=asset['bufferViews'][a['bufferView']]
 n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 dtype={5125:'<u4',5126:'<f4'}[a['componentType']]
 return np.ndarray((a['count'],n),dtype,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*4),4))
def matrix(node):
 if 'matrix' in node:return np.array(node['matrix']).reshape(4,4).T
 x,y,z,w=node.get('rotation',[0,0,0,1])
 R=np.array([[1-2*y*y-2*z*z,2*x*y-2*w*z,2*x*z+2*w*y],
  [2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])
 m=np.eye(4);m[:3,:3]=R@np.diag(node.get('scale',[1]*3));m[:3,3]=node.get('translation',[0]*3)
 return m
parts=[];helm=None
def visit(idx,M):
 global helm
 n=asset['nodes'][idx]
 M=M@matrix(n)
 if n['name']=='inmx7m60i_steeringwheel':helm=M.copy()
 if 'mesh' in n:
  for primitive in asset['meshes'][n['mesh']]['primitives']:
   a=primitive['attributes'];mat=primitive['material'];f=read(primitive['indices']).reshape(-1,3).copy()
   p=read(a['POSITION'])@M[:3,:3].T+M[:3,3]
   normals=read(a['NORMAL'])@np.linalg.inv(M[:3,:3])
   normals/=np.maximum(1e-9,np.linalg.norm(normals,axis=1,keepdims=True))
   if np.linalg.det(M[:3,:3])<0:f=f[:,::-1]
   uv=read(a['TEXCOORD_0']) if 'baseColorTexture' in asset['materials'][mat]['pbrMetallicRoughness'] else None
   color=read(a['COLOR_0']) if 'COLOR_0' in a else None
   parts.append((n['name'],mat,p,normals,uv,color,f))
 for i in n.get('children',[]):visit(i,M)
for node in asset['scenes'][0]['nodes']:visit(node,np.diag([-1,1,-1,1]))
allp=np.vstack([p[2] for p in parts]);low=allp.min(0);high=allp.max(0)
scale=5.181/(high-low)[2];origin=(low+high)*.5;origin[1]=low[1]
tires=[p for name,mat,p,*_ in parts if 'tire_protector' in name]
assert len(tires)==4 and helm is not None
centers=np.array([(p.min(0)+p.max(0))*.5 for p in tires])
origin[2]=centers[:,2].mean()
centers=(centers-origin)*scale
centers=centers[np.argsort(centers[:,2]+centers[:,0]*.1)]
pivot=(helm[:3,3]-origin)*scale
axis=helm[:3,2]/np.linalg.norm(helm[:3,2]);axis*=np.sign(axis[2])
rims=[p for name,mat,p,*_ in parts if 'steeringwheel' in name and 'leather' in name]
rim=(rims[0].min(0)+rims[0].max(0))*.5
rim=(rim-origin)*scale
print('axles',centers,'steering pivot',pivot,'rim center',rim,'steering axis',axis)
assert np.linalg.norm(np.cross(axis,pivot-rim))<.008
groups=defaultdict(list)
for name,m,p,n,uv,c,f in parts:
 p=(p-origin)*scale
 part=0
 if name.startswith(('m_m_tire_f','inmx7m60i_wheel')):
  i=np.argmin(np.linalg.norm(centers-p.mean(0),axis=1))
  p-=centers[i];part=int(i)+1
 elif name.startswith('inmx7m60i_steeringwheel_'):
  p-=pivot;part=5
 groups[(part,m,0 if uv is None else 2,0 if c is None else c.shape[1])].append((p,n,uv,c,f))
blob=bytearray()
def put(data):
 off=len(blob);blob.extend(data);blob.extend(bytes(-len(blob)%4))
 return [off,len(data)]
images=[put(archive.read(i['uri'])) for i in asset['images']]
entries=[];counts=[0]*6
for key,bits in groups.items():
 part,m,uv,color=key
 faces=[];at=0
 for p,n,tx,c,f in bits:
  faces.append(f+at);at+=len(p)
 count=sum(map(len,faces))*3;counts[part]+=count//3
 for k in range(4):
  if bits[0][k] is not None:put(np.vstack([item[k] for item in bits]).astype('<f4').tobytes())
 put(np.vstack(faces).astype('<u4').tobytes())
 entries.append([part,m,uv,color,at,count])
print('triangles by part',counts,'draws',len(entries))
assert all(counts) and len(set(counts[1:5]))==1
info={'centers':centers.tolist(),'pivot':pivot.tolist(),'axis':axis.tolist(),'eye':(rim+[0,.323,.57]).tolist(),
 'textures':images,'materials':asset['materials'],'parts':entries,'mesh':sum((sz+3)//4*4 for off,sz in images)}
header=json.dumps(info,separators=(',',':')).encode()
header+=b' '*(-len(header)%4)
dest=Path(sys.argv[2]);dest.parent.mkdir(parents=True,exist_ok=True)
dest.write_bytes(gzip.compress(struct.pack('<4sI',b'SDC1',len(header))+header+blob,compresslevel=6,mtime=0))
print('runtime bytes',dest.stat().st_size)

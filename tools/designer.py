from pathlib import Path
import numpy as np
from collections import defaultdict,Counter
import sys,struct,json,zipfile,gzip,re,math,io
sources=dict(may=('2021_m',5.47),audi=('audi_',4.8),tesla=('tesla_',4.54),lucid=('lucid_',4.975),lin=('lincoln_',5.33),scania=('scania_',13.7),a350=('delta_',66.8),a318=('air_france',31.44),eagle=('f-15',19.43),rtr=('2019_f',4.79),jesko=('2021_k',4.845),urus=('2023_l',5.137),u9=('2024_b',4.966),p1=('ac_-',4.588),ghost=('rolls-',5.55),raptor=('ford_f',5.89),chiron=('free_b',4.544),cent=('lamborghini_',4.924),atr=('atr_',27.166),erj=('embraer',26.33),c172=('cessna',8.28),a380=('airbus',72.72))
key=sys.argv[1];keyfile,length=sources[key]
archive=zipfile.ZipFile(next(Path(sys.argv[2]).glob(keyfile+'*.zip')))
asset=json.loads(archive.read('scene.gltf'))
raw=archive.read('scene.bin')
def read(i):
 a=asset['accessors'][i];v=asset['bufferViews'][a['bufferView']]
 n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 dtype={5125:'<u4',5126:'<f4',5123:'<u2',5121:'u1'}[a['componentType']]
 return np.ndarray((a['count'],n),dtype,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*np.dtype(dtype).itemsize),np.dtype(dtype).itemsize))
def matrix(node):
 if 'matrix' in node:return np.array(node['matrix']).reshape(4,4).T
 x,y,z,w=node.get('rotation',[0,0,0,1])
 R=np.array([[1-2*y*y-2*z*z,2*x*y-2*w*z,2*x*z+2*w*y],
  [2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])
 m=np.eye(4);m[:3,:3]=R@np.diag(node.get('scale',[1]*3));m[:3,3]=node.get('translation',[0]*3)
 return m
parts=[];helm=None
def visit(idx,M,path=''):
 global helm
 n=asset['nodes'][idx]
 M=M@matrix(n)
 path=path+'/'+n.get('name','')
 if 'mesh' in n:
  for primitive in asset['meshes'][n['mesh']]['primitives']:
   a=primitive['attributes'];mat=primitive['material'];f=read(primitive['indices']).reshape(-1,3).copy()
   p=read(a['POSITION'])@M[:3,:3].T+M[:3,3]
   normals=read(a['NORMAL'])@np.linalg.inv(M[:3,:3])
   normals/=np.maximum(1e-9,np.linalg.norm(normals,axis=1,keepdims=True))
   if np.linalg.det(M[:3,:3])<0:f=f[:,::-1]
   uv=read(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None
   color=read(a['COLOR_0']) if 'COLOR_0' in a else None
   parts.append((path,mat,p,normals,uv,color,f))
 for i in n.get('children',[]):visit(i,M,path)
for node in asset['scenes'][0]['nodes']:visit(node,np.eye(4))

allp=np.vstack([p[2] for p in parts]);low=allp.min(0);high=allp.max(0)
mats=asset['materials']
def fmt(ar):return ','.join(str(round(float(j),3)) for j in ar)
def stats(parts):
 print(key,'DIMS',fmt(high-low),'MIN',fmt(low))
 for i,m in enumerate(mats):
  r=m.get('pbrMetallicRoughness',{})
  print(i,m.get('name',''),m.get('alphaMode',''),fmt(r.get('baseColorFactor',[1,1,1,1])),r.get('baseColorTexture',{}).get('index','-'),sum(len(f) for _,mat,*_,f in parts if mat==i))
 print('----------')
 for j,(name,m,p,n,u,c,f) in enumerate(parts):
  print(j,m,len(f),fmt((p.min(0)+p.max(0))*.5),fmt(np.ptp(p,axis=0)),name[-98:])
if len(sys.argv)<4:stats(parts);sys.exit(0)
from PIL import Image
import os
from urllib.parse import unquote
planes={'atr','erj','a350','a318','a380','c172','eagle'}
if key in planes:
 from airline import aircraft
 aircraft(key,archive,asset,parts,length,Path(sys.argv[3]));sys.exit()
scale=length/(high-low).max()
# Right handed, front points along -Z. The source units vary from cm to m.
R=np.eye(3) if key in ('raptor','lin') else (np.array([[0,0,1],[0,1,0],[-1,0,0]]) if key in ('audi','chiron') else np.diag([-1,1,-1]))
origin=(low+high)*.5
origin[1]=low[1]
def normalize(p):return (p-origin)@R.T*scale
allp=normalize(allp)
bottom=allp[allp[:,1]<.08]
# Groups split by axles and track. Use the tread at the bottom first, then
# refine the centre from points near the hub axis on both sidewalls.
centers=[]
for j in range(3 if key=='scania' else 2):
 for side in [-1,1]:
  mask=(allp[:,0]*side>.42)
  z=allp[:,2]
  mask &= (z<0) if j==0 else (z>0)&(z<3 if key=='scania' else z>0) if j==1 else z>=3
  a=allp[mask]
  b=a[a[:,1]<a[:,1].min()+.065]
  mi,ma=b.min(0),b.max(0);x,y,z=(mi+ma)*.5
  # A tyre touches the ground at y=0. Robustly fit the arc about the axle.
  p=a[(abs(a[:,0]-x)<.215)&(abs(a[:,2]-z)<.53)&(a[:,1]<.7)]
  if len(p)<1:raise RuntimeError(key)
  radius=.35
  from scipy.optimize import least_squares
  for i in range(3):
   t=p[p[:,1] < (mi[1]+radius*(.95 if i==0 else .92))]
   bins=np.arange(-.56,.566,.005)
   ymin=np.full(len(bins)+1,100.)
   np.minimum.at(ymin,np.searchsorted(bins,t[:,2]-z),t[:,1])
   yy=ymin[:-1][ymin[:-1]<1]
   zz=bins[ymin[:-1]<1]+z-.0025
   def fit(q):return np.hypot(zz-q[0],yy-(mi[1]+q[1]))-q[1]
   z,radius=least_squares(fit,[z,radius],bounds=([z-.085,.22],[z+.085,.55]),loss='cauchy',f_scale=.006).x
  centers.append([x,radius+mi[1],z])
centers=np.array(centers)
centers=centers.round(5)
print(key,'wheels',*['('+fmt(q)+')' for q in centers])
if sys.argv[3]=='check':
 for i,(nm,m,p,*_,f) in enumerate(parts):
  q=normalize(p); ex=np.ptp(q,axis=0);v=(q.min(0)+q.max(0))*.5
  if ((-.82<v[0]<-.235 and .5<v[1]<2.4 and -1.32<v[2]<.12 and .23<ex[0]<.47 and .09<ex[1]<.48 and ex[2]<.32) or (ex[0]>.12 and v[1]>.5 and re.search('steer|volant',nm,re.I))
   or (v[1]<.53 and .5<ex[1]<1.2 and ex[0]<.6 and ex[2]<1.2 and ex[2]>.55 and v[0]<0)):
   print(i,m,len(f),fmt(v),fmt(ex),nm[-43:])
 sys.exit()
# Calibrate around the rim rather than the contact patch. Some tyres are
# posed with toe/camber or a flat contact patch in the original scan.
hubs=dict(audi=[(.865,.327,-1.34),(.875,.327,1.29)],cent=[(.925,.358,-1.21),(.84,.374,1.448)],
 chiron=[(.816,.37,-1.32),(.817,.371,1.414)],raptor=[(.87,.46,-1.98),(.872,.46,1.624)],
 scania=[(.966,.482,-4.23),(.853,.482,2.218),(.853,.482,3.598)])
if key in hubs:
 for i,(x,y,z) in enumerate(hubs[key]):centers[2*i:2*i+2]=[[-x,y,z],[x,y,z]]
if key in ['raptor','lin','tesla','p1','ghost','rtr','urus','jesko','u9','may','lucid','audi','cent','scania']:
 # Average left/right without changing offset from the body.
 for i in range(0,len(centers),2):
  centers[i:i+2,1:]=centers[i:i+2,1:].mean(0)
for k,H in dict(rtr=[.34,.346],urus=[.392,.397],jesko=[.368,.39],u9=[.363,.381],lin=[.397,.397],ghost=[.406,.406],tesla=[.319,.346],lucid=[.345,.345],p1=[.325,.35]).items():
 if key==k:centers[:,1]=np.repeat(H,2)
# Isolated steering assemblies and dashboard camera calibration in metres.
seats={
 'cent':(-.352,.741,-.138,.21),'chiron':(-.393,.737,-.60,.12),'p1':(-.318,.712,-.43,.20),
 'ghost':(.412,.976,-.593,.31),'lin':(-.436,1.246,-.69,.37),'lucid':(-.38,.889,-.535,.28),
 'raptor':(-.443,1.36,-.885,.38),'scania':(-.588,1.614,-6.068,1.06),
 'tesla':(-.35,.671,-.451,.245),'audi':(-.37,.735,-.524,.27),'may':(-.385,.91,-.625,.30),
 'urus':(-.403,.986,-.524,.275),'rtr':(-.37,.866,-.445,.265),'u9':(-.37,.731,-.44,.22),'jesko':(-.34,.69,-.253,.21)
}
seats.update(jesko=(-.34,.741,-.492,.267),may=(-.386,.956,-.602,.37),urus=(-.404,1.076,-.416,.399),u9=(-.358,.846,-.285,.341),rtr=(-.397,.882,-.232,.376))
*xyz,theta=seats[key]
pivot=np.array(xyz);axis=np.array([0,math.sin(theta),math.cos(theta)])
eye=pivot+[0,.285 if length<5 else .32,.505 if length<5 else .545]
if key=='scania':eye=pivot+[0,.509,.62]
if key=='tesla':eye=np.array([-.35,.923,.105])
if key=='audi':eye=np.array([-.377,1.001,.135])
if key in ['rtr','urus','u9','jesko','may']:
 eye=np.array([pivot[0],min(allp[:,1].max()-.165,pivot[1]+.287),pivot[2]+.54])
# Locate the shaft from the concentric rings around the centre emblem.
# On these asymmetric wheels the centre of the rim bounds is off-axis.
shaft=dict(u9=(-.00025,-.0028),jesko=(.0072,-.0353),rtr=(.0319,-.0231),
           may=(-.0035,-.0158),urus=(.009,-.024))
if key in shaft:
 dx,dy=shaft[key]
 pivot+=np.array([dx,dy*math.cos(theta),-dy*math.sin(theta)])
 eye[0]=pivot[0]
if key=='u9':eye=np.array([pivot[0],1.056,.103])
paint=dict(rtr=[17],jesko=[22],urus=[21],u9=[3],p1=[23],ghost=[17],raptor=[19],chiron=[4],cent=[18],may=[12],audi=[1],tesla=[6],lucid=[23,24],lin=[20],scania=[4,47])[key]
winds=dict(cent=[31],audi=[4],chiron=[12],tesla=[8],lin=[38,42],ghost=[21,52],lucid=[26],scania=[16,57,62,79],p1=[9,10],raptor=[2],urus=[18],u9=[6],rtr=[15],jesko=[16],may=[10,11])[key]
for i,m in enumerate(mats):
 r=m.setdefault('pbrMetallicRoughness',{})
 if i in paint:
  r.update(roughnessFactor=.213,metallicFactor=.49)
 if i in winds:
  r.update(baseColorFactor=[.055,.096,.145,.155],metallicFactor=.28,roughnessFactor=.125)
  r.pop('baseColorTexture',None)
  m.update(alphaMode='BLEND',doubleSided=False)
 # Keep the Maybach interior in the opaque pass. Otherwise Three sorts
 # the dashboard over the steering wheel because they share one atlas.
 if key=='may' and i==21:
  m.update(alphaMode='OPAQUE')
  r.update(metallicFactor=.2,roughnessFactor=.57,baseColorFactor=[.69,.63,.58,1])
 if key=='lucid' and i==83:
  r.update(baseColorFactor=[.006,.007,.009,1])
 if key=='raptor' and i in (15,16):
  r.update(baseColorFactor=[.015,.016,.018,1],roughnessFactor=.71,metallicFactor=.12)
  r.pop('baseColorTexture',None)
 if key=='ghost' and i==64:r.update(baseColorFactor=[.012,.013,.015,1],metallicFactor=0,roughnessFactor=.79)
 if key=='ghost' and i in [29,30,61,62]:
  r.update(baseColorFactor={29:[.26,.133,.068,1],30:[.51,.354,.236,1],61:[.043,.028,.019,1],62:[.084,.048,.031,1]}[i],metallicFactor=.07,roughnessFactor=.54)
 if key=='lin' and i in [24,25,26,28,29,36,44,45,47,51]:r.update(baseColorFactor=[.037,.032,.028,1] if i==25 else [.021,.024,.031,1],metallicFactor=.085,roughnessFactor=.56)
 if key=='lin' and i in [31,34,39,53]:r.update(baseColorFactor=[.48,.006,.009,1])
 if key=='lin' and i in [30,35]:r.update(baseColorFactor=[.39,.41,.44,1],metallicFactor=.89,roughnessFactor=.265)
 if key=='scania' and i in [41,59]:r.update(baseColorFactor=[.01,.017,.026,.08]);m.update(alphaMode='BLEND')
 if key=='lin' and i==20:r['baseColorFactor']=[.4,.44,.48,1]
 if key=='lucid' and i in paint:r['baseColorFactor']=[.009,.035,.092,1]
 if key=='tesla' and i==6:r['baseColorFactor']=[.65,.014,.023,1]
 if key=='tesla' and i==9:r['baseColorFactor']=[.014,.017,.025,1]
 if key=='tesla' and i==10:r['baseColorFactor']=[.42,.39,.33,1]
 if key=='u9' and i==11:
  r.update(metallicFactor=.047,roughnessFactor=.72,baseColorFactor=[.41,.43,.45,1])
 if key=='p1' and i==23:r['baseColorFactor']=[.99,.245,.012,1]
 if key=='raptor' and i==19:r['baseColorFactor']=[.032,.104,.22,1]
 if key=='audi' and i==2:r['roughnessFactor']=.22
 if key=='ghost' and i==17:r['baseColorFactor']=[.079,.09,.124,1]
groups=defaultdict(list)
wheelMat={'rtr':[18,19],'jesko':[20,21],'urus':[19,20],'u9':[0,1,2,16],'ghost':[0,14,64],'raptor':[15,16,17,18],'scania':[15,84],'may':[6,7,8,24,25,26],'lucid':[16,17,18],'tesla':[0,4,5],'audi':[12]}
steerRx=re.compile('steeringwheel_(?!bottom)|steering-wheel|_steer/|movsteer_|geo_steer|steeringwheelspindle|steeringwheel_lp',re.I)
integrated=dict(u9=(20,21),rtr=(0,2,10),jesko=(4,6,14),may=(34,),urus=(0,2,10,14))
for idx,(name,m,pos,n,uv,c,faces) in enumerate(parts):
 if key=='tesla' and idx==16:continue
 if key=='scania' and idx==59:continue
 p=normalize(pos)
 n=n@R.T
 if key=='raptor' and idx in (16,18):
  # Wheels on this model are already turned. Square the tyre to the front axle.
  x0=(p.max(0)+p.min(0))*.5
  vals,vecs=np.linalg.eigh(np.cov(p.T))
  a=vecs[:,0]*np.sign(vecs[0,0])
  t=math.atan2(a[2],a[0]);C=math.cos(t);S=math.sin(t)
  straighten=np.array([[C,0,-S],[0,1,0],[S,0,C]])
  p=(p-x0)@straighten+x0;n=n@straighten
  centers[0 if x0[0]<0 else 1]=x0
 keepUV='baseColorTexture' in mats[m]['pbrMetallicRoughness'] or 'emissiveTexture' in mats[m]
 if not keepUV:uv=None
 if c is not None:
  c=c.astype(float)
  if c.max()>1:c/=255.
  if m in paint:c=None
 def add(part,f):
  if not len(f):return
  # Referenced vertices only, including for meshes containing several wheels.
  take,ind=np.unique(f.ravel(),return_inverse=True)
  local=p[take]
  if part:local-=pivot if part==1+len(centers) else centers[part-1]
  groups[part,m,2 if uv is not None else 0,0 if c is None else c.shape[1]].append((local,n[take],None if uv is None else uv[take],None if c is None else c[take],ind.reshape(-1,3)))
 if steerRx.search(name) or (key=='lin' and 68<=idx<=73):
  add(len(centers)+1,faces);continue
 # The rim, switches and instrument panel can share one primitive. Join
 # positions across UV seams before classifying complete connected parts.
 # Cutting a wheel at a radius leaves pieces of it suspended in mid-air.
 if idx in integrated.get(key,()):
  from scipy.sparse import coo_matrix
  from scipy.sparse.csgraph import connected_components
  coords,ix=np.unique(p.round(5),axis=0,return_inverse=True)
  a,b,d=ix.ravel()[faces].T
  links=coo_matrix((np.ones(len(a)*2),(np.r_[a,b],np.r_[b,d])),shape=(len(coords),len(coords)))
  nc,labels=connected_components(links,directed=False)
  component=labels[a]
  # Keep indicator stalks, clocks and the mounting column on the dash.
  if key=='u9':
   moving=np.isin(component,[12,16,19,20,21,23,25,27,28,29] if idx==21 else [41,44])
   assert moving.sum()==(2462 if idx==21 else 16), 'The U9 wheel topology changed'
  else:
   limits=np.full((nc,2,3),np.inf)
   np.minimum.at(limits[:,0],labels,coords)
   np.minimum.at(limits[:,1],labels,-coords)
   center=(limits[:,0]-limits[:,1])*.5-pivot
   depth=center@axis
   radial=np.linalg.norm(center-depth[:,None]*axis,axis=1)
   moving=((depth>-.066)&(depth<.046)&(radial<.209))[component]
  if np.any(moving):add(5,faces[moving]);faces=faces[~moving]
  if not len(faces):continue
 mid=(p.min(0)+p.max(0))*.5
 near=np.argmin(np.linalg.norm(centers-mid,axis=1))
 wh=centers[near]
 iswheel=m in wheelMat.get(key,[]) or (key=='cent' and idx<16) or (key=='lin' and idx<20) or (key=='chiron' and idx<16) or (key=='p1' and '/WHEEL_' in name)
 if mid[1]-.5*np.ptp(p,axis=0)[1]>centers[:,1].max()*2.1:
  add(0,faces);continue
 if np.ptp(p,axis=0)[0]<.53 and abs(mid[0]-wh[0])<.24 and abs(mid[2]-wh[2])<.41:
  q=p-wh
  if iswheel or (np.max(np.hypot(q[:,1],q[:,2]))<wh[1]+.036 and np.max(np.abs(q[:,0]))<.294):
   add(near+1,faces);continue
 if (key=='cent' and idx<16) or (key=='scania' and m in [15,84]):
  q=p[faces].mean(1);i=(np.abs(q[:,None,2]-centers[None,:,2])+(q[:,None,0]*centers[None,:,0]<0)*4).argmin(1)
  for j in np.unique(i):add(int(j)+1,faces[i==j])
 elif iswheel or key=='audi':
  v=p[faces].mean(1);label=np.zeros(len(faces),int)
  for i,wh in enumerate(centers):
   q=v-wh
   mask=(np.abs(q[:,0])<(.4 if key=='scania' else .287))&(np.hypot(q[:,1],q[:,2])<=wh[1]+(.1 if iswheel else -.015))
   if key=='audi' and not iswheel:mask&=(m!=1)&(np.abs(q[:,0])<.19)
   label[mask]=i+1
  for j in np.unique(label):add(int(j),faces[label==j])
 else:add(0,faces)
blob=bytearray()
def put(data):
 off=len(blob);blob.extend(data);blob.extend(bytes(-len(blob)%4))
 return [off,len(data)]
textures=[];reindex={}
def package_texture(slot):
 source=asset['textures'][slot['index']]['source']
 if source not in reindex:
  img=Image.open(io.BytesIO(archive.read(unquote(asset['images'][source]['uri']))))
  limit=1024 if len(asset['images'])<45 else 768
  img.thumbnail((limit,limit),Image.Resampling.LANCZOS)
  out=io.BytesIO();img.save(out,'WEBP',quality=89,method=3)
  reindex[source]=len(textures)
  textures.append(put(out.getvalue()))
 return reindex[source]
for m in mats:
 r=m['pbrMetallicRoughness']
 if 'baseColorTexture' in r:r['baseColorTexture']['index']=package_texture(r['baseColorTexture'])
 # Emission is gated by texture on the factory displays. Never apply a
 # full-strength white multiplier to an unmapped control panel.
 glow=m.get('emissiveTexture')
 if glow is not None and not glow.get('texCoord',0):
  m['glowMap']=package_texture(glow)

entries=[];counts=[0]*(2+len(centers))
mesh=len(blob)
unit=4000 if key=='scania' else 10000
for (part,m,uv,color),bits in groups.items():
 faces=[];at=0
 for p,n,tx,c,f in bits:
  faces.append(f+at);at+=len(p)
 count=sum(map(len,faces))*3;counts[part]+=count//3
 for k in range(4):
  if bits[0][k] is None:continue
  arr=np.vstack([item[k] for item in bits])
  if k==0:
   assert np.max(np.abs(arr))<32767/unit
   arr=np.rint(arr*unit).astype('<i2')
  if k==1:arr=np.rint(arr*127).astype('i1')
  if k==2:arr=arr.round(5).astype('<f4')
  if k==3:arr=np.rint(arr*255).clip(0,255).astype('u1')
  put(arr.tobytes())
 put(np.vstack(faces).astype('<u2' if at<65536 else '<u4').tobytes())
 entries.append([part,m,uv,color,at,count])
print('part faces',counts,'draws',len(entries))
assert all(counts[:-1])
info=dict(key=key,unit=unit,centers=centers.tolist(),pivot=pivot.tolist(),axis=axis.tolist(),eye=eye.tolist(),textures=textures,materials=mats,parts=entries,mesh=mesh,paint=paint,height=allp[:,1].max(),length=length)
header=json.dumps(info,default=int,separators=(',',':')).encode();header+=b' '*(-len(header)%4)
dest=Path(sys.argv[3]);dest.mkdir(parents=True,exist_ok=True)
data=gzip.compress(struct.pack('<4sI',b'SDC2',len(header))+header+blob,compresslevel=6,mtime=0)
if key=='audi':
 from nuvolari import rebind
 data=rebind(data)
print('runtime bytes',len(data))
for old in dest.glob(key+'*.sdc'):old.unlink()
for i,a in enumerate(range(0,len(data),7400000)):
 (dest/(key+(str(i) if i else '')+'.sdc')).write_bytes(data[a:a+7400000])

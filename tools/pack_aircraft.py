"""Build Sundrive's aircraft and terminal meshes from the credited GLBs.
From the repository root: python3 tools/pack_aircraft.py <GLB-cache-directory>
Needs numpy, Pillow, shapely >= 2.1 and meshoptimizer 0.2.30a0. Original assets can be retrieved using
tools/air-sources.json. Retain the included credits on redistribution.
"""
from pathlib import Path
import json, numpy as np, meshoptimizer as mesh, sys, struct, re, hashlib
from collections import Counter

src=Path(sys.argv[1])
dst=Path('dist/aircraft');dst.mkdir(exist_ok=True)
source=json.loads(Path('tools/air-sources.json').read_text())
# Original order, and measured axis conversions to east, up, forward.
order=[0,1,2,3,4,5,6,15,8,16,18,13,17,14,10,11,12]
length=[8.5,8,14.5,15.2,16.3,33.5,37.6,39.5,73.8,66.8,75,72.7,62.8,37.57]
span=[11,11.7,16.4,17.7,15.4,31.4,35.8,35.9,65,64.7,68,79.75,60.1,35.8]
# Paint swatches indexed by glTF material. c = livery, d = darker livery.
variants=[0x008b86,0xc14231,0xf0ac1f,0x146490,0xcd883c,0x132334,0x1973a8,0x0b8c86,0x153858,0x147770,0x9e2342,0x203959,0x065c91,0xaf413e]
swatches={
0:'1a364a faf9ed c2cbd3 7a848b 191c21 c 212635',
2:'818b97 141621 c f3f1e8 152f46 d ded1a6 dce5f3 efefef 92a2b4 141921 262d30 895b4c ee3727 2cda86 191d21',
3:'798794 f3f4ed 142c40 1c1e29 98a7b5 232327 c d ee3727 2cda86',
4:'f7f5ef 1d2126 3a3b40 ad704b c1c6cf 272f3b a0a9af 193041 1d3347',
6:'949ca2 f0f3f2 142c40 262a30 b0bbc3 191b20 c e9edec d ee3727 2cda86',
8:'1b3348 555967 121626 bccac7 96aabe eaeef0 36404c 657381 8895a3 71655f 1b2230 bec6cb f9f7f1 c adb0b5 878e94 171b21 778087 2aca69 ff3c28 d8dada b0b9c2',
10:'d0d4da 393d42 838b8f 192030 555a5e 293c4d 1e2225 ede8dc',
11:'395775 8c9ca0 d8dcdd bfbebc 141519 7a8690 18191a 2c333e 161d29 424854 474442 737b85 c3bcaf 91979a 9e988c eceadf 234660 454650 554737 9aa8b1 e5e2dc afb6b8 9faab1',
12:'adb3b6 dcdedb 27475e 6e7a80 142030 414143 b7b0a9 bbc1c3 e49e27 176495 1e2f44',
18:'f3f4f4 122939 d c6ced5 949698 b2b6bc 43484e d9dcdf 84919a 5b6872'}
swatches[1]=swatches[0];swatches[5]=swatches[4]

def load(k):
 f=source[k];b=(src/f['file']).read_bytes()
 assert hashlib.sha256(b).hexdigest()==f['sha256'],f['file']
 off=int.from_bytes(b[12:16],'little')
 js=json.loads(b[20:20+off]);data=b[28+off:]
 def read(k):
  a=js['accessors'][k];v=js['bufferViews'][a['bufferView']]
  o=v.get('byteOffset',0)+a.get('byteOffset',0)
  d=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
  return np.ndarray(buffer=data,offset=o,dtype=d,shape=(a['count'],n),strides=(v.get('byteStride',d.itemsize*n),d.itemsize))
 for node in js['nodes']:
  if 'mesh' not in node:continue
  for p in js['meshes'][node['mesh']]['primitives']:
   v=read(p['attributes']['POSITION']).astype(float)
   if k==18:
    v=v@np.array([[.9436234,-.30538967,-.12771876],[.2856545,.94620466,-.15198138],[.16726163,.10692974,.98009676]]).T
    v[:,1]+=.052*v[:,2]
   elif k==17:v=v[:,[1,2,0]]*[1,-.123334,-1]
   elif k==15:v=v[:,[2,1,0]]*[-1,1,-1]
   elif k in [13,14,16]:v=v[:,[0,2,1]]*[1,-1,1]
   elif k not in [8,9,11,12]:v=v[:,[2,1,0]]*[-1,1,1]
   if k==10:v[:,2]*=-1
   yield node['name'].lower(),p['material'],v,read(p['indices']).reshape(-1,3)

def unit(x):
 return x/np.maximum(1.e-18,np.linalg.norm(x,axis=-1,keepdims=True))
def simplify(v,f,n,coarse=False):
 v,mask=np.unique(v.astype('f4').round(5),axis=0,return_inverse=True)
 f=np.ascontiguousarray(mask.ravel()[f],dtype='u4').ravel()
 if len(f)>n*3:
  dst=np.empty_like(f)
  count=mesh.simplify(dst,f,v,target_index_count=int(n)*3,target_error=.13)
  if coarse and count>n*5:
   count=mesh.simplify_sloppy(dst,f,v,target_index_count=int(n)*3,target_error=.35)
  if count>=6:f=dst[:count]
 ids,indices=np.unique(f,return_inverse=True)
 v=v[ids].astype(float)
 return v,indices.reshape(-1,3)
def refine_wing(v,f,L,S):
 # Some downloaded airliners use a single span-long face for the entire
 # trailing edge. Split its longest spanwise edges, sharing midpoints with
 # adjacent faces, so controls can move without pulling the engine nacelle.
 out=[];cache={};points=v.tolist()
 for face in f:
  queue=[list(map(int,face))]
  while queue:
   a,b,c=queue.pop()
   u,w,r=sorted([a,b,c],key=lambda i:points[i][0])
   if points[r][0]-points[u][0]<S*.038 or min(points[n][2] for n in [a,b,c])<-.292*L:
    out.append((a,b,c));continue
   key=u,r
   if key not in cache:
    cache[key]=len(points)
    points.append([(x+y)*.5 for x,y in zip(points[u],points[r])])
   p=cache[key]
   while a!=w:a,b,c=b,c,a
   queue.extend([(a,b,p),(a,p,c)])
 return np.asarray(points),np.asarray(out)
def normals(v,f):
 q=v[f];n=unit(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]));result=np.zeros_like(v)
 for j in range(3):np.add.at(result,f[:,j],n)
 return unit(result)
def dark(rgb):
 return ''.join('%02x'%int(int(rgb[i:i+2],16)*.58) for i in [0,2,4])

def convert(idx,low):
 k=order[idx];raw=list(load(k));pts=np.vstack([v for _,_,v,_ in raw]);ext=np.ptp(pts,axis=0)
 mid=(pts.min(0)+pts.max(0))*.5;mid[1]=pts.min(0)[1]
 airport=idx>=14
 amv=k in [13,14,15,16,17];added=amv or k==18
 cap=Counter();chunks=[]
 if not airport:
  L=length[idx];S=span[idx]
  c='%06x'%variants[idx];d=dark(c)
  sy=L/ext[2]
  extra={7:.95,9:.98,10:1.95,11:1.55,12:1.1,13:.88}.get(idx,0)
 else:L=1;S=1
 for name,m,v,f in raw:
  if not airport:
   v=(v-mid)*[S/ext[0],sy,L/ext[2]]+[0,extra,0]
  if 'cabin interior' in name:continue
  if low and not airport and re.search('seated|actuator|window|sensor|hinge|door seal|lens|socket|fan blade|drag stay|rim and bead|door handle|bulb|stator|console|instrument|coaming|electrical|bearing|open exhaust|torque link|motor drum|landing lamp|envelope|door edge|aerial|bracket|light|tie rod|door seam|fairing|rotor|spinner|nose fork|through axle|hub motor|white tail|seals|landing gear wheels|door gap|rim and|blade root|shaft|door|motor drum|pitot|lamp',name) and not ('vertical stab'in name or 'canopy'in name or 'windscreen'in name):continue
  if 'sculpted fuselage' in name or 'lofted fuselage' in name:target=340 if low else 2600
  elif 'fuselage'in name:target=270 if low else 1900
  elif 'wing'in name:target=88 if low else 510
  elif 'cab'in name or 'window'in name:target=210 if low else 1150
  elif airport:target=140 if low else 850
  elif added:target=1150 if low else (4150 if amv else (5100 if m==0 else 750))
  elif 'tail'in name or 'stabil'in name:target=70 if low else 320
  elif 'tyre'in name or 'gear'in name:target=55 if low else 230
  elif 'engine'in name or 'nacelle'in name:target=82 if low else 400
  elif 'blade' in name:target=6 if low else 20
  else:target=18 if low else 100
  if len(raw)>70:
   if 'passenger window'in name:target=14
   elif 'tyre' in name:target=22 if low else 120
   elif 'propeller finite twisted blade' in name:target=75
   elif not re.search('fuselage|nacelle|swept main|vertical|tapered wing|horizontal|canopy|tailplane',name):target=min(target,10 if low else 30)
  if k==18 and m==9:target=95 if low else 440
  v,f=simplify(v,f,target,low and added)
  if not len(f):continue
  if added and not low:v,f=refine_wing(v,f,L,S)
  cap[name]+=len(f)
  n=normals(v,f)
  mn=v.min(0);mx=v.max(0)
  rgb=swatches[k].split()[m] if not amv else 'efefea'
  if k in [0,1,4,5] and ('fin -' in name or 'rudder' in name or 'winglet' in name):rgb='c'
  if k in [4,5] and m==0 and 'engine' in name:rgb='d'
  if rgb=='c':rgb=c
  if rgb=='d':rgb=d
  col=np.full(len(f),int(rgb,16))
  # Semantic controls, by named part or by a fitted trailing-edge mask.
  x,y,z=v.T;X=np.abs(x)
  role=np.zeros(len(v),dtype=int);weight=np.zeros(len(v))
  if not airport:
   wing=np.zeros_like(x,dtype=bool);t=2*X/S
   if added:
    P=v[f].mean(1);a,b,r=np.abs(P[:,0])/S,(P[:,1]-extra)/L,P[:,2]/L
    fin=(a<.017)&(r<-.29)&(b>.134)
    col[fin]=int(c,16)
    col[(a>.46)&(r<0)]=int(c,16)
    if amv:
     col[(a>.055)&(b>.063)&(r<.11)]=0xc6cdd0
     col[fin]=int(c,16)
     col[(a>.485)&(r<0)]=int(c,16)
     col[(a>.069)&(b<.052)&(r>-.046)]=int(d,16)
     col[(a<.07)&(b<.053)]=0xb6bdc3
    # Keep hinge weights off the pods, flight deck and control horns.
    wing=(t>.124)&(z>-.288*L)&(z<.136*L)&(y>extra+.042*L)
    for pod in {7:[.282],9:[.313],10:[.371,.652],11:[.407,.657],12:[.329],13:[.305]}.get(idx,[]):
     wing&=~((np.abs(t-pod)<.079)&(z>L*(.089-.235*pod))&(y<.085*L))
    tail=(z<-.29*L)&(y>extra+.079*L)
    role[tail&(t>.025)]=6;role[tail&(t<=.025)]=7
   elif 'landing gear' in name or 'gear door' in name or re.search(r'main (diagonal|gear|wheel|oleo|seated|through|torque)|nose |gear well',name) and 'root fairing' not in name:
    role[:]=1
   elif 'propeller blades'in name or 'twisted blade'in name or 'rotating blade'in name or 'fan blade'in name or (k==8 and m==7):role[:]=2
   elif 'aileron'in name:role[:]=4;weight[:]=np.maximum(0,mx[2]-z)
   elif ' - flaps' in name:role[:]=3;weight[:]=np.maximum(0,mx[2]-z)
   elif 'elevator' in name or 'horizontal stabilizer' in name or 'tailplane' in name or k==8 and 'tail' in name and m==20:role[:]=6
   elif 'rudder'in name or 'vertical'in name or k==8 and 'tail' in name:role[:]=7
   elif 'wing'in name and 'fairing' not in name and 'strut' not in name:wing[:]=True
   if wing.any():
    role[wing]=5
    if idx not in [0,1,4,5]:
     # Estimate aileron and flap hinge from the sampled trailing edge.
     for j in np.unique((t[wing]*32).round()):
      selected=wing&((t*32).round()==j)
      zone=wing&(np.abs(t*32-j)<1.6)
      chord=np.ptp(z[zone]);back=z[zone].min()
      wt=np.maximum(0,back+.29*min(.135*L,chord)-z)
      active=selected&(wt>0)&(t>.15)&(t<.907)
      role[active]=3 if j<21 else 4
      weight[active]=wt[active]
   weight[role==6]=np.maximum(0,-z[role==6]-.43*L)
   weight[role==7]=np.maximum(0,-z[role==7]-.435*L)
   if (name.startswith('rudder') or name.startswith('elevator')):
    weight[:]=np.maximum(0,mx[2]-z)*.7
  chunks.append((v,n,role,weight,f,col))
 # Fit shaped cabin glass and thin livery bands against the simplified hull.
 if not airport:
  def append(points,rgb):
   a=np.asarray(points);m=len(a)//2
   ff=np.array([[2*i+j for j in q] for i in range(m-1) for q in [[0,1,2],[1,3,2]]])
   norm=normals(a,ff)
   if norm[:,0].mean()*a[:,0].mean()<0:norm*=-1
   chunks.append((a,norm,np.zeros(len(a)),np.zeros(len(a)),ff,np.full(len(ff),int(rgb,16))))
  # Hull centre, nominal radius and usable side area from each model in metres.
  midY=[1.3,1.18,1.47,3.1,1.52,2.23,4.15,.074,5.82,.08,.061,.078,.082,.09][idx]
  width=[.605,.6,.69,1.38,.8,1.3,1.95,.052,2.82,.046,.046,.0496,.047,.05][idx]
  midY=midY*(L if added else sy)+extra
  width=width*(S/ext[0] if not added else L)
  tris=np.concatenate([v[f] for v,n,role,w,f,col in chunks])
  tris=tris[(np.abs(tris[:,:,0]).min(1)<1.43*width)&(tris[:,:,2].max(1)>-.45*L)]
  def hull(sign):
   layer=tris[tris[:,:,0].mean(1)*sign>0]
   A=layer[:,0];B=layer[:,1]-A;C=layer[:,2]-A
   det=B[:,1]*C[:,2]-B[:,2]*C[:,1]
   inv=1/np.where(abs(det)<1.e-9,np.inf,det)
   z0=layer[:,:,2].min(1);z1=layer[:,:,2].max(1)
   y0=layer[:,:,1].min(1);y1=layer[:,:,1].max(1)
   def project(z,y):
    ids=np.where((z0<=z)&(z1>=z)&(y0<=y)&(y1>=y))[0]
    yy=y-A[ids,1];zz=z-A[ids,2]
    f=(yy*C[ids,2]-zz*C[ids,1])*inv[ids]
    g=(zz*B[ids,1]-yy*B[ids,2])*inv[ids]
    valid=(f>=0)&(g>=0)&(f+g<=1)&(inv[ids]!=0)
    xx=sign*(A[ids,0]+f*B[ids,0]+g*C[ids,0])[valid]
    xx=xx[(xx>width*.06)&(xx<width*1.14)]
    if not len(xx):return None
    return [sign*(max(xx)+.008+L*.00013),y,z]
   return project
  for s in [-1,1]:
   pt=hull(s)
   if not low and idx!=8:
    for off,depth,paint in [(-.25,.102,c),(-.41,.04,d)]:
     strip=[]
     for t in np.linspace(-.367,.356,64):
      h=midY+width*(off+max(0,-t-.18)**2*13)
      pair=[pt(t*L,h+height*width) for height in [0,depth]]
      if None not in pair and abs(pair[0][0]-pair[1][0])<width*.22:strip+=pair
      elif strip:
       if len(strip)>2:append(strip,paint)
       strip=[]
     if len(strip)>2:append(strip,paint)
   if low or not added:continue
   rows=[(.14,-.321,.36)]
   if idx==10:rows+=[(.84,.155,.366)]
   if idx==11:rows+=[(.725,-.268,.308)]
   for row,a,b in rows:
    for t in np.arange(a,b,.851/L):
     if any(abs(t-hub)<.55/L for hub in [.28,-.241,.04]):continue
     h=midY+width*row
     glass=[pt(t*L+off,h+hh) for off,hh0 in [(-.16,.127),(-.108,.201),(.108,.201),(.16,.127)] for hh in [-hh0,hh0]]
     if None not in glass:
      for p in glass:p[0]+=s*.017
      append(glass,'132337')
   if idx!=10:
    # Curved multi-pane flight deck. Thin bands follow the rounded nose.
    for dz in np.linspace(.384,.45,4):
     h=midY+width*(.21 if idx in [11,12] else .35)
     for da in np.arange(-.125,.124,.05):
      pane=[pt((t-dh*.013)*L,h+dh*width) for t in np.linspace(dz,dz+.019,5) for dh in [da,da+.05]]
      if None in pane:continue
      for p in pane:p[0]+=s*.014
      append(pane,'10273a')
 return encode(chunks,idx)

def encode(chunks,idx):
 # Signed millimetre positions, compressed direction, rig channel and hinge weight.
 vv=[];ff=[];cc=[];offset=0
 for v,n,role,w,f,col in chunks:
  vv.append(np.column_stack([v,n,role,w]));ff.append(f+offset);cc.append(col)
  offset+=len(v)
 v=np.concatenate(vv);f=np.concatenate(ff);colors,ids=np.unique(np.concatenate(cc),return_inverse=True)
 assert len(v)<65535 and len(colors)<255
 scale=250 if idx>=14 else (700 if length[idx]>53 else 1350)
 assert np.max(np.abs(v[:,:3])*scale)<32767
 header=struct.pack('<4s4H',b'AIR1',len(v),len(f),len(colors),scale)
 p=np.rint(v[:,:3]*scale).astype('<i2')
 n=np.rint(v[:,3:6]*127).astype('i1')
 role=v[:,6].astype('u1')
 weight=np.rint(np.minimum(1,v[:,7]/(1 if idx>=14 else length[idx]) * 9)*255).astype('u1')
 return b''.join([header,colors.astype('<u4').tobytes(),p.tobytes(),f.astype('<u2').tobytes(),n.tobytes(),role.tobytes(),weight.tobytes(),ids.astype('u1').tobytes()])

def united():
 # Convert all three first. An absent GLB must never overwrite a working pack.
 from tempfile import TemporaryDirectory
 from subprocess import run
 result={}
 with TemporaryDirectory() as temp:
  for idx,tool,files in [(7,'united',['United737MAX9']),
                         (12,'united_787',['B7879Mudkip','United737MAX9']),
                         (14,'united_dc10',['UnitedDC10'])]:
   outputs=[Path(temp,name+'.bin') for name in ('detail','far')]
   run([sys.executable,Path(__file__).with_name(tool+'.py'),*[src/(name+'.glb') for name in files],*outputs],check=True)
   result[idx]=tuple(q.read_bytes() for q in outputs)
   assert all(blob[:4]==b'AIR1' for blob in result[idx])
 return result

if __name__=='__main__':
 jets=united()
 packed=Path('src/air-lod.pack')
 if '--united-only' in sys.argv:
  atlas=[]
  data=packed.read_bytes()
  pos=0
  while pos<len(data):
   n=struct.unpack_from('<I',data,pos)[0]
   atlas.append(data[pos+4:pos+4+n])
   pos+=4+n
  assert len(atlas) in (17,18) and pos==len(data)
  atlas=atlas[:17]
  detail={}
 else:
  detail={};atlas=[None]*17
  for idx in range(len(order)):
   if idx in jets:continue
   lo=convert(idx,True)
   hi=convert(idx,False)
   if idx<14:detail[idx]=hi
   atlas[idx]=lo if idx<=14 else hi
 # Slots 14-16 are already assigned to the bridge and two terminals.
 atlas.append(jets[14][1])
 for idx,(hi,lo) in jets.items():
  detail[idx]=hi
  if idx<14:atlas[idx]=lo
 for idx,raw in detail.items():(dst/f'flight-{idx}.bin').write_bytes(raw)
 packed.write_bytes(b''.join(struct.pack('<I',len(b))+b for b in atlas))

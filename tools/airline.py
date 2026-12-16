"""Pack the seven supplied glTF exports for hardware and software flight.
UV2 stores every triangle, original texture, UV and articulated group.
AIR1 is the color-sampled software and distance fallback.
"""
import numpy as np, struct,io,json,os
from urllib.parse import unquote
from PIL import Image
from scipy.spatial import cKDTree
from pathlib import Path

names=['c172','atr','erj','eagle','a318','a350','a380']
spans=[11,27.05,20.04,13.05,34.1,64.75,79.75]
def unit(x):return x/np.maximum(1.e-18,np.linalg.norm(x,axis=-1,keepdims=True))
def aircraft(key,archive,asset,parts,L,folder):
 id=names.index(key);S=spans[id]
 R=np.array([[0,0,-1],[0,1,0],[1,0,0]]) if key=='eagle' else np.diag([-1,1,-1] if key=='a350' else [1,1,1])
 allp=np.vstack([a[2] for a in parts])@R.T
 mi=allp.min(0);ma=allp.max(0)
 offset=(mi+ma)*.5;offset[1]=mi[1]
 size=np.array([S/(ma-mi)[0],L/(ma-mi)[2],L/(ma-mi)[2]])
 images={}
 def pixels(m):
  pbr=asset['materials'][m].get('pbrMetallicRoughness',{})
  c=np.array(pbr.get('baseColorFactor',[1,1,1,1]))[:3]**.4545
  if 'baseColorTexture' not in pbr:return (None,c)
  i=asset['textures'][pbr['baseColorTexture']['index']]['source']
  if i not in images:
   im=Image.open(io.BytesIO(archive.read(unquote(asset['images'][i]['uri'])))).convert('RGB')
   im.thumbnail((4096,4096),Image.Resampling.LANCZOS)
   images[i]=np.array(im)
  return images[i],c
 def save_original(v,n,t,r,F,mat,states):
  # UV2: u32 byte count + aligned JSON, tightly packed 24-byte vertices,
  # unsigned short motion weights, aligned u32 indices, original image bytes.
  # Float positions avoid quantization of fine cockpit details. Preserve UV
  # seams and material assignments exactly as exported, even on the C172.
  assert len(v)==sum(len(part[2]) for part in parts)
  assert len(F)==sum(len(part[-1]) for part in parts)
  assert np.isfinite(v).all() and np.isfinite(t).all() and np.isfinite(n).all()
  assert F.min()>=0 and F.max()<len(v)
  weights=hinges(v,r)
  records=np.empty(len(v),dtype=[('position','<3f4'),('uv','<2f4'),('normal','3i1'),('role','u1')])
  records['position']=v
  records['uv']=t
  records['normal']=np.rint(n*127).clip(-127,127)
  records['role']=r
  assert records.itemsize==24
  weights=np.rint(weights*9*65535).clip(0,65535).astype('<u2').tobytes()
  weights+=b'\0'*(-len(weights)%4)
  batches=[];media=[];index={};draw=[]
  for m in np.unique(mat):
   material=asset['materials'][m]
   pbr=material.get('pbrMetallicRoughness',{})
   rgba=pbr.get('baseColorFactor',[1,1,1,1])
   factor=np.array(rgba[:3])**.4545
   opacity=rgba[3] if material.get('alphaMode')=='BLEND' else 1
   slot=-1
   if 'baseColorTexture' in pbr:
    src=asset['textures'][pbr['baseColorTexture']['index']]['source']
    if src not in index:
     index[src]=len(media)
     media.append(archive.read(unquote(asset['images'][src]['uri'])))
    slot=index[src]
   for state in np.unique(states[mat==m]):
    selected=F[(mat==m)&(states==state)]
    draw.append(selected)
    batches.append([int(selected.size),slot,*map(float,factor),opacity,int(state)])
  assert sum(b[0] for b in batches)==len(F)*3
  info={'format':'UV2','id':id}
  manifest=json.dumps([len(v),len(F),batches,list(map(len,media)),info],separators=(',',':')).encode()
  manifest+=b' '*(-len(manifest)%4)
  payload=b''.join([struct.pack('<I',len(manifest)),manifest,records.tobytes(),weights,np.vstack(draw).astype('<u4').tobytes(),*media])
  assert len(payload)<24*1024*1024
  if id==0:
   # Preserve the entire Cessna, including every original cabin texture.
   size=8*1024*1024
   assert 2*size<len(payload)<=3*size
   for i in range(3):
    (folder/f'flight-0-{i}.uv').write_bytes(payload[i*size:(i+1)*size])
  else:
   (folder/f'flight-{id}.uv').write_bytes(payload)
  print(key,'UV2',len(v),'vertices',len(F),'triangles',len(media),'original textures',len(payload),'bytes')
 def hinges(v,r):
  weights=np.where(r==6,np.clip(-v[:,2]/L-.401,0,.036),np.where((r==4)|(r==3),.025,np.where(r==7,.017,0.)))
  # Infer hinges from the local trailing edge, including swept wings.
  # The movement tapers towards the hinge to avoid tearing a shared face.
  if key!='c172':
   u,y,d=v.T;out=np.abs(u)*2/S
   wing=(r==5)&(out>.28)&(out<.976)
   bins=np.clip(np.rint(out*45).astype(int),0,45)
   edge=np.full(46,L)
   np.minimum.at(edge,bins[wing],d[wing])
   motion=np.clip(.033-(d-edge[bins])/L,0,.033)
   controls=wing&(motion>0)
   r[controls]=np.where(out[controls]<.69,3,4)
   weights[controls]=motion[controls]
   if key=='eagle':
    fins=(d<-.28*L)&(y>.21*L)&(out<.45)
    r[fins]=7;weights[fins]=np.clip(-d[fins]/L-.3,0,.029)
  return weights

 def emit(coarse=False,full=False):
  states=[];xyz=[];normal=[];uv=[];mat=[];joint=[];faces=[];at=0
  for j,(name,m,p,n,tex,rgba,f) in enumerate(parts):
   if not full and key=='c172' and j<23 and (coarse or j not in [5,6,7,10]):continue
   if not full and key=='eagle' and j==5:continue
   if not full and key=='atr' and j in (19,20):continue
   v=(p@R.T-offset)*size;N=unit((n@R.T)/size)
   # The regional and short-body exports have their wheels stowed.
   # Clearance here matches the deployed gear added by AirModels.draw.
   v[:,1]+={'a380':2.53,'erj':1.19,'a318':1.12}.get(key,0.)
   if tex is None:tex=np.zeros((len(p),2))
   role=np.zeros(len(p),int)
   x,y,z=v.T;ab=np.abs(x)
   if key=='atr' and 11<=j<=16 or key=='a350' and j==0 or key=='eagle' and j in (6,7):role[:]=1
   if key=='atr' and j>=21 or key=='c172' and j in [25,48] or key=='a380' and j>=4 or key=='a318' and j>=19 or key=='erj' and j in (36,37,38,39,40):role[:]=2
   wing=(ab>S*.13)&(z>-L*.295)&(z<L*.195)&(role==0)&(y>L*.055)
   role[wing]=5
   if key=='c172' and j in [38,39,40,41]:role[:]=4 if j<40 else 3
   role[(role==0)&(z<-.384*L)&(ab>.038*S)]=6
   role[(role==0)&(z<-.41*L)&(ab<.038*S)&(y>.15*L)]=7
   # Alternate gear covers and engine rotors occupy the same space.
   # Keep all variants in the GPU file and choose one at draw time.
   state=0
   if key=='eagle' and j==5:state=2
   if key=='eagle' and j in (6,7):state=1
   if key=='a350' and j<3:
    state=1
    if full:role[:]=1
   if key in ['a318','a380','erj'] and 'prop' in name:
    if 'still' in name:state=3
    elif 'slow' in name:state=4
    elif 'blurred' in name:state=4 if key=='erj' and 'prop0' in name else 5
   states.extend([state]*len(f))
   xyz.append(v);normal.append(N);uv.append(tex);mat.extend([m]*len(f));joint.append(role)
   faces.append(f.astype(int)+at);at+=len(p)
  v,n,t,r,F=np.vstack(xyz),np.vstack(normal),np.vstack(uv),np.concatenate(joint),np.vstack(faces)
  mat=np.array(mat)
  if full:
   save_original(v,n,t,r,F,mat,np.array(states))
   return
  # Only software and distant aircraft use the AIR1 palette path below.
  if coarse:
   import meshoptimizer as mesh
   q,mask=np.unique(v.astype('f4').round(4),axis=0,return_inverse=True)
   indices=np.ascontiguousarray(mask.ravel()[F],dtype='u4').ravel()
   dst=np.empty_like(indices);target=1250
   count=mesh.simplify(dst,indices,q,target_index_count=3*target,target_error=.16)
   if count>3*target*1.5:count=mesh.simplify_sloppy(dst,indices,q,target_index_count=3*target,target_error=.25)
   I=dst[:count].reshape(-1,3);qindex=cKDTree(v).query(q)[1]
   jj=cKDTree(v[F].mean(1)).query(q[I].mean(1))[1]
   mat=mat[jj];sample=t[F[jj]].mean(1)
   v,n,r,F=q,n[qindex],r[qindex],I
  else:
   # Split long triangles to retain painted windows, fin graphics and stripes.
   v=v.astype(float);t=t.astype(float)
   for stage in range(9):
    count=min(60000-len(F),60400-len(v))
    if count<10:break
    pos=v[F];e=np.linalg.norm(pos-np.roll(pos,-1,axis=1),axis=2)
    priority=e.max(1)
    priority[(abs(pos[:,:,0].mean(1))<S*.062)|(pos[:,:,1].mean(1)>.19*L)]*=2.1
    idx=np.where(priority>L*.013)[0]
    if not len(idx):break
    idx=idx[np.argsort(-priority[idx])[:count]]
    a,b,c=np.take_along_axis(F[idx],(np.arange(3)[None]+e[idx].argmax(1)[:,None])%3,axis=1).T
    d=np.arange(len(idx))+len(v)
    v=np.vstack([v,.5*(v[a]+v[b])]);t=np.vstack([t,.5*(t[a]+t[b])]);n=np.vstack([n,unit(n[a]+n[b])])
    r=np.r_[r,np.where(r[a]==r[b],r[a],0)];F[idx]=np.c_[a,d,c];F=np.vstack([F,np.c_[d,b,c]]);mat=np.r_[mat,mat[idx]]
   sample=t[F].mean(1)
  ids,inds=np.unique(F.ravel(),return_inverse=True);v=v[ids];F=inds.reshape(-1,3);r=r[ids];n=n[ids]
  colors=np.zeros((len(F),3))
  for m in np.unique(mat):
   tile,c=pixels(m);sel=mat==m
   if tile is None:colors[sel]=c*255
   else:
    H,W=tile.shape[:2];a,b=np.floor(sample[sel]*[W,H]).astype(int).T
    # Match the longitudinal title on each fuselage island to the runtime handedness.
    if key=='atr' and m==1:
     side=v[F[sel],0].mean(1)
     title=(((side>0)&(a/W<.142))|((side<0)&(a/W>.21)&(a/W<.29)))&(b/H>.632)&(b/H<.899)
     b[title]=round(1.529*H)-b[title]
    colors[sel]=tile[b%H,a%W,:]*c
   if key=='c172' and m==15 or key=='eagle' and m==1:colors[sel]=[42,63,82]
  colors=colors.clip(9,250).astype('uint8')
  im=Image.fromarray(colors.reshape(-1,1,3)).quantize(254,dither=0)
  tint=np.asarray(im).ravel()
  palette=np.array(im.getpalette(),dtype='u4').reshape(-1,3)[:int(tint.max())+1]@np.array([65536,256,1],dtype='u4')
  scale=min(3000,int(32760/np.abs(v).max()))
  weights=hinges(v,r)
  print(key,len(v),len(F),len(palette),np.bincount(r))
  assert 0<len(v)<65536 and 0<len(F)<65536
  return b''.join([struct.pack('<4sHHHH',b'AIR1',len(v),len(F),len(palette),scale),palette.astype('<u4').tobytes(),(v*scale).round().astype('<i2').tobytes(),F.astype('<u2').tobytes(),np.rint(n*127).astype('i1').tobytes(),r.astype('u1').tobytes(),np.rint(weights*9*255).astype('u1').tobytes(),tint.tobytes()])
 folder.mkdir(exist_ok=True,parents=True)
 emit(full=True)
 if os.environ.get('UV_ONLY'):return
 (folder/f'flight-{id}.bin').write_bytes(emit(False))
 (folder/f'small-{id}').write_bytes(emit(True))

if __name__=='__main__':
 import sys
 folder=Path(sys.argv[1]);atlas=Path('src/air-lod.pack')
 s=atlas.read_bytes();old=[]
 while s:
  n=struct.unpack_from('<I',s)[0];old.append(s[4:4+n]);s=s[4+n:]
 assert len(old) in (10,17,18)
 blocks=[(folder/f'small-{i}').read_bytes() for i in range(7)]+old[7:10] if len(old)==10 else [(folder/f'small-{i}').read_bytes() for i in range(7)]+old[14:17]
 atlas.write_bytes(b''.join(struct.pack('<I',len(a))+a for a in blocks))
 for i in range(7):Path(f'dist/aircraft/flight-{i}.bin').write_bytes((folder/f'flight-{i}.bin').read_bytes())
 parts=[f'flight-0-{i}.uv' for i in range(3)]+[f'flight-{i}.uv' for i in range(1,7)]
 for name in parts:Path('dist/aircraft',name).write_bytes((folder/name).read_bytes())
 for path in [Path('dist/aircraft'),Path('aircraft')]:
  for f in path.glob('flight-*.bin'):
   if int(f.stem.split('-')[1])>=7:f.unlink()

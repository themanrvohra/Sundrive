"""Prepare self-contained glTF files for the SunDrive compact vehicle reader.
Run in the project directory. See docs/Coachwork.md for dependencies.
"""
import ctypes as ct, json, struct, sys, os, re, gzip, math
from pathlib import Path
from functools import lru_cache
from scipy.spatial.transform import Rotation
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.ndimage import distance_transform_edt, gaussian_filter1d
from scipy.optimize import least_squares
from PIL import Image,ImageDraw
import numpy as np
from coupe import parts
work=Path('work')

def read(path):
    # Accept self-contained indexed triangle glTF 2.0, including nested transforms.
    with open(path,'rb') as f:
        magic,version,length,n,t=struct.unpack('<4s4I',f.read(20))
        assert magic==b'glTF' and version==2 and t==0x4e4f534a
        d=json.loads(f.read(n))
        n,t=struct.unpack('<II',f.read(8))
        assert t==0x004e4942
        raw=f.read(n)
    @lru_cache(None)
    def acc(i):
        a=d['accessors'][i]
        b=d['bufferViews'][a['bufferView']]
        dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']])
        m={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        return np.ndarray((a['count'],m),dtype=dt,buffer=raw,offset=a.get('byteOffset',0)+b.get('byteOffset',0),strides=(b.get('byteStride',m*dt.itemsize),dt.itemsize))
    verts=[];faces=[];mats=[];norms=[];names=[];offset=0
    def visit(i,tr,name):
        nonlocal offset
        node=d['nodes'][i]
        label=node.get('name','')
        if label and not re.match(r'^(Object[_ ]?\d+|Mesh[_ ]?\d+)$',label):name=label
        if 'matrix' in node:q=np.array(node['matrix'],dtype=float).reshape(4,4).T
        else:
            q=np.eye(4)
            q[:3,:3]=Rotation.from_quat(node.get('rotation',[0,0,0,1])).as_matrix()*np.array(node.get('scale',[1,1,1]))[None,:]
            q[:3,3]=node.get('translation',[0,0,0])
        tr=tr@q
        if 'mesh' in node:
            for p in d['meshes'][node['mesh']]['primitives']:
                if p.get('mode',4)!=4:continue
                a=p['attributes'];v=acc(a['POSITION'])
                f=acc(p['indices']).reshape(-1,3) if 'indices' in p else np.arange(len(v)).reshape(-1,3)
                if not len(f) or len(f)>1000000:continue
                if np.linalg.det(tr[:3,:3])<0:f=f[:,::-1]
                verts.append(v@tr[:3,:3].T+tr[:3,3])
                faces.append(f.astype(np.int32)+offset)
                mats.append(np.full(len(f),p.get('material',0),dtype=np.int32))
                norms.append(acc(a['NORMAL'])@np.linalg.pinv(tr[:3,:3]) if 'NORMAL' in a else np.zeros_like(v))
                names.append((name,len(v)))
                offset+=len(v)
        for child in node.get('children',[]):visit(child,tr,name)
    for ix in d['scenes'][d.get('scene',0)]['nodes']:visit(ix,np.eye(4),'')
    return np.vstack(verts),np.vstack(faces),np.concatenate(mats),np.vstack(norms),d.get('materials',[{}]),names

def norm(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1.e-10)

def project(v,f,w,h):
    dp=np.full((h,w),-1e3,dtype='f4')
    idx=np.full((h,w),-1,dtype='i4')
    a=np.ascontiguousarray(v,'f4')
    b=np.ascontiguousarray(f,'i4')
    lib=ct.CDLL('work/viewfit.so')
    lib.raster(w,h,ct.c_void_p(dp.ctypes.data),ct.c_void_p(idx.ctypes.data),ct.c_void_p(a.ctypes.data),ct.c_void_p(b.ctypes.data),len(f))
    return dp,idx

def align(v,n,length,flip=False,axis=''):
    # Normalize the car to its measured length. Z forward, Y up, X across.
    dims=np.ptp(v,axis=0)
    if not axis:axis='xyz' if dims[2]>dims[0] else 'zyX'
    order=['xyz'.index(c.lower()) for c in axis]
    scale=np.array([-1 if s.isupper() else 1 for s in axis]) * ([-1,1,-1] if flip else [1,1,1])
    v=v[:,order]*scale
    n=n[:,order]*scale
    v-=(v.min(0)+v.max(0))*.5
    v*=length/np.ptp(v[:,2])
    v[:,1]-=v[:,1].min()
    return v,n

def ortho(v,f,m,side=True,front=True,scale=90):
    x,y,z=v.T
    w,h=int(scale*(6.4 if side else 2.8)),int(scale*2.6)
    view=np.stack((scale*(z if side else x)+w*.5,h-9-scale*y,x if side else z*(1 if front else -1)),axis=1)
    d,ix=project(view,f,w,h)
    i=ix>=0
    # Color each material and annotate its largest patches for manual fitting.
    colors=np.random.default_rng(11).uniform(.14,.95,(m.max()+1,3))
    a=np.full((h,w,3),28,dtype=np.uint8)
    n=norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]))
    c=.48+.49*np.abs((n@np.array([.44,.8,.41]))[ix[i]])
    a[i]=(colors[m[ix[i]]]*c[:,None]*255).astype('u1')
    im=Image.fromarray(a);draw=ImageDraw.Draw(im)
    if not side:
        for alt in range(5,21,5):
            draw.text((0,h-9-scale*alt/10-5),str(alt),fill='white')
            for u in range(w//2,w,6):draw.point((u,h-9-scale*alt/10),fill='white')
    else:
        for j in range(-5,6):
            u=w//2+j*scale//2
            draw.line((u,h-8,u,h-4),fill='white')
    for j in np.argsort(np.bincount(m[ix[i]]))[::-1][:10]:
        mask=(m[ix]==j)&i
        if mask.sum()<65:continue
        loc=distance_transform_edt(mask)
        yy,xx=np.unravel_index(loc.argmax(),loc.shape)
        if loc[yy,xx]>3:draw.text((xx,yy),str(int(j)),fill='white',anchor='mm',stroke_width=1,stroke_fill='black')
    return im

def survey(k,length=4.8,axis=''):
    v,f,m,n,materials,names=read(work/(k+'.glb'))
    dims=np.ptp(v,axis=0)
    v,n=align(v,n,length,False,axis)
    im=Image.new('RGB',(1100,260))
    for dx,side,front in [(0,True,True),(580,False,True),(840,False,False)]:im.paste(ortho(v,f,m,side,front),(dx,0))
    title=k+' '+json.load(open(work/(k+'.json')))['name'][:40]+str(np.round(dims,2))+' '+str(len(f))
    ImageDraw.Draw(im).text((10,235),title,fill='white',font_size=17)
    im.save(work/(k+'.png'))
    with open(work/(k+'.info'),'w') as log:
        print(title,file=log)
        for i in np.argsort(np.bincount(m))[::-1]:
            item=materials[i]
            a=v[f[m==i].ravel()]
            if not len(a):continue
            print(i,item.get('name','')[-40:],(m==i).sum(),a.min(0).round(2),a.max(0).round(2),np.round(item.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1]),2),file=log)
        print(sorted(names,key=lambda p:-p[1])[:35],file=log)

if __name__=='__main__':
    for path in sorted(work.glob('*.glb')):
        k=path.stem
        if (work/(k+'.png')).exists():continue
        try:survey(k)
        except Exception as err:print(k,str(err)[:150],flush=True)


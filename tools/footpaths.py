"""Bake the two CC0 Innerscene locomotion collections for Sundrive.
Run with /path/to/downloads (sam.glb, maya.glb), see docs/Coast-27.md.
The original inverse bind matrices drive both the mesh and shadow joints.
Export shared palettes, not vertex caches. Keep every skinned clothing primitive.
"""
from traffic_mesh import reduce_mesh
from scipy.spatial.transform import Rotation
from pathlib import Path
import base64, json, struct, sys, numpy as np
def rig(file):
    data=Path(file).read_bytes()
    end=20+struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:end])
    def get(i):
        a=doc['accessors'][i];buf=doc['bufferViews'][a['bufferView']]
        dt={5121:'B',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        width={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        start=buf.get('byteOffset',0)+a.get('byteOffset',0)+end+8
        assert not buf.get('byteStride')
        ar=np.frombuffer(data,dtype=dt,count=width*a['count'],offset=start).reshape(-1,width)
        return ar/np.iinfo(dt).max if a.get('normalized') else ar
    skin=doc['skins'][0]
    bind=get(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    nodes=doc['nodes']
    def frame(animation,t):
        clip=doc['animations'][animation];overrides={}
        for channel in clip['channels']:
            sample=clip['samplers'][channel['sampler']];dst=channel['target']
            values=get(sample['output'])
            if sample.get('interpolation')=='CUBICSPLINE':values=values[1::3]
            overrides.setdefault(dst['node'],{})[dst['path']]=values[round(t*(len(values)-1))]
        result={}
        def walk(i,base):
            row=nodes[i]|overrides.get(i,{})
            mat=np.eye(4)
            mat[:3,:3]=Rotation.from_quat(row.get('rotation',[0,0,0,1])).as_matrix()*row.get('scale',[1,1,1])
            mat[:3,3]=row.get('translation',[0,0,0])
            result[i]=base@mat
            for j in row.get('children',[]):walk(j,result[i])
        walk(doc['scenes'][0]['nodes'][0],np.eye(4))
        pose=np.stack([result[i] for i in skin['joints']])
        endpoints=np.array([result[i][:3,3] for i in (1,50,51,22,21,19,3,52,53,43,42,40,54,47,46,45)])
        return pose@bind,endpoints
    # Each file contains two identical cycles in every locomotion clip.
    # Keep one cycle at the actual sampler times. Uniform idle samples cover 3s.
    frames=[]
    for clip,keys in enumerate((10,15,13,22,10,16)):
        frames.extend(frame(clip,i/(2*keys)) for i in range(keys))
    # Matrices transform bind space to local metres. Endpoints drive the
    # animated contact shadows and react to the same transition blend.
    poses=np.stack([np.r_[m[:,:3,:].flatten(),j.flatten()] for m,j in frames])
    assert np.max(abs(poses))<2
    payload=[np.rint(poses*16384).astype('<i2').tobytes()]
    def mesh(near):
        pts=[];bones=[];weights=[];fs=[];mats=[];n=0
        for m in doc['meshes']:
          for part,p in enumerate(m['primitives']):
            attr=p['attributes'];name=m['name']
            v=get(attr['POSITION']);f=get(p['indices']).reshape(-1,3)
            if name=='base':
                # Keep head, neck, hands, shoulders and uncovered arms.
                center=v[f].mean(1);x,y,z=center.T
                female='maya' in file.name
                f=f[(y>(1.36 if female else 1.46))|
                    ((abs(x)>(.134 if female else .46))&(y>.95))]
                target,mat=980,2
            elif 'casualsuit' in name:
                # Sam and Maya have separate jacket and trouser primitives.
                target,mat=(635,0) if part==0 else (590,1)
            elif name.startswith(('short','ponytail')):target,mat=295,3
            elif name.startswith('shoes'):target,mat=320,4
            elif name.startswith('Ankle'):target,mat=50,1
            elif name=='low-poly':target,mat=60,5
            elif name.startswith('eyebrow') and near:target,mat=32,3
            elif name=='Original held accessory' and near:target,mat=44,6+part
            else:continue
            budget=target if near else round(target*.22)
            used,remap=np.unique(f,return_inverse=True)
            vv,ff=reduce_mesh(v[used],remap.reshape(-1,3),budget)
            if len(ff)==0:continue
            from scipy.spatial import cKDTree
            idx=cKDTree(v).query(vv)[1]
            j=get(attr['JOINTS_0'])[idx]
            w=get(attr['WEIGHTS_0'])[idx]
            # Largest remainder quantization. Enforce exact weight sums so
            # coincident seams never drift together or apart during a step.
            w=w*255/w.sum(1,keepdims=True)
            whole=np.floor(w).astype(int)
            order=np.argsort(whole-w,axis=1)
            for q in range(4):
                fix=np.flatnonzero(whole.sum(1)<255)
                whole[fix,order[fix,q]]+=1
            assert np.all(whole.sum(1)==255) and np.max(j)<56
            pts.append(vv);bones.append(j);weights.append(whole)
            fs.append(ff+n)
            col=np.full(len(ff),mat)
            centroid=vv[ff].mean(1)
            if mat==4:col[centroid[:,1]<.031]=8
            if mat==0:
                collar=1.39 if 'maya' in file.name else 1.48
                col[(centroid[:,1]>collar-.08)&(abs(centroid[:,0])<.077)]=9
            # Retain directional modelling on clothing, faces and hair even
            # on the software path. One spare nibble encodes diffuse wrap.
            N=get(attr['NORMAL'])[idx][ff].mean(axis=1)
            wrap=N@np.array([-.42,.77,.37])
            ao=.76+.27*wrap+.09*np.minimum(1,centroid[:,1])-.13*(centroid[:,1]<.1)
            if mat==2:
                # Soft occlusion under hair and along the brow.
                eye=1.552 if 'maya' in file.name else 1.65
                ao-=.14*(np.abs(centroid[:,1]-eye)<.013)
                ao-=.10*(centroid[:,1]>eye+.06)
            col+=16*np.clip(np.rint((ao-.42)/.05),0,15).astype(int)
            mats.append(col)
            n+=len(vv)
        pos=np.vstack(pts);tri=np.vstack(fs)
        assert np.max(abs(pos))<2
        print(file,n,len(tri),np.bincount(np.concatenate(mats)%16))
        members=[struct.pack('<HH',n,len(tri)),np.rint(pos*16384).astype('<i2').tobytes(),
                 np.vstack(bones).astype('u1').tobytes(),np.vstack(weights).astype('u1').tobytes(),
                 tri.astype('<u2').tobytes(),np.concatenate(mats).astype('u1').tobytes()]
        if len(tri)%2:members.append(bytes(1))
        return b''.join(members)
    payload.extend(mesh(d) for d in (True,False))
    return base64.b64encode(b''.join(payload)).decode()
out=[rig(Path(sys.argv[1])/(n+'.glb')) for n in ('sam','maya')]
Path('src/footpaths.js').write_text('// Generated by tools/footpaths.py · Innerscene Sam and Maya, CC0\nconst streetClips='+json.dumps(out)+'\n')

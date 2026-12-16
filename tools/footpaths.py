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
    # The imported walk keeps both hands forward and the feet hip-width
    # apart. Rebuild the contact/swing phase on the measured bind skeleton.
    # All 56 palette matrices and the shadow skeleton are baked together.
    rest=np.linalg.inv(bind)[:,:3,3]
    trace=[0,53,52,10,11,12,2,55,54,30,31,32,5,8,50,51]
    def rotate(axis,angle):
        return Rotation.from_euler(axis,angle).as_matrix()
    def around(o,R,p):
        m=np.eye(4);m[:3,:3]=R;m[:3,3]=p-R@o
        return m
    def unit(v):return v/max(np.linalg.norm(v),1.e-8)
    def align(v,w):
        v,w=unit(v),unit(w)
        return Rotation.from_rotvec(unit(np.cross(v,w))*np.arccos(np.clip(v@w,-1,1))).as_matrix()
    def walkcycle(clip,t):
        idle=clip==0
        brisk=clip==2
        carry=clip==5
        stride=1.43 if brisk else 1.27
        phase=t*np.pi*2
        stance=.596 if brisk else .615
        H=rest[5,1]
        # Work in local metres. Pelvis shifts over the supporting leg.
        hip=rest[5].copy()
        hip[0]+=(.013 if idle else .028)*np.sin(phase)
        hip[1]-=.005 if idle else .044+.019*np.cos(2*phase-.16)
        swing=0 if idle else .094*np.cos(phase-.14)
        pelvis=around(rest[5],rotate('y',-swing),hip)
        flex=.044 if brisk else .019
        spine=around(rest[5],rotate('y',swing*.88)@rotate('x',flex+.009*np.sin(phase)),hip)
        base,_=frame(0,t/2)
        if carry:
            # Retain the authored grip and accessory on the right arm.
            grab=frame(5,t/2)[0]
            old=grab[30,:3,:3]@rest[30]+grab[30,:3,3]
            base[30:50]=around(old,np.eye(3),rest[30])@grab[30:50]
        pose=base.copy()
        pose[5]=pelvis
        pose[6:]=spine@pose[6:]
        def joint(index):return pose[index,:3,:3]@rest[index]+pose[index,:3,3]
        n=joint(50)
        pose[50:52]=around(n,rotate('y',-.64*swing+.052*np.sin(phase))@rotate('x',-flex*.55),n)@pose[50:52]
        for side in [0,1]:
            s=1-2*side
            u=(t+.5*side)%1
            angle=u*np.pi*2
            if not (carry and side):
                # Arms travel behind the torso at heel strike. The forearm
                # starts returning just before the shoulder reverses.
                arm=10+20*side;end=30 if side==0 else 50
                shoulder=joint(arm)
                reach=(.353 if brisk else .29)*np.cos(angle-.29) if not idle else .018*np.sin(angle)
                armturn=rotate('z',-s*.078)@rotate('x',.193+reach)
                pose[arm:end]=around(shoulder,armturn,shoulder)@pose[arm:end]
                elbow=joint(arm+1)
                bend=.074 if idle else .087+.057*(1-np.cos(angle+.35))
                pose[arm+1:end]=around(elbow,rotate('x',-bend),elbow)@pose[arm+1:end]
            thigh=52+side*2;calf=thigh+1;foot=side*2
            root=joint(thigh)
            A=np.linalg.norm(rest[thigh]-rest[calf])
            B=np.linalg.norm(rest[calf]-rest[foot])
            # Roll from heel to toe. Keep the planted foot at a constant
            # world location, including as the torso moves sideways.
            if idle:
                z=.025*s;lift=heel=0
            elif u<=stance:
                z=stride*(.251-u)
                heel=.66*np.clip((u-.397)/(stance-.397),0,1)**2-.164*max(0,1-u/.1)**2
                lift=.15*np.sin(heel) if heel>=0 else -.06*np.sin(heel)
                z+=.07*np.sin(heel)
            else:
                q=(u-stance)/(1-stance)
                z=stride*(.251-u+q*q*(3-2*q))
                heel=.412*(1+np.cos(q*np.pi))-.164+.18*np.sin(q*2*np.pi)
                lift=.15*max(0,np.sin(heel))+.06*max(0,-np.sin(heel))+.056*np.sin(q*np.pi)
                z+=.07*np.sin(heel)
            ankle=np.array([s*(.122 if idle else .078+.018*max(0,-np.sin(angle))),rest[foot,1]+lift,z+rest[thigh,2]])
            direction=unit(ankle-root)
            length=min(np.linalg.norm(ankle-root),A+B-.001)
            ankle=root+direction*length
            pole=np.array([s*.1,0,1])
            along=(A*A-B*B+length*length)/(2*length)
            knee=root+along*direction+unit(pole-direction*(pole@direction))*np.sqrt(max(0,A*A-along**2))
            pose[thigh]=around(rest[thigh],align(rest[calf]-rest[thigh],knee-root),root)
            pose[calf]=around(rest[calf],align(rest[foot]-rest[calf],ankle-knee),knee)
            pose[foot]=pose[foot+1]=around(rest[foot],rotate('y',s*.056)@rotate('x',heel),ankle)
        return pose,np.array([joint(i) for i in trace])
    frames=[]
    for clip,keys in enumerate((10,24,24,22,10,24)):
        for i in range(keys):
            t=i/keys
            frames.append(frame(clip,t/2) if clip in (3,4) else walkcycle(clip,t))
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

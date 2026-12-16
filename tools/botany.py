"""Bake measured glTF vegetation into compact prototype meshes.

Retain the original scans and use python tools/botany_v28.py --fetch to
populate the added woodland inputs before rebaking the complete catalog.
"""
from pathlib import Path
import numpy as np, json
from fixtures import fixtures, facade
from scipy.spatial import cKDTree
from scipy.cluster.vq import kmeans2
import fast_simplification as fs
D=Path('scans')
def source(key,part=0,index=0):
    data=json.load(open(D/(key+'.gltf')))
    primitive=data['meshes'][index]['primitives'][part]
    def attr(i,n):
        ac=data['accessors'][i];v=data['bufferViews'][ac['bufferView']]
        dtype={5126:np.float32,5125:np.uint32,5123:np.uint16}[ac['componentType']]
        pos=v.get('byteOffset',0)+ac.get('byteOffset',0)
        shape=(ac['count'],n) if n>1 else (ac['count']//3,3)
        return np.memmap(D/(key+'.bin'),mode='r',dtype=dtype,shape=shape,offset=pos)
    a=primitive['attributes']
    return (attr(a['POSITION'],3),attr(a['TEXCOORD_0'],2),attr(primitive['indices'],1))
import struct
def compact(v,f,count):
    pts,idx,idx2=np.unique(np.round(v,5),return_index=True,return_inverse=True,axis=0)
    p=np.asarray(idx2[f]).astype(np.int32)
    return fs.simplify(np.array(pts),p,target_count=count,agg=8)
def bake():
    store=bytearray()
    def mesh(v,f,t=None,crown=()):
        assert len(v)<65536 and len(f)<65536
        store.extend(struct.pack('<4H',len(v),len(f),int(t is not None),len(crown)))
        coords=np.clip(v*8192,-32766,32766)
        store.extend(np.round(coords).astype('<i2').tobytes())
        if t is not None:
            store.extend(np.round(np.clip(t,0,1)*65535).astype('<u2').tobytes())
        store.extend(np.asarray(f,dtype='<u2').tobytes())
        store.extend(np.rint(np.asarray(crown)*8192).astype('<i2').tobytes())
    for key,part,h,r in [('tree_small_02',2,4.533,54),('island_tree_01',0,5.007,66)]:
        v,uv,f=source(key,part)
        leaves=source(key,1)[0]
        # Sample leaf positions throughout the measured crown and cluster their
        # centroids. Match to a node in the decimated trunk so the twigs meet it.
        sample=np.array(leaves[::149])/h
        c,b=kmeans2(sample,r,iter=10,minit='++',seed=127)
        for lod in [0,1]:
            x,t=compact(v,f,323 if lod==0 else 112)
            x/=h
            if key=='island_tree_01':
                x[:,[0,2]]*=np.clip(.484+1.4*x[:,1:2],.484,1)
            if key=='tree_small_02':
                x[:,0]*=1.17;x[:,2]*=.83
            attach=x[cKDTree(x).query(c)[1]]
            if key=='tree_small_02':
                attach=x[cKDTree(x).query(c*[1.17,1,.83])[1]]
            crown=np.c_[c*([1.17,1,.83] if key=='tree_small_02' else [1,1,1]),attach]
            mesh(x,t,crown=crown)
    for index,(key,idx,n) in enumerate([('shrub_03',2,707),('fern_02',2,345),('flower_ursinia',4,640),('grass_medium_02',0,177)]):
        v,t,f=source(key,0,idx)
        # Collapse in the shape of each connected leaf. Preserve hard seams.
        x,p=fs.simplify(np.array(v),np.asarray(f).astype(np.int32),target_count=n,agg=7)
        extracted=t[cKDTree(v).query(x)[1]]
        print(key,len(x),len(p),x.min(0),x.max(0))
        mesh(x,p,(np.array([3+256*(index%2),3+256*(index//2)])+extracted*250)/512)
    for key,n in [('coast_rocks_03',172),('sand_rocks_small_01',109)]:
        v,t,f=source(key)
        x,p=compact(v,f,n)
        x-=x.mean(0)
        x/=np.ptp(x,axis=0).max()/2
        x[:,1]*=2.72 if key.startswith('coast') else 1.54
        print(key,len(x),len(p),x.min(0),x.max(0))
        mesh(x,p)
    for name,index,part,count,tex,u,v,size in fixtures:
        verts,coords,faces=source(name,part,index)
        x,p=compact(verts,faces,count)
        # Re-run QEM on increasingly coarse welds to avoid spending the
        # local triangle budget on screws, the inside of tubes, and wires.
        for epsilon in [.004,.008,.012,.02,.035,.05]:
            if len(p)<count*1.4:break
            pts,ids,inv=np.unique(np.round(verts/epsilon),return_index=True,return_inverse=True,axis=0)
            indices=inv[faces]
            keep=np.min(np.abs(indices-np.roll(indices,1,axis=1)),axis=1)>0
            sample,q=fs.simplify(np.array(verts[ids]),np.asarray(indices[keep],dtype=np.int32),target_count=count,agg=8)
            if len(q)>count*.64:x,p=sample,q
        # Collapse on a welded mesh but respect UV seams on the source mesh.
        # For each new triangle, use the nearest UV island at its centroid.
        centre=x[p].mean(1)
        samples=verts[faces].mean(1)
        anchors=coords[faces[cKDTree(samples).query(centre)[1]]].mean(1)
        distance,near=cKDTree(verts).query(x,k=6)
        lookup=coords[near[p]]
        cost=np.linalg.norm(lookup-anchors[:,None,None,:],axis=3)+distance[p]*6
        uv=np.take_along_axis(lookup,cost.argmin(axis=2)[:,:,None,None],axis=2).reshape(-1,2)
        xyz=x[p].reshape(-1,3)
        if name==facade:xyz[:,0]+=1.5
        uv=(np.array([u+4,v+4])+uv*(size-8))/512
        packed,idx=np.unique(np.c_[xyz,uv],return_inverse=True,axis=0)
        mesh(packed[:,:3],idx.reshape(-1,3),packed[:,3:])
        print(name,len(packed),len(p))
    # Young highland pines use branch origins and needle clusters from three
    # distinct sapling specimens. Keep the needle geometry at runtime compact.
    for i in range(3):
        v,uv,f=source('pine_sapling_small',0,i)
        sample=np.array(source('pine_sapling_small',1,i)[0][::39])
        clusters,_=kmeans2(sample,51,iter=11,minit='++',seed=797+i)
        x,t=compact(v,f,139)
        attach=x[cKDTree(x).query(clusters)[1]]
        mesh(x,t,crown=np.c_[clusters,attach])
    from botany_v28 import append_woodland
    Path('src/botany.bin').write_bytes(append_woodland(store))
if __name__=='__main__':bake()

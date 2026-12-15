"""Read SunDrive gzip compact meshes and simplify for background traffic.
Requires NumPy, scipy and meshoptimizer v0.23. Build a shared library from
https://github.com/zeux/meshoptimizer/tree/v0.23/src
g++ -O3 -shared -fPIC -o libmesh.so simplifier.cpp allocator.cpp
export MESHOPT_LIB=/path/to/libmesh.so
"""
import gzip, struct, sys, pathlib, numpy as np
from scipy.spatial import cKDTree
import ctypes as ct, os
def reduce_mesh(v,f,budget):
    lib=ct.CDLL(os.environ.get('MESHOPT_LIB','./work/libmesh.so'))
    func=lib.meshopt_simplifySloppy
    n,ptr=ct.c_size_t,ct.c_void_p
    func.argtypes=[ptr,ptr,n,ptr,n,n,n,ct.c_float,ptr]
    func.restype=n
    pos=np.ascontiguousarray(v,dtype='f4')
    faces=np.ascontiguousarray(f,dtype='u4')
    out=np.empty_like(faces)
    k=func(out.ctypes.data,faces.ctypes.data,faces.size,pos.ctypes.data,len(pos),12,min(budget*3,faces.size),1,None)
    used,indices=np.unique(out[:k//3],return_inverse=True)
    return v[used],indices.reshape(-1,3)


def parts(path):
    data = gzip.decompress(pathlib.Path(path).read_bytes())
    offset = 0
    while offset < len(data):
        flag, color, n, m = struct.unpack_from('<IIHH', data, offset)
        offset += 12
        points = np.frombuffer(data, dtype='<i2', count=n*3, offset=offset).reshape(n,3).astype('f8')*.0001
        offset += n*6
        normals = None
        if flag & 4096:
            normals = np.frombuffer(data, dtype='i1', count=n*3, offset=offset).reshape(n,3).astype('f8') / 127.
            offset += n*3
        faces = np.frombuffer(data, dtype='<u2', count=m*3, offset=offset).reshape(m,3).astype(np.int32)
        offset += m*6
        yield flag, color, points, faces, normals

def simple_model(path, budget=900, precision=.009):
    # Global vertex weld across material boundaries. Source wheels are omitted
    # so the traffic animation can use its existing hubs.
    vertices, faces, mats = [],[],[]
    n=0
    for flag,color,v,f,_ in parts(path):
        if flag & 4194304:continue
        vertices.append(v)
        faces.append(f+n)
        mats.append(np.tile([flag,color],(len(f),1)))
        n+=len(v)
    v,f,m=np.vstack(vertices),np.vstack(faces),np.vstack(mats)
    # Area-weighted pruning of small internal triangles is safer than reducing
    # budgets on mirrors, doors and other tiny groups individually.
    v,iv,rm=np.unique(np.rint(v/precision).astype('i4'),axis=0,return_index=True,return_inverse=True)
    v=np.vstack(vertices)[iv]
    f=rm.reshape(-1)[f].astype('i4')
    f0=np.sort(f,axis=1)
    good=((f0[:,1]>f0[:,0]) & (f0[:,2]>f0[:,1]))
    f,m=f[good],m[good]
    _,ii=np.unique(np.sort(f,axis=1),axis=0,return_index=True)
    f,m=f[ii],m[ii]
    pts,idx=reduce_mesh(v,f,budget)
    # Recover nearest donor face in source geometry. Matching using normal
    # helps keep glass and metal on the correct surfaces at the windshield.
    def sample(v,f):
        p=v[f]
        normals=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
        return np.column_stack([p.mean(axis=1),normals*(.05/np.maximum(np.linalg.norm(normals,axis=1)[:,None],1e-8))])
    _,ip=cKDTree(sample(v,f)).query(sample(pts,idx))
    return pts,idx,m[ip]

if __name__ == '__main__':
    for file in sys.argv[1:]:
        p,f,m=simple_model(file,850)
        print(file,len(p),len(f),p.min(0),p.max(0))
        for flags,color,vs,fs_,_ in parts(file):
            print(flags,hex(color),len(vs),len(fs_),vs.min(0),vs.max(0))

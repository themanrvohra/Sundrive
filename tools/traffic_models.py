"""Generate the resident and streamed road fleets. See docs/Traffic.md."""
import ctypes as ct
import gzip
import json
import os
import pathlib
import re
import struct
from base64 import b64encode

import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

from traffic_mesh import parts

ids='m2 m5 cx5 tucson a8 sprinter volvo micra defender raptor urus-2019 nine11 f488 camaro r34 model3 taycan mustang bronco sclass ghost xc90 i8 navigator grsupra gtr beetle mx5 escalade cyber f150 jetta p1 chiron huracan focus'.split()
collection = pathlib.Path('src/collection.js').read_text()
mirrored = set(re.search(r"const plateTopIDs=new Set\('([^']*)'", collection)[1].split())
library = ct.CDLL(os.environ.get('TRAFFIC_LIB','/tmp/traffic.so'))
exterior = library.visible
exterior.argtypes = [ct.c_int,ct.c_void_p,ct.c_void_p,ct.c_double]
collapse = library.collapse
collapse.argtypes = [ct.c_void_p,ct.c_int,ct.c_void_p,ct.c_int,ct.c_void_p,ct.c_void_p,ct.c_int]


def unit(n):
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-11)


def visibility(pos):
    """Exterior and inner lining have separate visibility passes."""
    mask = np.zeros(len(pos),dtype='u1')
    pos = np.ascontiguousarray(pos,dtype='f8')
    exterior(len(pos),pos.ctypes.data,mask.ctypes.data,208/np.max(np.abs(pos[:,:,2])))
    return mask != 0


def weld(pts,faces,epsilon):
    # Weld only genuinely close seams. The original lamp ribbons sit on
    # top of the fascia and must never be welded to it.
    points,inv = np.unique(pts,axis=0,return_inverse=True)
    idx = np.arange(len(points))
    if epsilon:
        pairs = cKDTree(points).query_pairs(epsilon,output_type='ndarray')
        np.minimum.at(idx,pairs[:,1],pairs[:,0])
        while np.any(idx[idx]!=idx):
            idx = idx[idx]
    faces = idx[inv.reshape(-1)[faces]]
    tri = np.sort(faces,axis=1)
    good, = np.nonzero((tri[:,0]<tri[:,1]) & (tri[:,1]<tri[:,2]))
    _,unique = np.unique(tri[good],axis=0,return_index=True)
    keep = good[np.sort(unique)]
    vertices,remap = np.unique(faces[keep],return_inverse=True)
    return points[vertices],remap.reshape(-1,3),keep


def decimate(p,f,m,w,budget):
    p = np.array(p,dtype='f8',order='C')
    f = np.array(f,dtype='i4',order='C')
    m = np.ascontiguousarray(m,dtype='i4')
    w = np.ascontiguousarray(w,dtype='f8')
    count = collapse(p.ctypes.data,len(p),f.ctypes.data,len(f),m.ctypes.data,w.ctypes.data,budget)
    keep, = np.nonzero(f[:,0]>=0)
    assert len(keep)==count
    p,f,unique = weld(p,f[keep],0)
    return p,f,m[keep[unique]],keep[unique]


def group(label,color,v,f):
    if label==4096:
        return 0
    if label&8192:
        return 1
    if color in (0xa0a1a4,0xb7b9be,0xa9a9af):
        return 3
    if color in (0x67131e,0x751620):
        return np.where(v[f,2].mean(axis=1)<0,4,5)
    if color in (0x555865,0x667589,0x9599a0):
        return 5
    if color==0x413941:
        return 6
    return 2


def geometry(source):
    pts,faces,mats,normals,lights = [],[],[],[],[]
    offset = 0
    for label,color,v,f,n in parts('dist/vehicles/'+source+'.bin'):
        if label&4194304:
            continue
        if source in mirrored:
            v[:,0] *= -1
            f = f[:,[0,2,1]]
            if n is not None:
                n[:,0] *= -1
        if label&32768:
            lights.append((v,f,(label&255)+10))
            continue
        pts.append(v)
        faces.append(f+offset)
        normals.append(n[f])
        labels = np.broadcast_to(group(label,color,v,f),len(f))
        if source=='taycan' and label==4096:
            # Both curved screens are separate islands in the paint group.
            edges = np.vstack([f[:,[0,1]],f[:,[1,2]]])
            graph = coo_matrix((np.ones(len(edges)),edges.T),shape=(len(v),len(v)))
            count,components = connected_components(graph,directed=False)
            labels = labels.copy()
            for i in range(count):
                vertices = v[components==i]
                x,y,z = vertices.min(axis=0)
                X,Y,Z = vertices.max(axis=0)
                if x<-.44 and X>.44 and y>.85 and (z>.25 and Z>1 or Z< -1.2):
                    labels[components[f[:,0]]==i] = 1
        mats.append(labels)
        offset += len(v)
    v,f,keep = weld(np.vstack(pts),np.vstack(faces),.0065)
    m = np.concatenate(mats)[keep]
    normals = np.vstack(normals)[keep]
    if source=='focus':
        # The Focus donor uses one dark material for seals, glass and
        # interior. Recover its windows on the exterior greenhouse.
        tri = v[f]
        x,y,z = tri.mean(axis=1).T
        side = (abs(x)>.629)&(abs(x)<.83)&(z> -1.37)&(z<.71)&(y>.991)&(y<1.405)
        rear = (z< -1.57)&(y>1.097)&(y<1.328)&(abs(x)<.588)
        screen = (z>.296)&(z<1.097)&(y>.955)&(y<1.411)&(abs(x)<.715)
        m[(m==2)&(side|rear|screen)] = 1
    body = m!=1
    visible = visibility(v[f])
    lining = np.zeros(len(m),bool)
    lining[body] = visibility(v[f[body]])
    touch = np.zeros(len(v),bool)
    touch[f[visible|lining]] = True
    border = touch[f].any(axis=1)
    # Preserve silhouettes, pillars, glazing and grille outlines in all
    # views. Simplify the cabin behind the glass more aggressively.
    keep = (m==0)|(m==1)|border
    weight = np.array([1.45,1.7,.55,1,.96,.81,.32])[m]
    weight *= np.where(visible,1,np.where(lining,.24,.08))
    # Mirrors define the wing-to-wing width, even on a small oncoming car.
    x,y,z = v[f].mean(axis=1).T
    mirror = (abs(x)>specs[source]['width']*1.01)&(y>.76)&(z>.12)&(z<1.4)
    weight[mirror] *= 6
    return v,f[keep],m[keep],weight[keep],normals[keep],lights


def body_normals(p,f,m,n):
    # Rebuild smooth gradients, keeping sharp creases on the coachwork.
    # Different imports use different winding conventions. Orient the main
    # panels away from the hull and use donor normals for recessed details.
    tri = p[f]
    a,b,c = tri.transpose(1,0,2)
    area = np.cross(b-a,c-a)
    face = unit(area)
    radial = unit((tri.mean(axis=1)-[0,.69,0])*[1,1.25,.43])
    outward = (face*radial).sum(axis=1)
    align = (face*n.mean(axis=1)).sum(axis=1)
    face[np.where(np.abs(outward)>.16,outward,align)<0] *= -1
    # Weight by corner angle and edge length. Small triangles around
    # handles and mirrors must not distort reflections over the whole door.
    size = np.linalg.norm(area,axis=1)**.45
    angles = []
    for j in range(3):
        a = unit(tri[:,(j+1)%3]-tri[:,j])
        b = unit(tri[:,(j+2)%3]-tri[:,j])
        angles.append(np.arccos(np.clip((a*b).sum(axis=1),-1,1)))
    weighted = np.stack(angles,axis=1)[:,:,None]*size[:,None,None]*face[:,None,:]
    pairs,index = np.unique(f*8+m[:,None],return_inverse=True)
    index = index.reshape(-1,3)
    normals = np.zeros((len(pairs),3))
    np.add.at(normals,index,weighted)
    smooth = unit(normals[index.ravel()]).reshape(-1,3,3)
    alignment = np.sum(smooth*face[:,None,:],axis=2)
    split = (m[:,None]<=1)&(alignment<.64)
    if np.any(split):
        # Split only the corners crossing a sharp fold. A second group
        # suffices for short chamfers on the wheel openings and sills.
        pairs,index = np.unique((f*8+m[:,None])*2+split,return_inverse=True)
        index = index.reshape(-1,3)
        normals = np.zeros((len(pairs),3))
        np.add.at(normals,index,weighted)
        return p[pairs//16],index,unit(normals)
    return p[pairs//8],index,unit(normals)


def lamp_area(v,f):
    tri = v[f]
    a,b,c = tri.transpose(1,0,2)
    area = abs(np.cross(b-a,c-a)[:,2])
    group = (tri[:,:,0].mean(axis=1)>0)+2*(tri[:,:,2].mean(axis=1)>0)
    return np.bincount(group,weights=area,minlength=4)


def lamps(source,lights,level):
    for v,f,kind in lights:
        # Preserve XY silhouette of each lamp and channel. Check each
        # quadrant separately so reducing the left turn signal can never
        # silently remove the right indicator or a headlamp.
        v,f,_ = weld(v,f,0)
        m = np.full(len(f),kind)
        if source=='bronco' and kind in (11,12,13,14,17):
            # The donor's recessed vertical filaments cross behind their
            # backing in projection. Seat them on the outer red lens.
            offset = {17:0,11:.003,12:.004,13:.006,14:.005}[kind]
            v[v[:,2]<0,2] = -2.168-offset
        reference = lamp_area(v,f)
        weight = np.array([1,1,(.64,.19,.06)[level]])
        budget = max(6,round(len(f)*(.41,.123,.062)[level]))
        while budget<len(f):
            p,ix,labels,_ = decimate(v*weight,f,m,np.ones(len(f)),budget)
            p /= weight
            if np.all(lamp_area(p,ix)+1e-7 >= reference*(.87,.75,.63)[level]):
                v,f,m = p,ix,labels
                break
            budget = int(budget*1.3)+2
        # Increase the coverage of otherwise sub-pixel luminous filaments.
        # Summing signed edge normals cancels internal edges.
        if kind in (11,12,13,15,16,20):
            a,b,c = v[f].transpose(1,0,2)
            sign = np.sign(np.cross(b-a,c-a)[:,2])
            pad = np.zeros_like(v)
            for j in range(3):
                u,w = f[:,j],f[:,(j+1)%3]
                d = v[w]-v[u]
                side = np.stack([d[:,1],-d[:,0],np.zeros(len(d))],axis=1)*sign[:,None]
                np.add.at(pad,u,side)
                np.add.at(pad,w,side)
            v += unit(pad)*(.00065,.0045,.0125)[level]
        v[:,2] += np.sign(v[:,2])*(.002,.007,.018)[level]
        yield v,f,m,np.zeros_like(v)


# Roof above the driver's seat and fore-aft seat centre (metres). The van,
# pickups and mid-engined coupes put the front row far from the chassis origin.
cabins = {
    'm2':(1.375,-.04), 'm5':(1.432,.055), 'cx5':(1.604,.12),
    'tucson':(1.625,.16), 'a8':(1.443,.19), 'sprinter':(1.817,1.11),
    'volvo':(1.406,-.045), 'micra':(1.447,.205), 'defender':(1.76,-.09),
    'raptor':(1.903,.49), 'urus-2019':(1.659,.14), 'nine11':(1.312,-.08),
    'f488':(1.212,.04), 'camaro':(1.376,-.095), 'r34':(1.392,.028),
    'model3':(1.429,.19), 'taycan':(1.388,-.045), 'mustang':(1.401,-.11),
    'bronco':(1.921,.128), 'sclass':(1.469,.159), 'ghost':(1.553,.032),
    'xc90':(1.751,.263), 'i8':(1.265,.045), 'navigator':(1.884,.34),
    'grsupra':(1.284,-.155), 'gtr':(1.39,-.11), 'beetle':(1.425,-.157),
    'mx5':(1.176,-.222), 'escalade':(1.931,.36), 'cyber':(1.792,.31),
    'f150':(1.887,.456), 'jetta':(1.47,.136), 'p1':(1.171,.058),
    'chiron':(1.252,.172), 'huracan':(1.138,.123), 'focus':(1.49,-.055)
}
assert set(cabins)==set(ids)
catalogue = json.loads(collection.split('const catalogue=')[1].split('\n]')[0]+'\n]')
specs = {row[0]:row[-1] for row in catalogue}
fittings = json.loads(collection.split('const modelFittings=')[1].split('\n}')[0]+'\n}')
empty_cabins = set('cx5 a8 volvo defender raptor nine11 r34 model3 mustang xc90 grsupra beetle cyber f150 jetta chiron'.split())


def block(u,y,z,w,h,d,taper=1,lean=0):
    bottom = np.array([[-w,0,-d],[w,0,-d],[w,0,d],[-w,0,d]])
    top = bottom*[taper,1,1]+[0,h,lean]
    p = np.vstack((bottom,top))+[u,y,z]
    f = np.array([[4,5,6],[6,7,4],*[t for j in range(4) for k in [(j+1)%4]
                                      for t in ([j,k,j+4],[j+4,k,k+4])]])
    normals = unit(np.vstack([bottom,top+[0,.25,0]]))
    return p,f,np.full(len(f),2),normals


def trim(source,level):
    spec = specs[source]
    width,length,radius = (spec[k] for k in ('width','len','radius'))
    roof,seat = cabins[source]
    # Dark undertray and inner fascia. A grille opening should show the
    # radiator and floorpan rather than a patch of road behind the car.
    yield block(0,radius*.82,0,width*.58,radius*.91,length*.801,.83)
    if source=='raptor':
        # At 4.6 mm diameter the original whip is narrower than the seam
        # weld. Keep a simple tapered mast on the donor's actual base.
        yield block(-.785,1.477,1.422,.003,.724,.003,.78)
    if source in ('defender','raptor'):
        for side in (-1,1):
            yield block(side*(spec['hub']+.107),.277,0,.0825,.044,(spec['wb']-.9)*.5)
    if source=='cyber':
        yield block(0,.787,-1.952,.7425,.022,.78)
        if level==0:
            for i in range(-9,10):
                yield block(.073*i,.809,-1.952,.015,.008,.764)
    if source in empty_cabins:
        # Sparse shell-only imports need an interior behind the glazing.
        y = roof-.513
        yield block(0,y-.244,seat-.24,width*.69,.244,.81,.94)
        yield block(0,y-.07,seat+.434,width*.655,.111,.176,.94)
        if source in ('cx5','a8','volvo','defender','xc90','jetta'):
            yield block(0,y-.176,-.875,width*.677,.19,.154,.89,-.03)
            yield block(0,y-.107,-1.327,width*.627,.056,.342)
        for side in (-1,1):
            u = side*width*.405
            yield block(u,y-.189,seat-.149,.202,.388,.073,.86,-.066)
            yield block(u,y+.167,seat-.232,.125,.176,.066,.86,-.009)
    # Reuse the garage's plate bracket and UV artwork. A subdivided plate
    # bends under the same deformation field as its bumper.
    y,z,_,depth = fittings[source][4:8]
    if y and z:
        if source in mirrored:
            y -= .081
        z -= (.004,.011,.024)[level]
        yield block(0,y-.081,z+depth*.5,.199,.162,depth*.5)
        cols,rows = ((3,2) if level==0 else (1,1))
        uv = np.array([(j/cols,k/rows,0) for k in range(rows+1) for j in range(cols+1)])
        # At long range a few millimetres can quantize to the same depth
        # as the bracket. Keep the face in front of it in the depth buffer.
        clearance = (.002,.005,.015)[level]
        points = uv*[.377,-.144,0]+[-.1885,y+.072,z-clearance]
        faces = []
        for j in range(cols):
            for k in range(rows):
                u = j+k*(cols+1)
                faces.extend([[u,u+1,u+cols+2],[u,u+cols+2,u+cols+1]])
        yield points,np.array(faces),np.full(len(faces),6),uv


def encode(mesh):
    p,f,m,n = [],[],[],[]
    offset = 0
    for v,faces,material,norm in mesh:
        p.append(v)
        f.append(faces+offset)
        m.append(material)
        n.append(norm)
        offset += len(v)
    p,f,m,n = np.vstack(p),np.vstack(f),np.concatenate(m),np.vstack(n)
    # Pack UVs and lamp data verbatim. A closed seam may have cancelling
    # face normals; give those few lit vertices a stable radial normal.
    lit = np.unique(f[m<6])
    bad = lit[np.linalg.norm(n[lit],axis=1)<.5]
    n[bad] = unit(p[bad]-[0,.7,0])
    assert np.all(np.isfinite(p)) and np.all(np.isfinite(n)) and np.max(np.abs(p))<8.
    raw = (struct.pack('<HH',len(p),len(f)) + np.rint(p*4000).astype('<i2').tobytes()
           + np.rint(n*126).astype('i1').tobytes()+f.astype('<u2').tobytes()+m.astype('u1').tobytes())
    return raw,len(p),len(f)


def reduce_asset(source):
    v,f,m,w,n,lights = geometry(source)
    ret = []
    for level,budget in enumerate((9650,3050,980)):
        accessories = [*lamps(source,lights,level),*trim(source,level)]
        while True:
            pts,faces,mat,keep = decimate(v,f,m,w,budget)
            pts,faces,norm = body_normals(pts,faces,mat,n[keep])
            raw,vertices,triangles = encode([(pts,faces,np.where(mat==6,2,mat),norm),*accessories])
            if vertices<=10000 and len(raw)<=160000:
                break
            budget = int(budget*.91)
            assert budget>1200
        ret.append(raw)
        print(source,level,vertices,triangles,len(raw),np.bincount(mat,minlength=7),flush=True)
    return ret


def main():
    public = {}
    payload = bytearray(b'STR1')
    for src in ids:
        close,normal,far = reduce_asset(src)
        public[src] = [b64encode(model).decode() for model in (normal,far)]
        payload += struct.pack('<I',len(close))+close
    pathlib.Path('src/roadfleet.js').write_text(
        '// Generated by tools/traffic_models.py. Credits in docs/Real-Cars.md.\n'
        'const npcCabins='+json.dumps(cabins)+'\nconst npcBodies='+json.dumps(public,indent=1)+'\n')
    data = gzip.compress(payload,compresslevel=6,mtime=0)
    for folder in ('dist/vehicles','vehicles'):
        pathlib.Path(folder,'streets.bin').write_bytes(data)


if __name__=='__main__':
    main()

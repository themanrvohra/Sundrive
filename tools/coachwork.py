"""Rebuild authored compact assets from the catalogue. See docs/Coachwork.md."""
from sundrive_import import *
import csv
import io
import traceback

def rows():
    with open("tools/model-fits.csv") as f:
        for r in csv.reader(f):
            if not r or r[0].startswith("#"):continue
            assert len(r)==24,(len(r),r)
            yield dict(zip('key id name base paint motor mass kw limit share category length width body glass chrome lens cabin exclude front rear plate badge sound'.split(),r))

def mesh_simplify(v,f,budget):
    if budget>=len(f):return f
    lib=ct.CDLL(os.environ.get('MESHOPT_LIB','./work/libmesh.so'))
    func=lib.meshopt_simplify
    n,ptr=ct.c_size_t,ct.c_void_p
    func.argtypes=[ptr,ptr,n,ptr,n,n,n,ct.c_float,ct.c_uint,ptr]
    func.restype=n
    pos=np.ascontiguousarray(v,dtype='f4')
    faces=np.ascontiguousarray(f,dtype='u4')
    out=np.empty_like(faces)
    k=func(out.ctypes.data,faces.ctypes.data,faces.size,pos.ctypes.data,len(pos),12,budget*3,.017,0,None)
    return out[:k//3]

def packed(flag,color,v,f,n):
    used,indices=np.unique(f,return_inverse=True)
    indices=indices.reshape(-1,3)
    p=np.rint(v[used]*10000)
    assert np.max(abs(p))<32767, (flag,color,p.min(0),p.max(0))
    assert len(p)<=65535 and len(f)<=65535
    data=struct.pack('<IIHH',flag,color,len(p),len(f))+p.astype('<i2').tobytes()
    if flag & 4096:data+=np.rint(norm(n[used])*127).astype('i1').tobytes()
    return data+indices.astype('<u2').tobytes()

def reindex(v,f,m,n):
    used,i=np.unique(f,return_inverse=True)
    return v[used],i.reshape(-1,3),m,n[used]

def detect(v,length,typ):
    # Side profile tire samples just above each of the four contact patches.
    x,y,z=v.T
    wheels=[];rads=[]
    for s in [-1,1]:
        x,y,z=v.T
        a=v[(s*z>length*.12)&(abs(x)>.5)&(y<.055)]
        if len(a)<3:raise ValueError('no tire contact points')
        z0=np.median(a[:,2])
        cycles=np.arange(.22,.502,.002)
        x,y,z=v.T
        cluster=(abs(z-z0)<.34)&(abs(x)>.55)&(y<.142)
        y,z=y[cluster],z[cluster]
        # Vote for a radius, using the fact that the tire touches y=0.
        k=(y>.008)
        vals=((z[k]-z0)**2+y[k]**2)/(2*y[k])
        hist=np.histogram(vals,bins=cycles)[0]
        
        r=cycles[np.argmax(gaussian_filter1d(hist.astype(float),2)*np.exp(-.5*((cycles[:-1]-(.363 if typ=='U' else .336))/.06)**2))]+.001
        x,y,z=v.T
        cluster=(abs(z-z0)<.49)&(abs(x)>.57)&(y<.84)
        y,z=y[cluster],z[cluster]
        # Refit once to account for sparse contact patches.
        for _ in range(5):
            err=np.abs(np.hypot(y-r,z-z0)-r)
            selected=err<.016
            c=np.column_stack([2*y[selected],2*(z[selected]-z0)])
            b=y[selected]**2+(z[selected]-z0)**2
            if len(c)<9:break
            r,shift=np.linalg.lstsq(c,b,rcond=None)[0]
            z0+=shift
        wheels.append(z0);rads.append(r)
    return wheels, rads

def fit(c):
    k=c['key']
    v,f,m,n,materials,names=read(work/(k+'.glb'))
    def ids(key):return [int(t) for t in c[key].split()]
    if c['exclude']:
        keep=~np.isin(m,ids('exclude'))
        v,f,m,n=reindex(v,f[keep],m[keep],n)
    length=float(c['length']);width=float(c['width'])
    v,n=align(v,n,abs(length),length<0)
    stock=np.isin(m,ids('body'))
    panel=v[f[stock].ravel()]
    # Center mirrors about the body, excluding detached artist signatures.
    x0=(panel[:,0].max()+panel[:,0].min())*.5
    v[:,0]-=x0
    aonside=(abs(v[:,0])<width*1.35)
    if not np.all(aonside):
        keep=aonside[f].all(1)
        v,f,m,n=reindex(v,f[keep],m[keep],n)
    centers,radii=detect(v,abs(length),c['category'])
    forced={"bravo":.282,"lp500":.305,"silverado":.37,"charger":.344,"mirage":.29,"ek9":.296,"continental":.35,"model3":.343,"countach":.344,"veyron":.34,"procar":.31,"roadster":.335,"escalade":.403,"r8lms":.344,"ext":.40, "bronco":.423,"gls":.383,"kona":.357,"ghost":.383,"lc500":.336,"gtblack":.34,"rogue":.355,"grsupra":.336,"jetta":.311,"chiron":.374,"pt":.32}
    if c["id"] in forced: radii=[forced[c["id"]]]*2
    wb=centers[1]-centers[0];r=sum(radii)/2
    v[:,2]-=sum(centers)/2
    x,y,z=v.T
    # Measure outside edges of source tires at shoulder height.
    low=(y<r*1.60)&(abs(abs(z)-wb*.5)<r*.73)&(abs(x)>.5)
    shoulder=np.percentile(abs(x[low]),97)
    hub=min(width-.133,shoulder-.124)
    print(c['id'],round(wb,3),[round(float(q),3) for q in radii],round(hub,3),np.round(v.min(0),3),np.round(v.max(0),3),flush=True)
    assert 1.8<wb<3.85 and .207<r<.55 and .47<hub<=1,(centers,radii,hub)
    # Retain arch liners, discard original tires/rims/calipers.
    ctr=v[f].mean(1)
    x,y,z=ctr.T
    radius=np.where(z>0,radii[1],radii[0])
    wheel=(abs(x)>hub-.24)&(np.hypot(y-radius,abs(z)-wb*.5)<radius+.012)
    valid=(~wheel)&(y>.027)
    v,f,m,n=reindex(v,f[valid],m[valid],n)
    # A few two-sided exports store a second, coincident dark back panel
    # with a different material. Collapse these across material boundaries
    # before simplifying so independent decimation cannot produce flicker.
    if c['id'] in ('murano','i30','f150','baja','silverado'):
        priority=np.zeros(len(m),dtype='i1')
        for rank,kind in enumerate(('cabin','chrome','lens','glass','body'),1):
            priority[np.isin(m,ids(kind))]=rank
        order=np.argsort(-priority,kind='stable')
        _,vertex=np.unique(np.rint(v*10000).astype('i4'),axis=0,return_inverse=True)
        signature=np.sort(vertex.reshape(-1)[f],axis=1)
        _,first=np.unique(signature[order],axis=0,return_index=True)
        unique=order[first]
        v,f,m,n=reindex(v,f[unique],m[unique],n)
    # Remove very small old hub remnants without deleting disconnected trim.
    groups={}
    for label in np.unique(m):
        mat=materials[label]
        title=mat.get('name','')
        if label in ids('body'):key=(4096,0xffffff)
        elif label in ids('glass'):key=(12288,0x263347)
        elif label in ids('chrome'):key=(69632,0xa9a9af)
        elif label in ids('cabin'):key=(69632,0x413941)
        elif label in ids('lens'):key=(69632,0x67131e)
        elif re.search('carbon',title,re.I):key=(20480,0x191a1e)
        elif re.search('metal|chrome|alumi|silver|brushed',title,re.I):key=(69632,0x9599a0)
        elif re.search('leather|uphol|seat',title,re.I):key=(69632,0x413941)
        elif re.search('backlight|rear.lamp|tail|rear.light|brake.light',title,re.I):key=(69632,0x67131e)
        else:key=(69632,0x1b1c23)
        groups.setdefault(key,[]).append(int(label))
    # Drop coincident redundant faces, then retain original normals on hard edges.
    entries=[]
    for (flag,color),labels in groups.items():
        cuts=np.isin(m,labels)
        vv,ff,_,nn=reindex(v,f[cuts],m[cuts],n)
        p=np.rint(vv*10000).astype('i4')
        _,take,map_=np.unique(p,axis=0,return_index=True,return_inverse=True)
        ff=map_.reshape(-1)[ff]
        ff0=np.sort(ff,axis=1)
        ff=ff[(ff0[:,1]>ff0[:,0])&(ff0[:,2]>ff0[:,1])]
        _,keep=np.unique(np.sort(ff,axis=1),axis=0,return_index=True)
        ff=ff[keep]
        if not len(ff):continue
        vv=vv[take];nn=nn[take]
        entries.append((flag,color,vv,ff,nn))
    # Budget prioritizes silhouette, paint, glazing and lamp optics, then trim.
    scores=[len(f)**.78*(2.75 if fl==4096 else .82 if cl==0x413941 else 1) for fl,cl,v,f,n in entries]
    weights=np.array(scores)/sum(scores)
    amounts=np.array([len(f) for fl,cl,v,f,n in entries])
    budget=min(48700,amounts.sum())
    while True:
        counts=np.minimum(amounts,np.rint(weights*budget).astype(int))
        if counts.sum()>47000 or (counts==amounts).all() or budget>200000:break
        budget*=1.16
    result=bytearray();total=0
    for (flag,color,vv,ff,nn),target in zip(entries,counts):
        ff=mesh_simplify(vv,ff,max(64,int(target)))
        if len(ff)==0:continue
        total+=len(ff)
        # Repair missing normals at source seams.
        missing=np.linalg.norm(nn,axis=1)<.0001
        if np.any(missing):
            p=vv[ff]
            normals=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
            for j in range(3):
                np.add.at(nn,ff[:,j],normals)
        result+=packed(flag,color,vv,ff,nn)
    assert total<76900,total
    obj={'wb':round(wb,4),'radius':round(r,4),'hub':round(hub,4),'width':width,'len':round(abs(length)/2,3)}
    (work/(c['id']+'.raw')).write_bytes(gzip.compress(result,compresslevel=4,mtime=0))
    (work/(c['id']+'.fit')).write_text(json.dumps(obj))

def main():
    for c in rows():
        if sys.argv[1:] and c['id'] not in sys.argv[1:]:continue
        if (work/(c['id']+'.raw')).exists() and not sys.argv[1:]:continue
        try:fit(c)
        except Exception as e:print('ERROR',c['id'],str(e),flush=True);traceback.print_exc()
if __name__=='__main__':main()


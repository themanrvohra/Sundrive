"""Build the mixed woodland and dune specimens. Run from repository root.

python tools/botany_v28.py --fetch             # fetch and verify CC0 sources, then refresh
python tools/botany_v28.py                     # refresh this section in botany.bin
python tools/botany.py                         # or rebake both catalogs

The standalone route only requires the existing v27/v28 botanical catalog and
the input files in botany_sources.json. Byte ranges skip unneeded alternate
specimens, individual needles and unused UV data in the glTF buffers.
Dependencies: Pillow, NumPy, SciPy and fast-simplification (tested on 0.2.0).
"""
from pathlib import Path
from urllib.request import urlopen, Request
import argparse, json, struct, hashlib
from PIL import Image, ImageDraw
import numpy as np
from scipy.cluster.vq import kmeans2
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree
import fast_simplification as fs

sources=json.loads(Path(__file__).with_name('botany_sources.json').read_text())['assets']
D=Path('scans')
def fetch():
    D.mkdir(parents=True,exist_ok=True)
    for record in sources.values():
        for name,item in record['files'].items():
            path=D/name
            if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest()==item['sha256']: continue
            headers={'User-Agent':'SunDrive vegetation build'}
            if 'range' in item: headers['Range']='bytes='+item['range']
            with urlopen(Request(item['url'],headers=headers),timeout=120) as f:
                if 'range' in item and f.status!=206: raise ValueError('Need HTTP ranges for '+name)
                data=f.read()
            if hashlib.sha256(data).hexdigest()!=item['sha256']: raise ValueError('Source changed for '+name)
            path.write_bytes(data)
            print(name)

def attr(key,part=0,index=0,which='POSITION'):
    data=json.loads((D/(key+'.gltf')).read_text())
    p=data['meshes'][index]['primitives'][part]
    a=data['accessors'][p['indices'] if which=='index' else p['attributes'][which]]
    v=data['bufferViews'][a['bufferView']]
    offset=v.get('byteOffset',0)+a.get('byteOffset',0)
    length=v['byteLength']
    typ={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
    cols={'POSITION':3,'TEXCOORD_0':2,'index':1}[which]
    shape=(a['count'],cols) if cols>1 else (a['count']//3,3)
    for name,r in sources[key]['files'].items():
        if 'range' in r:
            start,end=map(int,r['range'].split('-'))
            if offset<start or offset+length>end+1: continue
        elif name.endswith('.bin'): start=0
        else: continue
        return np.memmap(D/name,mode='r',offset=offset-start,dtype=typ,shape=shape)
    raise ValueError(key+' missing range')

# One 512 px layer replaces a synthetic leaf layer. Palmetto fans, wildflowers
# and alpha-tested leaves share the palette but not their UVs.
tiles={
 'grass_bermuda_01':(0,0,256,256),
 'jacaranda_tree_leaves':(256,0,256,128),
 'island_tree_02_leaves':(256,128,256,128),
 'bermuda_sod':(0,256,256,128),
 'flower_gazania':(384,256,128,128),
 'shrub_sorrel_01':(0,384,128,128),
 'crystalline_iceplant':(128,384,128,128),
 'shrub_04':(256,384,128,128),
 'periwinkle_plant':(384,384,128,128)
}
def sprig(img,mask):
    # Source UVs are separate, life-size leaves. Assemble them around a
    # sub-branch before mip generation, so even the far LOD has a stem.
    result=Image.new('RGBA',(768,384),(0,0,0,0))
    draw=ImageDraw.Draw(result)
    rng=np.random.default_rng(458)
    def leaf(x,y,angle,length,index):
        x0,x1=[(0,164),(166,360),(370,542),(544,729),(744,962)][index]
        part=img.crop((x0,0,x1,443)).convert('RGBA')
        part.putalpha(mask.crop((x0,0,x1,443)))
        part=part.resize((round(length*.46),length),Image.Resampling.LANCZOS)
        part=part.rotate(angle-90,Image.Resampling.BICUBIC,expand=True)
        result.alpha_composite(part,(round(x-part.width*.5),round(y-part.height*.5)))
    draw.line((0,200,245,197,451,165,686,183),fill=(110,87,47),width=6)
    for x in range(85,586,116):
        for side in [1,-1]:
            y=196-x*.036
            p,q=x+158,y+side*rng.uniform(91,125)
            draw.line((x,y,p,q),fill=(103,78,43),width=4)
            for j in range(5):
                a=(j+.43)/5
                angle=(19+54*(j%2)-8*rng.random())*side
                leaf(x+(p-x)*a,y+a*(q-y)-side*15*(j%2),-angle,int(rng.uniform(122,196)),int(rng.integers(0,5)))
    leaf(654,181,2,178,1)
    return result.convert('RGB'),result.getchannel('A')

def bermuda_sod():
    """Layer the photographed runners into a strip for medium distances."""
    src=Image.open(D/'grass_bermuda_01_diff_1k.jpg').convert('RGBA')
    src.putalpha(Image.open(D/'grass_bermuda_01_alpha_1k.jpg').convert('L'))
    mask=Image.new('RGBA',(768,384),(0,0,0,0))
    rng=np.random.default_rng(919)
    # Trim to four intact clusters on the source sheet.
    cutouts=[src.crop(p) for p in [(9,316,232,610),(276,296,482,584),
                                   (467,292,716,601),(741,298,1007,614)]]
    for j in range(96):
        t=rng.uniform(.04,.96)
        h=int(rng.uniform(136,354)*(.58+.42*np.sin(t*np.pi)))
        w=int(h*rng.uniform(.57,1.08))
        sprig=cutouts[j%4].resize((w,h),Image.Resampling.LANCZOS)
        sprig=sprig.rotate(rng.uniform(-24,24),Image.Resampling.BICUBIC)
        mask.alpha_composite(sprig,(round(t*768-w*.5),408-h))
    return mask.convert('RGB'),mask.getchannel('A')

def atlas(out):
    canvas=np.zeros((512,512,4),np.uint8)
    # With a 128px allotment tiny per-triangle UV islands in the bark
    # create seams. Sample world-projected bark on the scanned wood in
    # the game. Reassign the two vacant UV cells to the dense grass.
    for key,(u,v,w,h) in tiles.items():
        if key=='bermuda_sod':
            img,mask=bermuda_sod()
        else:
            img=Image.open(D/(key+'_diff_1k.jpg')).convert('RGB')
            alpha=D/(key+'_alpha_1k.jpg')
            mask=Image.open(alpha).convert('L') if alpha.exists() else Image.new('L',img.size,255)
        if key=='jacaranda_tree_leaves':
            img=img.crop((157,0,1024,498))
            mask=mask.crop((157,0,1024,498))
        if key=='island_tree_02_leaves':
            img,mask=sprig(img,mask)
        # Remove the black matte in source cutouts before filtering.
        colors=np.asarray(img)
        m=np.asarray(mask)
        indices=distance_transform_edt(m<105,return_distances=False,return_indices=True)
        img=Image.fromarray(colors[tuple(indices)])
        arr=np.zeros((h-6,w-6,4),np.uint8)
        size=(w-6,h-6)
        light=1.9 if key in ('bermuda_sod','grass_bermuda_01') else 1.43
        rgb=np.asarray(img.resize(size,Image.Resampling.LANCZOS),float)
        arr[:,:,:3]=np.clip((rgb-64)*light+64*1.25,0,255)
        if key in ('bermuda_sod','grass_bermuda_01'):
            # Soft, golden blade tips over cool shaded roots.
            vshade=np.linspace(1.18,.75,h-6)[:,None,None]
            arr[:,:,:3]=np.clip((rgb*.98+[54,69,29])*vshade,0,255)
        threshold=58 if key=='grass_bermuda_01' else 87 if key.endswith('leaves') else 114
        arr[:,:,3]=np.asarray(mask.resize(size,Image.Resampling.LANCZOS))>threshold
        canvas[v:v+h,u:u+w]=np.pad(arr,((3,3),(3,3),(0,0)),mode='edge')
    # A curved saw-palmetto leaf split into sunlit radial pleats occupies
    # the last available UV square.
    fan=Image.new('RGBA',(512,512),(117,147,81,8))
    draw=ImageDraw.Draw(fan)
    rng=np.random.default_rng(641)
    for i in range(38):
        t=(i-18.5)/19
        tip=503-rng.integers(2,53)-int(100*t*t)
        x=256+t*242
        y=502-tip
        c=rng.uniform(.78,1.18)
        for j in (-1,1):
            col=tuple(np.clip(np.array([162,188,142])*c*(.84 if j==1 else 1.03),0,255).astype(int))
            draw.polygon([(256,507),(x,y),(x+j*6.86,y+23),(256+t*117+j*4,262)],fill=col)
        draw.line((256,507,x,y),fill=(165,184,143),width=1)
    folded=np.asarray(fan.resize((128,128),Image.Resampling.LANCZOS)).copy()
    folded[:,:,3]=(folded[:,:,3]>74)
    canvas[256:384,256:384]=folded
    palette=Image.fromarray(canvas[:,:,:3]).quantize(128,dither=Image.Dither.NONE)
    rgb=np.array(palette.getpalette(),dtype='u1')[:384].reshape(128,3)
    colors=np.tile(rgb,(2,1))
    out.extend(np.c_[colors,np.repeat([8,255],128)].astype('u1').tobytes())
    out.extend((np.asarray(palette)+(canvas[:,:,3]>=1).astype(np.uint8)*128).astype('u1').tobytes())

def simplify(v,f,n):
    p,inv=np.unique(np.round(v,6),return_inverse=True,axis=0)
    q=inv.reshape(-1)[f]
    return fs.simplify(p.astype('f8'),q.astype('i4'),target_count=n,agg=8)

def ground_mesh(key,index,n):
    v=attr(key,0,index)
    f=attr(key,0,index,'index')
    if key in ('tree_stump_02','dead_tree_trunk_02','rock_moss_set_01'):
        x,p=simplify(v,f,n)
        return x,p,None
    t=attr(key,0,index,'TEXCOORD_0')
    if key=='shrub_04':
        # One free-standing specimen from a sheet of four separate plants.
        mask=v[:,0]>-.064
        keep=np.all(mask[f],axis=1)
        f=np.cumsum(mask)[f[keep]]-1
        v=v[mask];t=t[mask]
    if n and len(f)>n:
        x,p=simplify(v,f,n)
        # A triangle must not sample across atlas islands. Reconstruct UVs
        # on the original island closest to the reduced triangle centre.
        near=cKDTree(v[f].mean(1)).query(x[p].mean(1))[1]
        target=t[f[near]].mean(1)
        dist,idx=cKDTree(v).query(x,k=6)
        uv=t[idx[p]]
        cost=np.linalg.norm(uv-target[:,None,None,:],axis=3)+dist[p]*14
        picked=np.take_along_axis(uv,cost.argmin(2)[:,:,None,None],axis=2).reshape(-1,2)
        merged,indices=np.unique(np.c_[x[p.ravel()],picked],axis=0,return_inverse=True)
        v,t,f=merged[:,:3],merged[:,3:],indices.reshape(-1,3)
    a,b,w,h=tiles[key]
    return v,f,(np.array([a+3,b+3])+np.clip(t,0,1)*[w-6,h-6])/512

def boughs(key):
    """Bin measured branch tips into whorls and trace the real trunk centre."""
    sap=key=='pine_sapling_medium'
    f=attr(key).astype(float)
    h=f[:,1].max()
    f/=h
    w=attr(key,0 if sap else 1).astype(float)/h
    rings=[]
    for j,y in enumerate([-.024,.012,.072,.21,.36,.515,.66,.795,.91,.986]):
        q=w[np.abs(w[:,1]-max(.0,min(y,.835)))<(.043 if sap else .012)]
        q=q[np.linalg.norm(q[:,[0,2]],axis=1)<(.042 if sap else .056)]
        pos=np.median(q[:,[0,2]],axis=0) if len(q) else np.array([0.,0.])
        radius=np.quantile(np.linalg.norm(q[:,[0,2]]-pos,axis=1),.59) if len(q) else .013
        radius=np.clip(radius,.011,.024)*(1-y**3)
        rings.append([pos[0],y,pos[1],radius*(1.56 if not j else 1.0)])
    rings=np.array(rings)
    N=6
    pts=[];faces=[]
    for i,(x,y,z,r) in enumerate(rings):
        for j in range(N):
            ang=j*2*np.pi/N
            pts.append([x+r*np.sin(ang),y,z+r*np.cos(ang)])
            if i:
                b=i*N+j
                c=i*N+(j+1)%N
                faces.extend([[b-N,c-N,b],[b,c-N,c]])
    a=np.arctan2(f[:,0],f[:,2])
    r=np.linalg.norm(f[:,[0,2]],axis=1)
    start=.09 if sap else f[:,1].min()
    crowns=[]
    for i in range(11):
        selected=np.floor((f[:,1]-start)/(1-start)*10.999)==i
        radial=(a+i*2.4)%(2*np.pi)
        for j in range(7):
            sector=selected&(np.floor(radial*7/(2*np.pi))==j)&(r>.027)
            if not sector.any(): continue
            tip=f[np.argmax(r*sector)]
            y=tip[1]+(.017 if key=='fir_tree_01' else -.014)
            root=[np.interp(y,rings[:,1],rings[:,0]),y,np.interp(y,rings[:,1],rings[:,2])]
            crowns.append([*tip,*root])
    return np.array(pts),np.array(faces),np.array(crowns)

def append_woodland(base):
    out=bytearray(base)
    ident=28
    def add(x,p,t=None,crown=()):
        nonlocal ident
        assert len(x)<65536 and len(p)<65536 and np.max(p)<len(x)
        assert np.abs(x).max()<4
        out.extend(struct.pack('<4H',len(x),len(p),int(t is not None),len(crown)))
        out.extend(np.rint(x*8192).astype('<i2').tobytes())
        if t is not None:out.extend(np.rint(t*65535).astype('<u2').tobytes())
        out.extend(p.astype('<u2').tobytes())
        out.extend(np.rint(np.array(crown)*8192).astype('<i2').tobytes())
        print(ident,len(x),len(p),len(crown))
        ident+=1
    for key,i in [('jacaranda_tree',1),('island_tree_02',0)]:
        verts,faces=attr(key,i),attr(key,i,0,'index')
        samples=attr(key,i+1)[::127]
        scale=samples[:,1].max()
        c,_=kmeans2(samples/scale,58,iter=10,minit='++',seed=376)
        if not i:c[:,[0,2]]*=.75
        for target in (312,94):
            x,p=simplify(verts,faces,int(target*(1.89 if i else 1.06)))
            # The source has paired inside and outside faces. Both paths
            # rasterize two-sided geometry so preserve one triangle only.
            _,first=np.unique(np.sort(p,axis=1),axis=0,return_index=True)
            p=p[np.sort(first)]
            x/=scale
            if not i:x[:,[0,2]]*=.75
            add(x,p,crown=np.c_[c,x[cKDTree(x).query(c)[1]]])
    for key in ('pine_tree_01','fir_tree_01','pine_sapling_medium'):
        x,p,c=boughs(key)
        add(x,p,crown=c)
    for key,i,n in [('tree_stump_02',0,267),('dead_tree_trunk_02',0,332),('rock_moss_set_01',0,179),
                    ('rock_moss_set_01',2,143),('flower_gazania',0,None),('shrub_sorrel_01',1,275),
                    ('crystalline_iceplant',3,332),('shrub_04',0,373),('grass_bermuda_01',1,None),
                    ('grass_bermuda_01',7,None),('grass_bermuda_01',11,None),('grass_bermuda_01',14,None),
                    ('grass_bermuda_01',19,None),('periwinkle_plant',1,323)]:
        add(*ground_mesh(key,i,n))
    print('Added geometry',len(out)-len(base))
    tex=len(out)
    atlas(out)
    out.extend(struct.pack('<II4s',len(base),tex,b'FR28'))
    return out

if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--source',default='scans',type=Path)
    args.add_argument('--fetch',action='store_true')
    args.add_argument('--output',default=Path('src/botany.bin'),type=Path)
    opts=args.parse_args()
    D=opts.source
    if opts.fetch:fetch()
    base=Path('src/botany.bin').read_bytes()
    if base[-4:]==b'FR28':base=base[:struct.unpack_from('<I',base,len(base)-12)[0]]
    opts.output.write_bytes(append_woodland(base))

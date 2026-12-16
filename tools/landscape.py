"""Bake the CC0 Sundrive landscape atlas and compress its botanical assets.

Run from repository root. Needs Pillow with WebP, NumPy, SciPy, fast-simplification.
Cached input files in scans/ are not needed for the web build.
"""
from pathlib import Path
from PIL import Image
from fixtures import fixtures
import numpy as np
from scipy import ndimage
root=Path('scans')
root.mkdir(exist_ok=True)
def bake():
    atlas=Image.new('RGBA',(2048,3072))
    def insert(i,img):
        if not isinstance(img,Image.Image): img=Image.fromarray(np.clip(img,0,255).astype('uint8'))
        atlas.paste(img,(512*(i%4),512*(i//4)))
    def read(key,size=512):
        src=Image.open(root/(key+'.jpg')).convert('RGB')
        return np.asarray(src.resize((size,size),Image.Resampling.LANCZOS),np.float32)
    def delta(data):
        return data-data.mean((0,1))
    def levels(data,mid,spread,limit=3):
        s=delta(data)
        return np.array(mid)+np.clip(s/s.std((0,1)),-limit,limit)*spread
    def shade(key,amount=1):
        n=read(key+'_nor_gl');t=(n[:,:,0]*.6-n[:,:,1]*.8)
        return amount*(t-t.mean())[:,:,None]
    def distance(a,b=3):
        return ndimage.gaussian_filter(a,(b,b,0),mode='wrap')
    def grit(key,scale=2):
        s=read(key,512//scale)
        return np.tile(delta(s),(scale,scale,1))
    def pack(key,key2,w):
        normals=read(key+'_nor_gl')[:,:,:2]*w+read(key2+'_nor_gl')[:,:,:2]*(1-w)
        detail=read(key+'_arm')*w+read(key2+'_arm')*(1-w)
        out=np.empty((512,512,4))
        out[:,:,:2]=levels(normals,128,21)
        out[:,:,2]=levels(detail,199,25)[:,:,1]
        # Atlas alpha is for cutouts. Ambient occlusion is baked into the albedo.
        out[:,:,3]=255
        return out
    # The camera sees approximately 6 m of tarmac per tile. Aerial macro wear
    # sits over finer, angular aggregate to keep seams from dominating at speed.
    a=read('aerial_asphalt_01');b=read('asphalt_07')
    worn=read('worn_asphalt');lane=read('asphalt_pit_lane')
    shards=delta(.52*worn+.48*lane)+.34*shade('worn_asphalt')+.39*shade('asphalt_pit_lane')
    tar=levels(delta(a)*.37+delta(b)*1.05+.25*shade('asphalt_07')+.56*grit('asphalt_track')+.67*shards,[73,73,75],13,4.5)
    tar*=np.clip(.68+read('asphalt_07_arm')[:,:,:1]*.00139,.79,1.05)
    insert(0,tar)
    relief=pack('asphalt_07','aerial_asphalt_01',.79)
    relief[:,:,:2]=.73*relief[:,:,:2]+.27*levels(read('asphalt_pit_lane_nor_gl')[:,:,:2],128,23)
    relief[:,:,2]=.66*relief[:,:,2]+.34*levels(read('clean_asphalt_Rough'),198,31)[:,:,0]
    insert(1,relief)
    cement=read('brushed_concrete');tiles=read('concrete_pavement_02')
    pavement=levels(delta(tiles)*.97+delta(cement)*.68+.27*delta(read('gravel_embedded_concrete_02'))+.34*shade('concrete_pavement_02')+.23*shade('gravel_embedded_concrete_02'),[164,161,155],17)
    insert(2,pavement)
    insert(3,pack('concrete_pavement_02','brushed_concrete',.81))
    grass=read('grass_ground')
    straw=read('sparse_grass')
    litter=read('withered_grass')
    track=read('grass_path_3')
    layer=.84*delta(grass)+.55*grit('sparse_grass')+shade('grass_ground',.32)+.62*delta(track)+.38*delta(litter)
    insert(4,levels(layer-.63*distance(layer,14),[176,184,154],[30,27,24]))
    insert(5,levels(delta(straw)+.56*grit('leafy_grass')+delta(grass)*.6,[84,121,56],[23,23,14]))
    # Only use PBR albedo, never non-CC0 preview renders from the catalog.
    sand=read('coast_sand_02');y,x=np.indices(sand.shape[:2])
    dune=distance(delta(sand),14)[:,:,1]
    ripple=np.sin(y*.25771+np.cos(.012271846*x*4)+dune*.28)*3.9
    sand=levels(.37*delta(sand)+.47*grit('sand_02')+shade('coast_sand_02',.17)+.32*delta(read('coast_sand_03'))+
                .46*delta(read('damp_beach_sand_02'))+.39*delta(read('aerial_sand'))+.35*shade('aerial_sand')+.44*ripple[:,:,None],[215,189,150],17)

    # Keep high-frequency grains. Larger exposure drift in the source can
    # turn short repeating tiles into visible stripes when viewed aloft.
    sand=levels(sand-.87*distance(sand,18),[202,181,149],15)
    insert(6,sand)
    insert(7,levels(delta(read('rock_face_04'))+shade('rock_face_04',.34)+.32*grit('low_tide_rocks')+.15*shade('low_tide_rocks'),[145,137,130],35))
    insert(8,levels(delta(read('tree_bark_03'))+shade('tree_bark_03',.4),[154,146,129],40))
    insert(9,levels(delta(read('palm_bark'))+.8*shade('palm_bark'),[152,136,125],33))
    insert(10,levels(read('brick_wall_08'),[191,178,162],25))
    insert(11,levels(read('dark_brick_wall')+.16*shade('dark_brick_wall'),[161,114,87],32))
    insert(12,levels(read('concrete_tile_facade'),[149,156,164],16))
    # Doorways and furnishings have duplicated edge pixels for the mip levels.
    city=Image.new('RGB',(512,512),(94,86,80))
    for name,index,part,count,tex,u,v,size in fixtures:
        a=read(tex+'_diff_1k',size-8)
        tile=np.pad(np.clip(a*1.28+2,0,255).astype(np.uint8),((4,4),(4,4),(0,0)),mode='edge')
        city.paste(Image.fromarray(tile),(u,v))
    # Reuse the last unused corner to feed the existing 128px roof layer.
    slates=levels(read('grey_roof_tiles_02')+.35*shade('grey_roof_tiles_02'),[162,157,153],39)
    city.paste(Image.fromarray(np.clip(slates,0,255).astype(np.uint8)).resize((128,128),Image.Resampling.LANCZOS),(384,384))
    insert(13,city)
    # Leaf textures share one draw layer. Duplicate edge colors into the
    # transparent pixels so trilinear filtering never introduces dark seams.
    cover=Image.new('RGBA',(512,512))
    for i,key in enumerate(['shrub_03','fern_02','flower_ursinia','grass_medium_02']):
        a=Image.open(root/(key+'_alpha.jpg')).convert('L').resize((250,250),Image.Resampling.LANCZOS)
        color=read(key+'_diff_1k',250)
        alpha=np.asarray(a)
        dist,inds=ndimage.distance_transform_edt(alpha<74,return_indices=True)
        tex=np.zeros((250,250,4),dtype=np.uint8)
        tex[:,:,:3]=np.clip(color[tuple(inds)]*1.42+4,0,255)
        tex[:,:,3]=np.clip(alpha.astype(float)*1.44,9,255)
        cover.paste(Image.fromarray(tex),(3+256*(i%2),3+256*(i//2)))
    insert(14,cover)
    # Tangled hedge made of photographed branches with layered depth.
    mask=Image.open(root/'tree_small_02_alpha.jpg').convert('L')
    arm=Image.open(root/'tree_small_02_leaves_diff_1k.jpg').convert('RGBA')
    arm.putalpha(mask)
    branch=arm.crop((0,0,481,661))
    clump=Image.new('RGBA',(512,512),(26,39,26,255))
    rng=np.random.default_rng(922)
    for i in range(275):
        x=int(rng.random()*512); y=int(rng.random()*512); d=int(76+100*rng.random())
        twig=branch.resize((d,int(d*1.35))).rotate(int(rng.random()*360),expand=True)
        a=np.asarray(twig).astype(float)
        a[:,:,:3]*=np.array([1.5,1.55,.94])*(.61+i/220)
        twig=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
        for X in [x,x-512]:
            for Y in [y,y-512]:clump.alpha_composite(twig,(X,Y))
    insert(15,levels(np.asarray(clump)[:,:,:3].astype(float),[77,104,45],[29,33,18]))
    # One asphalt surface in the software renderer. For hardware, add a
    # separate, wider survey of road repairs and aging. It runs at a
    # different angle and pitch from the aggregate and does not repeat
    # at each lane or road segment.
    def standard(a):
        return (a-a.mean())/max(a.std(),.00001)
    def mono(key):
        return read(key)[:,:,1]
    def wrapped(signal,sigma):
        return ndimage.gaussian_filter(signal,sigma,mode='wrap')
    def unit(signal):
        return np.clip(signal,0.,1.)
    def detail(key):
        a=mono(key)
        return standard(a-wrapped(a,5))
    def band(signal,lo,hi):
        return standard(wrapped(signal,lo)-wrapped(signal,hi))
    def vec(x,y,z):
        return np.stack((x,y,z),-1)
    rng=np.random.default_rng(3322)
    y,x=np.indices((512,512),dtype=np.float32)
    rad=2*np.pi/512
    X=x*rad;Y=y*rad

    ds=mono('road_damaged_Displacement')
    patches=band(ds,1.5,28)
    repairs=unit(-.78*patches-.15)
    chips=detail('asphalt_pit_lane')*.64+detail('worn_asphalt')*.37
    old=standard(mono('road_damaged'))
    spills=unit(.54*standard(wrapped(mono('road_damaged'),6))-.49)
    coal=standard(wrapped(mono('road_damaged'),.93))
    # Narrow repaired fractures. Use the actual depth differences in the
    # scan to darken the margins, with an exposed aggregate bevel.
    dx=ndimage.sobel(ds,0,mode='wrap')
    dy=ndimage.sobel(ds,1,mode='wrap')
    split=unit(standard(wrapped(np.hypot(dx,dy),.91))*.51-.77)
    light=standard(shade('road_damaged')[:,:,0])
    # R aged surface, G loose aggregate and tar, B oil/water retention.
    insert(16,vec(128+18*coal+11*old+6*light-76*split-22*repairs,
                  132+37*chips+17*patches+6*light-56*split,
                  53+73*spills+117*repairs+52*split+13*standard(mono('asphalt_pit_lane_Rough'))))

    # Measured beach elevation plus an asymmetric dune profile. The level
    # curves, gradients and color all wrap; the slope does not jump at UV 0.
    beach=mono('aerial_sand_Displacement')
    storm=mono('coast_sand_03_Displacement')
    slow=standard(wrapped(beach,17))
    flow=Y*23-X*4+1.8*np.sin(X*2+np.cos(Y*3))+2.11*slow
    wave=np.sin(flow)+.32*np.sin(flow*2-1.68)+.09*np.sin(flow*3)
    dunes=.57*wave+.76*standard(beach)+.3*standard(storm)
    slope=read('coast_sand_03_nor_gl')[:,:,:2]-128
    drift=read('damp_beach_sand_02_nor_gl')[:,:,:2]-128
    U=standard(ndimage.sobel(dunes,1,mode='wrap'))+.008*slope[:,:,0]+.012*drift[:,:,0]
    V=standard(ndimage.sobel(dunes,0,mode='wrap'))+.008*slope[:,:,1]+.012*drift[:,:,1]
    insert(17,vec(128-33*U,128-33*V,128+38*standard(dunes)))

    # Mixed trail shoulders sampled independently from the grass layer.
    earth=read('grass_path_2')
    rock=read('brown_mud_rocks_01')
    gravel=read('gravel_road')
    transition=unit(.52+.51*standard(wrapped(mono('aerial_grass_rock_Displacement'),4)))[:,:,None]
    trail=levels(earth+shade('grass_path_2',.34),[151,132,103],36)
    clay=levels(.72*delta(rock)+.48*delta(gravel)+shade('brown_mud_rocks_01',.36),[104,87,66],27)
    insert(18,trail*(1-transition)+clay*transition)

    # A periodic wind-driven water surface. Generate its directional spectrum
    # offline. The shader advects the long and short wavelengths separately.
    ky,kx=np.meshgrid(np.fft.fftfreq(512)*512,np.fft.fftfreq(512)*512,indexing='ij')
    k=np.maximum(np.hypot(ky,kx),.0001)
    power=(.19+.81*((kx*.83+ky*.56)/k)**4)*np.exp(-(5.3/k)**2-(k/114.)**2)/k**4
    sea=np.fft.fft2(rng.normal(size=k.shape))*np.sqrt(power)
    field=lambda a:standard(np.fft.ifft2(a).real)
    u=field(1j*kx*sea);v=field(1j*ky*sea)
    crest=.56*field(sea)+.44*field(k*sea)
    insert(19,vec(128+36*u,128+36*v,128+47*standard(crest)))

    # Derive a shallow-water caustic intensity from the convergence of
    # refracted rays through a filtered version of the same height field.
    gentle=sea*np.exp(-(k/23.)**2)
    U=field(1j*kx*gentle);V=field(1j*ky*gentle)
    def convergence(s):
        yy=((y+s*V)%512).astype('int32')
        xx=((x+s*U)%512).astype('int32')
        return wrapped(np.bincount((xx+yy*512).ravel(),minlength=512*512).reshape(512,512).astype(float),1.26)
    rays=convergence(4.1)+convergence(5.4)*.41
    caustic=unit(standard(rays)*.258+.24)
    # Broad white wash with smaller receding bubble rims.
    froth=field(np.fft.fft2(rng.normal(size=k.shape))*np.exp(-(k/39.)**2)/np.maximum(k,6.)**.84)
    bubbles=wrapped(rng.normal(size=k.shape),1.58)
    rims=np.exp(-(standard(bubbles)/.37)**2)
    churn=unit(.51+.195*froth+.19*standard(rims)+.073*standard(u))
    insert(20,vec(24+220*caustic,255*churn,127+43*froth+22*standard(v)))
    atlas.save('src/landscape.webp',quality=85,method=5)
if __name__=='__main__':bake()

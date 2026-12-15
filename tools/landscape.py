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
    atlas=Image.new('RGBA',(2048,2048))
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
    tar=levels(delta(a)*.48+delta(b)*1.36+.42*shade('asphalt_07')+.68*grit('asphalt_track'),[69,70,73],14,3.8)
    tar*=np.clip(.68+read('asphalt_07_arm')[:,:,:1]*.00139,.79,1.05)
    insert(0,tar)
    insert(1,pack('asphalt_07','aerial_asphalt_01',.79))
    cement=read('brushed_concrete');tiles=read('concrete_pavement_02')
    pavement=levels(delta(tiles)*.73+delta(cement)*.71+.39*shade('concrete_pavement_02'),[161,154,144],14)
    insert(2,pavement)
    insert(3,pack('concrete_pavement_02','brushed_concrete',.81))
    grass=read('grass_ground')
    straw=read('sparse_grass')
    layer=delta(grass)*.98+.75*grit('sparse_grass')+shade('grass_ground',.38)
    insert(4,levels(layer,[176,184,148],[27,27,25]))
    insert(5,levels(delta(straw)+.56*grit('leafy_grass')+delta(grass)*.6,[80,115,54],[19,23,12]))
    # Only use PBR albedo, never non-CC0 preview renders from the catalog.
    sand=read('coast_sand_02');y,x=np.indices(sand.shape[:2])
    dune=distance(delta(sand),14)[:,:,1]
    ripple=np.sin(y*.25771+np.cos(.012271846*x*4)+dune*.28)*3.9
    sand=levels(.59*delta(sand)+.73*grit('sand_02')+shade('coast_sand_02',.26)+ripple[:,:,None],[202,184,150],13)
    insert(6,sand)
    insert(7,levels(delta(read('rock_face_04'))+shade('rock_face_04',.34),[145,137,130],35))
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
    atlas.save('src/landscape.webp',quality=85,method=5)
if __name__=='__main__':bake()

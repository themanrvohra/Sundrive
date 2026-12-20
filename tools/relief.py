"""Bake the runtime material maps. From repository root run
python tools/relief.py [--cache scans] after fetching the sources listed
in tools/scans.json. The web build only needs the resulting WebP.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter

N = 320
TAU = np.pi * 2
V, U = (np.indices((N, N)) + .5) / N
rng = np.random.default_rng(183310)
atlas = Image.new('RGB', (N*4, N*5))
scans = json.loads(Path('tools/scans.json').read_text())['assets']


def insert(i, a):
    image = Image.fromarray(np.clip(a.round(), 0, 255).astype('uint8'))
    atlas.paste(image, (N*(i % 4), N*(i//4)))


def norm(a):
    return (a-a.mean()) / max(1e-6, a.std())


def smooth(a, s):
    return gaussian_filter(a, s, mode='wrap')


def field(s):
    return norm(smooth(rng.standard_normal(U.shape), s))


def pack(i, nx, ny, h):
    # UV convention here is image origin at top left. RMS matching keeps
    # shader strengths in comparable units across the different scans.
    scale = 35/max(.0001, np.sqrt(np.mean(nx*nx+ny*ny)*.5))
    insert(i, np.stack([128 + scale*nx, 128 + scale*ny, 128 + 42*norm(h)], -1))


def raised(i, height):
    h = smooth(height, .55)
    pack(i, np.roll(h, 1, 1)-np.roll(h, -1, 1), np.roll(h, 1, 0)-np.roll(h, -1, 0), h)


def bake(cache):
    def read(name, suffix='_nor_gl'):
        key = name + suffix + '.jpg'
        path = cache/key
        if hashlib.sha256(path.read_bytes()).hexdigest() != scans[name]['files'][key]['sha256']:
            raise ValueError('Unexpected input for ' + key)
        with Image.open(path) as im:
            return np.asarray(im.convert('RGB').resize((N,N), Image.Resampling.LANCZOS), float)

    # Integrate the scanned normal fields on a periodic domain. Suppress
    # large-scale drift and retain recesses at two different wavelengths.
    fy, fx = np.meshgrid(np.fft.fftfreq(N)*TAU, np.fft.fftfreq(N)*TAU, indexing='ij')
    for i, name in enumerate(['rock_face_04','tree_bark_03','palm_bark',
                              'grey_roof_tiles_02','brushed_concrete','dark_brick_wall',
                              'grass_ground','coast_sand_02','brown_mud_rocks_01',
                              'gravel_embedded_concrete_02','brick_wall_08']):
        r, g, b = np.moveaxis(read(name)-127.5, 2, 0)
        nx, ny = r/np.maximum(b,64), -g/np.maximum(b,64)
        div = 1j*(fx*np.fft.fft2(nx)+fy*np.fft.fft2(ny))
        height = np.fft.ifft2(div/(fx*fx+fy*fy+.008)).real
        pack(i, nx, ny, height + .56*(height-smooth(height,2)))
        if i == 3:
            rgb = read(name, '')
            slate = 39*(rgb-rgb.mean((0,1)))/rgb.std((0,1)) + [162,157,153]
            insert(16, slate + (9*norm(height)-6*norm(ny))[:,:,None])
        if i == 4:
            plaster = 9*norm(height) + 3*field(.47) + 4*field(3.) + 6*field(15.)
            insert(19, [205,202,194] + plaster[:,:,None])

    # Preserve each leaf cluster on clipped hedge faces.
    hedge = Image.open('src/landscape.webp').crop((1536,1536,2048,2048))
    h = np.asarray(hedge.convert('L').resize((N,N)), float)
    raised(11, smooth(h, .68) + smooth(h, 3)*.42)

    # Sawn timber with annual rings warping around two knots.
    warp = .009*field((8,39)) + .005*field((17,65))
    knot = np.zeros_like(U)
    for x, y in [(.23,.35),(.71,.81)]:
        du, dv = (U-x+.5)%1-.5, (V-y+.5)%1-.5
        r = np.hypot(du*.48,dv)
        warp += 1.9*dv*np.exp(-r*r/.003)
        knot += np.exp(-r*r/.00033)
    grain = TAU*((V+warp)*33 + .13*field((3,22)))
    pores = field((.37,4.6))
    growth = np.sin(grain) + .52*np.sin(2*grain+.32) + .32*np.cos(3*grain)
    wood = growth*.53 + .26*pores - knot*3 + .29*field((2,30))
    raised(12, wood)
    insert(17, [145,99,66] + wood[:,:,None]*[21,18,15] + 4*field(.37)[:,:,None])

    # Perforations match the cockpit's staggered eight-pixel stitch grid.
    y = V*32
    x = U*32 - np.floor(y)%2*.5
    radius = np.hypot(x%1-.5,y%1-.5)
    dimples = np.clip((.235-radius)*9, 0, 1)
    grain = .58*field(.74) + .42*field(2.6)
    raised(13, .118*grain - .94*dimples)
    insert(18, np.repeat((212 + grain*15 - 134*dimples +
                           15*(y%1-.5)*np.exp(-((radius-.24)/.08)**2))[:,:,None],3,2))
    # Brushed aluminium. A wide lobe follows the direction of the tool.
    raised(14, field((.45,5)) + .28*field(.48) + .33*field((.32,18)))
    # Bevel the same 4x8 tiles as region.js. Discolour the grout.
    edge = np.minimum(abs((4*U+.5)%1-.5)*80, abs((8*V+.5)%1-.5)*40)
    raised(15, -.95*np.exp(-((edge-.45)/1.32)**2) + .025*field(.48) + .057*field(6.))
    atlas.save('src/relief.webp', quality=91, method=6)


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--cache', default='scans', type=Path)
    bake(args.parse_args().cache)

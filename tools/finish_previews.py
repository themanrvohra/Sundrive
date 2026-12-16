"""Denoise Cycles outputs with Open Image Denoise and export the menu WebPs.
Run python3 tools/finish_previews.py /tmp/hangar [slot numbers ...]
Requires oidn, numpy and Pillow.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
import oidn

def render_plate(source, target):
    rgb = np.asarray(Image.open(source).convert('RGB'),dtype=np.float32) / 255
    height,width = rgb.shape[:2]
    frame = np.power(rgb,2.2)
    result = np.zeros_like(frame)
    device = oidn.NewDevice()
    oidn.CommitDevice(device)
    rt = oidn.NewFilter(device, 'RT')
    try:
        for name,data in [('color',frame),('output',result)]:
            oidn.SetSharedFilterImage(rt,name,data,oidn.FORMAT_FLOAT3,width,height)
        oidn.CommitFilter(rt)
        oidn.ExecuteFilter(rt)
        if oidn.GetDeviceError(device):
            raise ValueError('Could not denoise preview')
    finally:
        oidn.ReleaseFilter(rt)
        oidn.ReleaseDevice(device)
    image = np.rint(255*np.power(result.clip(0,1),1/2.2)).astype('uint8')
    Image.fromarray(image).save(target,quality=92,method=6)
    print(source, width,height, target, target.stat().st_size)
if __name__=='__main__':
    for slot in map(int,sys.argv[2:] or range(7)):
        name = 'departure' if slot==5 else f'fleet{slot}'
        render_plate(Path(sys.argv[1])/f'fleet{slot}.png',Path('src')/(name+'.webp'))

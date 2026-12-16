"""Validate each UV2 pack. Pass the directory of original ZIPs for a source comparison."""
from collections import Counter
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import json
import struct
import sys
from urllib.parse import unquote
import zipfile

import numpy as np
from PIL import Image

# Export prefix, vertex count, triangle count, number of distinct base color maps.
sources = [
    ('cessna', 243413, 311433, 10),
    ('atr_', 8063, 8946, 3),
    ('embraer', 25079, 22732, 7),
    ('f-15', 50637, 41808, 1),
    ('air_france', 3153, 2942, 1),
    ('delta_', 22698, 20547, 2),
    ('airbus_', 7434, 6778, 2),
]


def compare(archive, verts, order, images):
    asset = json.loads(archive.read('scene.gltf'))
    raw = archive.read('scene.bin')

    def read(index):
        accessor = asset['accessors'][index]
        view = asset['bufferViews'][accessor['bufferView']]
        dtype = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[accessor['componentType']]
        offset = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        count = accessor['count']
        dims = {'VEC2': 2, 'SCALAR': 1}[accessor['type']]
        size = np.dtype(dtype).itemsize
        stride = view.get('byteStride', size * dims)
        return np.ndarray((count, dims), dtype, raw, offset, (stride, size))

    def primitives(index):
        node = asset['nodes'][index]
        if 'mesh' in node:
            yield from asset['meshes'][node['mesh']]['primitives']
        for child in node.get('children', []):
            yield from primitives(child)

    def topology(faces):
        # Grouping by material and winding reversal for mirrored nodes are allowed.
        tri = np.sort(faces, axis=1).astype('<u4').view('V12').ravel()
        return np.sort(tri)

    at, faces, textures = 0, [], set()
    for root in asset['scenes'][0]['nodes']:
        for prim in primitives(root):
            attrs = prim['attributes']
            count = asset['accessors'][attrs['POSITION']]['count']
            if 'TEXCOORD_0' in attrs:
                assert np.array_equal(verts['uv'][at:at + count], read(attrs['TEXCOORD_0']))
            faces.append(read(prim['indices']).astype(np.uint32).reshape(-1, 3) + at)
            material = asset['materials'][prim['material']].get('pbrMetallicRoughness', {})
            if 'baseColorTexture' in material:
                source = asset['textures'][material['baseColorTexture']['index']]['source']
                textures.add(unquote(asset['images'][source]['uri']))
            at += count
    assert at == len(verts)
    assert np.array_equal(topology(np.vstack(faces)), topology(order))
    assert Counter(sha256(archive.read(t)).digest() for t in textures) == Counter(sha256(i).digest() for i in images)


for slot, (prefix, nv, nf, texture_count) in enumerate(sources):
    if slot == 0:
        chunks = [Path(f'dist/aircraft/flight-0-{i}.uv').read_bytes() for i in range(3)]
        assert [len(data) for data in chunks] == [8388608, 8388608, 6841079]
        raw = b''.join(chunks)
        assert sha256(raw).hexdigest() == 'b86ee73e5551f160bb7ca2b8b06f290e70fb5f2d102233b4853f66c0559b1a15'
    else:
        raw = Path(f'dist/aircraft/flight-{slot}.uv').read_bytes()
    assert len(raw) < 24 * 1024 ** 2
    offset = struct.unpack_from('<I', raw)[0] + 4
    n, f, batches, sizes, info = json.loads(raw[4:offset])
    assert (n, f, len(sizes)) == (nv, nf, texture_count)
    assert info == {'format': 'UV2', 'id': slot}
    assert sum(batch[0] for batch in batches) == 3 * nf
    assert all(-1 <= batch[1] < len(sizes) for batch in batches)
    verts = np.frombuffer(raw, [('p','<3f4'),('uv','<2f4'),('normal','3i1'),('role','u1')], nv, offset)
    assert np.isfinite(verts['p']).all() and np.isfinite(verts['uv']).all()
    offset += nv * 24 + (nv * 2 + 3) // 4 * 4
    order = np.frombuffer(raw, '<u4', nf * 3, offset).reshape(-1, 3)
    assert order.max() < nv
    offset += nf * 12
    images = []
    for length in sizes:
        images.append(raw[offset:offset + length])
        Image.open(BytesIO(images[-1])).verify()
        offset += length
    assert offset == len(raw)
    if len(sys.argv) > 1:
        with zipfile.ZipFile(next(Path(sys.argv[1]).glob(prefix + '*.zip'))) as archive:
            compare(archive, verts, order, images)
    print(prefix, nf, 'triangles', len(images), 'base color maps', len(raw), 'bytes')

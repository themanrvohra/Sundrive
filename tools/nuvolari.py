"""Rebind the original Nuvolari SDC2 mesh, retaining textures, normals and every face."""
import gzip
import json
import struct
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


def rebind(data):
    raw = gzip.decompress(data)
    offset = 8 + struct.unpack_from('<I', raw, 4)[0]
    meta = json.loads(raw[8:offset])
    assert raw[:4] == b'SDC2' and meta['key'] == 'audi' and meta['unit'] == 10000
    if 'radii' in meta:
        return data
    old = np.rint(np.array(meta['centers']) * meta['unit']).astype('i4')
    start = cursor = offset + meta['mesh']

    def read(dtype, n, k):
        nonlocal cursor
        a = np.frombuffer(raw, dtype=dtype, count=n*k, offset=cursor).reshape(n, k)
        cursor += (a.nbytes + 3) & ~3
        return a

    parts = []
    hubs = np.zeros_like(old)
    radii = np.zeros(4, dtype=int)
    for group, mat, uv, col, n, length in meta['parts']:
        p = read('<i2', n, 3).astype('i4')
        attr = [read('i1', n, 3), read('<f4', n, uv), read('u1', n, col)]
        idx = read('<u2' if n < 65536 else '<u4', length//3, 3)
        if 1 <= group <= 4:
            p += old[group-1]
            if mat == 12:  # The factory tread is a full cylinder on each corner.
                lo, hi = p.min(0), p.max(0)
                hubs[group-1] = np.rint((lo + hi) / 2)
                radii[group-1] = (hi[1] - lo[1]) // 2
        parts.append((group, mat, p, *attr, idx))
    assert cursor == len(raw) and np.all(radii > 2900)

    mesh = bytearray(raw[offset:start])
    entries = []

    def write(group, mat, p, normal, uv, color, faces):
        q = p - hubs[group-1] if 1 <= group <= 4 else p
        assert np.max(np.abs(q)) < 32768
        for arr in (q.astype('<i2'), normal, uv, color, faces.astype('<u2' if len(p) < 65536 else '<u4')):
            mesh.extend(arr.tobytes())
            mesh.extend(bytes(-len(mesh) % 4))
        entries.append([group, mat, uv.shape[1], color.shape[1], len(p), faces.size])

    for group, mat, *arrays in parts:
        if mat not in (0, 3) or group == 5:
            write(group, mat, *arrays)

    # Join the pieces in car space. Black plastic (0) is the stationary
    # wheel well and suspension. Material 3 combines body trim and rim faces
    # formerly split at a radius. Classify entire welded components only.
    for mat in [0, 3]:
        pieces = [item[2:] for item in parts if item[1] == mat and item[0] != 5]
        base = 0
        faces = []
        for p, *_, f in pieces:
            faces.append(f.astype('i4') + base)
            base += len(p)
        idx = np.vstack(faces)
        streams = [np.vstack(x) for x in list(zip(*pieces))[:-1]]
        if mat == 0:
            write(0, mat, *streams, idx)
            continue
        p = streams[0]
        pts, rev = np.unique(p, axis=0, return_inverse=True)
        a, b, c = rev.ravel()[idx].T
        graph = coo_matrix((np.ones(2*len(a)), (np.r_[a,b], np.r_[b,c])), shape=(len(pts),)*2)
        _, labels = connected_components(graph, directed=False)
        groups = np.zeros(len(idx), dtype=int)
        for i, hub in enumerate(hubs):
            x, y, z = (pts - hub).T
            outside = (np.abs(x) > 1900) | (np.hypot(y, z) > radii[i]+5)
            groups[~np.isin(labels[a], labels[outside])] = i+1
        assert (np.bincount(groups)[1:] == [5700]*4).all()
        for g in range(5):
            use = idx[groups == g]
            ids, local = np.unique(use, return_inverse=True)
            write(g, mat, *(stream[ids] for stream in streams), local.reshape(-1, 3))

    assert sum(x[-1] for x in entries) == sum(x[-1] for x in meta['parts'])
    meta.update(parts=entries, centers=(hubs/meta['unit']).tolist(), radii=(radii/meta['unit']).tolist())
    header = json.dumps(meta, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    return gzip.compress(struct.pack('<4sI', b'SDC2', len(header)) + header + mesh, compresslevel=6, mtime=0)


if __name__ == '__main__':
    import sys
    Path(sys.argv[2]).write_bytes(rebind(Path(sys.argv[1]).read_bytes()))

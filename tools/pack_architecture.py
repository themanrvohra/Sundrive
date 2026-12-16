"""Rebuild the Sundrive streetside mesh library from verified CC0 sources.

Run from the root with "python3 tools/pack_architecture.py INPUT".
Requires Blender 4.3.x (executable named blender) for mesh reduction.
INPUT holds the original GLBs named in architecture-sources.json. Missing
files are fetched. All geometry is in metres, +Y up, +Z toward the street.
The source meshes already use world coordinates. We drop tiny fixtures and
redundant inside faces, weld to 1 mm and remap to the shared scene materials.
"""
import base64
import hashlib
import json
import pathlib
import struct
import sys
import subprocess
import urllib.request

# The engine uses a shared material atlas. Convert source materials into a
# compact palette of tints plus optional projected stone, timber and glass.
PALETTES = {
    'van': 'd6d6d3 343837 28272a 172226 ffecc3 fffff2 23292c f6a127 232125 35516a 1e2229 29292c e53638 a2a8b0 202227 44474d bfc8cd',
    'tanker': '212428 dcdad9 898c8e df4637 c6cace 9da7b4 252627',
    'hvac': '535354 232835 bec4c2 979fa4 2d3434 e3dcd0',
    'shuttle': '242533 2b4654 4f5458 b1b2ae 37474c fbecc9 d93728 252426 b1b4af 217992 fbf8ef 999c9f',
    'shelter': 'c8cdd2 298398 39424c 8aaecc',
    'pay': '1c212b b6b2a6 87919d 132c40 166297',
    'kiosk': '212228 b5bdc4 e3e4e1 fff2db 212631 21567a ffc12b 1a344d',
    'lobby': '276670 d6ae68 9b8e83 1f2330 767375 a9b7c3 846658 ebd6b6 f6e9c6 648896 e1d9c7 17314c 596d3a d19850 86503d',
    'terrace': 'efe2cb f3e8d4 7e8591 948e89 33333b 365d80 b4955a cddbea 236454 943c35',
    'courtyard': 'c87951 000000 000000 000000 854c34 d6c8b4 f0e5cd 383534 a0bdcf cdc7be 7b7871 cac2b3 656868 292d33 353538',
}

def reduce_mesh(vertices, faces, target):
    # Blender screen-space props need manifold contours and retained material
    # indices. Work directly in the source's Y-up coordinates (millimetres).
    import bpy
    mesh = bpy.data.meshes.new('architecture')
    mesh.from_pydata(list(vertices), [], [f[:3] for f in faces])
    mesh.polygons.foreach_set('material_index', [f[3] for f in faces])
    mesh.update()
    obj = bpy.data.objects.new('architecture', mesh)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new('Collapse small fittings','DECIMATE')
    mod.ratio = min(1,target/len(faces))
    mod.use_collapse_triangulate = True
    scene = bpy.context.evaluated_depsgraph_get()
    scene.update()
    surface = obj.evaluated_get(scene).data
    surface.calc_loop_triangles()
    welded, result = {}, []
    for face in surface.loop_triangles:
        pos = [tuple(round(v) for v in surface.vertices[i].co) for i in face.vertices]
        if len(set(pos)) < 3:
            continue
        result.append((*[welded.setdefault(q,len(welded)) for q in pos],face.material_index))
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(mesh)
    assert len(result) and len({a[3] for a in result})>1
    return welded, result

def include(kind, i, name):
    if kind == 'van':
        return i not in (10,11,12)
    if kind == 'hvac':
        return i != 4
    if kind == 'terrace':
        # Model gutters at runtime instead of loading the hollow downpipes.
        return 'perimeter eave' not in name and 'handle' not in name and 'stairwell' not in name
    if kind == 'shuttle':
        return i not in (2, 3, 4)
    if kind == 'courtyard':
        # Reuse the city's actual parked car and lot, leave the porch open.
        return i not in (1, 2, 3, 15, 17, 24, 26)
    return True

def read_mesh(data, kind):
    assert data[:4] == b'glTF'
    n = struct.unpack_from('<I', data, 12)[0]
    gltf = json.loads(data[20:20+n])
    def array(index):
        a = gltf['accessors'][index]
        view = gltf['bufferViews'][a['bufferView']]
        offset = 28+n+view.get('byteOffset', 0)+a.get('byteOffset', 0)
        fmt = {5123:'H',5125:'I',5121:'B',5126:'f'}[a['componentType']]
        components = {'SCALAR':1,'VEC3':3}[a['type']]
        stride = components*struct.calcsize(fmt)
        assert view.get('byteStride', stride) == stride
        return list(struct.iter_unpack('<'+fmt*components, data[offset:offset+a['count']*stride]))
    vertices, faces = {}, []
    for i,mesh in enumerate(gltf['meshes']):
        if not include(kind,i,mesh['name']):
            continue
        node = gltf['nodes'][i]
        assert node['mesh'] == i and not {'translation','rotation','scale','matrix'} & node.keys()
        for p in mesh['primitives']:
            points = [tuple(round(x*1000) for x in q) for q in array(p['attributes']['POSITION'])]
            ids = [i[0] for i in array(p['indices'])]
            for j in range(0,len(ids),3):
                pos = [points[i] for i in ids[j:j+3]]
                if len(set(pos)) < 3 or max(q[1] for q in pos) < 0:
                    continue
                abc = [vertices.setdefault(q,len(vertices)) for q in pos]
                faces.append((*abc,p['material']))
    target = {'van':1540, 'tanker':1010, 'hvac':324}.get(kind)
    if target:
        vertices,faces = reduce_mesh(vertices,faces,target)
    # Separate the vertex and triangle arrays to keep all index reads aligned.
    buffer = struct.pack('<HH',len(vertices),len(faces))
    buffer += b''.join(struct.pack('<hhh',*q) for q in vertices)
    buffer += b''.join(struct.pack('<HHH',*f[:3]) for f in faces)
    buffer += bytes(f[3] for f in faces)
    return base64.b64encode(buffer).decode(),len(faces)

def main():
    src = pathlib.Path(sys.argv[-1])
    src.mkdir(parents=True, exist_ok=True)
    records = json.loads(pathlib.Path('tools/architecture-sources.json').read_text())
    lines = []
    for record in records:
        kind = record['id']
        path = src/record['file']
        data = path.read_bytes() if path.exists() else urllib.request.urlopen(record['download']).read()
        assert hashlib.sha256(data).hexdigest() == record['sha256'], path
        if not path.exists():
            path.write_bytes(data)
        buf,n = read_mesh(data,kind)
        print(kind,n,'triangles')
        palette = ','.join('0x'+c for c in PALETTES[kind].split())
        lines.append("  "+kind+":[["+palette+"],\n   '"+buf+"']")
    target = pathlib.Path('src/districts.js')
    js = target.read_text()
    start,stop='// street meshes begin','// street meshes end'
    head,tail = js.split(start)
    tail = tail.split(stop)[1]
    target.write_text(head+start+'\n'+',\n'.join(lines)+'\n  '+stop+tail)

if __name__ == '__main__':
    if '--' in sys.argv:
        main()
    else:
        subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1',
                        '--python',__file__,'--',sys.argv[1]],check=True)

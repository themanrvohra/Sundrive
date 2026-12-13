"""Recreate Sundrive's two wheel sections with Blender 4.3.

    blender --background --factory-startup --python tools/forge_wheels.py -- --write

Omit --write for a dry run. Add --blend /tmp/wheels.blend to inspect the
complete linked spoke assemblies and their cross sections in Blender.
"""

import argparse
import json
import math
from pathlib import Path
import sys

import bpy
import bmesh


def section(name, stations, copies, mirrored, surfaces, location):
    # Wheel axis +X, tangent +Y, radius +Z. Each profile is a forged blade
    # with two side walls, a machined land and a rolled, recessed channel.
    points, faces = [], []
    for row, (radius, sweep, width, crown, twist) in enumerate(stations):
        for side, drop in [(-1, -22), (-1, -6), (-.70, 0), (-.23, 0),
                           (.54, -6), (1, -3), (1, -22)]:
            a = sweep + side * width / (2 * radius)
            points.append(((crown + drop + side * twist) * .001,
                           radius * .001 * math.sin(a),
                           radius * .001 * math.cos(a)))
        if row:
            for i in range(7):
                a = 7 * (row - 1) + i
                b = 7 * (row - 1) + (i + 1) % 7
                faces.append((a, b, b + 7, a + 7))
    faces.extend([tuple(reversed(range(7))), tuple(range(len(points) - 7, len(points)))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    assert not mesh.validate()
    for m in materials:
        mesh.materials.append(m)
    for p in mesh.polygons:
        p.material_index = surfaces[p.index % 7] if len(p.vertices) == 4 else 0
    bm = bmesh.new()
    bm.from_mesh(mesh)
    assert all(e.is_manifold for e in bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    assert all(p.area > 0 for p in mesh.polygons)
    for k in range(copies):
        for sign in (-1, 1) if mirrored else (1,):
            obj = bpy.data.objects.new(name, mesh)
            obj.rotation_euler[0] = -math.tau * k / copies
            obj.scale.y = sign
            obj.location.y = location
            bpy.context.collection.objects.link(obj)
    # Keep one copy per design. The game mirrors and rotates it at load time.
    vertices = [round(v * 1000) for p in mesh.vertices for v in p.co]
    triangles = [q for face in mesh.polygons for q in (*face.vertices, face.material_index)]
    return [copies, int(mirrored), vertices, triangles]


parser = argparse.ArgumentParser()
parser.add_argument("--write", action="store_true")
parser.add_argument("--blend")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)
materials = []
for i, gray in enumerate([.06, .19, .42, .77, 1.]):
    material = bpy.data.materials.new("Finish %d" % i)
    material.diffuse_color = (gray, gray, gray, 1.)
    material.metallic = .87
    material.roughness = .23
    materials.append(material)

# Radius (mm), sweep (rad), width (mm), crown (mm), edge twist (mm).
split = section("Split", [(53, .224, 21, 2, 0), (95, .164, 27, 10, -1),
                           (150, .212, 24, 16, -3), (228, .305, 18, 19, -2),
                           (280, .372, 26, 14, 0)],
                5, True, [1, 4, 3, 2, 3, 0, 0], -.33)
turbine = section("Turbine", [(53, .0, 27, 1, -1), (94, .064, 47, 7, -3),
                               (156, .203, 67, 14, -5), (232, .333, 71, 17, -5),
                               (280, .382, 67, 14, -2)],
                  9, False, [1, 4, 3, 1, 2, 0, 0], .33)
payload = "const wheelForgings=" + json.dumps([split, turbine], separators=(",", ":"))
if args.write:
    target = Path(__file__).resolve().parent.parent / "src" / "car.js"
    src = target.read_text()
    start = src.index("const wheelForgings=")
    target.write_text(src[:start] + payload + src[src.index("\n", start):])
if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(args.blend).resolve()))
print(payload)

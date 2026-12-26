"""Builds blender/Latchwork.blend from the GLB files and checks every state against the catalog.

HOME=/tmp blender -b --factory-startup --python-exit-code 1 --python tools/blender.py
Add `-- drawbridge chest` to check only those objects without saving a file.
"""
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
catalog = json.loads((ROOT / "library/catalog.json").read_text())
only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if only:
    catalog["objects"] = [o for o in catalog["objects"] if o["id"] in only]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = catalog["rate"]
problems, x, count = [], 0.0, 0


def tidy_images():
    for image in list(bpy.data.images):
        base = re.sub(r"\.\d{3}$", "", image.name)
        if base != image.name and base in bpy.data.images:
            image.user_remap(bpy.data.images[base])
            bpy.data.images.remove(image)


def extent(meshes):
    deps = bpy.context.evaluated_depsgraph_get()
    points = [o.evaluated_get(deps).matrix_world @ v.co for o in meshes for v in o.data.vertices]
    # Blender is Z up, so convert back to the catalog's Y up axes.
    points = [(p.x, p.z, -p.y) for p in points]
    return [[f(p[i] for p in points) for i in range(3)] for f in (min, max)]


for entry in catalog["objects"]:
    known, actions = set(bpy.data.objects), set(bpy.data.actions)
    scene.frame_set(0)
    bpy.ops.import_scene.gltf(filepath=str(ROOT / "library" / entry["file"]))
    objects = [o for o in bpy.data.objects if o not in known]
    made = [a for a in bpy.data.actions if a not in actions]
    meshes = [o for o in objects if o.type == "MESH"]
    names = {t.name for o in objects if o.animation_data for t in o.animation_data.nla_tracks}
    missing = {c["id"] for c in entry["clips"]} - names
    if missing:
        problems.append(f"{entry['id']} is missing {sorted(missing)}")
    count += len(names)

    # The last frames of all clips together must fill the catalog bounds.
    low, high = [9e9] * 3, [-9e9] * 3
    for clip in entry["clips"]:
        for o in objects:
            if o.animation_data:
                o.animation_data.action = None
                for track in o.animation_data.nla_tracks:
                    track.mute = track.name != clip["id"]
        for frame in (0, clip["frames"]):
            scene.frame_set(frame)
            a, b = extent(meshes)
            low, high = [min(p) for p in zip(low, a)], [max(p) for p in zip(high, b)]
    off = max(abs(a - b) for a, b in zip(low + high, entry["bounds"][0] + entry["bounds"][1]))
    if off > 0.01:
        problems.append(f"{entry['id']} bounds differ by {off:.3f} m: {[round(v, 3) for v in low + high]}")

    # Leave the first clip audible to the timeline and set the object in its own collection.
    for o in objects:
        if o.animation_data:
            for track in o.animation_data.nla_tracks:
                track.mute = track.name != entry["clips"][0]["id"]
    for a in made:
        a.use_fake_user = True
    home = bpy.data.collections.new(entry["name"])
    scene.collection.children.link(home)
    anchor = bpy.data.objects.new(entry["id"], None)
    home.objects.link(anchor)
    for o in objects:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        home.objects.link(o)
        if o.parent is None:
            o.parent = anchor
    anchor.location.x = x - entry["bounds"][0][0]
    x += entry["bounds"][1][0] - entry["bounds"][0][0] + 0.4
    anchor["states"] = ", ".join(entry["states"])
    tidy_images()

for collection in [c for c in bpy.data.collections if not c.objects and not c.children]:
    bpy.data.collections.remove(collection)
scene.frame_start, scene.frame_end = 0, 240
scene.frame_set(0)
out = ROOT / "blender/Latchwork.blend"
if not only:
    bpy.ops.file.pack_all()
    # Blender writes its own path into the file, so save somewhere neutral and move it.
    with tempfile.TemporaryDirectory() as folder:
        saved = Path(folder) / out.name
        bpy.ops.wm.save_as_mainfile(filepath=str(saved), compress=True)
        shutil.move(saved, out)
for p in problems:
    print("FAIL", p)
print(f"Blender read {count} clips from {len(catalog['objects'])} objects with {len(problems)} problems, {out.stat().st_size / 1e6:.1f} MB")
if problems:
    raise SystemExit(1)

# Render preview PNG model karakter dari GLB hasil buat_model.py.
# Jalankan: blender -b --python tools/blender/render_preview.py -- perempuan <out.png>
import bpy
import math
import os
import sys

argv = sys.argv[sys.argv.index("--") + 1:]
gender, out = argv[0], argv[1]
root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
glb = os.path.join(root, "public", "models", f"karakter-{gender}.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)

# Tampilkan varian bawaan saja (rok/celana pendek), sembunyikan sisanya.
for o in bpy.data.objects:
    if o.name in {"SkirtLong", "Cape", "Wings", "Crown", "Ribbon", "Hat"}:
        o.hide_render = True
    if gender == "laki" and o.name in {"ShoulderPads", "Ears"}:
        o.hide_render = True

# Contoh warna pakaian agar preview terlihat hidup.
COLORS = {
    # Perempuan: rambut perak, armor kulit cokelat, lengan navy, rok biru-abu.
    # Laki-laki: rambut biru kuncir, tunik krem, celana pendek hitam.
    "Hair": (0.82, 0.84, 0.88) if gender == "perempuan" else (0.1, 0.2, 0.55),
    "Torso": (0.42, 0.24, 0.13) if gender == "perempuan" else (0.85, 0.8, 0.68),
    "Skirt": (0.32, 0.4, 0.58) if gender == "perempuan" else (0.08, 0.08, 0.1),
    "Sleeve": (0.13, 0.2, 0.42) if gender == "perempuan" else (0.8, 0.76, 0.64),
    "Accent": (0.5, 0.32, 0.16),
    "Shoes": (0.45, 0.3, 0.17) if gender == "perempuan" else (0.12, 0.12, 0.14),
    "Additional": (0.82, 0.84, 0.88),
}
for name, rgb in COLORS.items():
    m = bpy.data.materials.get(name)
    if m and m.use_nodes:
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*(c ** 2.2 for c in rgb), 1)

# Panggung + latar gelap seperti hero web
bpy.ops.mesh.primitive_cylinder_add(radius=1.3, depth=0.14, location=(0, 0, -0.07))
stage = bpy.context.active_object
sm = bpy.data.materials.new("Stage"); sm.use_nodes = True
sm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.06, 0.09, 0.12, 1)
stage.data.materials.append(sm)

world = bpy.data.worlds.new("World"); bpy.context.scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.95, 0.94, 0.91, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.9

def light(name, loc, energy, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA"); data.energy = energy; data.color = color
    o = bpy.data.objects.new(name, data); bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = ((Vector := __import__("mathutils").Vector)((0, 0, 1.3)) - o.location).to_track_quat("-Z", "Y").to_euler()
    return o

light("Key", (3, -4, 5), 900)
light("Fill", (-4, -3, 3), 350, (1, 0.9, 0.75))
light("Rim", (-2, 4, 4), 500, (0.85, 0.65, 0.35))

cam_data = bpy.data.cameras.new("Cam"); cam_data.lens = 55
cam = bpy.data.objects.new("Cam", cam_data); bpy.context.collection.objects.link(cam)
cam.location = (1.6, -5.4, 1.9)
from mathutils import Vector
cam.rotation_euler = (Vector((0, 0, 1.35)) - cam.location).to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.camera = cam

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.cycles.device = "CPU"
scene.render.resolution_x = 720
scene.render.resolution_y = 880
scene.render.filepath = out
scene.render.image_settings.file_format = "PNG"
os.makedirs(os.path.dirname(out), exist_ok=True)
bpy.ops.render.render(write_still=True)
print("Preview tertulis:", out)

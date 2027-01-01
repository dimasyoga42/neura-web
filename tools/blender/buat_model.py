# Buat model karakter + pakaian Neura di Blender, ekspor glTF binary (.glb).
# Jalankan: blender -b --python tools/blender/buat_model.py
# Model procedural buatan sendiri (bukan aset Toram). Material per bagian
# (Hair/Torso/Skirt/Sleeve/Accent/Shoes/Additional) diwarnai dinamis di web
# dari analisis warna foto pakaian database; objek varian (SkirtLong,
# SkirtShort, ShoulderPads, Cape, Hat, Wings, Ears, Crown, Ribbon)
# ditampilkan/disembunyikan mengikuti kategori nama pakaian/additional.
import bpy
import math
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# Gender dari argumen setelah "--": blender -b --python buat_model.py -- laki
import sys
GENDER = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "perempuan"
MALE = GENDER == "laki"
OUT = os.path.join(ROOT, "public", "models", f"karakter-{GENDER}.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"

MATS = {}
def mat(name, rgb, metallic=0.0, roughness=0.75):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    # Nilai warna ditulis sebagai sRGB, Principled butuh linear.
    linear = tuple(c ** 2.2 for c in rgb)
    bsdf.inputs["Base Color"].default_value = (*linear, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    MATS[name] = m
    return m

mat("Skin", (0.95, 0.79, 0.64), roughness=0.65)
mat("Hair", (0.29, 0.21, 0.15), roughness=0.8)
mat("Torso", (0.2, 0.31, 0.43))
mat("Skirt", (0.16, 0.25, 0.36))
mat("Sleeve", (0.2, 0.31, 0.43))
mat("Accent", (0.71, 0.51, 0.18), metallic=0.4, roughness=0.4)
mat("Shoes", (0.71, 0.51, 0.18), metallic=0.2, roughness=0.55)
mat("Additional", (0.71, 0.51, 0.18), roughness=0.6)
mat("Dark", (0.05, 0.05, 0.07), roughness=0.4)
mat("Eye", (0.45, 0.12, 0.1) if not MALE else (0.08, 0.14, 0.35), roughness=0.3)
mat("Blush", (0.96, 0.62, 0.68), roughness=0.7)
mat("White", (1, 1, 1), roughness=0.35)
mat("Mouth", (0.62, 0.25, 0.3), roughness=0.6)

def finish(obj, name, material, smooth=True, bevel=0.0):
    obj.name = name
    if material:
        obj.data.materials.append(MATS[material])
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    if bevel:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    obj.select_set(False)
    return obj

def sphere(name, material, loc, scale, segments=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=16, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    return finish(o, name, material)

def cylinder(name, material, loc, radius_top, radius_bottom, depth, vertices=20,
             rotation=(0, 0, 0), open_ended=False, smooth=True):
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices, radius1=radius_bottom, radius2=radius_top, depth=depth,
        end_fill_type="NOTHING" if open_ended else "NGON",
        location=loc, rotation=rotation)
    return finish(bpy.context.active_object, name, material, smooth=smooth)

def box(name, material, loc, scale, rotation=(0, 0, 0), bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rotation)
    o = bpy.context.active_object
    o.scale = scale
    return finish(o, name, material, smooth=False, bevel=bevel)

def torus(name, material, loc, major, minor, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor,
                                     major_segments=32, minor_segments=10,
                                     location=loc, rotation=rotation)
    return finish(bpy.context.active_object, name, material)

def cone(name, material, loc, radius, depth, rotation=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=radius, radius2=0.0,
                                    depth=depth, location=loc, rotation=rotation)
    o = bpy.context.active_object
    o.scale = scale
    return finish(o, name, material)

def join(objects, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = name
    joined.select_set(False)
    return joined

# Sumbu Blender: Z ke atas, -Y ke depan. Proporsi mengikuti referensi foto
# Toram dari Tracy: kepala +-26% tinggi, mata besar oval, rambut bervolume
# dengan poni, badan ramping, kaki panjang boots tinggi. Perempuan: twintail
# panjang + rok lipit + armor dada + sabuk lebar. Laki-laki: kuncir belakang
# + tunik + celana pendek + pelindung lengan.
# Kaki panjang + boots
for s in (-1, 1):
    cylinder(f"Leg{s}", "Skirt" if MALE else "Skin", (0.15 * s, 0, 0.55),
             0.115 if MALE else 0.1, 0.12, 0.85)
    cylinder(f"Boot{s}", "Shoes", (0.15 * s, 0, 0.32), 0.125, 0.14, 0.52, vertices=14)
    torus(f"BootCuff{s}", "Accent", (0.15 * s, 0, 0.58), 0.13, 0.03)
    box(f"Shoe{s}", "Shoes", (0.15 * s, -0.07, 0.06), (0.105, 0.18, 0.06))

# Bawahan
if MALE:
    cylinder("SkirtLong", "Skirt", (0, 0.05, 0.85), 0.32, 0.56, 1.0, vertices=20, open_ended=True)
    # Celana pendek hitam: pinggang + dua kaki celana lebar
    shorts = [cylinder("ShortsWaist", "Skirt", (0, 0, 1.08), 0.31, 0.34, 0.28, vertices=20)]
    for s in (-1, 1):
        shorts.append(cylinder(f"ShortsLeg{s}", "Skirt", (0.16 * s, 0, 0.82), 0.17, 0.19, 0.34, vertices=14))
        shorts.append(torus(f"ShortsCuff{s}", "Accent", (0.16 * s, 0, 0.66), 0.18, 0.025))
    join(shorts, "SkirtShort")
else:
    cylinder("SkirtLong", "Skirt", (0, 0, 0.82), 0.28, 0.68, 0.95, vertices=18, open_ended=True, smooth=False)
    cylinder("SkirtShort", "Skirt", (0, 0, 0.98), 0.28, 0.52, 0.46, vertices=18, open_ended=True, smooth=False)

# Torso ramping + pelat dada armor + sabuk lebar ber-gesper + kerah
cylinder("Torso", "Torso", (0, 0, 1.48), 0.3 if MALE else 0.25, 0.31, 0.62, vertices=24)
sphere("ChestPlate", "Torso", (0, -0.13, 1.58), (0.24, 0.13, 0.26))
cylinder("Belt", "Accent", (0, 0, 1.2), 0.32, 0.33, 0.16, vertices=24)
box("Buckle", "Accent", (0, -0.32, 1.2), (0.09, 0.03, 0.07))
torus("Collar", "Accent", (0, 0, 1.78), 0.17, 0.035)
if not MALE:
    cylinder("Capelet", "Accent", (0, 0, 1.72), 0.19, 0.34, 0.18, vertices=18, open_ended=True)
cylinder("Neck", "Skin", (0, 0, 1.84), 0.1, 0.11, 0.16)
# Lengan + pelindung lengan bawah + tangan
for s in (-1, 1):
    cylinder(f"Sleeve{s}", "Sleeve", ((0.42 if MALE else 0.38) * s, 0, 1.48),
             0.105 if MALE else 0.095, 0.085, 0.58, rotation=(0, math.radians(30 * s), 0))
    cylinder(f"ArmGuard{s}", "Accent", ((0.53 if MALE else 0.48) * s, 0, 1.28),
             0.1, 0.11, 0.3, vertices=14, rotation=(0, math.radians(30 * s), 0))
    sphere(f"Hand{s}", "Skin", ((0.62 if MALE else 0.57) * s, 0, 1.14), (0.095, 0.09, 0.1))

# Kepala + wajah anime (mata besar berwarna, highlight, bulu mata, alis)
sphere("Head", "Skin", (0, 0, 2.28), (0.37, 0.34, 0.37))
for s in (-1, 1):
    sphere(f"Eye{s}", "Eye", (0.145 * s, -0.315, 2.28), (0.068, 0.035, 0.105))
    sphere(f"EyeShine{s}", "White", (0.125 * s, -0.345, 2.34), (0.026, 0.014, 0.038))
    sphere(f"EyeShine2{s}", "White", (0.17 * s, -0.34, 2.21), (0.016, 0.012, 0.024))
    box(f"Lash{s}", "Dark", (0.145 * s, -0.33, 2.39), (0.085, 0.018, 0.024),
        rotation=(0, 0, math.radians(-12 * s)), bevel=0.007)
    box(f"Brow{s}", "Hair", (0.145 * s, -0.335, 2.47), (0.075, 0.014, 0.016),
        rotation=(0, 0, math.radians(-7 * s)), bevel=0.005)
    sphere(f"Blush{s}", "Blush", (0.24 * s, -0.29, 2.14), (0.075, 0.018, 0.04))
sphere("Nose", "Blush", (0, -0.35, 2.17), (0.02, 0.014, 0.026))
sphere("Mouth", "Mouth", (0, -0.34, 2.08), (0.04, 0.018, 0.026))

# Rambut bervolume + poni menyatu menutupi dahi
sphere("HairTop", "Hair", (0, 0.07, 2.44), (0.42, 0.39, 0.4))
for i, (bx, bz) in enumerate([(-0.27, 2.5), (-0.14, 2.55), (0, 2.57), (0.14, 2.55), (0.27, 2.5)]):
    sphere(f"Bang{i}", "Hair", (bx, -0.27, bz), (0.145, 0.09, 0.15))
    cone(f"BangTip{i}", "Hair", (bx, -0.33, bz - 0.16), 0.09, 0.24,
         rotation=(math.radians(175), 0, math.radians(bx * -20)), scale=(1, 0.5, 1))
if MALE:
    # Kuncir belakang + rambut runcing atas + jambang
    cylinder("Ponytail", "Hair", (-0.18, 0.34, 2.3), 0.09, 0.15, 0.62,
             vertices=12, rotation=(math.radians(38), math.radians(18), 0))
    sphere("PonytailTie", "Accent", (-0.1, 0.3, 2.56), (0.08, 0.08, 0.08))
    for i, (hx, hz, tilt) in enumerate([(-0.26, 2.78, -34), (-0.1, 2.88, -12),
                                        (0.08, 2.9, 10), (0.24, 2.8, 32)]):
        cone(f"HairSpike{i}", "Hair", (hx, 0.02, hz), 0.13, 0.42,
             rotation=(math.radians(-14), math.radians(tilt), 0))
    cylinder("HairBack", "Hair", (0, 0.2, 2.32), 0.34, 0.38, 0.5, vertices=20, open_ended=True)
    for s in (-1, 1):
        cylinder(f"HairSide{s}", "Hair", (0.36 * s, -0.06, 2.3), 0.085, 0.11, 0.4, vertices=12)
else:
    # Twintail panjang sampai lutut + rambut belakang + kunci samping
    cylinder("HairBack", "Hair", (0, 0.24, 2.0), 0.36, 0.44, 0.95, vertices=20, open_ended=True)
    for s in (-1, 1):
        cylinder(f"TwinTail{s}", "Hair", (0.5 * s, 0.06, 1.72), 0.13, 0.05, 1.55,
                 vertices=14, rotation=(0, math.radians(7 * s), 0))
        sphere(f"TwinTie{s}", "Accent", (0.44 * s, 0.0, 2.5), (0.085, 0.085, 0.085))
        cylinder(f"HairSide{s}", "Hair", (0.38 * s, -0.14, 2.08), 0.085, 0.11, 0.62, vertices=12)

# Varian: pelindung bahu, jubah, additional
pads = [sphere(f"Pad{s}", "Accent", (0.38 * s, 0, 1.74), (0.17, 0.16, 0.12)) for s in (-1, 1)]
join(pads, "ShoulderPads")
bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.72, radius2=0.38, depth=1.4,
                                end_fill_type="NOTHING", location=(0, 0.1, 1.05))
cape = bpy.context.active_object
bpy.context.view_layer.objects.active = cape
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="DESELECT")
bpy.ops.object.mode_set(mode="OBJECT")
for v in cape.data.vertices:
    v.select = (cape.matrix_world @ v.co).y < 0.02
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.delete(type="VERT")
bpy.ops.object.mode_set(mode="OBJECT")
finish(cape, "Cape", "Skirt")

wings = []
for s in (-1, 1):
    w = cone(f"Wing{s}", "Additional", (0.58 * s, 0.32, 1.85), 0.36, 1.3,
             rotation=(0, math.radians(58 * s), 0), scale=(1, 0.22, 1))
    wings.append(w)
join(wings, "Wings")
# Telinga kucing runcing dengan bagian dalam
ear_parts = []
for s in (-1, 1):
    ear_parts.append(cone(f"Ear{s}", "Additional", (0.24 * s, 0, 2.78), 0.14, 0.4,
                          rotation=(0, math.radians(-12 * s), 0), scale=(1, 0.55, 1)))
    ear_parts.append(cone(f"EarIn{s}", "Blush", (0.24 * s, -0.06, 2.74), 0.08, 0.26,
                          rotation=(0, math.radians(-12 * s), 0), scale=(1, 0.4, 1)))
join(ear_parts, "Ears")
crown_parts = [cylinder("CrownBand", "Additional", (0, 0, 2.7), 0.25, 0.28, 0.17,
                        vertices=16, open_ended=True)]
for i in range(6):
    a = i / 6 * math.pi * 2
    crown_parts.append(cone(f"CrownTip{i}", "Additional",
                            (math.cos(a) * 0.25, math.sin(a) * 0.25, 2.86), 0.05, 0.17))
join(crown_parts, "Crown")
ribbon_parts = []
for s in (-1, 1):
    ribbon_parts.append(cone(f"RibbonLoop{s}", "Additional", (0.34 * s, -0.18, 2.62), 0.15, 0.34,
                             rotation=(0, math.radians(78 * s), 0), scale=(1, 0.45, 1)))
ribbon_parts.append(sphere("RibbonKnot", "Additional", (0, -0.22, 2.62), (0.09, 0.07, 0.09)))
join(ribbon_parts, "Ribbon")
hat_parts = [
    cylinder("HatBrim", "Additional", (0, 0, 2.64), 0.52, 0.54, 0.05, vertices=28),
    cylinder("HatTop", "Additional", (0, 0, 2.82), 0.31, 0.35, 0.34, vertices=20),
    torus("HatBand", "Accent", (0, 0, 2.69), 0.35, 0.038),
]
join(hat_parts, "Hat")

# Terapkan modifier (bevel) agar ikut terekspor bersih
for o in list(bpy.data.objects):
    if o.type == "MESH" and o.modifiers:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_apply=True)
print("GLB tertulis:", OUT, os.path.getsize(OUT), "byte")
print("Objek:", sorted(o.name for o in bpy.data.objects if o.type == "MESH"))

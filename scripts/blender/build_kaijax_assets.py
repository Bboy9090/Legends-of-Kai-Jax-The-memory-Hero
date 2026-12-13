"""Headless Blender asset pipeline for Legends of Kai-Jax: The Memory Hero.

Run from the repository root:

    blender --background --python scripts/blender/build_kaijax_assets.py

Builds and exports glTF 2.0 binaries into apps/web/public/models/:

  arenas/ashblock_heights_arena.glb   beveled concrete combat deck + curb, neon boundary
                                      pylons, rooftop structures, distant Raging City skyline
  sky/raging_city_sky_dome.glb        inverted twilight/storm dome (vertex-colour gradient)
  sky/raging_city_cloud_ring.glb      12 multi-lobe sculpted cloud clusters on a ring
  apparitions/<god>_apparition.glb    the Four Gods as NON-PLAYABLE elemental apparitions for
                                      flashbacks / versus backdrops (pyraxis, thryxen, kar_voth,
                                      myrr_kai): 18-bone armature, automatic weights, 5 clips

Canon notes (franchise bible): the Four Gods no longer have bodies ("When the gods still had
bodies" is the prologue); they divided their authority into bloodlines and forces. The
apparitions are therefore abstract energy forms in each force's canonical colour, with no
invented species or anatomy. No playable character model is generated or replaced here:
Kai, Jax, Kai-Jax, Boryn and Borax keep their approved GLBs.

Geometry is deterministic (fixed seeds): re-runs produce identical vertex data. Blender 4.0's
glTF exporter may emit triangles in a different order, so files can differ byte-wise while
holding the same triangles.
Draco compression is used when Blender's bundled Draco library is present, otherwise the GLBs
are exported uncompressed (the loader handles both; no decoder is required for uncompressed files).
"""

import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(REPO, "apps", "web", "public", "models")
SEED = 9090

# Canonical force colours (HUD element colours).
EMBER = "#ff8a3d"
STORM = "#3dd6ff"
FERAL = "#d44a4a"
MEMORY = "#b76dff"


# --------------------------------------------------------------------------- helpers
def hex_rgb(h):
    h = h.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    # Blender colour inputs are linear.
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(SEED)


def material(name, color, rough=0.6, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*hex_rgb(color), 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*hex_rgb(emit), 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"
    return mat


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def box(name, size, loc, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        m = o.modifiers.new("Bevel", "BEVEL")
        m.width = bevel
        m.segments = 3
        bpy.ops.object.modifier_apply(modifier=m.name)
    assign(o, mat)
    return o


def cylinder(name, r, depth, loc, mat, verts=16):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc)
    o = bpy.context.active_object
    o.name = name
    assign(o, mat)
    return o


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    return o


def shade_smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True


def draco_available():
    """True only when Blender's bundled Draco library (libextern_draco.so) is present.

    Distro builds of Blender often omit it; the glTF exporter then logs an error and writes an
    uncompressed file anyway, so availability is checked up front and reported honestly.
    """
    try:
        from io_scene_gltf2.io.com import gltf2_io_draco_compression_extension as draco

        return bool(draco.dll_exists(quiet=True))
    except Exception:
        return False


DRACO = None


def export(path, animations=False):
    global DRACO
    if DRACO is None:
        DRACO = draco_available()
        print(f"[kaijax-assets] draco compression {'enabled' if DRACO else 'unavailable (libextern_draco missing); exporting uncompressed'}")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    opts = dict(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=animations,
        export_skins=animations,
        export_attributes=True,
        export_extras=True,  # writes kaijax_asset / kaijax_playable custom properties
        export_draco_mesh_compression_enable=DRACO,
    )
    if animations:
        opts["export_animation_mode"] = "ACTIONS"
    bpy.ops.export_scene.gltf(**opts)
    print(f"[kaijax-assets] exported {os.path.relpath(path, REPO)}{' (draco)' if DRACO else ''}")


# glTF/three: +Y up and three's z = -(Blender y). Positions below are written in three.js
# space for readability and converted with T().
def T(x, y, z):
    return (x, -z, y)


# --------------------------------------------------------------------------- arena
def build_arena():
    reset()
    concrete = material("AshblockConcrete", "#2a2c33", rough=0.82, metal=0.05)
    curb = material("CurbConcrete", "#3a3b42", rough=0.7)
    steel = material("RooftopSteel", "#30343d", rough=0.45, metal=0.65)
    tower = material("SkylineTower", "#0c0f18", rough=0.55, metal=0.3)
    neon = {
        "violet": material("NeonViolet", "#2a1240", emit="#b76dff", emit_strength=6.0),
        "ember": material("NeonEmber", "#3a1408", emit="#ff8a3d", emit_strength=6.0),
        "storm": material("NeonStorm", "#0a2a33", emit="#3dd6ff", emit_strength=6.0),
        "feral": material("NeonFeral", "#320d0d", emit="#d44a4a", emit_strength=6.0),
    }
    windows = [
        material("WindowAmber", "#1a1208", emit="#ffb46b", emit_strength=2.2),
        material("WindowCyan", "#08161a", emit="#7fe7ff", emit_strength=2.0),
        material("WindowViolet", "#140a1d", emit="#c99bff", emit_strength=2.0),
    ]

    parts = []
    # Beveled combat slab: top sits just under the existing 28x18 street plane (y=-0.02),
    # wider so its bevelled rim and curb frame the deck.
    parts.append(box("CombatDeck", (32, 22, 0.6), T(0, -0.36, 0), concrete, bevel=0.12))
    for sx, sz, x, z in ((32.6, 0.7, 0, 11.3), (32.6, 0.7, 0, -11.3), (0.7, 22.6, 16.3, 0), (0.7, 22.6, -16.3, 0)):
        parts.append(box("Curb", (sx, sz, 0.5), T(x, 0.12, z), curb, bevel=0.08))

    # Neon boundary pylons around the combat lane.
    cols = ["violet", "ember", "storm", "feral"]
    i = 0
    for x in (-13.5, -4.5, 4.5, 13.5):
        for z in (-9.6, 9.6):
            base = cylinder("PylonBase", 0.32, 0.5, T(x, 0.25, z), steel, verts=12)
            shaft = cylinder("PylonGlow", 0.13, 2.4, T(x, 1.7, z), neon[cols[i % 4]], verts=10)
            cap = cylinder("PylonCap", 0.26, 0.16, T(x, 2.95, z), steel, verts=12)
            parts += [base, shaft, cap]
            i += 1

    # Rooftop structures behind and beside the deck.
    parts.append(box("Stairwell", (4.2, 3.2, 3.6), T(-10.5, 1.8, -13.6), curb, bevel=0.06))
    parts.append(box("StairwellDoor", (1.1, 0.06, 2.0), T(-10.5, 1.1, -11.95), neon["ember"]))
    for k, x in enumerate((6.0, 8.6)):
        parts.append(box(f"HVAC{k}", (2.2, 1.6, 1.4), T(x, 0.75, -13.2), steel, bevel=0.05))
        parts.append(cylinder(f"HVACFan{k}", 0.55, 0.12, T(x, 1.62, -13.2), curb, verts=16))
    # Water tank on legs.
    tank = cylinder("WaterTank", 1.5, 2.6, T(13.8, 4.3, -13.8), steel, verts=20)
    roof = bpy.ops.mesh.primitive_cone_add(radius1=1.6, depth=0.9, vertices=20, location=T(13.8, 6.05, -13.8))
    roofo = bpy.context.active_object
    assign(roofo, steel)
    parts += [tank, roofo]
    for dx, dz in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        parts.append(cylinder("TankLeg", 0.09, 3.0, T(13.8 + dx * 1.05, 1.5, -13.8 + dz * 1.05), steel, verts=8))
    # Antenna mast with a storm-blue beacon.
    parts.append(cylinder("Antenna", 0.07, 7.0, T(-15.2, 3.5, -12.6), steel, verts=8))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=T(-15.2, 7.1, -12.6), segments=12, ring_count=8)
    beacon = bpy.context.active_object
    assign(beacon, neon["storm"])
    parts.append(beacon)

    # Distant Raging City skyline on an arc behind the arena (inside the 55-unit fog end).
    rnd = random.Random(SEED + 1)
    for n in range(30):
        ang = math.radians(-82 + n * (164 / 29) + rnd.uniform(-2, 2))
        radius = rnd.uniform(30, 48)
        x, z = math.sin(ang) * radius, -math.cos(ang) * radius
        w, d, h = rnd.uniform(3, 6.5), rnd.uniform(3, 6.5), rnd.uniform(16, 52)
        t = box("Tower", (w, d, h), T(x, h / 2 - 1.0, z), tower)
        t.rotation_euler = (0, 0, -ang)
        parts.append(t)
        # Emissive window bands facing the arena.
        for b in range(int(h // 6)):
            y = 2.5 + b * 6 + rnd.uniform(-0.6, 0.6)
            if y > h - 2:
                break
            fx = x - math.sin(ang) * (d / 2 + 0.03)
            fz = z + math.cos(ang) * (d / 2 + 0.03)
            band = box("Windows", (w * 0.82, 0.05, 0.55), T(fx, y - 1.0, fz), windows[rnd.randrange(3)])
            band.rotation_euler = (0, 0, -ang)
            parts.append(band)

    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    arena = join(parts, "AshblockHeightsArena")
    arena["kaijax_asset"] = "ashblock_heights_arena"
    export(os.path.join(OUT, "arenas", "ashblock_heights_arena.glb"))


# --------------------------------------------------------------------------- sky
def build_sky_dome():
    reset()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=90, segments=48, ring_count=24, location=(0, 0, 0))
    dome = bpy.context.active_object
    dome.name = "RagingCitySkyDome"
    # Inverted: normals point inward so the dome renders from inside with default culling.
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.flip_normals()
    bpy.ops.object.mode_set(mode="OBJECT")
    shade_smooth(dome)

    # Twilight/storm gradient by elevation, with a warm city glow low on the horizon and a
    # darker storm band. Stored as COLOR_0 vertex colours (three: vertexColors).
    stops = [
        (-0.30, "#07080f"),
        (0.00, "#7a3060"),  # warm city glow on the horizon
        (0.06, "#53307a"),  # twilight violet
        (0.20, "#2c3a6e"),  # storm band
        (0.45, "#16204a"),
        (1.00, "#080b1e"),
    ]
    lin = [(e, hex_rgb(c)) for e, c in stops]
    mesh = dome.data
    attr = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
    rnd = random.Random(SEED + 2)
    for v in mesh.vertices:
        e = v.co.z / 90
        for (e0, c0), (e1, c1) in zip(lin, lin[1:]):
            if e0 <= e <= e1:
                t = (e - e0) / (e1 - e0)
                col = [c0[k] + (c1[k] - c0[k]) * t for k in range(3)]
                break
        else:
            col = list(lin[-1][1] if e > 0 else lin[0][1])
        # Faint storm mottling so the gradient is not perfectly flat.
        n = 1.0 + rnd.uniform(-0.05, 0.05)
        attr.data[v.index].color = (col[0] * n, col[1] * n, col[2] * n, 1.0)
    mat = material("SkyDome", "#ffffff", rough=1.0)
    assign(dome, mat)
    dome["kaijax_asset"] = "raging_city_sky_dome"
    export(os.path.join(OUT, "sky", "raging_city_sky_dome.glb"))


def build_cloud_ring():
    reset()
    tex = bpy.data.textures.new("CloudNoise", type="CLOUDS")
    tex.noise_scale = 0.9
    tex.noise_depth = 3
    cloud_mat = material("StormCloud", "#5a5470", rough=1.0, emit="#2a2040", emit_strength=0.25)
    rnd = random.Random(SEED + 3)
    clusters = []
    for c in range(12):
        ang = math.radians(c * 30 + rnd.uniform(-8, 8))
        radius = rnd.uniform(60, 74)
        cx, cz = math.sin(ang) * radius, -math.cos(ang) * radius
        cy = rnd.uniform(16, 26)
        lobes = []
        for lobe in range(rnd.randint(4, 6)):
            r = rnd.uniform(2.6, 4.6)
            off = (rnd.uniform(-5, 5), rnd.uniform(-0.8, 1.2), rnd.uniform(-2.2, 2.2))
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=T(cx + off[0], cy + off[1], cz + off[2]))
            lobes.append(bpy.context.active_object)
        cl = join(lobes, f"CloudCluster{c:02d}")
        # Sculpt: merge lobes into one skin, then noise-displace for billowing detail.
        rm = cl.modifiers.new("Remesh", "REMESH")
        rm.mode = "VOXEL"
        rm.voxel_size = 0.55
        bpy.ops.object.modifier_apply(modifier=rm.name)
        disp = cl.modifiers.new("Billow", "DISPLACE")
        disp.texture = tex
        disp.strength = 1.1
        bpy.ops.object.modifier_apply(modifier=disp.name)
        sm = cl.modifiers.new("Smooth", "SMOOTH")
        sm.iterations = 6
        bpy.ops.object.modifier_apply(modifier=sm.name)
        dec = cl.modifiers.new("Budget", "DECIMATE")
        dec.ratio = 0.35
        bpy.ops.object.modifier_apply(modifier=dec.name)
        cl.scale = (1.0, 1.0, 0.55)  # flatten (Blender Z = up)
        bpy.ops.object.transform_apply(scale=True)
        # Lighter tops, darker storm bellies (COLOR_0).
        attr = cl.data.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
        zs = [v.co.z for v in cl.data.vertices]
        z0, z1 = min(zs), max(zs)
        for v in cl.data.vertices:
            t = (v.co.z - z0) / max(1e-6, z1 - z0)
            shade = 0.35 + 0.65 * t
            attr.data[v.index].color = (shade * 0.95, shade * 0.9, shade, 1.0)
        assign(cl, cloud_mat)
        shade_smooth(cl)
        clusters.append(cl)
    ring = join(clusters, "RagingCityCloudRing")
    ring["kaijax_asset"] = "raging_city_cloud_ring"
    export(os.path.join(OUT, "sky", "raging_city_cloud_ring.glb"))


# --------------------------------------------------------------------------- apparitions
APPARITIONS = {
    # name: (colour, tendril curl, crown spikes, tendril lift)
    "pyraxis": (EMBER, 0.55, 7, 0.9),   # ember: rising flame-like tendrils
    "thryxen": (STORM, 0.25, 5, 0.3),   # storm: jagged, wide-swept tendrils
    "kar_voth": (FERAL, 0.8, 4, -0.2),  # feral: low, hooked, predatory tendrils
    "myrr_kai": (MEMORY, 0.4, 9, 0.5),  # memory: woven, many-pointed crown
}
BONE_NAMES = (
    ["Root", "Core_01", "Core_02", "Core_03", "Core_04", "Crown"]
    + [f"Tendril_{side}{row}_{seg:02d}" for side in "LR" for row in (1, 2) for seg in (1, 2, 3)]
)
assert len(BONE_NAMES) == 18
CLIPS = ("Idle", "Manifest", "Surge", "Recede", "Witness")


def build_apparition(god, colour, curl, spikes, lift):
    reset()
    rnd = random.Random(f"{SEED}-{god}")
    # Body: stacked, tapering energy column (Blender Z up). Feet do not exist: it hovers.
    pieces = []
    for k, (z, r) in enumerate(((0.55, 0.42), (1.05, 0.55), (1.55, 0.6), (2.05, 0.48), (2.5, 0.36))):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(0, 0, z), segments=24, ring_count=12)
        pieces.append(bpy.context.active_object)
    # Crown: ring of spikes above the core.
    for s in range(spikes):
        a = 2 * math.pi * s / spikes
        bpy.ops.mesh.primitive_cone_add(radius1=0.09, depth=0.55, vertices=8, location=(math.cos(a) * 0.32, math.sin(a) * 0.32, 3.0))
        sp = bpy.context.active_object
        sp.rotation_euler = (math.sin(a) * -0.35, math.cos(a) * 0.35, 0)
        pieces.append(sp)
    # Tendrils: two rows per side, three segments each, following the bone chains below.
    chains = {}
    for side, sx in (("L", -1), ("R", 1)):
        for row, (z0, spread) in ((1, (2.1, 1.0)), (2, (1.3, 0.8))):
            pts = [Vector((sx * 0.45, 0, z0))]
            for seg in range(3):
                prev = pts[-1]
                pts.append(prev + Vector((sx * spread * 0.55, rnd.uniform(-0.12, 0.12), lift * 0.35 - curl * 0.18 * seg)))
            chains[(side, row)] = pts
            for seg in range(3):
                a, b = pts[seg], pts[seg + 1]
                mid = (a + b) / 2
                length = (b - a).length
                bpy.ops.mesh.primitive_cylinder_add(radius=0.11 - seg * 0.025, depth=length, vertices=10, location=mid)
                cyl = bpy.context.active_object
                cyl.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
                pieces.append(cyl)
    body = join(pieces, f"{god.title()}Apparition")
    # Sculpt into one flowing spectral form.
    rm = body.modifiers.new("Remesh", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = 0.06
    bpy.ops.object.modifier_apply(modifier=rm.name)
    sm = body.modifiers.new("Smooth", "SMOOTH")
    sm.iterations = 4
    bpy.ops.object.modifier_apply(modifier=sm.name)
    dec = body.modifiers.new("Budget", "DECIMATE")
    dec.ratio = 0.3
    bpy.ops.object.modifier_apply(modifier=dec.name)
    sub = body.modifiers.new("Subdiv", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.modifier_apply(modifier=sub.name)
    shade_smooth(body)
    assign(body, material(f"{god}_Spectral", colour, rough=0.3, emit=colour, emit_strength=0.9, alpha=0.82))

    # Armature: 18 bones.
    bpy.ops.object.armature_add(location=(0, 0, 0))
    rig = bpy.context.active_object
    rig.name = f"{god.title()}Rig"
    bpy.ops.object.mode_set(mode="EDIT")
    eb = rig.data.edit_bones
    eb.remove(eb[0])

    def bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head, b.tail = Vector(head), Vector(tail)
        if parent:
            b.parent = eb[parent]
        return b

    bone("Root", (0, 0, 0), (0, 0, 0.4))
    zs = (0.4, 1.0, 1.6, 2.2, 2.75)
    for k in range(4):
        bone(f"Core_{k + 1:02d}", (0, 0, zs[k]), (0, 0, zs[k + 1]), "Root" if k == 0 else f"Core_{k:02d}")
    bone("Crown", (0, 0, 2.75), (0, 0, 3.3), "Core_04")
    for (side, row), pts in chains.items():
        parent = "Core_03" if row == 1 else "Core_02"
        for seg in range(3):
            name = f"Tendril_{side}{row}_{seg + 1:02d}"
            bone(name, pts[seg], pts[seg + 1], parent if seg == 0 else f"Tendril_{side}{row}_{seg:02d}")
    bpy.ops.object.mode_set(mode="OBJECT")
    assert sorted(b.name for b in rig.data.bones) == sorted(BONE_NAMES), "unexpected bone set"

    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    # Skin weights: Blender's heat weighting fails silently on this remeshed spectral body
    # (it returned empty groups for every vertex), so weights are computed directly: each
    # vertex is blended across its two nearest bone segments by inverse distance.
    bpy.ops.object.parent_set(type="ARMATURE_NAME")
    segs = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in rig.data.bones if b.name != "Root"}

    def seg_dist(p, a, b):
        ab = b - a
        t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab))))
        return (p - (a + ab * t)).length

    weighted = 0
    for v in body.data.vertices:
        d = sorted((seg_dist(v.co, a, b), n) for n, (a, b) in segs.items())[:2]
        # Blend only near real joints (second bone almost as close); otherwise rigid, so torso
        # vertices beside a tendril root do not get dragged along when the tendril bends.
        if d[1][0] > d[0][0] * 1.25 + 0.02:
            d = d[:1]
        w = [1.0 / max(1e-4, dist) ** 8 for dist, _ in d]
        total = sum(w)
        for (dist, name), wi in zip(d, w):
            body.vertex_groups[name].add([v.index], wi / total, "REPLACE")
        weighted += 1
    print(f"[kaijax-assets] {god}: skin weights = nearest-segment, weighted {weighted}/{len(body.data.vertices)} vertices")

    # Five clips, each its own action (exported as separate glTF animations).
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")
    pb = rig.pose.bones
    for p in pb:
        p.rotation_mode = "XYZ"
    tendrils = [n for n in BONE_NAMES if n.startswith("Tendril")]

    def key(frame, pose):
        for name, (loc, rot, scale) in pose.items():
            b = pb[name]
            b.location, b.rotation_euler, b.scale = loc, rot, scale
            b.keyframe_insert("location", frame=frame)
            b.keyframe_insert("rotation_euler", frame=frame)
            b.keyframe_insert("scale", frame=frame)

    def pose(root_z=0.0, core_bend=0.0, crown_spin=0.0, tendril=0.0, scale=1.0):
        p = {"Root": ((0, 0, root_z), (0, 0, 0), (scale, scale, scale))}
        for k in range(1, 5):
            p[f"Core_{k:02d}"] = ((0, 0, 0), (core_bend, 0, 0), (1, 1, 1))
        p["Crown"] = ((0, 0, 0), (0, crown_spin, 0), (1, 1, 1))
        for n in tendrils:
            s = -1 if "_L" in n else 1
            p[n] = ((0, 0, 0), (tendril, 0, s * tendril * 0.6), (1, 1, 1))
        return p

    clip_keys = {
        "Idle": [(1, pose()), (30, pose(root_z=0.12, tendril=0.12)), (60, pose())],
        "Manifest": [(1, pose(root_z=-0.6, scale=0.05)), (20, pose(root_z=0.25, scale=1.08, tendril=0.4)), (36, pose())],
        "Surge": [(1, pose()), (8, pose(core_bend=-0.12, tendril=-0.3)), (16, pose(core_bend=0.1, tendril=0.55, root_z=0.2)), (30, pose())],
        "Recede": [(1, pose()), (24, pose(root_z=0.5, scale=0.05, tendril=0.6))],
        "Witness": [(1, pose()), (40, pose(core_bend=0.1, crown_spin=0.6, tendril=0.2)), (80, pose(crown_spin=1.2))],
    }
    rig.animation_data_create()
    for clip in CLIPS:
        act = bpy.data.actions.new(clip)
        act.use_fake_user = True
        rig.animation_data.action = act
        for frame, p in clip_keys[clip]:
            key(frame, p)
        track = rig.animation_data.nla_tracks.new()
        track.name = clip
        track.strips.new(clip, 1, act)
    rig.animation_data.action = None
    bpy.ops.object.mode_set(mode="OBJECT")
    rig["kaijax_asset"] = f"{god}_apparition"
    rig["kaijax_playable"] = False
    export(os.path.join(OUT, "apparitions", f"{god}_apparition.glb"), animations=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    only = set(argv)
    jobs = [("arena", build_arena), ("sky_dome", build_sky_dome), ("cloud_ring", build_cloud_ring)]
    for god, args in APPARITIONS.items():
        jobs.append((god, lambda g=god, a=args: build_apparition(g, *a)))
    for name, job in jobs:
        if only and name not in only:
            continue
        print(f"[kaijax-assets] building {name}")
        job()
    print("[kaijax-assets] done")


if __name__ == "__main__":
    main()

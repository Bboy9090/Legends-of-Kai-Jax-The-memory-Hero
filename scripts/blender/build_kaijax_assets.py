"""Headless Blender asset pipeline for Legends of Kai-Jax: The Memory Hero.

Run from the repository root:

    blender --background --python scripts/blender/build_kaijax_assets.py

Builds and exports glTF 2.0 binaries into apps/web/public/models/:

  arenas/ashblock_heights_arena.glb   beveled concrete combat deck + curb, neon boundary
                                      pylons, rooftop structures, distant Raging City skyline
  sky/raging_city_sky_dome.glb        inverted twilight/storm dome (vertex-colour gradient)
  sky/raging_city_cloud_ring.glb      12 multi-lobe sculpted cloud clusters on a ring
  characters/<god>_sabertooth_god.glb the First Sabertooth Gods as NON-PLAYABLE beast-spirits for
                                      flashbacks, battle invocation and preview (kar_voth, thryxen,
                                      pyraxis, myrr_kai): sculpted quadruped sabertooth, rig with
                                      jaw/fang/ear/leg/tail bones, 5 clips
  symbols/<symbol>.glb                the four canonical symbols: twin_crossed_fangs, crown_of_storm,
                                      ember_fang, three_inked_tails

Canon notes: the gods follow "The First Sabertooth Gods" myth canon (creator-locked) and the
owner's 2026-12-13 build direction; see the First Sabertooth Gods section below. They are
non-playable. No playable character model is generated or replaced here: Kai, Jax, Kai-Jax,
Boryn and Borax keep their approved GLBs.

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
    # Bake the result into world space so vertex coordinates (used for patterns and skin
    # weights) match bone positions whatever origin the first part had.
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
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


# --------------------------------------------------------------------------- First Sabertooth Gods
# Canon: "The First Sabertooth Gods" myth canon (creator-locked). Four beast-spirits, NON-PLAYABLE:
#   Kar-Voth, The First Fang     primordial sabertooth; symbol: twin elongated fangs crossing
#   Thryxen, The Storm Sovereign sabertooth lion (Stormmane); symbol: crown of wind and lightning
#   Pyraxis, The Bloodward Titan sabertooth tiger; symbol: a fang split down the centre, ember-orange
#   Myrr'Kai, The Memory Eater   fusion god (chimera / arachnid-sabertooth); symbol: three
#                                interwoven tails marked with ink
# Owner build direction (2026-12-13): Kar-Voth crimson-slate, gaunt, oversized crossed bone-white
# fangs, articulated jaw/fang bones; Thryxen storm-gold/electric-cyan, towering layered Stormmane,
# floating crown halo, upright sovereign idle; Pyraxis colossal, volcanic striped armour plates,
# split ember fang, immovable shield stance; Myrr'Kai bone-white and ink-black, arachnid-ink
# markings, three independent interwoven tails (Tail_1 electric velocity, Tail_2 web-ink anchor,
# Tail_3 ember-memory).
#
# Blender space: +Z up, the beast faces -Y (exported glTF faces +Z, toward a three.js camera).

CLIPS = ("Idle", "Manifest", "Surge", "Recede", "Witness")

GODS = {
    "kar_voth": dict(
        title="Kar-Voth, The First Fang", girth=0.8, bulk=1.0, height=1.0, neck_lift=0.0,
        body=("#5a6274", "#a3222f"), fang_scale=1.7, crossed=True, accent="#ff3b3b",
    ),
    "thryxen": dict(
        title="Thryxen, The Storm Sovereign", girth=1.0, bulk=1.05, height=1.08, neck_lift=0.22,
        body=("#b08a3a", "#6f5420"), fang_scale=1.1, crossed=False, accent="#3dd6ff",
    ),
    "pyraxis": dict(
        title="Pyraxis, The Bloodward Titan", girth=1.3, bulk=1.25, height=1.05, neck_lift=-0.05,
        body=("#c4561a", "#120a08"), fang_scale=1.2, crossed=False, accent="#ff8a3d",
    ),
    "myrr_kai": dict(
        title="Myrr'Kai, The Memory Eater", girth=0.95, bulk=1.0, height=1.0, neck_lift=0.08,
        body=("#e8e4da", "#0c0c10"), fang_scale=1.25, crossed=False, accent="#b76dff",
    ),
}


def ellipsoid(center, radii, segments=28, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=center, segments=segments, ring_count=rings)
    o = bpy.context.active_object
    o.scale = radii
    # Scale only: Blender's transform_apply also applies location by default, which would move
    # the origin to the world origin and make later rotations swing the part around (0, 0, 0).
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return o


def rotate_in_place(o, euler):
    """Rotate a mesh about its own bounding-box centre (its origin may sit at the world origin)."""
    from mathutils import Euler
    bm = bmesh.new()
    bm.from_mesh(o.data)
    cent = sum((v.co for v in bm.verts), Vector()) / max(1, len(bm.verts))
    bmesh.ops.rotate(bm, verts=bm.verts, cent=cent, matrix=Euler(euler).to_matrix())
    bm.to_mesh(o.data)
    bm.free()


def limb(p0, p1, r0, r1, verts=16):
    """Tapered tube from p0 to p1 with rounded ends (for legs, neck, tails)."""
    a, b = Vector(p0), Vector(p1)
    bpy.ops.mesh.primitive_cone_add(radius1=r0, radius2=r1, depth=(b - a).length, vertices=verts, location=(a + b) / 2)
    o = bpy.context.active_object
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(rotation=True)
    caps = [ellipsoid(tuple(a), (r0, r0, r0), 12, 8), ellipsoid(tuple(b), (r1, r1, r1), 12, 8)]
    return [o, *caps]


def fill_white(o):
    attr = o.data.color_attributes.get("Col") or o.data.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
    for i in range(len(o.data.vertices)):
        attr.data[i].color = (1, 1, 1, 1)


def vc_material(name, rough=0.55, metal=0.05, emit=None, emit_strength=0.0):
    """Principled material whose base colour comes from the 'Col' vertex colours (exported as COLOR_0)."""
    mat = material(name, "#ffffff", rough=rough, metal=metal, emit=emit, emit_strength=emit_strength)
    nt = mat.node_tree
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return mat


def tail_chain(start, n, seg_len, phase, lift, sway, r0, fan=0.0):
    """Points of a curving tail, plus tube parts along them."""
    pts = [Vector(start)]
    for k in range(n):
        p = pts[-1]
        ang = phase + k * 0.55
        pts.append(p + Vector((fan + math.sin(ang) * sway, seg_len, lift * (0.9 - k * 0.25))))
    parts = []
    for k in range(n):
        parts += limb(pts[k], pts[k + 1], r0 * (1 - k * 0.18), r0 * (1 - (k + 1) * 0.18))
    return pts, parts


def build_god(god, spec):
    reset()
    g, bulk, hgt = spec["girth"], spec["bulk"], spec["height"]
    body_hi, body_lo = (hex_rgb(c) for c in spec["body"])

    # ---- anatomy (one sculpted body) --------------------------------------------------
    S = lambda x, y, z: (x * g, y * bulk, z * hgt)  # noqa: E731
    # Sabertooth build: massive forequarters and shoulder hump, sloping back, thick short legs,
    # big broad head with a short powerful muzzle.
    gaunt = 0.82 if god == "kar_voth" else 1.0
    parts = [
        ellipsoid(S(0, -0.66, 1.24), (0.64 * g, 0.72 * bulk, 0.62 * hgt)),            # chest / forequarters
        ellipsoid(S(0, -0.55, 1.6), (0.5 * g, 0.55 * bulk, 0.34 * hgt)),               # shoulder hump
        ellipsoid(S(0, 0.05, 1.18), (0.5 * g * gaunt, 0.95 * bulk, 0.46 * hgt * gaunt)),  # torso
        ellipsoid(S(0, 0.86, 1.16), (0.48 * g, 0.52 * bulk, 0.48 * hgt)),             # hips
    ]
    nl = spec["neck_lift"]
    neck_a, neck_b = Vector(S(0, -1.02, 1.42)), Vector(S(0, -1.42, 1.78 + nl))
    head_c = Vector(S(0, -1.66, 1.82 + nl))
    parts += limb(neck_a, neck_b, 0.42 * g, 0.36 * g)
    parts.append(ellipsoid(tuple(head_c), (0.47 * g, 0.5, 0.42)))
    parts.append(ellipsoid(tuple(head_c + Vector((0, -0.44, -0.1))), (0.31 * g, 0.3, 0.25)))  # muzzle
    parts.append(ellipsoid(tuple(head_c + Vector((0, -0.1, 0.16))), (0.36 * g, 0.36, 0.18)))  # brow ridge
    jaw_c = head_c + Vector((0, -0.4, -0.31))
    parts.append(ellipsoid(tuple(jaw_c), (0.25 * g, 0.3, 0.1)))  # lower jaw
    for sx in (-1, 1):  # ears
        bpy.ops.mesh.primitive_cone_add(radius1=0.11, depth=0.22, vertices=10, location=tuple(head_c + Vector((sx * 0.3, 0.14, 0.34))))
        parts.append(bpy.context.active_object)
    legs = {}
    for name, (y0, yk, yp) in {"F": (-0.72, -0.8, -0.86), "B": (0.88, 1.02, 0.92)}.items():
        for side, sx in (("L", -1), ("R", 1)):
            top = Vector(S(sx * 0.4, y0, 1.0))
            knee = Vector(S(sx * 0.42, yk, 0.54))
            paw = Vector(S(sx * 0.42, yp, 0.12))
            if god == "pyraxis":  # immovable shield stance: wide-set legs
                knee.x *= 1.15
                paw.x *= 1.28
            legs[f"{name}{side}"] = (top, knee, paw)
            heavy = 1.2 if name == "F" else 1.0  # forelimbs are the sabertooth's grappling weapons
            parts += limb(top, knee, 0.25 * g * heavy, 0.19 * g * heavy)
            parts += limb(knee, paw, 0.19 * g * heavy, 0.16 * g * heavy)
            parts.append(ellipsoid(tuple(paw + Vector((0, -0.08, -0.02))), (0.22 * g * heavy, 0.27, 0.12)))
    tails = {}
    if god == "myrr_kai":
        # Three independent tails fanning back from the rump, interweaving as they curl.
        # Each tail fans to its own side (Tail_1 left, Tail_2 centre/high, Tail_3 right) and weaves
        # across its neighbours with a phase-shifted sway.
        for k, (fan, phase, lift) in enumerate(((-0.3, 0.4, 0.16), (0.0, 2.9, 0.32), (0.3, 3.6, 0.16)), start=1):
            pts, tp = tail_chain(S(0, 1.26, 1.24), 3, 0.48, phase, lift, 0.14, 0.12, fan=fan)
            tails[f"Tail_{k}"] = pts
            parts += tp
    else:
        seg = 0.4 if god == "thryxen" else 0.3  # lion tail long; tiger/primordial shorter
        pts, tp = tail_chain(S(0, 1.26, 1.24), 4 if god == "thryxen" else 3, seg, 0.0, -0.1, 0.06, 0.11 * g)
        tails["Tail"] = pts
        parts += tp
        if god == "thryxen":  # lion's tail tuft
            parts.append(ellipsoid(tuple(pts[-1]), (0.13, 0.16, 0.13), 12, 8))
    body = join(parts, f"{god}_Body")
    rm = body.modifiers.new("Remesh", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = 0.04
    bpy.ops.object.modifier_apply(modifier=rm.name)
    sm = body.modifiers.new("Smooth", "SMOOTH")
    sm.iterations = 5
    bpy.ops.object.modifier_apply(modifier=sm.name)
    dec = body.modifiers.new("Budget", "DECIMATE")
    dec.ratio = 0.5
    bpy.ops.object.modifier_apply(modifier=dec.name)
    shade_smooth(body)

    # ---- surface pattern (vertex colours) --------------------------------------------
    attr = body.data.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
    for v in body.data.vertices:
        x, y, z = v.co
        top = max(0.0, min(1.0, (z - 0.9) / 1.3))
        c = [body_hi[i] * (0.55 + 0.45 * top) for i in range(3)]
        if god == "kar_voth":  # crimson along the spine ridge, slate flanks
            t = max(0.0, min(1.0, (z - 1.2) / 0.4)) * max(0.0, 1 - abs(x) / 0.5)
            # Raked crimson scar bands down the flanks.
            if z > 0.6 and math.sin(y * 5.0 - z * 3.0) > 0.72:
                t = max(t, 0.85)
            c = [c[i] * (1 - t) + body_lo[i] * t for i in range(3)]
        elif god == "pyraxis":  # black tiger stripes across the flanks
            if math.sin(y * 9.0 + abs(x) * 3.5 + z * 2.0) > 0.62 and z > 0.5:
                c = list(body_lo)
        elif god == "myrr_kai":  # arachnid ink web: fine radial strands + concentric rings (dorsal)
            ang = math.atan2(z - 1.2, x)
            dorsal = z > 0.8
            if dorsal and (abs(math.sin(ang * 5)) < 0.11 or abs(math.sin(y * 6.0)) < 0.09):
                c = list(body_lo)
            # Arachnid ink chevrons wrapping the flanks.
            if z > 0.6 and abs(math.sin(y * 4.0 + abs(x) * 4.0)) < 0.24:
                c = list(body_lo)
        elif god == "thryxen":  # paler storm-gold underside
            c = [c[i] + (0.25 if z < 1.0 else 0.0) * (1 - c[i]) * 0.5 for i in range(3)]
        attr.data[v.index].color = (*c, 1.0)
    assign(body, vc_material(f"{god}_Hide", rough=0.6))

    # ---- accessories (separate materials, joined into one skinned mesh) --------------
    bone_mat = material(f"{god}_Bone", "#efe9dc", rough=0.35)
    accent_mat = material(f"{god}_Accent", spec["accent"], rough=0.3, emit=spec["accent"], emit_strength=2.5)
    extras = []
    fs = spec["fang_scale"]
    fang_tips = {}
    for side, sx in (("L", -1), ("R", 1)):
        root = head_c + Vector((sx * 0.13, -0.66, -0.2))
        length = 0.5 * fs
        tip = root + Vector((-sx * (0.16 * fs if spec["crossed"] else 0.0), -0.08, -length))
        fang_tips[side] = (root, tip)
        bpy.ops.mesh.primitive_cone_add(radius1=0.055 * fs ** 0.5, radius2=0.004, depth=(tip - root).length, vertices=12, location=(root + tip) / 2)
        f = bpy.context.active_object
        f.rotation_euler = (tip - root).to_track_quat("Z", "Y").to_euler()
        f.rotation_euler.rotate_axis("X", math.pi)
        bpy.ops.object.transform_apply(rotation=True)
        if god == "pyraxis" and side == "R":  # Split Ember Fang: a fang split down the centre, glowing
            assign(f, accent_mat)
            bm = bmesh.new()
            bm.from_mesh(f.data)
            for vtx in bm.verts:
                if vtx.co.x > root.x:
                    vtx.co.x += 0.025
            bm.to_mesh(f.data)
            bm.free()
        else:
            assign(f, bone_mat)
        extras.append(f)
    if god == "thryxen":  # towering layered Stormmane: overlapping clumps, storm-gold to dark umber
        mane_mat = material(f"{god}_Stormmane", "#9a7428", rough=0.8)
        tip_mat = material(f"{god}_StormStreak", "#2a6f88", rough=0.4, emit="#3dd6ff", emit_strength=1.4)
        rnd = random.Random(SEED + 77)
        for layer in range(4):
            count = 12 + layer * 3
            for k in range(count):
                a = 2 * math.pi * (k + 0.5 * layer) / count
                ring = 0.46 + layer * 0.1
                base = head_c + Vector((math.cos(a) * ring, 0.18 + layer * 0.14, math.sin(a) * ring * 0.95 + 0.05))
                out = Vector((math.cos(a), 0.9 + layer * 0.2, math.sin(a) + 0.35)).normalized()
                ln = 0.42 + layer * 0.12 + rnd.uniform(0, 0.1)
                clump = ellipsoid(tuple(base + out * ln * 0.5), (0.13, 0.13, ln * 0.55), 10, 6)
                clump.rotation_euler = out.to_track_quat("Z", "Y").to_euler()
                bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
                assign(clump, mane_mat if layer < 3 or k % 3 else tip_mat)
                extras.append(clump)
        # Floating Crown of Wind and Lightning, a halo directly above the head.
        crown_c = head_c + Vector((0, 0.05, 0.92))
        bpy.ops.mesh.primitive_torus_add(major_radius=0.4, minor_radius=0.035, location=tuple(crown_c))
        halo = bpy.context.active_object
        assign(halo, accent_mat)
        extras.append(halo)
        for k in range(8):
            a = 2 * math.pi * k / 8
            p = crown_c + Vector((math.cos(a) * 0.4, math.sin(a) * 0.4, 0.14))
            bpy.ops.mesh.primitive_cone_add(radius1=0.05, radius2=0.0, depth=0.3 + 0.12 * (k % 2), vertices=4, location=tuple(p))
            sp = bpy.context.active_object
            assign(sp, accent_mat)
            extras.append(sp)
    if god == "pyraxis":  # volcanic striped armour plates on shoulders, back and haunches
        plate_mat = material(f"{god}_VolcanicPlate", "#24140f", rough=0.45, metal=0.5, emit="#ff5a1a", emit_strength=1.1)
        for p, sz, tilt in (((-0.5, -0.62, 1.78), (0.4, 0.62, 0.16), 0.5), ((0.5, -0.62, 1.78), (0.4, 0.62, 0.16), -0.5),
                            ((0, 0.0, 1.66), (0.62, 0.62, 0.14), 0.0), ((0, 0.74, 1.66), (0.6, 0.48, 0.14), 0.0),
                            ((-0.42, 0.86, 1.42), (0.14, 0.46, 0.34), 0.0), ((0.42, 0.86, 1.42), (0.14, 0.46, 0.34), 0.0)):
            pl = box("Plate", sz, S(*p), plate_mat, bevel=0.04)
            rotate_in_place(pl, (0, tilt, 0))
            extras.append(pl)
    if god == "myrr_kai":  # ink-tipped tail ends: Tail_1 electric, Tail_2 web-ink, Tail_3 ember
        for k, col in ((1, "#7fe7ff"), (2, "#0c0c10"), (3, "#ff8a3d")):
            tip = tails[f"Tail_{k}"][-1]
            m = material(f"{god}_TailTip{k}", col, rough=0.3, emit=col if k != 2 else "#b76dff", emit_strength=2.0)
            e = ellipsoid(tuple(tip), (0.09, 0.14, 0.09), 12, 8)
            assign(e, m)
            extras.append(e)
    for e in extras:
        fill_white(e)
    mesh = join([body, *extras], f"{god.title().replace('_', '')}Spirit")

    # ---- armature ----------------------------------------------------------------------
    bpy.ops.object.armature_add(location=(0, 0, 0))
    rig = bpy.context.active_object
    rig.name = f"{god.title().replace('_', '')}Rig"
    bpy.ops.object.mode_set(mode="EDIT")
    eb = rig.data.edit_bones
    eb.remove(eb[0])

    def bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head, b.tail = Vector(head), Vector(tail)
        if parent:
            b.parent = eb[parent]

    bone("Root", (0, 0, 0), (0, 0, 0.4))
    bone("Spine_01", S(0, 0.86, 1.18), S(0, 0.0, 1.22), "Root")
    bone("Spine_02", S(0, 0.0, 1.22), S(0, -0.7, 1.36), "Spine_01")
    bone("Neck", tuple(neck_a), tuple(neck_b), "Spine_02")
    bone("Head", tuple(neck_b), tuple(head_c + Vector((0, -0.55, 0))), "Neck")
    bone("Jaw", tuple(head_c + Vector((0, -0.05, -0.26))), tuple(jaw_c + Vector((0, -0.24, 0))), "Head")
    for side, (root, tip) in fang_tips.items():
        bone(f"Fang_{side}", tuple(root), tuple(tip), "Head")
        sx = -1 if side == "L" else 1
        bone(f"Ear_{side}", tuple(head_c + Vector((sx * 0.3, 0.14, 0.22))), tuple(head_c + Vector((sx * 0.3, 0.14, 0.48))), "Head")
    for key, (top, knee, paw) in legs.items():
        parent = "Spine_02" if key[0] == "F" else "Spine_01"
        bone(f"Leg_{key}_Upper", tuple(top), tuple(knee), parent)
        bone(f"Leg_{key}_Lower", tuple(knee), tuple(paw), f"Leg_{key}_Upper")
    for tname, pts in tails.items():
        for k in range(len(pts) - 1):
            bone(f"{tname}_{k + 1:02d}", tuple(pts[k]), tuple(pts[k + 1]), "Spine_01" if k == 0 else f"{tname}_{k:02d}")
    if god == "thryxen":
        bone("Crown", tuple(head_c + Vector((0, 0.05, 0.75))), tuple(head_c + Vector((0, 0.05, 1.15))), "Head")
    bpy.ops.object.mode_set(mode="OBJECT")
    bone_names = [b.name for b in rig.data.bones]

    # ---- skin weights: nearest bone segment, blended only at real joints ----------------
    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_NAME")
    segs = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in rig.data.bones if b.name != "Root"}

    def seg_dist(p, a, b):
        ab = b - a
        t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab))))
        return (p - (a + ab * t)).length

    mats = mesh.data.materials
    poly_mat = {}
    for poly in mesh.data.polygons:
        for vi in poly.vertices:
            poly_mat[vi] = mats[poly.material_index].name
    for v in mesh.data.vertices:
        mname = poly_mat.get(v.index, "")
        if "Bone" in mname or ("Accent" in mname and god == "pyraxis"):
            cands = {n: s for n, s in segs.items() if n.startswith("Fang")}
        elif god == "thryxen" and "Accent" in mname:
            cands = {n: s for n, s in segs.items() if n == "Crown"}
        elif god == "thryxen" and ("Stormmane" in mname or "StormStreak" in mname):
            cands = {n: s for n, s in segs.items() if n in ("Head", "Neck")}
        else:
            cands = {n: s for n, s in segs.items() if not n.startswith("Fang") and n != "Crown"}
        d = sorted((seg_dist(v.co, a, b), n) for n, (a, b) in cands.items())[:2]
        if len(d) == 1 or d[1][0] > d[0][0] * 1.25 + 0.02:
            d = d[:1]
        w = [1.0 / max(1e-4, dist) ** 8 for dist, _ in d]
        total = sum(w)
        for (dist, name), wi in zip(d, w):
            mesh.vertex_groups[name].add([v.index], wi / total, "REPLACE")

    # ---- clips --------------------------------------------------------------------------
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")
    pb = rig.pose.bones
    for p in pb:
        p.rotation_mode = "XYZ"
    tail_bones = [n for n in bone_names if n.startswith("Tail")]
    ZERO = ((0, 0, 0), (0, 0, 0), (1, 1, 1))

    def pose(root_z=0.0, scale=1.0, neck=0.0, head=0.0, jaw=0.0, spine=0.0, tail=0.0, tail_phase=0.0, front=0.0, crown=0.0, turn=0.0):
        stance = -0.06 if god == "pyraxis" else 0.0
        upright = 0.18 if god == "thryxen" else 0.0
        p = {n: ZERO for n in bone_names}
        p["Root"] = ((0, 0, root_z + stance), (0, 0, 0), (scale, scale, scale))
        p["Spine_02"] = ((0, 0, 0), (spine, 0, 0), (1, 1, 1))
        p["Neck"] = ((0, 0, 0), (neck + upright, 0, turn * 0.4), (1, 1, 1))
        p["Head"] = ((0, 0, 0), (head, 0, turn * 0.6), (1, 1, 1))
        p["Jaw"] = ((0, 0, 0), (jaw, 0, 0), (1, 1, 1))
        for n in tail_bones:
            k = int(n[-2:])
            ph = tail_phase + (int(n.split("_")[1]) if god == "myrr_kai" else 0) * 2.1
            p[n] = ((0, 0, 0), (tail * 0.3, 0, math.sin(ph + k * 0.8) * tail), (1, 1, 1))
        for n in bone_names:
            if n.startswith("Leg_F") and n.endswith("Upper"):
                p[n] = ((0, 0, 0), (front, 0, 0), (1, 1, 1))
        if "Crown" in p:
            p["Crown"] = ((0, 0, 0), (0, 0, crown), (1, 1, 1))
        return p

    def key(frame, p):
        for name, (loc, rot, scl) in p.items():
            b = pb[name]
            b.location, b.rotation_euler, b.scale = loc, rot, scl
            for path in ("location", "rotation_euler", "scale"):
                b.keyframe_insert(path, frame=frame)

    jaw_open = 0.5 if god == "kar_voth" else 0.35
    surge = [(1, pose()), (8, pose(neck=0.35, head=0.25, jaw=jaw_open, front=-0.35, spine=0.12, tail=0.4)),
             (14, pose(neck=0.38, head=0.3, jaw=0.05 if god == "kar_voth" else jaw_open, front=-0.3, tail=0.45, tail_phase=1.5)),
             (20, pose(neck=0.35, head=0.25, jaw=jaw_open, front=-0.32, tail=0.4, tail_phase=3.0)), (34, pose())]
    clip_keys = {
        "Idle": [(1, pose(tail=0.18)), (30, pose(root_z=0.03, neck=0.04, tail=0.18, tail_phase=math.pi, crown=1.05)), (60, pose(tail=0.18, tail_phase=2 * math.pi, crown=2.1))],
        "Manifest": [(1, pose(root_z=-0.8, scale=0.05)), (22, pose(root_z=0.1, scale=1.06, neck=0.2, jaw=0.2)), (40, pose())],
        "Surge": surge,
        "Recede": [(1, pose()), (26, pose(root_z=0.6, scale=0.05, neck=0.3))],
        "Witness": [(1, pose(turn=-0.5, tail=0.2)), (40, pose(turn=0.5, tail=0.2, tail_phase=math.pi, crown=1.5)), (80, pose(turn=-0.5, tail=0.2, tail_phase=2 * math.pi, crown=3.0))],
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
    rig["kaijax_asset"] = f"{god}_sabertooth_god"
    rig["kaijax_playable"] = False
    rig["kaijax_title"] = spec["title"]
    print(f"[kaijax-assets] {god}: {len(bone_names)} bones, {len(mesh.data.vertices)} vertices")
    export(os.path.join(OUT, "characters", f"{god}_sabertooth_god.glb"), animations=True)


# --------------------------------------------------------------------------- canonical symbols
def build_symbol(name):
    reset()
    bone_mat = material("SymbolBone", "#efe9dc", rough=0.35, emit="#fff3d6", emit_strength=0.6)
    parts = []
    if name == "twin_crossed_fangs":  # Kar-Voth
        core = material("SymbolCrimson", "#7c1b25", emit="#ff3b3b", emit_strength=3.0)
        for sx in (-1, 1):
            bpy.ops.mesh.primitive_cone_add(radius1=0.16, radius2=0.01, depth=1.6, vertices=16, location=(0, 0, 0))
            f = bpy.context.active_object
            f.rotation_euler = (0, sx * 0.62, 0)
            assign(f, bone_mat)
            parts.append(f)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(0, 0, 0.05))
        c = bpy.context.active_object
        assign(c, core)
        parts.append(c)
    elif name == "crown_of_storm":  # Thryxen
        storm = material("SymbolStorm", "#2a7f99", emit="#3dd6ff", emit_strength=4.0)
        gold = material("SymbolStormGold", "#b08a3a", metal=0.8, rough=0.3, emit="#f5c96a", emit_strength=0.8)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.6, minor_radius=0.06, location=(0, 0, 0))
        ring = bpy.context.active_object
        assign(ring, gold)
        parts.append(ring)
        for k in range(8):
            a = 2 * math.pi * k / 8
            bpy.ops.mesh.primitive_cone_add(radius1=0.07, radius2=0.0, depth=0.5 + 0.25 * (k % 2), vertices=4,
                                            location=(math.cos(a) * 0.6, math.sin(a) * 0.6, 0.3))
            s = bpy.context.active_object
            s.rotation_euler = (0, 0, a)
            assign(s, storm)
            parts.append(s)
    elif name == "ember_fang":  # Pyraxis: a fang split down the centre, glowing ember-orange
        ember = material("SymbolEmber", "#c4561a", emit="#ff8a3d", emit_strength=4.0)
        for sx in (-1, 1):
            bpy.ops.mesh.primitive_cone_add(radius1=0.2, radius2=0.01, depth=1.5, vertices=16, location=(sx * 0.06, 0, 0))
            f = bpy.context.active_object
            f.rotation_euler = (math.pi, 0, 0)
            bm = bmesh.new()
            bm.from_mesh(f.data)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x * sx < -1e-4], context="VERTS")
            bm.to_mesh(f.data)
            bm.free()
            assign(f, ember)
            parts.append(f)
    elif name == "three_inked_tails":  # Myrr'Kai: three interwoven tails marked with ink
        cols = [("SymbolTailElectric", "#e8e4da", "#7fe7ff"), ("SymbolTailInk", "#0c0c10", "#b76dff"), ("SymbolTailEmber", "#e8e4da", "#ff8a3d")]
        for k, (mname, base, glow) in enumerate(cols):
            m = material(mname, base, rough=0.4, emit=glow, emit_strength=1.6)
            curve = bpy.data.curves.new(f"Tail{k}", "CURVE")
            curve.dimensions = "3D"
            curve.bevel_depth = 0.07
            curve.bevel_resolution = 4
            spl = curve.splines.new("POLY")
            n = 40
            spl.points.add(n - 1)
            for i in range(n):
                t = i / (n - 1)
                a = t * 2.4 * math.pi + k * 2 * math.pi / 3
                spl.points[i].co = (math.cos(a) * 0.32 * (1 - 0.4 * t), math.sin(a) * 0.32 * (1 - 0.4 * t), -0.8 + 1.6 * t, 1)
            obj = bpy.data.objects.new(mname, curve)
            bpy.context.collection.objects.link(obj)
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)
            bpy.ops.object.convert(target="MESH")
            assign(obj, m)
            parts.append(obj)
    sym = join(parts, name)
    sym["kaijax_asset"] = f"symbol_{name}"
    export(os.path.join(OUT, "symbols", f"{name}.glb"))


SYMBOLS = ("twin_crossed_fangs", "crown_of_storm", "ember_fang", "three_inked_tails")


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    only = set(argv)
    jobs = [("arena", build_arena), ("sky_dome", build_sky_dome), ("cloud_ring", build_cloud_ring)]
    for god, spec in GODS.items():
        jobs.append((god, lambda g=god, sp=spec: build_god(g, sp)))
    for sym in SYMBOLS:
        jobs.append((sym, lambda n=sym: build_symbol(n)))
    for name, job in jobs:
        if only and name not in only:
            continue
        print(f"[kaijax-assets] building {name}")
        job()
    print("[kaijax-assets] done")


if __name__ == "__main__":
    main()

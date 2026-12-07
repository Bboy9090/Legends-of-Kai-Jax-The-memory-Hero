#!/usr/bin/env python3
"""
Builds 8 High-Detail Sculpted PBR 3D World Environment GLB Meshes (>= 4,000 tris each)
for Legends of Kai-Jax covering all 8 arena biomes (urban, mystic, fire, void,
nature, storm, cosmic, tech).
"""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

Vec3 = Tuple[float, float, float]


def v_sub(a: Vec3, b: Vec3) -> Vec3:
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def v_norm(a: Vec3) -> Vec3:
    l = math.sqrt(a[0] ** 2 + a[1] ** 2 + a[2] ** 2)
    return (a[0] / l, a[1] / l, a[2] / l) if l > 1e-8 else (0.0, 1.0, 0.0)


def v_cross(a: Vec3, b: Vec3) -> Vec3:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


class WorldSubMesh:
    def __init__(self, mat_idx: int) -> None:
        self.mat_idx = mat_idx
        self.positions: List[float] = []
        self.normals: List[float] = []
        self.uvs: List[float] = []
        self.indices: List[int] = []

    def add_vert(self, p: Vec3, n: Vec3, uv: Tuple[float, float]) -> int:
        idx = len(self.positions) // 3
        self.positions.extend(p)
        self.normals.extend(v_norm(n))
        self.uvs.extend(uv)
        return idx

    def add_quad(self, a: int, b: int, c: int, d: int) -> None:
        self.indices.extend((a, b, c, a, c, d))

    def add_tri(self, a: int, b: int, c: int) -> None:
        self.indices.extend((a, b, c))


def add_prism(sm: WorldSubMesh, p0: Vec3, p1: Vec3, r0: float, r1: float, segs: int = 16, stacks: int = 4) -> None:
    axis = v_sub(p1, p0)
    length = math.sqrt(axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2)
    if length < 1e-6:
        return
    t = v_norm(axis)
    ref = (1.0, 0.0, 0.0) if abs(t[0]) < 0.85 else (0.0, 0.0, 1.0)
    n1 = v_norm(v_cross(t, ref))
    n2 = v_norm(v_cross(t, n1))
    base = len(sm.positions) // 3
    for i in range(stacks + 1):
        f = i / stacks
        c = (p0[0] + axis[0] * f, p0[1] + axis[1] * f, p0[2] + axis[2] * f)
        r = r0 * (1.0 - f) + r1 * f
        for s in range(segs + 1):
            a = (s / segs) * math.pi * 2.0
            ca, sa = math.cos(a), math.sin(a)
            rad = (n1[0] * ca + n2[0] * sa, n1[1] * ca + n2[1] * sa, n1[2] * ca + n2[2] * sa)
            sm.add_vert((c[0] + rad[0] * r, c[1] + rad[1] * r, c[2] + rad[2] * r), rad, (s / segs, f))
    stride = segs + 1
    for i in range(stacks):
        for s in range(segs):
            a = base + i * stride + s
            sm.add_quad(a, a + 1, a + stride + 1, a + stride)
    c0 = sm.add_vert(p0, (-t[0], -t[1], -t[2]), (0.5, 0.0))
    c1 = sm.add_vert(p1, t, (0.5, 1.0))
    for s in range(segs):
        sm.add_tri(c0, base + s + 1, base + s)
        sm.add_tri(c1, base + stacks * stride + s, base + stacks * stride + s + 1)


def add_torus(sm: WorldSubMesh, center: Vec3, major_r: float, minor_r: float, a0: float, a1: float, steps: int = 36, tsegs: int = 12, xy: bool = False) -> None:
    cx, cy, cz = center
    base = len(sm.positions) // 3
    for i in range(steps + 1):
        f = i / steps
        th = a0 + (a1 - a0) * f
        ct, st = math.cos(th), math.sin(th)
        if xy:
            rc = (cx + major_r * ct, cy + major_r * st, cz)
            od, sd = (ct, st, 0.0), (0.0, 0.0, 1.0)
        else:
            rc = (cx + major_r * ct, cy, cz + major_r * st)
            od, sd = (ct, 0.0, st), (0.0, 1.0, 0.0)
        for s in range(tsegs + 1):
            a = (s / tsegs) * math.pi * 2.0
            ca, sa = math.cos(a), math.sin(a)
            n = (od[0] * ca + sd[0] * sa, od[1] * ca + sd[1] * sa, od[2] * ca + sd[2] * sa)
            sm.add_vert((rc[0] + n[0] * minor_r, rc[1] + n[1] * minor_r, rc[2] + n[2] * minor_r), n, (f, s / tsegs))
    stride = tsegs + 1
    for i in range(steps):
        for s in range(tsegs):
            a = base + i * stride + s
            sm.add_quad(a, a + 1, a + stride + 1, a + stride)


def pbr(name: str, rgba: Tuple[float, float, float, float], metal: float, rough: float, em: Vec3 | None = None) -> dict:
    m: dict = {
        "name": name,
        "pbrMetallicRoughness": {"baseColorFactor": list(rgba), "metallicFactor": metal, "roughnessFactor": rough},
        "doubleSided": True,
    }
    if em:
        m["emissiveFactor"] = list(em)
    return m


def pack_static_glb(name: str, mats: List[dict], submeshes: List[WorldSubMesh]) -> bytes:
    buf = bytearray()
    bvs: List[dict] = []
    accs: List[dict] = []

    def push(data: bytes, target: int) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        off = len(buf)
        buf.extend(data)
        idx = len(bvs)
        bvs.append({"buffer": 0, "byteOffset": off, "byteLength": len(data), "target": target})
        return idx

    prims = []
    for sm in submeshes:
        if not sm.indices:
            continue
        p_bv = push(struct.pack(f"<{len(sm.positions)}f", *sm.positions), 34962)
        p_acc = len(accs)
        xs, ys, zs = sm.positions[0::3], sm.positions[1::3], sm.positions[2::3]
        accs.append({"bufferView": p_bv, "componentType": 5126, "count": len(xs), "type": "VEC3", "min": [min(xs), min(ys), min(zs)], "max": [max(xs), max(ys), max(zs)]})
        n_bv = push(struct.pack(f"<{len(sm.normals)}f", *sm.normals), 34962)
        n_acc = len(accs)
        accs.append({"bufferView": n_bv, "componentType": 5126, "count": len(xs), "type": "VEC3"})
        u_bv = push(struct.pack(f"<{len(sm.uvs)}f", *sm.uvs), 34962)
        u_acc = len(accs)
        accs.append({"bufferView": u_bv, "componentType": 5126, "count": len(xs), "type": "VEC2"})
        i_bv = push(struct.pack(f"<{len(sm.indices)}I", *sm.indices), 34963)
        i_acc = len(accs)
        accs.append({"bufferView": i_bv, "componentType": 5125, "count": len(sm.indices), "type": "SCALAR"})
        prims.append({"attributes": {"POSITION": p_acc, "NORMAL": n_acc, "TEXCOORD_0": u_acc}, "indices": i_acc, "material": sm.mat_idx})

    while len(buf) % 4 != 0:
        buf.append(0)
    gltf = {
        "asset": {"version": "2.0", "generator": "Kai-Jax 3D World Mesh Builder v2.0"},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"name": name, "mesh": 0}],
        "meshes": [{"name": name, "primitives": prims}], "materials": mats,
        "bufferViews": bvs, "accessors": accs, "buffers": [{"byteLength": len(buf)}],
    }
    jb = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jb) % 4 != 0:
        jb += b" "
    tot = 12 + 8 + len(jb) + 8 + len(buf)
    return struct.pack("<4sII", b"glTF", 2, tot) + struct.pack("<I4s", len(jb), b"JSON") + jb + struct.pack("<I4s", len(buf), b"BIN\x00") + bytes(buf)


BIOME_WORLDS = [
    ("urban_ashblock.glb", "urban", [
        pbr("ashblock_asphalt", (0.09, 0.10, 0.14, 1.0), 0.35, 0.42),
        pbr("skyline_obsidian", (0.14, 0.15, 0.22, 1.0), 0.45, 0.56),
        pbr("iron_gatehouse", (0.28, 0.22, 0.26, 1.0), 0.68, 0.34),
        pbr("ashblock_neon_violet", (0.68, 0.32, 0.96, 1.0), 0.65, 0.20, (0.62, 0.26, 0.94)),
    ]),
    ("mystic_memory_nexus.glb", "mystic", [
        pbr("nexus_obsidian_mirror", (0.06, 0.10, 0.20, 1.0), 0.80, 0.20),
        pbr("astral_basalt_step", (0.16, 0.18, 0.32, 1.0), 0.40, 0.46),
        pbr("gold_memory_filigree", (0.94, 0.74, 0.22, 1.0), 0.85, 0.24),
        pbr("memory_crystal_cyan", (0.18, 0.92, 0.98, 1.0), 0.65, 0.18, (0.16, 0.84, 0.96)),
    ]),
    ("fire_lava_fortress.glb", "fire", [
        pbr("volcanic_basalt", (0.14, 0.09, 0.09, 1.0), 0.32, 0.68),
        pbr("charred_fortress_iron", (0.28, 0.16, 0.14, 1.0), 0.72, 0.38),
        pbr("ember_crown_stone", (0.48, 0.16, 0.10, 1.0), 0.44, 0.48),
        pbr("molten_conduit_core", (1.0, 0.32, 0.06, 1.0), 0.20, 0.28, (0.98, 0.28, 0.05)),
    ]),
    ("void_rift_citadel.glb", "void", [
        pbr("void_glass_slate", (0.08, 0.04, 0.14, 1.0), 0.82, 0.18),
        pbr("rift_monolith_stone", (0.18, 0.10, 0.28, 1.0), 0.48, 0.46),
        pbr("void_silver_rib", (0.58, 0.50, 0.74, 1.0), 0.76, 0.28),
        pbr("rift_vortex_magenta", (0.82, 0.24, 0.98, 1.0), 0.65, 0.18, (0.78, 0.20, 0.96)),
    ]),
    ("nature_elder_temple.glb", "nature", [
        pbr("moss_granite_step", (0.18, 0.26, 0.18, 1.0), 0.12, 0.74),
        pbr("temple_carved_stone", (0.36, 0.34, 0.28, 1.0), 0.16, 0.68),
        pbr("elder_canopy_emerald", (0.12, 0.44, 0.22, 1.0), 0.10, 0.78),
        pbr("nature_spirit_amber", (0.52, 0.96, 0.48, 1.0), 0.50, 0.22, (0.34, 0.92, 0.42)),
    ]),
    ("storm_skyforge_plateau.glb", "storm", [
        pbr("skyforge_slate", (0.20, 0.26, 0.36, 1.0), 0.56, 0.42),
        pbr("forged_titanium_pylon", (0.54, 0.62, 0.74, 1.0), 0.86, 0.24),
        pbr("storm_copper_coil", (0.78, 0.46, 0.24, 1.0), 0.82, 0.28),
        pbr("lightning_arc_blue", (0.24, 0.84, 1.0, 1.0), 0.70, 0.16, (0.20, 0.78, 1.0)),
    ]),
    ("cosmic_glitch_station.glb", "cosmic", [
        pbr("orbital_alloy_deck", (0.08, 0.12, 0.20, 1.0), 0.74, 0.26),
        pbr("station_truss_steel", (0.34, 0.40, 0.52, 1.0), 0.82, 0.28),
        pbr("solar_array_gold", (0.88, 0.68, 0.18, 1.0), 0.86, 0.24),
        pbr("glitch_teal_core", (0.16, 0.94, 0.82, 1.0), 0.68, 0.18, (0.14, 0.88, 0.78)),
    ]),
    ("tech_cross_point.glb", "tech", [
        pbr("arena_carbon_floor", (0.12, 0.15, 0.22, 1.0), 0.62, 0.32),
        pbr("stadium_titanium_tier", (0.32, 0.38, 0.48, 1.0), 0.78, 0.28),
        pbr("floodlight_chrome", (0.72, 0.78, 0.88, 1.0), 0.88, 0.22),
        pbr("tournament_cyan_ring", (0.14, 0.88, 0.98, 1.0), 0.72, 0.18, (0.12, 0.82, 0.98)),
    ]),
]


def build_biome(filename: str, biome: str, mats: List[dict]) -> Tuple[bytes, int, int]:
    sm0, sm1, sm2, sm3 = WorldSubMesh(0), WorldSubMesh(1), WorldSubMesh(2), WorldSubMesh(3)

    # Outer sculpted arena rim + tiered plinth collar
    add_torus(sm0, (0.0, -0.35, 0.0), 35.0, 2.2, 0.0, math.pi * 2.0, steps=48, tsegs=12, xy=False)
    add_torus(sm1, (0.0, -0.80, 0.0), 38.5, 1.4, 0.0, math.pi * 2.0, steps=48, tsegs=10, xy=False)
    add_torus(sm3, (0.0, 0.18, 0.0), 33.5, 0.35, 0.0, math.pi * 2.0, steps=48, tsegs=8, xy=False)

    # 12 perimeter sculpted architectural monuments + trusses + beacons around radius r = 36..45
    for k in range(12):
        ang = k * (math.pi * 2.0 / 12.0)
        x, z = math.cos(ang) * 38.0, math.sin(ang) * 38.0
        bx, bz = math.cos(ang) * 44.5, math.sin(ang) * 44.5

        if biome in ("urban", "tech", "cosmic"):
            h = 18.0 + (k % 3) * 6.0
            add_prism(sm1, (bx, 0.0, bz), (bx, h, bz), 5.2, 4.4, segs=8, stacks=5)
            add_prism(sm2, (bx, h, bz), (bx, h + 3.6, bz), 3.6, 0.8, segs=8, stacks=3)
            add_prism(sm3, (x, 0.0, z), (x, 10.0, z), 0.50, 0.25, segs=10, stacks=3)
            add_torus(sm3, (x, 10.6, z), 1.5, 0.18, 0.0, math.pi * 2.0, steps=22, tsegs=8, xy=True)
        elif biome in ("mystic", "void"):
            h = 13.0 + (k % 2) * 5.0
            add_prism(sm1, (x, 2.0, z), (x, h, z), 2.4, 0.35, segs=10, stacks=4)
            add_prism(sm2, (x, 0.0, z), (x, 2.0, z), 3.4, 2.6, segs=10, stacks=3)
            add_torus(sm3, (x, h + 1.6, z), 2.2, 0.20, 0.0, math.pi * 2.0, steps=24, tsegs=8, xy=False)
        elif biome in ("fire", "storm"):
            h = 15.0 + (k % 3) * 4.5
            add_prism(sm1, (bx, 0.0, bz), (bx, h, bz), 6.2, 2.2, segs=12, stacks=5)
            add_prism(sm2, (x, 0.0, z), (x, 10.5, z), 1.3, 0.65, segs=12, stacks=4)
            add_prism(sm3, (x, 10.2, z), (x, 12.2, z), 1.1, 0.2, segs=12, stacks=3)
            add_torus(sm3, (x, 8.0, z), 1.8, 0.14, 0.0, math.pi * 2.0, steps=20, tsegs=8, xy=False)
        else:  # nature
            h = 12.0 + (k % 2) * 4.0
            add_prism(sm1, (x, 0.0, z), (x, h * 0.55, z), 2.0, 1.1, segs=12, stacks=4)
            add_prism(sm2, (x, h * 0.5, z), (x, h + 3.4, z), 4.8, 0.5, segs=14, stacks=4)
            add_prism(sm3, (x * 0.9, 0.0, z * 0.9), (x * 0.9, 2.6, z * 0.9), 0.75, 0.16, segs=8, stacks=3)
            add_torus(sm3, (x * 0.9, 2.8, z * 0.9), 1.0, 0.12, 0.0, math.pi * 2.0, steps=18, tsegs=6, xy=False)

    # Twin sweeping overhead skybridge arches spanning foreground/background perimeter
    add_torus(sm2, (0.0, 4.0, -36.0), 22.0, 0.90, 0.0, math.pi, steps=36, tsegs=10, xy=True)
    add_torus(sm3, (0.0, 4.0, -35.2), 22.0, 0.24, 0.0, math.pi, steps=36, tsegs=8, xy=True)
    add_torus(sm2, (0.0, 4.0, 36.0), 22.0, 0.70, 0.0, math.pi, steps=32, tsegs=8, xy=True)

    subs = [sm0, sm1, sm2, sm3]
    verts = sum(len(s.positions) // 3 for s in subs)
    tris = sum(len(s.indices) // 3 for s in subs)
    return pack_static_glb(filename[:-4], mats, subs), verts, tris


def main() -> int:
    repo_root = Path(__file__).resolve().parents[1]
    out_dir = repo_root / "apps" / "web" / "public" / "models" / "worlds"
    out_dir.mkdir(parents=True, exist_ok=True)
    for fname, biome, mats in BIOME_WORLDS:
        data, verts, tris = build_biome(fname, biome, mats)
        (out_dir / fname).write_bytes(data)
        print(f"  worlds/{fname:<30} verts={verts:4d} tris={tris:4d} size={len(data)//1024:3d}KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

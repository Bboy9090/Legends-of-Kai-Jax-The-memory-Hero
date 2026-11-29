#!/usr/bin/env python3
"""
Injects the 26-joint Kai-Jax Mastery Humanoid + Tail Rig, anatomical 4-bone
JOINTS_0 / WEIGHTS_0 skinning, inverseBindMatrices, and 5 real skeletal
quaternion animation clips (Idle, Walk, Run, Attack, Hit) into unrigged
villain, boss, and beast GLBs without altering their high-poly geometry or
embedded PBR textures.
"""
from __future__ import annotations

import json
import math
import struct
import sys
from pathlib import Path
from typing import Dict, List, Sequence, Tuple

Vec3 = Tuple[float, float, float]
Quat = Tuple[float, float, float, float]

TARGET_GLBS = [
    "SABERVILLAIN.glb",
    "darjshadowkaijax.glb",
    "neon-wraiths.glb",
    "voidonus_beast.glb",
    "granite_colossus.glb",
    "marble_gladiator.glb",
    "sandstone_sentinel.glb",
    "emberwolf_warlord.glb",
    "shadow_panther.glb",
    "earth_turtle.glb",
    "frost_wolf.glb",
    "jade_serpent.glb",
    "thunder_lion.glb",
    "phoenix_warrior.glb",
    "lunara_solis_beast.glb",
    "boryx_zenith_beast.glb",
    "Meshy_AI_Steelwolf_Exosuit_0219223344_texture.glb",
    "Meshy_AI_Voltage_Fang_0219222028_texture.glb",
    "Meshy_AI_Kai_sabertooth_fox_sp_0219223337_texture.glb",
]


def euler_xyz_to_quat(rx: float, ry: float, rz: float) -> Quat:
    cx, sx = math.cos(rx * 0.5), math.sin(rx * 0.5)
    cy, sy = math.cos(ry * 0.5), math.sin(ry * 0.5)
    cz, sz = math.cos(rz * 0.5), math.sin(rz * 0.5)
    w = cx * cy * cz + sx * sy * sz
    x = sx * cy * cz - cx * sy * sz
    y = cx * sy * cz + sx * cy * sz
    z = cx * cy * sz - sx * sy * cz
    n = math.sqrt(x * x + y * y + z * z + w * w) or 1.0
    return (x / n, y / n, z / n, w / n)


def compute_skeleton_for_bounds(bmin: Vec3, bmax: Vec3) -> Tuple[List[Tuple[str, int, Vec3]], Dict[str, int]]:
    min_x, min_y, min_z = bmin
    max_x, max_y, max_z = bmax
    cx = (min_x + max_x) * 0.5
    cz = (min_z + max_z) * 0.5
    w = max(0.2, max_x - min_x)
    h = max(0.2, max_y - min_y)
    d = max(0.2, max_z - min_z)

    def pt(nx: float, ny: float, nz: float) -> Vec3:
        return (cx + nx * w * 0.5, min_y + ny * h, cz + nz * d * 0.5)

    # 26-joint Kai-Jax mastery skeleton (matches Meshy 24-bone naming + tail_01..tail_02)
    specs: List[Tuple[str, int, Vec3]] = [
        ("Hips", -1, pt(0.0, 0.50, 0.0)),                # 0
        ("Spine02", 0, pt(0.0, 0.58, 0.0)),              # 1
        ("Spine01", 1, pt(0.0, 0.68, 0.0)),              # 2
        ("Spine", 2, pt(0.0, 0.77, 0.0)),                # 3
        ("neck", 3, pt(0.0, 0.84, 0.02)),                # 4
        ("Head", 4, pt(0.0, 0.91, 0.04)),                # 5
        ("head_end", 5, pt(0.0, 0.99, -0.02)),           # 6
        ("headfront", 5, pt(0.0, 0.90, 0.35)),           # 7
        ("LeftShoulder", 3, pt(-0.18, 0.78, 0.0)),       # 8
        ("LeftArm", 8, pt(-0.36, 0.75, 0.0)),            # 9
        ("LeftForeArm", 9, pt(-0.56, 0.62, 0.04)),       # 10
        ("LeftHand", 10, pt(-0.76, 0.49, 0.08)),         # 11
        ("RightShoulder", 3, pt(0.18, 0.78, 0.0)),       # 12
        ("RightArm", 12, pt(0.36, 0.75, 0.0)),           # 13
        ("RightForeArm", 13, pt(0.56, 0.62, 0.04)),      # 14
        ("RightHand", 14, pt(0.76, 0.49, 0.08)),         # 15
        ("LeftUpLeg", 0, pt(-0.20, 0.46, 0.0)),          # 16
        ("LeftLeg", 16, pt(-0.22, 0.25, 0.04)),          # 17
        ("LeftFoot", 17, pt(-0.22, 0.06, 0.02)),         # 18
        ("LeftToeBase", 18, pt(-0.22, 0.01, 0.26)),      # 19
        ("RightUpLeg", 0, pt(0.20, 0.46, 0.0)),          # 20
        ("RightLeg", 20, pt(0.22, 0.25, 0.04)),          # 21
        ("RightFoot", 21, pt(0.22, 0.06, 0.02)),         # 22
        ("RightToeBase", 22, pt(0.22, 0.01, 0.26)),      # 23
        ("tail_01", 0, pt(0.0, 0.49, -0.34)),            # 24
        ("tail_02", 24, pt(0.0, 0.56, -0.72)),           # 25
    ]
    return specs, {r[0]: i for i, r in enumerate(specs)}


def assign_skin_weights(
    positions: Sequence[float],
    specs: List[Tuple[str, int, Vec3]],
    bmin: Vec3,
    bmax: Vec3,
) -> Tuple[bytes, bytes]:
    min_x, min_y, min_z = bmin
    max_x, max_y, max_z = bmax
    cx = (min_x + max_x) * 0.5
    cz = (min_z + max_z) * 0.5
    half_w = max(0.1, (max_x - min_x) * 0.5)
    h = max(0.1, max_y - min_y)
    half_d = max(0.1, (max_z - min_z) * 0.5)
    sigma2 = max(1e-4, (0.14 * max(h, half_w * 2.0)) ** 2)

    j_pos = [row[2] for row in specs]
    vert_count = len(positions) // 3
    j_buf = bytearray(vert_count * 4)
    w_buf = bytearray(vert_count * 16)

    for v in range(vert_count):
        px = positions[v * 3]
        py = positions[v * 3 + 1]
        pz = positions[v * 3 + 2]
        ny = (py - min_y) / h
        nx = (px - cx) / half_w
        nz = (pz - cz) / half_d

        if ny >= 0.80:
            cands = (3, 4, 5, 6, 7)
        elif abs(nx) >= 0.34 and ny >= 0.38:
            cands = (8, 9, 10, 11) if nx < 0 else (12, 13, 14, 15)
        elif ny < 0.48:
            if nz < -0.38 and ny >= 0.30:
                cands = (0, 24, 25)
            else:
                cands = (0, 16, 17, 18, 19) if nx < 0 else (0, 20, 21, 22, 23)
        elif nz < -0.45 and ny < 0.68:
            cands = (0, 1, 24, 25)
        else:
            cands = (0, 1, 2, 3, 8, 12)

        scored = []
        for ji in cands:
            jx, jy, jz = j_pos[ji]
            d2 = (px - jx) ** 2 + (py - jy) ** 2 + (pz - jz) ** 2
            scored.append((d2, ji))
        scored.sort(key=lambda item: item[0])
        top = scored[:4]
        weights = [math.exp(-d2 / sigma2) for d2, _ in top]
        wsum = sum(weights)
        if wsum <= 1e-12:
            weights = [1.0] + [0.0] * (len(top) - 1)
        else:
            weights = [wt / wsum for wt in weights]

        while len(top) < 4:
            top.append((0.0, top[0][1]))
            weights.append(0.0)

        j_buf[v * 4 : v * 4 + 4] = bytes((top[0][1], top[1][1], top[2][1], top[3][1]))
        struct.pack_into("<4f", w_buf, v * 16, weights[0], weights[1], weights[2], weights[3])

    return bytes(j_buf), bytes(w_buf)


def build_animations(specs: List[Tuple[str, int, Vec3]], h: float) -> List[Tuple[str, List[float], Dict[int, List[Tuple[str, Tuple[float, ...]]]]]]:
    hips_rest = specs[0][2]
    times = [0.0, 0.25, 0.50, 0.75, 1.0]

    def qt(poses: List[Tuple[float, float, float]]) -> Tuple[str, Tuple[float, ...]]:
        out: List[float] = []
        for rx, ry, rz in poses:
            out.extend(euler_xyz_to_quat(rx, ry, rz))
        return ("rotation", tuple(out))

    def pt(offsets: List[Vec3]) -> Tuple[str, Tuple[float, ...]]:
        out: List[float] = []
        for dx, dy, dz in offsets:
            out.extend((hips_rest[0] + dx, hips_rest[1] + dy, hips_rest[2] + dz))
        return ("translation", tuple(out))

    clips = [
        ("Idle", times, {
            0: [pt([(0,0,0), (0,0.015*h,0), (0,0.025*h,0), (0,0.012*h,0), (0,0,0)]), qt([(0.02,0.10,0),(0.04,0.08,0),(0.02,0.10,0),(0.03,0.12,0),(0.02,0.10,0)])],
            2: [qt([(0.04,0,0),(0.01,0,0),(-0.01,0,0),(0.02,0,0),(0.04,0,0)])],
            5: [qt([(-0.03,-0.04,0),(0,0.04,0),(-0.04,0.05,0),(0,-0.02,0),(-0.03,-0.04,0)])],
            9: [qt([(-0.22,0,-0.20),(-0.28,0,-0.24),(-0.20,0,-0.18),(-0.26,0,-0.22),(-0.22,0,-0.20)])],
            10: [qt([(-0.55,0,0),(-0.65,0,0),(-0.50,0,0),(-0.60,0,0),(-0.55,0,0)])],
            13: [qt([(-0.25,0,0.20),(-0.31,0,0.24),(-0.22,0,0.18),(-0.29,0,0.22),(-0.25,0,0.20)])],
            14: [qt([(-0.60,0,0),(-0.70,0,0),(-0.55,0,0),(-0.65,0,0),(-0.60,0,0)])],
            16: [qt([(-0.06,0,-0.05),(-0.08,0,-0.05),(-0.04,0,-0.05),(-0.07,0,-0.05),(-0.06,0,-0.05)])],
            20: [qt([(0.05,0,0.05),(0.07,0,0.05),(0.04,0,0.05),(0.06,0,0.05),(0.05,0,0.05)])],
            24: [qt([(0.10,-0.12,0),(0.14,0.12,0),(0.10,-0.12,0),(0.14,0.12,0),(0.10,-0.12,0)])],
            25: [qt([(0.12,-0.18,0),(0.18,0.18,0),(0.12,-0.18,0),(0.18,0.18,0),(0.12,-0.18,0)])],
        }),
        ("Walk", times, {
            0: [pt([(0,0.01*h,0),(0,-0.02*h,0),(0,0.015*h,0),(0,-0.02*h,0),(0,0.01*h,0)]), qt([(0.08,0.08,0),(0.08,-0.08,0),(0.08,0.08,0),(0.08,-0.08,0),(0.08,0.08,0)])],
            3: [qt([(0.06,-0.08,0),(0.06,0.08,0),(0.06,-0.08,0),(0.06,0.08,0),(0.06,-0.08,0)])],
            9: [qt([(-0.45,0,-0.10),(0.45,0,-0.10),(-0.45,0,-0.10),(0.45,0,-0.10),(-0.45,0,-0.10)])],
            13: [qt([(0.45,0,0.10),(-0.45,0,0.10),(0.45,0,0.10),(-0.45,0,0.10),(0.45,0,0.10)])],
            16: [qt([(0.48,0,0),(-0.52,0,0),(0.48,0,0),(-0.52,0,0),(0.48,0,0)])],
            17: [qt([(0.18,0,0),(0.65,0,0),(0.18,0,0),(0.65,0,0),(0.18,0,0)])],
            20: [qt([(-0.52,0,0),(0.48,0,0),(-0.52,0,0),(0.48,0,0),(-0.52,0,0)])],
            21: [qt([(0.65,0,0),(0.18,0,0),(0.65,0,0),(0.18,0,0),(0.65,0,0)])],
            24: [qt([(0.16,-0.20,0),(0.16,0.20,0),(0.16,-0.20,0),(0.16,0.20,0),(0.16,-0.20,0)])],
            25: [qt([(0.20,-0.26,0),(0.20,0.26,0),(0.20,-0.26,0),(0.20,0.26,0),(0.20,-0.26,0)])],
        }),
        ("Run", times, {
            0: [pt([(0,0.02*h,0),(0,-0.04*h,0),(0,0.02*h,0),(0,-0.04*h,0),(0,0.02*h,0)]), qt([(0.22,0.12,0),(0.22,-0.12,0),(0.22,0.12,0),(0.22,-0.12,0),(0.22,0.12,0)])],
            3: [qt([(0.16,-0.14,0),(0.16,0.14,0),(0.16,-0.14,0),(0.16,0.14,0),(0.16,-0.14,0)])],
            5: [qt([(-0.20,0,0),(-0.22,0,0),(-0.18,0,0),(-0.22,0,0),(-0.20,0,0)])],
            9: [qt([(-0.85,0,-0.12),(0.75,0,-0.12),(-0.85,0,-0.12),(0.75,0,-0.12),(-0.85,0,-0.12)])],
            10: [qt([(-0.90,0,0),(-0.50,0,0),(-0.90,0,0),(-0.50,0,0),(-0.90,0,0)])],
            13: [qt([(0.75,0,0.12),(-0.85,0,0.12),(0.75,0,0.12),(-0.85,0,0.12),(0.75,0,0.12)])],
            14: [qt([(-0.50,0,0),(-0.90,0,0),(-0.50,0,0),(-0.90,0,0),(-0.50,0,0)])],
            16: [qt([(0.78,0,0),(-0.88,0,0),(0.78,0,0),(-0.88,0,0),(0.78,0,0)])],
            17: [qt([(0.22,0,0),(1.05,0,0),(0.22,0,0),(1.05,0,0),(0.22,0,0)])],
            20: [qt([(-0.88,0,0),(0.78,0,0),(-0.88,0,0),(0.78,0,0),(-0.88,0,0)])],
            21: [qt([(1.05,0,0),(0.22,0,0),(1.05,0,0),(0.22,0,0),(1.05,0,0)])],
            24: [qt([(0.32,-0.25,0),(0.32,0.25,0),(0.32,-0.25,0),(0.32,0.25,0),(0.32,-0.25,0)])],
            25: [qt([(0.40,-0.32,0),(0.40,0.32,0),(0.40,-0.32,0),(0.40,0.32,0),(0.40,-0.32,0)])],
        }),
        ("Attack", times, {
            0: [qt([(0.12,-0.45,0),(0.25,0.45,0),(0.18,0.55,0),(0.08,0.15,0),(0.02,0,0)])],
            3: [qt([(0.15,-0.52,0),(0.32,0.52,0),(0.24,0.62,0),(0.10,0.18,0),(0.02,0,0)])],
            9: [qt([(-0.75,0,-0.30),(0.55,0,-0.30),(0.45,0,-0.25),(-0.20,0,-0.20),(-0.22,0,-0.20)])],
            13: [qt([(0.40,0,0.28),(-1.45,0,0.15),(-1.55,0,0.10),(-0.65,0,0.18),(-0.25,0,0.20)])],
            14: [qt([(-0.70,0,0),(-0.15,0,0),(-0.18,0,0),(-0.45,0,0),(-0.60,0,0)])],
            16: [qt([(-0.42,0,-0.12),(0.45,0,-0.12),(0.35,0,-0.10),(-0.15,0,-0.08),(-0.06,0,-0.05)])],
            20: [qt([(0.35,0,0.12),(-0.48,0,0.12),(-0.38,0,0.10),(0.12,0,0.08),(0.05,0,0.05)])],
            24: [qt([(0.20,-0.30,0),(0.35,0.40,0),(0.28,0.45,0),(0.15,0.10,0),(0.10,0,0)])],
        }),
        ("Hit", times, {
            0: [qt([(-0.15,0,0),(-0.42,-0.16,0.10),(-0.34,0.16,-0.10),(-0.14,0,0),(0,0,0)])],
            3: [qt([(-0.20,0,0),(-0.45,0.18,0.12),(-0.32,-0.18,-0.12),(-0.12,0,0),(0,0,0)])],
            5: [qt([(-0.25,0,0),(-0.48,0.22,0),(-0.30,-0.22,0),(-0.12,0,0),(0,0,0)])],
            9: [qt([(-0.55,0,-0.70),(-0.95,0,-0.95),(-0.75,0,-0.75),(-0.38,0,-0.40),(-0.22,0,-0.20)])],
            13: [qt([(-0.55,0,0.70),(-0.95,0,0.95),(-0.75,0,0.75),(-0.38,0,0.40),(-0.22,0,0.20)])],
            24: [qt([(-0.25,0,0),(-0.45,0.25,0),(-0.30,-0.25,0),(-0.10,0,0),(0,0,0)])],
        }),
    ]
    return clips


def rig_glb_file(path: Path) -> str:
    raw = path.read_bytes()
    magic, ver, total_len, json_len, json_type = struct.unpack("<4sIIII", raw[:20])
    if magic != b"glTF" or ver != 2 or json_type != 0x4E4F534A:
        raise ValueError(f"Bad GLB header: {path.name}")
    gltf = json.loads(raw[20 : 20 + json_len].rstrip(b" \x00").decode("utf-8"))
    if gltf.get("skins") and sum(len(s.get("joints") or []) for s in gltf["skins"]) >= 24:
        return "ALREADY_RIGGED"

    bin_hdr_off = 20 + json_len
    bin_len, bin_type = struct.unpack("<II", raw[bin_hdr_off : bin_hdr_off + 8])
    if bin_type != 0x004E4942:
        raise ValueError(f"Expected BIN chunk in {path.name}")
    bin_buf = bytearray(raw[bin_hdr_off + 8 : bin_hdr_off + 8 + bin_len])

    prim = gltf["meshes"][0]["primitives"][0]
    pos_acc_idx = prim["attributes"]["POSITION"]
    pos_acc = gltf["accessors"][pos_acc_idx]
    pos_bv = gltf["bufferViews"][pos_acc["bufferView"]]
    pos_off = pos_bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
    vert_count = pos_acc["count"]
    positions = struct.unpack_from(f"<{vert_count * 3}f", bin_buf, pos_off)

    bmin = tuple(pos_acc["min"]) if "min" in pos_acc else (min(positions[0::3]), min(positions[1::3]), min(positions[2::3]))
    bmax = tuple(pos_acc["max"]) if "max" in pos_acc else (max(positions[0::3]), max(positions[1::3]), max(positions[2::3]))

    specs, _ = compute_skeleton_for_bounds(bmin, bmax)
    joints_bytes, weights_bytes = assign_skin_weights(positions, specs, bmin, bmax)

    buffer_views = gltf.setdefault("bufferViews", [])
    accessors = gltf.setdefault("accessors", [])

    def append_chunk(data: bytes, target: int | None = None) -> int:
        while len(bin_buf) % 4 != 0:
            bin_buf.append(0)
        off = len(bin_buf)
        bin_buf.extend(data)
        bv: dict = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        return idx

    j_bv = append_chunk(joints_bytes, 34962)
    j_acc = len(accessors)
    accessors.append({"bufferView": j_bv, "componentType": 5121, "count": vert_count, "type": "VEC4"})

    w_bv = append_chunk(weights_bytes, 34962)
    w_acc = len(accessors)
    accessors.append({"bufferView": w_bv, "componentType": 5126, "count": vert_count, "type": "VEC4"})

    prim["attributes"]["JOINTS_0"] = j_acc
    prim["attributes"]["WEIGHTS_0"] = w_acc

    # Build joint nodes right after existing nodes
    existing_nodes = gltf.setdefault("nodes", [])
    mesh_node_idx = 0
    existing_nodes[mesh_node_idx]["skin"] = 0
    existing_nodes[mesh_node_idx].pop("matrix", None)

    base_joint_node = len(existing_nodes)
    joint_indices = [base_joint_node + i for i in range(len(specs))]
    child_map: Dict[int, List[int]] = {i: [] for i in range(len(specs))}
    for i, (_, p_local, _) in enumerate(specs):
        if p_local >= 0:
            child_map[p_local].append(base_joint_node + i)

    inv_mats: List[float] = []
    for i, (jname, p_local, wpos) in enumerate(specs):
        if p_local >= 0:
            ppos = specs[p_local][2]
            loc = [round(wpos[0] - ppos[0], 6), round(wpos[1] - ppos[1], 6), round(wpos[2] - ppos[2], 6)]
        else:
            loc = [round(wpos[0], 6), round(wpos[1], 6), round(wpos[2], 6)]
        node: dict = {"name": jname, "translation": loc}
        if child_map[i]:
            node["children"] = child_map[i]
        existing_nodes.append(node)
        inv_mats.extend([
            1.0, 0.0, 0.0, 0.0,
            0.0, 1.0, 0.0, 0.0,
            0.0, 0.0, 1.0, 0.0,
            -wpos[0], -wpos[1], -wpos[2], 1.0,
        ])

    armature_idx = len(existing_nodes)
    existing_nodes.append({"name": "Armature", "children": [base_joint_node, mesh_node_idx]})

    ibm_bv = append_chunk(struct.pack(f"<{len(inv_mats)}f", *inv_mats), None)
    ibm_acc = len(accessors)
    accessors.append({"bufferView": ibm_bv, "componentType": 5126, "count": len(specs), "type": "MAT4"})

    gltf["skins"] = [{
        "name": f"{path.stem}_KaiJaxRig",
        "inverseBindMatrices": ibm_acc,
        "skeleton": base_joint_node,
        "joints": joint_indices,
    }]
    gltf["scenes"][0]["nodes"] = [armature_idx]

    # Animations
    h = max(0.2, bmax[1] - bmin[1])
    clips = build_animations(specs, h)
    gltf_anims = []
    for clip_name, times, tracks in clips:
        t_bv = append_chunk(struct.pack(f"<{len(times)}f", *times), None)
        t_acc = len(accessors)
        accessors.append({"bufferView": t_bv, "componentType": 5126, "count": len(times), "type": "SCALAR", "min": [min(times)], "max": [max(times)]})
        samplers = []
        channels = []
        for local_ji, t_list in tracks.items():
            node_ji = base_joint_node + local_ji
            for apath, fvals in t_list:
                bv = append_chunk(struct.pack(f"<{len(fvals)}f", *fvals), None)
                acc_i = len(accessors)
                atype = "VEC4" if apath == "rotation" else "VEC3"
                stride = 4 if apath == "rotation" else 3
                accessors.append({"bufferView": bv, "componentType": 5126, "count": len(fvals) // stride, "type": atype})
                s_idx = len(samplers)
                samplers.append({"input": t_acc, "interpolation": "LINEAR", "output": acc_i})
                channels.append({"sampler": s_idx, "target": {"node": node_ji, "path": apath}})
        gltf_anims.append({"name": clip_name, "samplers": samplers, "channels": channels})
    gltf["animations"] = gltf_anims

    # Calibrate materials if uncalibrated flat defaults without textures
    for mat in gltf.get("materials") or []:
        pbr = mat.setdefault("pbrMetallicRoughness", {})
        if pbr.get("roughnessFactor", 1.0) == 1.0 and pbr.get("metallicFactor", 0.0) == 0.0 and not pbr.get("baseColorTexture"):
            pbr["roughnessFactor"] = 0.56
            pbr["metallicFactor"] = 0.16

    while len(bin_buf) % 4 != 0:
        bin_buf.append(0)
    gltf["buffers"][0]["byteLength"] = len(bin_buf)

    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4 != 0:
        jbytes += b" "

    new_total = 12 + 8 + len(jbytes) + 8 + len(bin_buf)
    out = (
        struct.pack("<4sII", b"glTF", 2, new_total)
        + struct.pack("<I4s", len(jbytes), b"JSON")
        + jbytes
        + struct.pack("<I4s", len(bin_buf), b"BIN\x00")
        + bytes(bin_buf)
    )
    path.write_bytes(out)
    return f"RIGGED(verts={vert_count}, joints={len(specs)}, clips={len(clips)}, size={len(out)//1024}KB)"


def main() -> int:
    repo_root = Path(__file__).resolve().parents[1]
    models_dir = repo_root / "apps" / "web" / "public" / "models"
    for fname in TARGET_GLBS:
        p = models_dir / fname
        if not p.exists():
            print(f"[SKIP_MISSING] {fname}")
            continue
        status = rig_glb_file(p)
        print(f"  {fname:<52} -> {status}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

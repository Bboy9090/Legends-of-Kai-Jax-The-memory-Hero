#!/usr/bin/env python3
"""Read-only GLB preflight. This is not a decoder or a rig-transfer tool."""
import argparse
import hashlib
import json
import math
import struct
from pathlib import Path

REQUIRED_CLIPS = {
    "ability_cast", "attack_1", "attack_2", "attack_3", "breathing",
    "defeat", "dodge", "fall", "heavy_strike", "hit_reaction", "idle",
    "jump", "landing", "parry", "roar", "run", "sprint", "victory", "walk",
}


def inspect(path):
    data = path.read_bytes()
    if len(data) < 20 or struct.unpack_from("<III", data) != (0x46546C67, 2, len(data)):
        raise ValueError(f"Invalid GLB header/length: {path}")
    offset, document = 12, None
    while offset < len(data):
        if offset + 8 > len(data):
            raise ValueError("Truncated GLB chunk header")
        size, kind = struct.unpack_from("<II", data, offset)
        offset += 8
        if offset + size > len(data):
            raise ValueError("Truncated GLB chunk")
        if kind == 0x4E4F534A:
            if document is not None:
                raise ValueError("Duplicate JSON chunk")
            document = json.loads(data[offset:offset+size])
        offset += size
    if document is None:
        raise ValueError("Missing GLB JSON")
    nodes = document.get("nodes", [])
    accessors = document.get("accessors", [])
    clips = {}
    for clip in document.get("animations", []):
        name = clip.get("name")
        if not name or name in clips:
            raise ValueError("Missing or duplicate animation name")
        signatures, endpoints = set(), []
        for channel in clip.get("channels", []):
            target = channel["target"]
            signatures.add((nodes[target["node"]].get("name"), target["path"]))
            accessor = accessors[clip["samplers"][channel["sampler"]]["input"]]
            lo, hi = accessor.get("min", [None])[0], accessor.get("max", [None])[0]
            if lo is None or hi is None or not math.isfinite(lo) or not math.isfinite(hi) or hi < lo:
                raise ValueError(f"Missing/invalid declared time bounds: {name}")
            endpoints.append((lo, hi))
        if not endpoints:
            raise ValueError(f"Empty animation: {name}")
        clips[name] = {
            "declared_duration": max(x[1] for x in endpoints) - min(x[0] for x in endpoints),
            "channels": len(clip["channels"]),
            "targets": sorted(signatures),
        }
    return {
        "path": str(path), "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
        "required_extensions": document.get("extensionsRequired", []),
        "mesh_count": len(document.get("meshes", [])),
        "skin_joints": [[nodes[i].get("name") for i in skin["joints"]] for skin in document.get("skins", [])],
        "animations": clips,
        "qualification": "METADATA ONLY — no decoded mesh, weights, deformation or runtime verification",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("master", type=Path)
    parser.add_argument("--source", type=Path, help="Inspect source without changing it")
    parser.add_argument("--candidate", type=Path, help="Compare candidate metadata; never overwrite master")
    args = parser.parse_args()
    master = inspect(args.master)
    if set(master["animations"]) != REQUIRED_CLIPS or not master["skin_joints"]:
        raise SystemExit("BLOCKED: master lacks exact named 19-clip contract or skin")
    report = {"master": master}
    if args.source:
        if args.source.resolve() == args.master.resolve():
            raise SystemExit("BLOCKED: source resolves to master")
        report["source"] = inspect(args.source)
    if args.candidate:
        if args.candidate.resolve() == args.master.resolve():
            raise SystemExit("BLOCKED: candidate resolves to master")
        candidate = inspect(args.candidate)
        if set(candidate["animations"]) != REQUIRED_CLIPS:
            raise SystemExit("BLOCKED: candidate does not preserve the 19 named clips")
        if candidate["skin_joints"] != master["skin_joints"]:
            raise SystemExit("BLOCKED: candidate joint names/order differ")
        for name, old in master["animations"].items():
            new = candidate["animations"][name]
            if (abs(old["declared_duration"] - new["declared_duration"]) > 1e-3
                    or old["channels"] != new["channels"] or old["targets"] != new["targets"]):
                raise SystemExit(f"BLOCKED: animation metadata differs: {name}")
        report["candidate"] = candidate
        report["candidate_metadata"] = "PASS — runtime deformation and decoder verification still mandatory"
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()

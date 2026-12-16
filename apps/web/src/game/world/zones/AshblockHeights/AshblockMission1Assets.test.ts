import { LEGACY_QUARANTINED_MODELS } from "../../../../../scripts/ashblock-legacy-quarantine";
import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { ASHBLOCK_ENCOUNTERS } from "./AshblockHeightsEncounters";
import { CanonViolationError } from "./AshblockHeightsScript";
import {
  ASHBLOCK_MISSION1_ASSETS, assertMission1AssetPath,
  getMission1EncounterAssets, getMission1HeroAsset, verifyMission1AssetBytes,
} from "./AshblockMission1Assets";

describe("Ashblock Mission 1 structural asset boundary", () => {
  it("resolves only authorized heroes including explicit legacy Kai alias", () => {
    expect(getMission1HeroAsset("kai")).toBe(getMission1HeroAsset("kaison"));
    expect(getMission1HeroAsset("boryn")).toMatch(/boryn_master\.glb$/);
    for (const rejected of ["jax", "jaxon", "borax", "boryx", "kai-jax", "kaijax", "__proto__", "narrator"]) {
      expect(() => getMission1HeroAsset(rejected)).toThrow(CanonViolationError);
    }
  });
  it("matches encounter specification counts on master and LOD1", () => {
    for (const lod of ["master", "lod1"] as const) {
      const all = ASHBLOCK_ENCOUNTERS.map(spec => getMission1EncounterAssets(spec.id, lod));
      expect(all.map(a => a.length)).toEqual(ASHBLOCK_ENCOUNTERS.map(s => s.minionCount + Number(s.includeBoss)));
      expect(all.map(a => a.filter(x => x.isCaptain).length)).toEqual([0, 0, 1]);
      expect(new Set(all.flat().map(x => x.id)).size).toBe(8);
      for (const entry of all.flat()) expect(assertMission1AssetPath(entry.path)).toBe(entry.path);
    }
  });
  it("rejects malformed and quarantined asset paths", () => {
    expect(Object.keys(ASHBLOCK_MISSION1_ASSETS)).toHaveLength(23);
    for (const rejected of [...LEGACY_QUARANTINED_MODELS, "__proto__", "constructor", "/models/characters/kaijax_master.glb"]) {
      expect(() => assertMission1AssetPath(rejected)).toThrow(CanonViolationError);
    }
  });
  it("accepts real exact repo asset and rejects same-size tampered bytes", async () => {
    const key = "/models/environments/ashblock/ashblock_market_awning_stall.glb";
    const source = await readFile(new URL("../../../../../public" + key, import.meta.url));
    expect(createHash("sha256").update(source).digest("hex")).toBe(ASHBLOCK_MISSION1_ASSETS[key].sha256);
    const bytes = Uint8Array.from(source);
    expect(await verifyMission1AssetBytes(key, bytes.buffer)).toBe(bytes.buffer);
    const tampered = Uint8Array.from(source);
    tampered[tampered.length - 1] ^= 1;
    await expect(verifyMission1AssetBytes(key, tampered.buffer)).rejects.toThrow(/SHA-256 mismatch/);
    await expect(verifyMission1AssetBytes(key, bytes.buffer.slice(0, -1))).rejects.toThrow(/size mismatch/);
  });
});

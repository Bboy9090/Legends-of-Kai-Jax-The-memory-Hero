import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ENVIRONMENT_MODELS, GOD_APPARITION_MODELS, MODEL_REGISTRY } from "./modelRegistry";

/** Structural checks on the GLBs produced by scripts/blender/build_kaijax_assets.py. */
const PUBLIC = resolve(__dirname, "../../public");

function gltfJson(url: string) {
  const data = readFileSync(join(PUBLIC, url));
  expect(data.toString("ascii", 0, 4)).toBe("glTF");
  expect(data.readUInt32LE(4)).toBe(2);
  expect(data.readUInt32LE(8)).toBe(data.length);
  const len = data.readUInt32LE(12);
  return JSON.parse(data.subarray(20, 20 + len).toString("utf8"));
}

const BONES = [
  "Root", "Core_01", "Core_02", "Core_03", "Core_04", "Crown",
  ...["L", "R"].flatMap((s) => [1, 2].flatMap((r) => [1, 2, 3].map((g) => `Tendril_${s}${r}_0${g}`))),
];

describe("Blender environment GLBs", () => {
  it.each(Object.entries(ENVIRONMENT_MODELS))("%s is a valid glTF 2.0 binary with geometry", (_key, url) => {
    const json = gltfJson(url);
    expect(json.asset.version).toBe("2.0");
    expect(json.meshes.length).toBeGreaterThan(0);
  });

  it("the sky dome carries its painted gradient as vertex colours", () => {
    const json = gltfJson(ENVIRONMENT_MODELS.ragingCitySkyDome);
    const attrs = json.meshes[0].primitives[0].attributes;
    expect(attrs.COLOR_0).toBeDefined();
  });

  it("the cloud ring is the tagged 12-cluster ring asset", () => {
    const json = gltfJson(ENVIRONMENT_MODELS.ragingCityCloudRing);
    const ring = json.nodes.find((n: { name?: string }) => n.name === "RagingCityCloudRing");
    expect(ring?.extras?.kaijax_asset).toBe("raging_city_cloud_ring");
    // 12 clusters joined into one mesh; each cluster contributes many vertices.
    const pos = json.accessors[json.meshes[ring.mesh].primitives[0].attributes.POSITION];
    expect(pos.count).toBeGreaterThan(12 * 200);
  });
});

describe("Four Gods apparitions (non-playable)", () => {
  it.each(Object.entries(GOD_APPARITION_MODELS))("%s: 18-bone skin, 5 flashback clips, flagged non-playable", (_key, url) => {
    const json = gltfJson(url);
    expect(json.skins).toHaveLength(1);
    const joints: string[] = json.skins[0].joints.map((i: number) => json.nodes[i].name);
    expect([...joints].sort()).toEqual([...BONES].sort());
    expect(json.animations.map((a: { name: string }) => a.name).sort()).toEqual(["Idle", "Manifest", "Recede", "Surge", "Witness"]);
    const rig = json.nodes.find((n: { extras?: Record<string, unknown> }) => n.extras?.kaijax_playable !== undefined);
    expect(rig?.extras?.kaijax_playable).toBe(false);
  });

  it("apparitions never resolve as fighters", () => {
    for (const id of ["pyraxis", "thryxen", "kar-voth", "kar_voth", "myrr-kai", "myrr_kai", "myrrkai"]) {
      expect(MODEL_REGISTRY[id]?.path ?? "").not.toMatch(/apparition/);
    }
  });
});

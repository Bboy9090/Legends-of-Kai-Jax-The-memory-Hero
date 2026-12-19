import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ENVIRONMENT_MODELS, GOD_SPIRIT_MODELS, GOD_SYMBOL_MODELS, MODEL_REGISTRY } from "./modelRegistry";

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

/** Shared sabertooth quadruped skeleton; the tail chain and extras differ per god. */
const BEAST_BONES = [
  "Root", "Spine_01", "Spine_02", "Neck", "Head", "Jaw", "Fang_L", "Fang_R", "Ear_L", "Ear_R",
  ...["FL", "FR", "BL", "BR"].flatMap((l) => [`Leg_${l}_Upper`, `Leg_${l}_Lower`]),
];
const tail = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}_0${i + 1}`);
const GOD_BONES: Record<keyof typeof GOD_SPIRIT_MODELS, string[]> = {
  karVoth: [...BEAST_BONES, ...tail("Tail", 3)],
  pyraxis: [...BEAST_BONES, ...tail("Tail", 3)],
  thryxen: [...BEAST_BONES, "Crown", ...tail("Tail", 4)],
  // Myrr'Kai: three independent multi-bone tails.
  myrrKai: [...BEAST_BONES, ...tail("Tail_1", 3), ...tail("Tail_2", 3), ...tail("Tail_3", 3)],
};
const SYMBOL_ASSETS: Record<keyof typeof GOD_SYMBOL_MODELS, string> = {
  karVoth: "symbol_twin_crossed_fangs",
  thryxen: "symbol_crown_of_storm",
  pyraxis: "symbol_ember_fang",
  myrrKai: "symbol_three_inked_tails",
};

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

describe("First Sabertooth Gods (non-playable beast spirits)", () => {
  it.each(Object.entries(GOD_SPIRIT_MODELS))("%s: sabertooth skin, 5 clips, flagged non-playable", (key, url) => {
    const json = gltfJson(url);
    expect(url).toMatch(/^\/models\/characters\/[a-z_]+_sabertooth_god\.glb$/);
    expect(json.skins).toHaveLength(1);
    const joints: string[] = json.skins[0].joints.map((i: number) => json.nodes[i].name);
    expect([...joints].sort()).toEqual([...GOD_BONES[key as keyof typeof GOD_BONES]].sort());
    expect(json.animations.map((a: { name: string }) => a.name).sort()).toEqual(["Idle", "Manifest", "Recede", "Surge", "Witness"]);
    const rig = json.nodes.find((n: { extras?: Record<string, unknown> }) => n.extras?.kaijax_playable !== undefined);
    expect(rig?.extras?.kaijax_playable).toBe(false);
    expect(rig?.extras?.kaijax_asset).toBe(url.split("/").pop()!.replace(".glb", ""));
    // Sculpted body, not a placeholder primitive.
    const pos = json.accessors[json.meshes[0].primitives[0].attributes.POSITION];
    expect(pos.count).toBeGreaterThan(3000);
  });

  it.each(Object.entries(GOD_SYMBOL_MODELS))("%s symbol is a tagged static mesh", (key, url) => {
    const json = gltfJson(url);
    expect(json.meshes.length).toBeGreaterThan(0);
    expect(json.skins ?? []).toHaveLength(0);
    const node = json.nodes.find((n: { extras?: Record<string, unknown> }) => n.extras?.kaijax_asset);
    expect(node?.extras?.kaijax_asset).toBe(SYMBOL_ASSETS[key as keyof typeof SYMBOL_ASSETS]);
  });

  it("the gods never resolve as fighters", () => {
    for (const id of ["pyraxis", "thryxen", "kar-voth", "kar_voth", "karVoth", "myrr-kai", "myrr_kai", "myrrkai", "myrrKai"]) {
      expect(MODEL_REGISTRY[id]?.path ?? "").not.toMatch(/sabertooth_god/);
    }
  });
});

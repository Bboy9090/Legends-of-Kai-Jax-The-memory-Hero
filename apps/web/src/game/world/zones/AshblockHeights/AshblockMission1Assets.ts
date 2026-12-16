/**
 * Ashblock Mission 1 strict asset boundary (integration candidate).
 * Hashes were computed from exact main GLB bytes and the corresponding Git
 * blobs are unchanged on PR #481 head e318689b6be8e2eb671399642966f2ae44d2126f.
 * Structural verification is NOT visual or owner approval.
 * This module intentionally does not reassign global fighter identities.
 */
import { CanonViolationError, normalizeSpeakerId } from "./AshblockHeightsScript";

export const ASHBLOCK_MISSION1_ASSETS = Object.freeze({
  "/models/characters/boryn_master.glb": Object.freeze({ bytes: 1470168, sha256: "ccd24883dc6f7c6a7922c251df69228c4c19854fbb278df481be1989ce61e967" }),
  "/models/characters/kai_master.glb": Object.freeze({ bytes: 1755980, sha256: "be56a895355ed20455320434eb0678ee4d792d17968cc7611f59baa4cbf4add0" }),
  "/models/enemies/fang_enforcer_lod1.glb": Object.freeze({ bytes: 668580, sha256: "c8e7cd15e70bf1e3d1f765d3ad15e39d9bb9b6e2946c623d171bdfed0e1ea822" }),
  "/models/enemies/fang_enforcer_master.glb": Object.freeze({ bytes: 957940, sha256: "bd153ed43c0b91e8b036c52eaa5059875424c4575403f3796ae796eecf67ce83" }),
  "/models/enemies/syndicate_brawler_lod1.glb": Object.freeze({ bytes: 632100, sha256: "01236ed874c05506565660108b8684e4d0688cda4cc374e610b6fa7c4f82aeda" }),
  "/models/enemies/syndicate_brawler_master.glb": Object.freeze({ bytes: 921460, sha256: "0250ab3eeb7f1ab33d1b347c45e23a7a219d4b01f718e52ccb8222d3530f7811" }),
  "/models/enemies/syndicate_marksman_lod1.glb": Object.freeze({ bytes: 573952, sha256: "f50bdcca1da9a13be6ed401a996484d5bafa5c015ad3944b74803a42e082eab4" }),
  "/models/enemies/syndicate_marksman_master.glb": Object.freeze({ bytes: 868760, sha256: "8e0cefa88be8ef1eddb3abcc50e3342fc3d3963cf35b296699c8580cba69c56f" }),
  "/models/enemies/syndicate_stalker_lod1.glb": Object.freeze({ bytes: 597856, sha256: "a3ffcd80bfd7b3b3cd0484a838a5a97e9d12d0f8c1f3bd09fdbc0c8b8617e50b" }),
  "/models/enemies/syndicate_stalker_master.glb": Object.freeze({ bytes: 892664, sha256: "71889ee97d3fd84d496f4d9a9ed3cb50af0ed102e26424ab815d0f10ca918c7c" }),
  "/models/environments/ashblock/ashblock_alley_shopfront_row.glb": Object.freeze({ bytes: 56044, sha256: "519a23a3125770e6da73ccce28a319b5ebcbc80f9d7ee41e09bc2e106e36466e" }),
  "/models/environments/ashblock/ashblock_bloodward_dojo.glb": Object.freeze({ bytes: 74068, sha256: "3fcbc6625809f3448b0faa12bfb8a5c3ce1588cfa42e6c1f8b62d948b7abb8a7" }),
  "/models/environments/ashblock/ashblock_courtyard_stronghold_arena.glb": Object.freeze({ bytes: 56908, sha256: "d65b65bd17b8d451d67048a84a0cdde071d21014eba447f35250db1e783c3b90" }),
  "/models/environments/ashblock/ashblock_fire_escape_tower.glb": Object.freeze({ bytes: 56876, sha256: "7d0aa1d1548bce06fdb2867c6b719b36082148d686e79bcc6fed0c6190fbee24" }),
  "/models/environments/ashblock/ashblock_market_awning_stall.glb": Object.freeze({ bytes: 50168, sha256: "86f50e1b527be17d0a9955fe6f35038c5c3ea3589596bf9de9be0cce74823a9c" }),
  "/models/environments/ashblock/ashblock_rooftop_mech_cluster.glb": Object.freeze({ bytes: 60480, sha256: "913d865ee809ad6aacefca3047490b59333b4ce81e994f6168b9894d6f1b43f9" }),
  "/models/environments/ashblock/ashblock_rooftop_watertower.glb": Object.freeze({ bytes: 71644, sha256: "67d108fec5324ce6debc1b17a1114d74ebbf1c9f47c88415ae58f3e6c3aa7f56" }),
  "/models/environments/ashblock/ashblock_skybridge_truss.glb": Object.freeze({ bytes: 98044, sha256: "cb4d20a7eea597e4d1b0fdd9e394adc183dd7b6d8f92d3584c1c94e4f95f445a" }),
  "/models/environments/ashblock/ashblock_syndicate_gatehouse.glb": Object.freeze({ bytes: 54360, sha256: "5bbd7c5c3a186e32d072b3948f65014d561565163cb3a032937b5c27f2497873" }),
  "/models/environments/ashblock/ashblock_syndicate_relay.glb": Object.freeze({ bytes: 63840, sha256: "03998df43342765e5e7c87b48598a8c4754608f00409f8d568a899cdea3261a3" }),
  "/models/environments/ashblock/ashblock_tenement_corner_setback.glb": Object.freeze({ bytes: 68280, sha256: "4ac1db2c201e1312152bc67884ff86a41e5e3478c47f8d56d0a99fa8c1f7eb57" }),
  "/models/environments/ashblock/ashblock_tenement_facade.glb": Object.freeze({ bytes: 81236, sha256: "5fe5b930100a8f1f9dfb112b4512244b85aed1e156d01902b44ceabe4e47b0fb" }),
  "/models/worlds/urban_ashblock.glb": Object.freeze({ bytes: 363328, sha256: "3440ca39d86d027c33648f5d4d690b0fd065278f5c99358735c801c414fff7cf" }),
} as const);

export type Mission1AssetPath = keyof typeof ASHBLOCK_MISSION1_ASSETS;
export type Mission1Hero = "kai" | "boryn";
export type EncounterId = "d1-e1" | "d1-e2" | "d1-e3";

const HERO_MODELS: Readonly<Record<Mission1Hero, Mission1AssetPath>> = Object.freeze({
  kai: "/models/characters/kai_master.glb",
  boryn: "/models/characters/boryn_master.glb",
});

export const LEGACY_QUARANTINED_MODELS = Object.freeze([
  "/models/Meshy_AI_Animation_Walking_withSkinSPiDERKAIJAX9TIALS.glb",
  "/models/Meshy_AI_Jaxon_Velocity_Animations.glb",
  "/models/Meshy_AI_Character_outputSHADOWSONIC JAX.glb",
  "/models/Meshy_AI_Character_outputSHADOWSONICJAXKAI.glb",
  "/models/Meshy_AI_Animation_Running_withSkinKAIJAXVARIANTSHADOIWSonic.glb",
  "/models/Meshy_AI_Animation_Walking_withSkinKAIJAXVARIANTSHADOIWSonic.glb",
  "/models/Meshy_AI_Animation_Running_withSkinSPiDERKAIJAX9TIALS.glb",
  "/models/Meshy_AI_Meshy_Merged_AnimationsSHADOWSONIC JAX.glb",
  "/models/Meshy_AI_Meshy_Merged_AnimationsSHADOWSONICJAXKAI.glb",
] as const);

export function getMission1HeroAsset(raw: unknown): Mission1AssetPath {
  const id = normalizeSpeakerId(raw);
  if (id !== "kai" && id !== "boryn") {
    throw new CanonViolationError(`Mission 1 cannot instantiate hero '${id}'.`);
  }
  return HERO_MODELS[id];
}

export type Mission1EnemyId = "syndicate_stalker" | "syndicate_marksman" | "syndicate_brawler" | "fang_enforcer";
const ENCOUNTER_ENEMIES: Readonly<Record<EncounterId, readonly Mission1EnemyId[]>> = Object.freeze({
  "d1-e1": Object.freeze(["syndicate_stalker", "syndicate_stalker"] as const),
  "d1-e2": Object.freeze(["syndicate_marksman", "syndicate_brawler", "syndicate_marksman"] as const),
  "d1-e3": Object.freeze(["syndicate_brawler", "syndicate_brawler", "fang_enforcer"] as const),
});

export function getMission1EncounterAssets(id: unknown, lod: "master" | "lod1" = "master") {
  if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(ENCOUNTER_ENEMIES, id)) {
    throw new CanonViolationError("Unknown Mission 1 encounter.");
  }
  if (lod !== "master" && lod !== "lod1") throw new CanonViolationError("Unknown Mission 1 LOD.");
  return ENCOUNTER_ENEMIES[id as EncounterId].map((enemy, index) => ({
    id: `${id}-${index + 1}`,
    fighterId: enemy,
    isCaptain: enemy === "fang_enforcer",
    path: assertMission1AssetPath(`/models/enemies/${enemy}_${lod}.glb`),
  }));
}

export function assertMission1AssetPath(path: unknown): Mission1AssetPath {
  if (typeof path !== "string" || !Object.prototype.hasOwnProperty.call(ASHBLOCK_MISSION1_ASSETS, path)) {
    throw new CanonViolationError("Asset not in Mission 1 structural allowlist.");
  }
  return path as Mission1AssetPath;
}

/** Digest the bytes the actual renderer will parse, not an earlier or second request. */
export async function verifyMission1AssetBytes(path: unknown, bytes: ArrayBuffer): Promise<ArrayBuffer> {
  const key = assertMission1AssetPath(path);
  const expected = ASHBLOCK_MISSION1_ASSETS[key];
  if (bytes.byteLength !== expected.bytes || bytes.byteLength < 20) {
    throw new CanonViolationError(`GLB size mismatch: ${key}.`);
  }
  const header = new DataView(bytes);
  if (header.getUint32(0, true) !== 0x46546c67 ||
      header.getUint32(4, true) !== 2 ||
      header.getUint32(8, true) !== bytes.byteLength ||
      header.getUint32(16, true) !== 0x4e4f534a) {
    throw new CanonViolationError(`Invalid GLB container: ${key}.`);
  }
  if (!globalThis.crypto?.subtle) throw new CanonViolationError("SHA-256 unavailable; asset qualification aborted.");
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  if (hex !== expected.sha256) throw new CanonViolationError(`GLB SHA-256 mismatch: ${key}.`);
  return bytes;
}

/**
 * Intended call pattern: fetch the required GLB once, verify, then pass these
 * exact bytes to GLTFLoader.parseAsync. No fallback geometry or separate refetch.
 * resolveUrl must be the application's getAssetPath (Vite/Capacitor base).
 */
export async function fetchVerifiedMission1Asset(
  path: unknown,
  resolveUrl: (path: Mission1AssetPath) => string,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const key = assertMission1AssetPath(path);
  const response = await fetch(resolveUrl(key), { signal, cache: "no-store" });
  if (!response.ok) throw new CanonViolationError(`GLB request failed (${response.status}): ${key}.`);
  return verifyMission1AssetBytes(key, await response.arrayBuffer());
}

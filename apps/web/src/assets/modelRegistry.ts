import { getAssetPath } from '../lib/assetPath';

export interface GLBModelConfig {
  path: string;
  scale: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  animationIndexIdle?: number;
  animationIndexWalk?: number;
  animationIndexRun?: number;
  animationIndexAttack?: number;
  animationPaths?: { idle?: string; walk?: string; run?: string; kick?: string[]; punch?: string[] };
}

/**
 * CURRENT CHARACTER AUTHORITY
 * Kai, Jax and Kai-Jax are distinct presentation identities. Kai-Jax is one
 * physical body with the Kai / Jax / Kai-Jax identity domains. All primary
 * heroes, lineage guardians, Duo-Combo villains, and extended fighters resolve
 * to the rigged Duo-Combo master assets (characters/*_master.glb and enemies/*_master.glb).
 */

/**
 * LEGENDS OF KAI-JAX: CANONICAL MODEL REGISTRY
 *
 * SINGLE SOURCE OF TRUTH for all GLB character, villain, and boss models.
 */
export const MODEL_REGISTRY: Record<string, GLBModelConfig> = {

  // ============================================================
  // CORE DUO-COMBO HEROES — Rigged Master Assets (19 Combat Clips, Morphs, Sockets)
  // ============================================================

  "kai-jax": {
    path: "/models/characters/kaijax_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  kai_jax: {
    path: "/models/characters/kaijax_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  kaijax: {
    path: "/models/characters/kaijax_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },

  kai: {
    path: "/models/characters/kai_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },

  jax: {
    path: "/models/characters/jax_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },

  // Borax (Sabertooth lion) / Boryn (Sabertooth tiger) — sworn brothers raised under Vharok
  borax: {
    path: "/models/characters/borax_master.glb",
    scale: 3.8,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  boryn: {
    path: "/models/characters/boryn_master.glb",
    scale: 3.8,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },

  // Distinct family identities (kept separate from Kai and Jax asset authority)
  jaxon: {
    path: "/models/Meshy_AI_Jaxon_Velocity_Animations.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  kaison: {
    path: "/models/Meshy_AI_Animation_Walking_withSkinSPiDERKAIJAX9TIALS.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },

  // ============================================================
  // DUO-COMBO VILLAINS & BOSSES — Master Rigged Enemies (35–37 Joints, 6 Sockets, 5 Morphs, 19 Clips)
  // ============================================================

  fang_enforcer: {
    path: "/models/enemies/fang_enforcer_master.glb",
    scale: 4.0,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  blood_broker: {
    path: "/models/enemies/blood_broker_master.glb",
    scale: 4.0,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  syndicate_brawler: {
    path: "/models/enemies/syndicate_brawler_master.glb",
    scale: 3.6,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  syndicate_stalker: {
    path: "/models/enemies/syndicate_stalker_master.glb",
    scale: 3.6,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  syndicate_marksman: {
    path: "/models/enemies/syndicate_marksman_master.glb",
    scale: 3.6,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  architect_scout: {
    path: "/models/enemies/architect_scout_master.glb",
    scale: 3.6,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  neon_prince: {
    path: "/models/enemies/neon_prince_master.glb",
    scale: 3.9,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  undercrown_sentinel: {
    path: "/models/enemies/undercrown_sentinel_master.glb",
    scale: 4.3,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  borax_zenith: {
    path: "/models/enemies/borax_zenith_master.glb",
    scale: 4.4,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  erasure_choir: {
    path: "/models/enemies/erasure_choir_master.glb",
    scale: 4.2,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  hollow_architect: {
    path: "/models/enemies/hollow_architect_master.glb",
    scale: 4.8,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },

  // ============================================================
  // EXTENDED ROSTER & ALLIES — Mapped to Duo-Combo Masters
  // ============================================================

  silver: {
    path: "/models/enemies/neon_prince_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  korg: {
    path: "/models/enemies/undercrown_sentinel_master.glb",
    scale: 4.2,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  puff: {
    path: "/models/enemies/erasure_choir_master.glb",
    scale: 3.2,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  borgos: {
    path: "/models/enemies/borax_zenith_master.glb",
    scale: 4.0,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "voltage-fang": {
    path: "/models/enemies/fang_enforcer_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  steelwolf: {
    path: "/models/enemies/undercrown_sentinel_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "blazing-fox": {
    path: "/models/characters/kai_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  sabertooth: {
    path: "/models/enemies/fang_enforcer_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  sentinel: {
    path: "/models/enemies/undercrown_sentinel_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  abyss: {
    path: "/models/enemies/hollow_architect_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  apex: {
    path: "/models/enemies/fang_enforcer_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },

  // ============================================================
  // CAMPAIGN BOSSES & ENEMIES — Mapped to Duo-Combo Villain Masters
  // ============================================================

  "rift-warden": {
    path: "/models/enemies/architect_scout_master.glb",
    scale: 4.0,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "void-stalker": {
    path: "/models/enemies/syndicate_stalker_master.glb",
    scale: 3.8,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "rift-general": {
    path: "/models/enemies/blood_broker_master.glb",
    scale: 4.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "rift-general-prime": {
    path: "/models/enemies/borax_zenith_master.glb",
    scale: 4.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "well-defiler": {
    path: "/models/enemies/erasure_choir_master.glb",
    scale: 4.2,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "synergy-hunter": {
    path: "/models/enemies/syndicate_marksman_master.glb",
    scale: 3.8,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "voidonus-imperion": {
    path: "/models/enemies/hollow_architect_master.glb",
    scale: 5.0,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  voidonus: {
    path: "/models/enemies/hollow_architect_master.glb",
    scale: 4.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  malakor: {
    path: "/models/enemies/blood_broker_master.glb",
    scale: 4.0,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  behemoth: {
    path: "/models/enemies/undercrown_sentinel_master.glb",
    scale: 5.0,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "hyena-scout": {
    path: "/models/enemies/syndicate_brawler_master.glb",
    scale: 3.2,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "rift-drone": {
    path: "/models/enemies/architect_scout_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
  "neon-wraith": {
    path: "/models/enemies/neon_prince_master.glb",
    scale: 3.5,
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
  },
};

export function getModelConfig(fighterId: string): GLBModelConfig | null {
  const config = MODEL_REGISTRY[fighterId] ?? null;
  if (config) {
    return {
      ...config,
      path: getAssetPath(config.path),
    };
  }
  return null;
}

export function getModelPath(fighterId: string): string | null {
  const path = MODEL_REGISTRY[fighterId]?.path ?? null;
  return path ? getAssetPath(path) : null;
}

export function hasModel(fighterId: string): boolean {
  return fighterId in MODEL_REGISTRY;
}

/**
 * Models preloaded at app startup for zero-latency battle entry.
 * Kai-Jax loads first since it's the default hero.
 */
export const PRELOAD_MODEL_IDS = ["kai-jax", "jaxon", "kaison"] as const;

/**
 * Environment GLBs built by scripts/blender/build_kaijax_assets.py (headless Blender).
 * Exported uncompressed (the CI/distro Blender lacks libextern_draco), so no decoder is needed.
 */
export const ENVIRONMENT_MODELS = {
  ashblockHeightsArena: "/models/arenas/ashblock_heights_arena.glb",
  ragingCitySkyDome: "/models/sky/raging_city_sky_dome.glb",
  ragingCityCloudRing: "/models/sky/raging_city_cloud_ring.glb",
} as const;

/**
 * The First Sabertooth Gods as NON-PLAYABLE beast spirits, built by
 * scripts/blender/build_kaijax_assets.py from the locked canon specs:
 *   Kar-Voth, The First Fang (primordial sabertooth; twin crossed fangs, crimson-slate),
 *   Thryxen, The Storm Sovereign (sabertooth lion; Stormmane, Crown of Wind and Lightning),
 *   Pyraxis, The Bloodward Titan (sabertooth tiger; volcanic plates, Split Ember Fang),
 *   Myrr'Kai, The Memory Eater (arachnid-sabertooth chimera; three tails Tail_1/2/3).
 * Skinned quadruped rigs (Root, Spine, Neck, Head, Jaw, Fang_L/R, Ear_L/R, four legs, tail chain;
 * Thryxen adds Crown) with clips Idle, Manifest, Surge, Recede, Witness, and the node extra
 * kaijax_playable=false. Used for flashbacks, elemental invocation, fusion ignition and preview.
 * Deliberately kept out of MODEL_REGISTRY so they can never resolve as a fighter.
 */
export const GOD_SPIRIT_MODELS = {
  pyraxis: "/models/characters/pyraxis_sabertooth_god.glb",
  thryxen: "/models/characters/thryxen_sabertooth_god.glb",
  karVoth: "/models/characters/kar_voth_sabertooth_god.glb",
  myrrKai: "/models/characters/myrr_kai_sabertooth_god.glb",
} as const;

export type SabertoothGodId = keyof typeof GOD_SPIRIT_MODELS;

/** Display titles for the gods (canon). */
export const GOD_TITLES: Record<SabertoothGodId, { name: string; title: string; symbol: string }> = {
  karVoth: { name: "Kar-Voth", title: "The First Fang", symbol: "Twin Crossed Fangs" },
  thryxen: { name: "Thryxen", title: "The Storm Sovereign", symbol: "Crown of Storm" },
  pyraxis: { name: "Pyraxis", title: "The Bloodward Titan", symbol: "Ember Fang" },
  myrrKai: { name: "Myrr'Kai", title: "The Memory Eater", symbol: "Three Inked Tails" },
};

/** The four canonical god symbols (static meshes, one per god). */
export const GOD_SYMBOL_MODELS: Record<SabertoothGodId, string> = {
  karVoth: "/models/symbols/twin_crossed_fangs.glb",
  thryxen: "/models/symbols/crown_of_storm.glb",
  pyraxis: "/models/symbols/ember_fang.glb",
  myrrKai: "/models/symbols/three_inked_tails.glb",
};

export function getEnvironmentModelPath(key: keyof typeof ENVIRONMENT_MODELS): string {
  return getAssetPath(ENVIRONMENT_MODELS[key]);
}

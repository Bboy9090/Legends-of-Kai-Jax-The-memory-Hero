#!/usr/bin/env node
/**
 * Duo-Combo Villain Rigging & 3D Universe World Mesh Validator
 * Usage: node apps/web/scripts/validate-villain-rigging.mjs
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = resolve(__dirname, "..");
const PUBLIC_ROOT = join(APP_ROOT, "public");

const CORE_BONES_25 = [
  "pelvis", "spine_01", "spine_02", "chest", "neck", "head", "jaw", "ear_L", "ear_R",
  "clavicle_L", "upper_arm_L", "forearm_L", "hand_L",
  "clavicle_R", "upper_arm_R", "forearm_R", "hand_R",
  "thigh_L", "shin_L", "foot_L", "toe_L",
  "thigh_R", "shin_R", "foot_R", "toe_R",
];

const REQUIRED_SOCKETS = [
  "socket_head", "socket_hitbox_L", "socket_weapon_L",
  "socket_hitbox_R", "socket_weapon_R", "socket_relic",
];

const REQUIRED_MORPHS = ["blink", "snarl", "roar", "pain", "focus"];

const REQUIRED_CLIPS = [
  "ability_cast", "attack_1", "attack_2", "attack_3", "breathing", "defeat",
  "dodge", "fall", "heavy_strike", "hit_reaction", "idle", "jump", "landing",
  "parry", "roar", "run", "sprint", "victory", "walk",
];

const VILLAINS = [
  "fang_enforcer", "blood_broker", "syndicate_brawler", "syndicate_stalker",
  "syndicate_marksman", "architect_scout", "neon_prince", "undercrown_sentinel",
  "borax_zenith", "erasure_choir", "hollow_architect",
];

const WORLDS = [
  "urban_ashblock.glb", "mystic_memory_nexus.glb", "fire_lava_fortress.glb",
  "void_rift_citadel.glb", "nature_elder_temple.glb", "storm_skyforge_plateau.glb",
  "cosmic_glitch_station.glb", "tech_cross_point.glb",
];

const BANNED_LEGACY = [
  "earth_turtle.glb", "frost_wolf.glb", "jade_serpent.glb", "thunder_lion.glb",
  "marble_gladiator.glb", "granite_colossus.glb", "sandstone_sentinel.glb",
  "voidonus_beast.glb", "emberwolf_warlord.glb", "shadow_panther.glb",
  "phoenix_warrior.glb", "lunara_solis_beast.glb", "boryx_zenith_beast.glb",
  "SABERVILLAIN.glb", "darjshadowkaijax.glb", "neon-wraiths.glb",
  "kai_jax_beast.glb", "jaxon_beast.glb", "kaison_beast.glb", "stylized-beast.glb",
  "BORYN.glb", "Borax.glb", "KAIJAX1.glb", "KAINJAXYN.glb", "KAITEENFOX.glb",
];

function parseGlb(file) {
  const buf = readFileSync(file);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not GLB: ${file}`);
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString("utf8"));
}

function triCount(g) {
  return g.meshes.flatMap((m) => m.primitives).reduce((n, p) => {
    const count = p.indices !== undefined
      ? g.accessors[p.indices].count / 3
      : g.accessors[p.attributes.POSITION].count / 3;
    return n + count;
  }, 0);
}

const failures = [];

for (const banned of BANNED_LEGACY) {
  if (existsSync(join(PUBLIC_ROOT, "models", banned))) {
    failures.push(`BANNED_LEGACY_PRESENT: models/${banned}`);
  }
}
for (const f of readdirSync(join(PUBLIC_ROOT, "models"))) {
  if (/9TAILSKAIJAX/i.test(f)) failures.push(`BANNED_LEGACY_PRESENT: models/${f}`);
}

for (const id of VILLAINS) {
  const file = join(PUBLIC_ROOT, "models", "enemies", `${id}_master.glb`);
  if (!existsSync(file)) {
    failures.push(`MISSING_VILLAIN_MASTER: ${id}`);
    continue;
  }
  const g = parseGlb(file);
  const joints = new Set(g.skins?.[0]?.joints ?? []);
  const nodes = new Set((g.nodes ?? []).map((n) => n.name));
  const clips = new Set((g.animations ?? []).map((a) => a.name));
  const morphs = g.meshes?.[0]?.extras?.targetNames ?? [];
  const tris = triCount(g);

  if (joints.size < 29) failures.push(`${id}: joints=${joints.size} < 29`);
  for (const b of CORE_BONES_25) if (!nodes.has(b)) failures.push(`${id}: missing bone ${b}`);
  for (const s of REQUIRED_SOCKETS) if (!nodes.has(s)) failures.push(`${id}: missing socket ${s}`);
  for (const m of REQUIRED_MORPHS) if (!morphs.includes(m)) failures.push(`${id}: missing morph ${m}`);
  for (const c of REQUIRED_CLIPS) if (!clips.has(c)) failures.push(`${id}: missing clip ${c}`);
  if (tris < 9500) failures.push(`${id}: tris=${tris} < 9500`);
  console.log(`  ✓ ${id.padEnd(22)} joints:${joints.size} sockets:6 morphs:${morphs.length} clips:${clips.size} tris:${tris}`);
}

for (const w of WORLDS) {
  const file = join(PUBLIC_ROOT, "models", "worlds", w);
  if (!existsSync(file)) {
    failures.push(`MISSING_WORLD_GLB: ${w}`);
    continue;
  }
  const g = parseGlb(file);
  const tris = triCount(g);
  if (tris < 4000) failures.push(`${w}: tris=${tris} < 4000`);
  console.log(`  ✓ ${w.padEnd(28)} meshes:${g.meshes.length} tris:${tris}`);
}

if (failures.length) {
  console.error("\nFAILURES:\n" + failures.map((f) => " - " + f).join("\n"));
  process.exit(1);
}
console.log("\n=== ALL DUO-COMBO VILLAINS & 3D WORLDS PASSED ===");

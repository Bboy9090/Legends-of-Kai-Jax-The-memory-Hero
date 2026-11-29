#!/usr/bin/env node
/**
 * Villain, Boss, Roster & 3D World Rigging Validator (ZIES-compliant)
 *
 * Verifies that 100% of registered entries in MODEL_REGISTRY have real
 * skeletal rigging (skins >= 1, joints >= 24, JOINTS_0 + WEIGHTS_0, and
 * animated rotation channels) AND all 8 biome 3D world GLBs exist and meet
 * detail + PBR thresholds.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = resolve(__dirname, "..");
const PUBLIC_ROOT = join(APP_ROOT, "public");
const REGISTRY_PATH = join(APP_ROOT, "src", "assets", "modelRegistry.ts");
const ARENA_REGISTRY_PATH = join(APP_ROOT, "src", "assets", "arenaRegistry.ts");

function parseGLB(absPath) {
  const buf = readFileSync(absPath);
  if (buf.length < 20 || buf.toString("ascii", 0, 4) !== "glTF" || buf.readUInt32LE(4) !== 2) {
    throw new Error(`Invalid GLB header: ${absPath}`);
  }
  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  if (chunkType !== 0x4e4f534a) throw new Error(`Missing JSON chunk: ${absPath}`);
  return JSON.parse(buf.subarray(20, 20 + chunkLen).toString("utf8").replace(/\0+$/, "").trim());
}

function inspectGLB(absPath) {
  const gltf = parseGLB(absPath);
  const skins = Array.isArray(gltf.skins) ? gltf.skins : [];
  const joints = skins.reduce((acc, s) => acc + (Array.isArray(s.joints) ? s.joints.length : 0), 0);
  const accessors = Array.isArray(gltf.accessors) ? gltf.accessors : [];
  let verts = 0;
  let tris = 0;
  let hasSkinAttrs = false;
  for (const m of gltf.meshes || []) {
    for (const p of m.primitives || []) {
      const a = p.attributes || {};
      if (a.POSITION !== undefined && accessors[a.POSITION]) verts += accessors[a.POSITION].count || 0;
      if (p.indices !== undefined && accessors[p.indices]) tris += Math.floor((accessors[p.indices].count || 0) / 3);
      if (a.JOINTS_0 !== undefined && a.WEIGHTS_0 !== undefined) hasSkinAttrs = true;
    }
  }
  const anims = Array.isArray(gltf.animations) ? gltf.animations : [];
  let rotChannels = 0;
  for (const a of anims) {
    for (const c of a.channels || []) {
      if (c?.target?.path === "rotation") rotChannels++;
    }
  }
  return { skins: skins.length, joints, verts, tris, hasSkinAttrs, clips: anims.length, rotChannels, mats: (gltf.materials || []).length };
}

function parseRegistryEntries() {
  const src = readFileSync(REGISTRY_PATH, "utf8");
  const start = src.indexOf("MODEL_REGISTRY");
  const block = src.slice(start);
  const entryRe = /(?:["']([\w-]+)["']|(\b[\w-]+))\s*:\s*\{[\s\S]*?path:\s*["']([^"']+)["'][\s\S]*?\n  \},/g;
  const rows = [];
  let m;
  while ((m = entryRe.exec(block)) !== null) {
    const id = m[1] ?? m[2];
    const path = m[3];
    if (id === "MODEL_REGISTRY" || !path.startsWith("/")) continue;
    rows.push({ id, path });
  }
  return rows;
}

const entries = parseRegistryEntries();
let failures = 0;

console.log(`=== Validating ${entries.length} MODEL_REGISTRY fighters/villains/bosses/beasts ===`);
for (const { id, path } of entries) {
  const abs = join(PUBLIC_ROOT, path);
  if (!existsSync(abs)) {
    console.error(`[FAIL] ${id}: missing file ${path}`);
    failures++;
    continue;
  }
  const s = inspectGLB(abs);
  const ok = s.skins >= 1 && s.joints >= 24 && s.hasSkinAttrs && s.clips >= 1 && s.rotChannels >= 4;
  if (!ok) {
    console.error(`[FAIL] ${id} (${path}): skins=${s.skins} joints=${s.joints} attrs=${s.hasSkinAttrs} clips=${s.clips} rot=${s.rotChannels}`);
    failures++;
  } else {
    console.log(`[PASS] ${id.padEnd(20)} verts=${String(s.verts).padStart(7)} joints=${s.joints} clips=${s.clips} rotTracks=${s.rotChannels}`);
  }
}

const WORLD_FILES = [
  "urban_ashblock.glb",
  "mystic_memory_nexus.glb",
  "fire_lava_fortress.glb",
  "void_rift_citadel.glb",
  "nature_elder_temple.glb",
  "storm_skyforge_plateau.glb",
  "cosmic_glitch_station.glb",
  "tech_cross_point.glb",
];
console.log(`\n=== Validating ${WORLD_FILES.length} 3D Biome World GLBs ===`);
const arenaSrc = readFileSync(ARENA_REGISTRY_PATH, "utf8");
for (const wf of WORLD_FILES) {
  const abs = join(PUBLIC_ROOT, "models", "worlds", wf);
  if (!existsSync(abs)) {
    console.error(`[FAIL] Missing world GLB: ${wf}`);
    failures++;
    continue;
  }
  if (!arenaSrc.includes(`/models/worlds/${wf}`)) {
    console.error(`[FAIL] arenaRegistry.ts does not reference /models/worlds/${wf}`);
    failures++;
    continue;
  }
  const s = inspectGLB(abs);
  if (s.verts < 800 || s.tris < 1200 || s.mats < 3) {
    console.error(`[FAIL] ${wf}: verts=${s.verts} tris=${s.tris} mats=${s.mats}`);
    failures++;
  } else {
    console.log(`[PASS] ${wf.padEnd(28)} verts=${s.verts} tris=${s.tris} mats=${s.mats}`);
  }
}

if (failures > 0) {
  console.error(`\nFAILED with ${failures} issue(s).`);
  process.exit(1);
}
console.log(`\nALL ${entries.length} RIGS + ${WORLD_FILES.length} 3D WORLDS PASSED.`);

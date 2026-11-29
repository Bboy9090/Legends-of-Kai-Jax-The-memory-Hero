import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODEL_REGISTRY } from './modelRegistry';
import { BIOME_WORLD_MODELS, getArenaWorldModelPath } from './arenaRegistry';
import { RIGGED_CLIPS } from '../lib/animationClips';

const PUBLIC = path.resolve(process.cwd(), 'public');
const SRC_ROOT = path.resolve(process.cwd(), 'src');

const CORE_BONES_25 = [
  'pelvis', 'spine_01', 'spine_02', 'chest', 'neck', 'head', 'jaw', 'ear_L', 'ear_R',
  'clavicle_L', 'upper_arm_L', 'forearm_L', 'hand_L',
  'clavicle_R', 'upper_arm_R', 'forearm_R', 'hand_R',
  'thigh_L', 'shin_L', 'foot_L', 'toe_L',
  'thigh_R', 'shin_R', 'foot_R', 'toe_R',
] as const;

const REQUIRED_SOCKETS = [
  'socket_head', 'socket_hitbox_L', 'socket_weapon_L',
  'socket_hitbox_R', 'socket_weapon_R', 'socket_relic',
] as const;

const REQUIRED_MORPHS = ['blink', 'snarl', 'roar', 'pain', 'focus'] as const;

const VILLAIN_MASTER_IDS = [
  'fang_enforcer', 'blood_broker', 'syndicate_brawler', 'syndicate_stalker',
  'syndicate_marksman', 'architect_scout', 'neon_prince', 'undercrown_sentinel',
  'borax_zenith', 'erasure_choir', 'hollow_architect',
] as const;

const BANNED_LEGACY_GLBS = [
  'earth_turtle.glb', 'frost_wolf.glb', 'jade_serpent.glb', 'thunder_lion.glb',
  'marble_gladiator.glb', 'granite_colossus.glb', 'sandstone_sentinel.glb',
  'voidonus_beast.glb', 'emberwolf_warlord.glb', 'shadow_panther.glb',
  'phoenix_warrior.glb', 'lunara_solis_beast.glb', 'boryx_zenith_beast.glb',
  'SABERVILLAIN.glb', 'darjshadowkaijax.glb', 'neon-wraiths.glb',
  'kai_jax_beast.glb', 'jaxon_beast.glb', 'kaison_beast.glb', 'stylized-beast.glb',
  'BORYN.glb', 'Borax.glb', 'KAIJAX1.glb', 'KAINJAXYN.glb', 'KAITEENFOX.glb',
] as const;

function readGlbJson(file: string) {
  const buf = fs.readFileSync(file);
  expect(buf.readUInt32LE(0)).toBe(0x46546c67);
  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a);
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
}

function triangleCount(g: any): number {
  return g.meshes
    .flatMap((m: any) => m.primitives)
    .reduce((sum: number, p: any) => {
      const count = p.indices !== undefined
        ? g.accessors[p.indices].count / 3
        : g.accessors[p.attributes.POSITION].count / 3;
      return sum + count;
    }, 0);
}

describe('Duo-Combo Master Villain Rigs & 3D World Meshes', () => {
  it('purges all banned legacy horror GLBs from public/models', () => {
    for (const filename of BANNED_LEGACY_GLBS) {
      expect(fs.existsSync(path.join(PUBLIC, 'models', filename))).toBe(false);
    }
    const remainingRoot = fs.readdirSync(path.join(PUBLIC, 'models'));
    for (const file of remainingRoot) {
      expect(file).not.toMatch(/9TAILSKAIJAX/i);
    }
  });

  it('contains zero legacy beast GLB paths inside MODEL_REGISTRY and active components', () => {
    const serialized = JSON.stringify(MODEL_REGISTRY);
    for (const banned of BANNED_LEGACY_GLBS) {
      expect(serialized).not.toContain(banned);
    }
    expect(serialized).not.toContain('9TAILSKAIJAX');

    const filesToCheck = [
      path.join(SRC_ROOT, 'lib/threejs/ModelLODSystem.ts'),
      path.join(SRC_ROOT, 'components/game/models/OptimizedBeastModel.tsx'),
      path.join(SRC_ROOT, 'components/game/models/BeastModelSystem.tsx'),
      path.join(SRC_ROOT, 'components/game/adventure/AdventureEnemyAI.tsx'),
      path.join(SRC_ROOT, 'components/game/AdventureArena.tsx'),
    ];
    for (const file of filesToCheck) {
      const content = fs.readFileSync(file, 'utf8');
      for (const banned of BANNED_LEGACY_GLBS) {
        expect(content).not.toContain(banned);
      }
    }
  });

  describe('all 11 Duo-Combo Villain Masters match the Kai/Jax Master Spec', () => {
    for (const id of VILLAIN_MASTER_IDS) {
      it(`${id} has >=29 joints, 25 core bones, 6 sockets, 5 morphs, 19 clips, and >=9,500 tris`, () => {
        const regEntry = MODEL_REGISTRY[id];
        expect(regEntry?.path).toBe(`/models/enemies/${id}_master.glb`);
        const file = path.join(PUBLIC, regEntry.path);
        expect(fs.existsSync(file)).toBe(true);

        const g = readGlbJson(file);
        expect(g.skins).toHaveLength(1);
        const jointSet = new Set<number>(g.skins[0].joints);
        expect(jointSet.size).toBeGreaterThanOrEqual(29);

        const nodeNames = new Set<string>(g.nodes.map((n: any) => n.name));
        for (const bone of CORE_BONES_25) {
          expect(nodeNames.has(bone)).toBe(true);
        }
        for (const sock of REQUIRED_SOCKETS) {
          expect(nodeNames.has(sock)).toBe(true);
        }

        const targetNames = g.meshes[0]?.extras?.targetNames ?? [];
        expect(targetNames).toEqual([...REQUIRED_MORPHS]);
        const primMorphCounts = g.meshes[0].primitives.map((p: any) => p.targets?.length ?? 0);
        expect(primMorphCounts.every((n: number) => n === 5)).toBe(true);

        const clipNames = g.animations.map((a: any) => a.name).sort();
        expect(clipNames).toEqual([...RIGGED_CLIPS].sort());

        const tris = triangleCount(g);
        expect(tris).toBeGreaterThanOrEqual(9500);
        expect(tris).toBeLessThan(30000);
      });
    }
  });

  describe('all 8 biome 3D worlds ship sculpted >=4,000-tri GLB dioramas', () => {
    for (const [biome, relPath] of Object.entries(BIOME_WORLD_MODELS)) {
      it(`biome ${biome} -> ${relPath} exists and has >= 4,000 triangles`, () => {
        expect(getArenaWorldModelPath(biome)).toBe(relPath);
        const abs = path.join(PUBLIC, relPath);
        expect(fs.existsSync(abs)).toBe(true);
        const g = readGlbJson(abs);
        expect(g.meshes.length).toBeGreaterThanOrEqual(1);
        expect(triangleCount(g)).toBeGreaterThanOrEqual(4000);
      });
    }
  });
});

import { describe, it, expect } from 'vitest';
import { resolveModelPresentation, admitsEnemyRegistryModel, enemyRegistryId } from './modelPresentation';
import { MODEL_REGISTRY, PRELOAD_MODEL_IDS } from '../../assets/modelRegistry';
import { readFileSync } from 'node:fs';

describe('canonical fighter presentation', () => {
  it('maps every cardinal world heading to its original +Z master axis without a quarter turn', () => {
    const entry = resolveModelPresentation(MODEL_REGISTRY, 'kai', undefined, 'adventure-z')!;
    for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      expect(Math.sin(heading + entry.yaw)).toBeCloseTo(Math.sin(heading), 10);
      expect(Math.cos(heading + entry.yaw)).toBeCloseTo(Math.cos(heading), 10);
    }
  });
  it('preserves the default duel forward axis, and accepts hash-verified mission delivery', () => {
    const duel = resolveModelPresentation(MODEL_REGISTRY, 'jax')!;
    expect(duel.yaw).toBe(Math.PI / 2);
    expect(resolveModelPresentation(MODEL_REGISTRY, 'kai', 'blob:verified-kai', 'adventure-z')).toEqual({path: 'blob:verified-kai', yaw: 0});
  });
  it('does not substitute a fused body when character authority is missing, including inherited property names', () => {
    expect(resolveModelPresentation(MODEL_REGISTRY, 'missing-fighter')).toBeNull();
    expect(resolveModelPresentation(MODEL_REGISTRY, 'constructor')).toBeNull();
  });
  it('preloads the three canonical heroes, preserving distinct legacy mappings on demand', () => {
    expect(PRELOAD_MODEL_IDS).toEqual(['kai-jax', 'kai', 'jax']);
    expect(MODEL_REGISTRY.jaxon.path).not.toBe(MODEL_REGISTRY.jax.path);
    expect(MODEL_REGISTRY.kaison.path).not.toBe(MODEL_REGISTRY.kai.path);
    for (const id of PRELOAD_MODEL_IDS) expect(MODEL_REGISTRY[id].path).toMatch(/\/characters\/.*_master\.glb$/);
  });
  it('connects the actual production actor and partner, not just a test helper', () => {
    for (const component of ['AdventureCharacter', 'DuoPartnerCharacter']) {
      const src = readFileSync(new URL('../../components/game/adventure/' + component + '.tsx', import.meta.url), 'utf8');
      expect(src).toContain('presentationAxis="adventure-z"');
    }
    const src = readFileSync(new URL('../../components/game/models/OptimizedBeastModel.tsx', import.meta.url), 'utf8');
    expect(src).toContain('rotation={[0, modelYaw, 0]}');
    expect(src).toContain('if (!presentation)');
    expect(src).not.toContain('FALLBACK_MODEL_PATH');
    expect(src).toContain('for (const id of PRELOAD_MODEL_IDS)');
  });
});

it('admits only exact same-name enemy masters, not legacy aliases reusing hero or boss bodies', () => {
  for (const id of ['hollow-architect', 'erasure-choir', 'fang_enforcer', 'syndicate_stalker']) {
    expect(admitsEnemyRegistryModel(id, MODEL_REGISTRY[enemyRegistryId(id)].path)).toBe(true);
  }
  expect(MODEL_REGISTRY['blazing-fox'].path).toBe('/models/characters/kai_master.glb');
  for (const id of ['blazing-fox', 'silver', 'steelwolf', 'abyss', 'voltage-fang']) {
    expect(admitsEnemyRegistryModel(id, MODEL_REGISTRY[id].path)).toBe(false);
  }
  expect(admitsEnemyRegistryModel('vharok')).toBe(false);
});

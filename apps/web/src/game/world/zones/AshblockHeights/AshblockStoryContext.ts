import { ASHBLOCK_ENCOUNTERS } from "./AshblockHeightsEncounters";
import { getMission1EncounterAssets, getMission1HeroAsset } from "./AshblockMission1Assets";
import { ASHBLOCK_SCRIPTS, CanonViolationError, validateAshblockScript } from "./AshblockHeightsScript";
import type { AdventureEnemy } from "../../../../lib/stores/useAdventure";

export const ASHBLOCK_STORY_ID = "ashblock_story_m1";
export const ASHBLOCK_STORY_ARENA = "bronx_streets";
export const ASHBLOCK_STORY_HERO = "kai";

export function assertAshblockStoryHero(id: string): void {
  if (id !== ASHBLOCK_STORY_HERO) throw new CanonViolationError("Ashblock story requires pre-fusion Kai.");
  getMission1HeroAsset(id);
  validateAshblockScript(ASHBLOCK_SCRIPTS);
}

export function buildAshblockStoryEnemies(index: number): AdventureEnemy[] {
  const spec = ASHBLOCK_ENCOUNTERS[index];
  if (!spec) throw new CanonViolationError("Unknown Ashblock story encounter.");
  return getMission1EncounterAssets(spec.id).map((asset, i, all) => {
    const angle = i / all.length * Math.PI * 2;
    const health = asset.isCaptain ? 500 : 100 + spec.tierScale * 20;
    const x = Math.sin(angle) * 8, z = Math.cos(angle) * 8;
    return {
      id: asset.id, fighterId: asset.fighterId,
      tier: asset.isCaptain ? "boss1" : spec.tierScale ? "minion2" : "minion1",
      posX: x, posY: 0, posZ: z, rotY: 0,
      health, maxHealth: health, isAggro: false, isAttacking: false, isDead: false,
      aiState: "idle", telegraphTimer: 0, patrolTargetX: x, patrolTargetZ: z, stunTimer: 0,
    };
  });
}

export function assertAshblockStoryWave(index: number, enemies: readonly AdventureEnemy[]): void {
  const expected = buildAshblockStoryEnemies(index);
  if (enemies.length !== expected.length || enemies.some((enemy, i) =>
    enemy.id !== expected[i].id || enemy.fighterId !== expected[i].fighterId ||
    enemy.tier !== expected[i].tier || enemy.health !== expected[i].health ||
    enemy.maxHealth !== expected[i].maxHealth || enemy.isDead)) {
    throw new CanonViolationError("Ashblock story encounter roster rejected.");
  }
}

export function ashblockWaveCleared(index: number, enemies: readonly AdventureEnemy[]): boolean {
  const expected = buildAshblockStoryEnemies(index);
  return expected.length === enemies.length && expected.every((exp, i) =>
    enemies[i].id === exp.id && enemies[i].fighterId === exp.fighterId &&
    enemies[i].tier === exp.tier && enemies[i].isDead && enemies[i].health <= 0);
}

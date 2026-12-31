import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ARENA, buildAshblockStoryEnemies } from "../game/world/zones/AshblockHeights/AshblockStoryContext";
import { ASHBLOCK_SCRIPTS } from "../game/world/zones/AshblockHeights/AshblockHeightsScript";
import { createAshblockClearSettlement } from "./ashblockClearSettlement";
import { useAdventure } from "./stores/useAdventure";
import { useMissions } from "./stores/useMissions";
import { useRunner } from "./stores/useRunner";

let values: Map<string, string>;
let blockPrimary: boolean;
let primaryWrites: number;

function startAttempt() {
  useRunner.getState().setActiveStoryMission(ASHBLOCK_STORY_ID);
  useRunner.getState().setCharacter(ASHBLOCK_STORY_HERO);
  useAdventure.getState().initAdventure(ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA);
  useMissions.getState().abandonMission();
  return createAshblockClearSettlement(useRunner.getState().activeProfileIndex);
}

function spawnWave(wave: number) {
  useAdventure.getState().spawnEnemies(buildAshblockStoryEnemies(wave));
}

function defeatWave() {
  for (const enemy of useAdventure.getState().enemies) {
    // Exercise the actual wave damage/KO action; no fabricated completion receipt.
    expect(useAdventure.getState().damageEnemy(enemy.id, enemy.maxHealth)).toBe(enemy.maxHealth);
  }
  useAdventure.setState({ isPaused: true });
}

function clearAllWaves() {
  for (let wave = 0; wave < ASHBLOCK_SCRIPTS.length; wave++) {
    spawnWave(wave);
    defeatWave();
  }
  expect(useAdventure.getState().enemiesDefeated).toBe(8);
}

beforeEach(() => {
  values = new Map();
  blockPrimary = false;
  primaryWrites = 0;
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key === "kai-jax-save") {
        if (blockPrimary) throw new Error("injected primary save failure");
        primaryWrites++;
      }
      values.set(key, value);
    },
    removeItem: (key: string) => { values.delete(key); },
  });
  for (let i = 0; i < 3; i++) useRunner.getState().resetProfile(i);
  useRunner.getState().switchProfile(1);
  useMissions.setState({ active: null, completedKeys: [], lastReward: null, result: null, objectives: [] });
});

afterEach(() => {
  useAdventure.getState().reset();
  vi.unstubAllGlobals();
});

describe("Ashblock validated boss-clear settlement", () => {
  it("rejects premature settlement, then saves precisely one 155-score reward after the verified third wave", () => {
    const settlement = startAttempt();
    expect(settlement.settle(0)).toBe(false);
    for (let wave = 0; wave < 2; wave++) { spawnWave(wave); defeatWave(); }
    spawnWave(2);
    expect(settlement.settle(3)).toBe(false); // captain and its guards still alive
    expect(useRunner.getState().totalScore).toBe(0);
    expect(settlement.isDurable()).toBe(false);
    defeatWave();
    expect(settlement.settle(2)).toBe(false); // incomplete director acknowledgement
    const writesBefore = primaryWrites;
    expect(settlement.settle(3)).toBe(true);
    expect(settlement.getReward()).toMatchObject({ xp: 120, currency: 35, totalPoints: 155, granted: true });
    expect(settlement.isDurable()).toBe(true);
    expect(settlement.settle(3)).toBe(true); // repeated callback, no second settlement
    expect(primaryWrites - writesBefore).toBe(1);
    const saved = JSON.parse(values.get("kai-jax-save")!).state;
    expect(saved.profiles[1]).toMatchObject({ totalScore: 155, completedStoryMissionIds: [ASHBLOCK_STORY_ID], storyLoot: [], lastPlayedTitle: "Ashblock Heights — Before the Bond" });
    expect(saved.profiles[0]).toMatchObject({ totalScore: 0, completedStoryMissionIds: [], storyLoot: [] });
  });

  it("blocks exit durability on primary save failure, retries the same award and never re-awards on replay", async () => {
    const settlement = startAttempt();
    clearAllWaves();
    blockPrimary = true;
    expect(settlement.settle(3)).toBe(true);
    expect(settlement.getReward()?.granted).toBe(true);
    expect(useRunner.getState().totalScore).toBe(155);
    expect(settlement.isDurable()).toBe(false);
    expect(settlement.retry()).toBe(false);
    blockPrimary = false;
    expect(settlement.retry()).toBe(true);
    expect(settlement.isDurable()).toBe(true);
    expect(useRunner.getState().totalScore).toBe(155);
    await useRunner.persist.rehydrate();
    expect(useRunner.getState().totalScore).toBe(155);
    const replay = startAttempt();
    clearAllWaves();
    expect(replay.settle(3)).toBe(true);
    expect(replay.getReward()?.granted).toBe(false);
    expect(replay.isDurable()).toBe(true);
    expect(useRunner.getState().totalScore).toBe(155);
    useRunner.getState().switchProfile(0);
    expect(useRunner.getState().totalScore).toBe(0);
    expect(useRunner.getState().completedStoryMissionIds).toEqual([]);
  });

  it("does not claim a successful result when the first-clear award itself is rejected", () => {
    const settlement = startAttempt();
    clearAllWaves();
    // Explicit fixture for a score that cannot accept a safe-integer award.
    useRunner.setState({ totalScore: Number.MAX_SAFE_INTEGER });
    expect(settlement.settle(3)).toBe(false);
    expect(settlement.getReward()).toBeNull();
    expect(settlement.isDurable()).toBe(false);
    expect(settlement.retry()).toBe(false);
    expect(useRunner.getState().completedStoryMissionIds).not.toContain(ASHBLOCK_STORY_ID);
  });

  it("rejects defeated Kai and refuses settlement or retry after the owning save slot changes", () => {
    const settlement = startAttempt();
    clearAllWaves();
    useAdventure.setState(s => ({ player: { ...s.player, health: 0 } }));
    expect(settlement.settle(3)).toBe(false);
    useAdventure.setState(s => ({ player: { ...s.player, health: 1 } }));
    useRunner.getState().switchProfile(0);
    expect(settlement.settle(3)).toBe(false);
    expect(settlement.retry()).toBe(false);
    expect(settlement.isDurable()).toBe(false);
    expect(useRunner.getState().totalScore).toBe(0);
    expect(useRunner.getState().profiles[1].totalScore).toBe(0);
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { useAdventure } from "../../../../lib/stores/useAdventure";
import { getStoryMissionById, ALL_STORY_MISSIONS } from "../../../../lib/story_missions";
import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA, buildAshblockStoryEnemies, ashblockWaveCleared } from "./AshblockStoryContext";
import { ASHBLOCK_SCRIPTS, validateAshblockScript } from "./AshblockHeightsScript";
import { ASHBLOCK_MISSION1_ASSETS, verifyMission1AssetBytes } from "./AshblockMission1Assets";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Ashblock story context routed through the adventure state", () => {
  beforeEach(() => useAdventure.getState().reset());
  it("retains the existing 15 campaign missions and binds the independent story route", () => {
    expect(ALL_STORY_MISSIONS).toHaveLength(15);
    expect(getStoryMissionById("story_act1_m1")?.requiredCharacters).toEqual(["kai-jax"]);
    expect(getStoryMissionById(ASHBLOCK_STORY_ID)?.requiredCharacters).toEqual(["kai"]);
    expect(validateAshblockScript(ASHBLOCK_SCRIPTS).lines).toBe(19);
  });
  it("rejects Jax, Borax and fused or invalid hero ids without mutating state", () => {
    for (const id of ["jax", "jaxon", "borax", "boryx", "kai-jax", "kaijax", "constructor"]) {
      expect(() => useAdventure.getState().initAdventure(id, ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA)).toThrow();
      expect(useAdventure.getState().missionId).toBeNull();
    }
  });
  it("runs all three actual store wave transitions and rejects premature/captain spawns", () => {
    useAdventure.getState().initAdventure("kai", ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA);
    expect(useAdventure.getState().duoEnabled).toBe(false);
    expect(useAdventure.getState().isPaused).toBe(true);
    expect(() => useAdventure.getState().spawnEnemies(buildAshblockStoryEnemies(2))).toThrow();
    for (let i = 0; i < 3; i++) {
      const wave = buildAshblockStoryEnemies(i);
      useAdventure.getState().spawnEnemies(wave);
      expect(useAdventure.getState().waveCount).toBe(i + 1);
      expect(useAdventure.getState().enemies.filter(e => e.fighterId === "fang_enforcer")).toHaveLength(i === 2 ? 1 : 0);
      expect(ashblockWaveCleared(i, useAdventure.getState().enemies)).toBe(false);
      expect(() => useAdventure.getState().spawnEnemies(wave)).toThrow();
      for (const e of wave) useAdventure.getState().damageEnemy(e.id, e.maxHealth + 100);
      expect(ashblockWaveCleared(i, useAdventure.getState().enemies)).toBe(true);
      useAdventure.setState({ isPaused: true });
    }
    expect(() => useAdventure.getState().spawnEnemies(buildAshblockStoryEnemies(0))).toThrow();
  });
  it("leaves patrol and free roam hero pairing and ordinary spawn behavior unchanged", () => {
    useAdventure.getState().startDistrictRoam("district-1", "jax");
    expect(useAdventure.getState()).toMatchObject({ missionId: null, roamDistrictId: "district-1", duoEnabled: true, player: { fighterId: "jax" } });
    useAdventure.getState().spawnEnemies(buildAshblockStoryEnemies(2));
    expect(useAdventure.getState().enemies).toHaveLength(3);
    useAdventure.getState().initAdventure("kai-jax", null, "bronx_streets");
    expect(useAdventure.getState()).toMatchObject({ missionId: null, roamDistrictId: null, duoEnabled: true, player: { fighterId: "kai" } });
    useAdventure.getState().spawnEnemies(buildAshblockStoryEnemies(0));
    expect(useAdventure.getState().enemies).toHaveLength(2);
  });
  it("verifies all 23 real local allowlisted asset byte sequences", async () => {
    for (const path of Object.keys(ASHBLOCK_MISSION1_ASSETS)) {
      const disk = readFileSync(resolve(process.cwd(), "public", path.slice(1)));
      const bytes = disk.buffer.slice(disk.byteOffset, disk.byteOffset + disk.byteLength) as ArrayBuffer;
      expect(await verifyMission1AssetBytes(path, bytes)).toBe(bytes);
    }
  });
});

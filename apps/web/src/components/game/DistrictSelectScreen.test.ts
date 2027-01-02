import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "kai-jax-save";
const bytes = new Map<string, string>();
const storage = {
  getItem: (key: string) => bytes.get(key) ?? null,
  setItem: (key: string, value: string) => { bytes.set(key, value); },
  removeItem: (key: string) => { bytes.delete(key); },
};

async function freshSession() {
  vi.resetModules();
  const { useRunner } = await import("../../lib/stores/useRunner");
  const { useAdventure } = await import("../../lib/stores/useAdventure");
  const { useMissions } = await import("../../lib/stores/useMissions");
  const { launchDistrictPatrol } = await import("./DistrictSelectScreen");
  return { useRunner, useAdventure, useMissions, launchDistrictPatrol };
}

describe("legacy district patrol launch", () => {
  beforeEach(() => {
    bytes.clear();
    vi.stubGlobal("localStorage", storage);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refuses locked districts and non-patrol nodes without changing any game or save state", async () => {
    const { useRunner, useAdventure, launchDistrictPatrol } = await freshSession();
    useRunner.getState().setGameState("district-select");
    const before = bytes.get(KEY);
    const beforeAdventure = useAdventure.getState();
    for (const node of ["start", "mid-boss", "final-boss", "district-1", "district-2"] as const) {
      expect(launchDistrictPatrol(node)).toBe(false);
    }
    expect(useRunner.getState().gameState).toBe("district-select");
    expect(useAdventure.getState()).toBe(beforeAdventure);
    expect(bytes.get(KEY)).toBe(before);
  });

  it("starts a real unlocked patrol from a prior legacy checkpoint, keeping save profiles and story receipts intact", async () => {
    const { useRunner, useAdventure, useMissions, launchDistrictPatrol } = await freshSession();
    // Synthetic prior progress, using the real existing profile writer.
    useRunner.getState().setCampaignCompleted("start");
    useRunner.getState().setMissionCompleted("story_act1_m1");
    useRunner.getState().setCharacter("jax");
    useRunner.getState().setGameState("district-select");
    useRunner.getState().setTrainingSession(true);
    useRunner.getState().setActiveStoryMission("story_act1_m1");
    useMissions.getState().startMission("story", "story_act1_m1");
    const profileBefore = JSON.parse(bytes.get(KEY)!).state.profiles;
    expect(launchDistrictPatrol("district-1")).toBe(true);
    expect(useRunner.getState()).toMatchObject({
      gameState: "adventure",
      trainingSession: false,
      activeStoryMissionId: null,
      campaignCompletedNodes: ["start"],
      completedStoryMissionIds: ["story_act1_m1"],
    });
    expect(useAdventure.getState()).toMatchObject({
      missionId: null,
      roamDistrictId: "district-1",
      arenaId: "roam-district-1",
      encounterIndex: 0,
      districtCompleted: false,
      player: { fighterId: "jax" },
    });
    expect(useMissions.getState().active).toBeNull();
    expect(JSON.parse(bytes.get(KEY)!).state.profiles).toEqual(profileBefore);
    expect(launchDistrictPatrol("district-1")).toBe(false); // Already left selection.
  });
});

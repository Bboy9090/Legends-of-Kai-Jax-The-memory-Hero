import { beforeEach, describe, expect, it, vi } from "vitest";
import { advanceChapterOne, isChapterOneReceipt, newChapterOneRun } from "./bloodwardChapterOne";

const path = ["clear-filter", "reset-and-seal", "return-bracelet", "climb-and-vent", "follow-brask"];
const wrong = ["raise-pressure", "restart-unsealed", "sell-bracelet", "use-service-stair", "attack-on-roof"];
const memory = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value),
  removeItem: (key: string) => memory.delete(key),
});
const { useRunner } = await import("./stores/useRunner");
const state = () => useRunner.getState();
const saved = () => JSON.parse(memory.get("kai-jax-save")!).state;

beforeEach(() => {
  memory.clear();
  for (let i = 0; i < 3; i++) state().resetProfile(i);
  state().switchProfile(0);
  state().setGameState("story-hub");
});

describe("Bloodward chapter one progression", () => {
  it("requires every correct objective, in order", () => {
    let run = newChapterOneRun();
    for (const choice of path) {
      expect(isChapterOneReceipt(run.choices)).toBe(false);
      run = advanceChapterOne(run, choice);
    }
    expect(isChapterOneReceipt(run.choices)).toBe(true);
    expect(advanceChapterOne(run, path[0])).toBe(run);
  });
  it.each(wrong)("fails at objective %s without completion", (choice) => {
    const index = wrong.indexOf(choice);
    const run = path.slice(0, index).reduce(advanceChapterOne, newChapterOneRun());
    const failed = advanceChapterOne(run, choice);
    expect(failed.failure).toBeTruthy();
    expect(isChapterOneReceipt(failed.choices)).toBe(false);
    expect(advanceChapterOne(failed, path[index])).toBe(failed);
  });
  it("rejects missing, unknown, reordered and extra actions", () => {
    for (const invalid of [true, null, [], path.slice(1), [...path].reverse(), [...path, "other"], [...path.slice(0, 4), "other"]]) {
      expect(isChapterOneReceipt(invalid)).toBe(false);
    }
    const run = newChapterOneRun();
    expect(advanceChapterOne(run, "follow-brask")).toBe(run);
  });
  it("persists only the completed chapter, rehydrates and preserves legacy progress separation", async () => {
    state().setMissionCompleted("story_act1_m1");
    state().startBloodwardChapterOne();
    state().chooseBloodwardChapterOne(wrong[0]);
    expect(saved().profiles[0].bloodwardChapterOneReceipt).toBeNull();
    state().retryBloodwardChapterOne();
    for (const choice of path.slice(0, -1)) state().chooseBloodwardChapterOne(choice);
    expect(saved().profiles[0].bloodwardChapterOneReceipt).toBeNull();
    state().chooseBloodwardChapterOne(path[4]);
    expect(saved().profiles[0].bloodwardChapterOneReceipt).toEqual(path);
    expect(saved().profiles[0].completedStoryMissionIds).toEqual(["story_act1_m1"]);
    expect(saved().profiles[0].campaignCompletedNodes).toEqual([]);
    expect(saved().profiles[1].bloodwardChapterOneReceipt).toBeNull();
    state().chooseBloodwardChapterOne(path[4]);
    expect(saved().profiles[0].bloodwardChapterOneReceipt).toEqual(path);
    await useRunner.persist.rehydrate();
    expect(state().gameState).toBe("title");
    expect(state().bloodwardChapterOneRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterOneReceipt).toEqual(path);
  });
  it("does not settle a run after leaving, switching slots or resetting the active profile", () => {
    const partial = () => {
      state().setGameState("story-hub");
      state().startBloodwardChapterOne();
      path.slice(0, -1).forEach(state().chooseBloodwardChapterOne);
    };
    partial(); state().setGameState("menu"); state().chooseBloodwardChapterOne(path[4]);
    partial(); state().switchProfile(1); state().chooseBloodwardChapterOne(path[4]);
    partial(); state().resetProfile(1); state().chooseBloodwardChapterOne(path[4]);
    expect(state().profiles.map(p => p.bloodwardChapterOneReceipt)).toEqual([null, null, null]);
  });
  it("old and malformed saves cannot infer Chapter 1 completion from legacy flags", async () => {
    memory.set("kai-jax-save", JSON.stringify({ version: 1, state: { activeProfileIndex: 0, profiles: [
      { completedStoryMissionIds: ["story_act1_m1"], bloodwardChapterOneReceipt: true },
      { completedStoryMissionIds: ["story_act1_m1"] },
      { bloodwardChapterOneReceipt: path.slice(0, 4) },
    ] } }));
    await useRunner.persist.rehydrate();
    expect(state().profiles.map(p => p.bloodwardChapterOneReceipt)).toEqual([null, null, null]);
    expect(state().completedStoryMissionIds).toEqual(["story_act1_m1"]);
  });
});

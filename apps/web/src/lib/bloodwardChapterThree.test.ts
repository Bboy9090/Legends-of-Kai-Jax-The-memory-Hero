import { beforeEach, describe, expect, it, vi } from "vitest";
import { advanceHearing, newHearingRun, hearingComplete, readChapterThreeReceipt } from "./bloodwardChapterThree";
import type { BattleAction } from "./bloodwardChapterTwo";

const route = ["separate-testimony", "permit-care", "wrap-tooth", "leave-together", "low-hearth", "step-apart", "step-closer", "confirm-distance", "cross-chalk", "share-rolls", "mark-and-follow", "approach-together"];
const memory = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value), removeItem: (key: string) => memory.delete(key) });
const { useRunner } = await import("./stores/useRunner");
const state = () => useRunner.getState();
const saved = () => JSON.parse(memory.get("kai-jax-save")!).state;
const clearOne = () => {
  state().startBloodwardChapterOne();
  ["clear-filter", "reset-and-seal", "return-bracelet", "climb-and-vent", "follow-brask"].forEach(state().chooseBloodwardChapterOne);
  state().setGameState("story-hub");
};
const combat: BattleAction[] = [
  { kind: "intervene" },
  { kind: "kai-bind", target: "brask" }, { kind: "jax-counter", target: "brask" },
  { kind: "kai-bind", target: "hyena-one" }, { kind: "jax-counter", target: "hyena-one" },
  { kind: "kai-bind", target: "brask" }, { kind: "jax-counter", target: "brask" },
  { kind: "kai-bind", target: "tell" }, { kind: "jax-counter", target: "tell" },
  { kind: "kai-bind", target: "hyena-two" }, { kind: "jax-counter", target: "hyena-two" },
  { kind: "kai-bind", target: "goat" }, { kind: "jax-counter", target: "goat" },
  { kind: "kai-bind", target: "goat" },
  { kind: "give-statements" },
];
const clearTwo = () => {
  clearOne(); state().startBloodwardChapterTwo(); combat.forEach(state().actBloodwardChapterTwo);
  state().setGameState("story-hub");
};
beforeEach(() => {
  memory.clear();
  for (let i = 0; i < 3; i++) state().resetProfile(i);
  state().switchProfile(0); state().setGameState("story-hub");
});
describe("Shame for Winning encounter", () => {
  it("sets actual exclusion without confiscation; records solidarity only after departure", () => {
    let run = route.slice(0, 2).reduce(advanceHearing, newHearingRun());
    expect(run.exclusion).toBe(false);
    expect(run.together).toBe(false);
    run = advanceHearing(run, "wrap-tooth");
    expect(run.exclusion).toBe(true); expect(run.toothWrapped).toBe(true);
    run = advanceHearing(run, "leave-together");
    expect(run.together).toBe(true);
    expect(hearingComplete(run)).toBe(false);
  });
  it("observes near/apart/near/apart without granting any domain", () => {
    let run = route.slice(0, 5).reduce(advanceHearing, newHearingRun());
    expect([run.resonance, run.observations]).toEqual([true, 0]);
    run = advanceHearing(run, "step-apart"); expect([run.resonance, run.observations]).toEqual([false, 1]);
    run = advanceHearing(run, "step-closer"); expect([run.resonance, run.observations]).toEqual([true, 2]);
    run = advanceHearing(run, "confirm-distance"); expect([run.resonance, run.observations]).toEqual([false, 3]);
  });
  it("requires the route mark, four rolls split two each, a search, and final approach", () => {
    const partial = route.slice(0, -1).reduce(advanceHearing, newHearingRun());
    expect(partial).toMatchObject({ route: "low-hearth", routeMark: true, rolls: 0, kaiRolls: 2, jaxRolls: 2, searched: true });
    expect(hearingComplete(partial)).toBe(false);
    const final = advanceHearing(partial, route[route.length - 1]);
    expect(hearingComplete(final)).toBe(true);
    expect(readChapterThreeReceipt({ ruleset: 1, actions: route })).toEqual({ ruleset: 1, actions: route });
    expect(advanceHearing(final, route[0])).toBe(final);
  });
  it.each([[0,"claim-memory-proof"],[1,"force-care"],[2,"surrender-tooth"],[2,"attack-dren"],[3,"leave-alone"],[4,"ironvein"],[5,"declare-fusion"],[6,"ignore-resonance"],[7,"unlock-domain"],[8,"no-mark"],[9,"hoard-rolls"],[10,"claim-rescue"],[11,"split-up"]] as const)("fails unsafe or noncanonical objective %s: %s", (index, choice) => {
    const run = route.slice(0, index).reduce(advanceHearing, newHearingRun());
    const failed = advanceHearing(run, choice);
    expect(failed.failure).toBeTruthy();
    expect(hearingComplete(failed)).toBe(false);
    expect(advanceHearing(failed, route[index])).toBe(failed);
  });
  it("rejects forged, skipped, reordered and trailing actions", () => {
    expect(advanceHearing(newHearingRun(), "approach-together")).toEqual(newHearingRun());
    for (const v of [null, true, {ruleset: 2, actions: route}, {ruleset: 1, actions: route.slice(1)},
      {ruleset: 1, actions: [...route].reverse()}, {ruleset: 1, actions: [...route, "approach-together"]},
      {ruleset: 1, actions: ["claim-memory-proof", ...route.slice(1)]}]) expect(readChapterThreeReceipt(v)).toBeNull();
  });
});
describe("chapter three save authority", () => {
  it("requires genuine Chapter Two, not legacy progress or Chapter One alone", () => {
    state().setMissionCompleted("story_act1_m1");
    state().startBloodwardChapterThree(); expect(state().gameState).toBe("story-hub");
    clearOne(); state().startBloodwardChapterThree(); expect(state().gameState).toBe("story-hub");
    state().setGameState("bloodward-chapter-three"); state().actBloodwardChapterThree(route[0]);
    expect(state().bloodwardChapterThreeRun).toBeNull();
    expect(saved().profiles[0].bloodwardChapterThreeReceipt).toBeNull();
  });
  it("only settles full earned route, reloads receipt, and keeps replay and other profiles separate", async () => {
    clearTwo(); state().startBloodwardChapterThree();
    expect(state().bloodwardChapterThreeRun).not.toBeNull();
    state().actBloodwardChapterThree("claim-memory-proof");
    expect(saved().profiles[0].bloodwardChapterThreeReceipt).toBeNull();
    state().retryBloodwardChapterThree();
    route.slice(0,-1).forEach(state().actBloodwardChapterThree);
    expect(saved().profiles[0].bloodwardChapterThreeReceipt).toBeNull();
    state().actBloodwardChapterThree(route[route.length - 1]!);
    expect(saved().profiles[0].bloodwardChapterThreeReceipt).toEqual({ ruleset: 1, actions: route });
    expect(saved().profiles[0].completedStoryMissionIds).toEqual([]);
    expect(saved().profiles[0].campaignCompletedNodes).toEqual([]);
    expect(saved().profiles[1].bloodwardChapterThreeReceipt).toBeNull();
    await useRunner.persist.rehydrate();
    expect(state().gameState).toBe("title");
    expect(state().bloodwardChapterThreeRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterThreeReceipt?.actions).toEqual(route);
    state().setGameState("story-hub"); state().startBloodwardChapterThree(); route.forEach(state().actBloodwardChapterThree);
    expect(saved().profiles[0].bloodwardChapterThreeReceipt?.actions).toEqual(route);
  });
  it("discards partial sessions on profile switch, exit and reset", () => {
    clearTwo(); state().startBloodwardChapterThree(); route.slice(0,-1).forEach(state().actBloodwardChapterThree);
    state().switchProfile(1); state().actBloodwardChapterThree(route[route.length - 1]!);
    expect(state().profiles.map(p => p.bloodwardChapterThreeReceipt)).toEqual([null,null,null]);
    state().switchProfile(0); state().startBloodwardChapterThree(); state().setGameState("menu");
    expect(state().bloodwardChapterThreeRun).toBeNull();
    state().setGameState("story-hub"); state().startBloodwardChapterThree(); state().resetProfile(0);
    expect(state().bloodwardChapterThreeRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterTwoReceipt).toBeNull();
  });
  it("rejects malformed receipts and a complete receipt missing either prior chapter", async () => {
    clearTwo(); const profiles = saved().profiles;
    profiles[0].bloodwardChapterThreeReceipt = { ruleset: 1, actions: route.slice(0,-1) };
    profiles[1].bloodwardChapterOneReceipt = profiles[0].bloodwardChapterOneReceipt;
    profiles[1].bloodwardChapterThreeReceipt = { ruleset: 1, actions: route };
    profiles[2].bloodwardChapterTwoReceipt = profiles[0].bloodwardChapterTwoReceipt;
    profiles[2].bloodwardChapterThreeReceipt = { ruleset: 1, actions: route };
    memory.set("kai-jax-save", JSON.stringify({version: 1, state: {activeProfileIndex:0, profiles}}));
    await useRunner.persist.rehydrate();
    expect(state().profiles.map(p => p.bloodwardChapterThreeReceipt)).toEqual([null,null,null]);
  });
});

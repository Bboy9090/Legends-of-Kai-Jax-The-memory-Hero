import { beforeEach, describe, expect, it, vi } from "vitest";
import { advanceCourtyard, newCourtyardRun, nextCourtyardThreat, readChapterTwoReceipt, type BattleAction } from "./bloodwardChapterTwo";

// Known-answer route derived manually from the five enemy stats, not from a simulated victory flag.
const route: BattleAction[] = [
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
const memory = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => memory.set(key, value), removeItem: (key: string) => memory.delete(key) });
const { useRunner } = await import("./stores/useRunner");
const state = () => useRunner.getState();
const saved = () => JSON.parse(memory.get("kai-jax-save")!).state;
const clearChapterOne = () => {
  state().startBloodwardChapterOne();
  ["clear-filter", "reset-and-seal", "return-bracelet", "climb-and-vent", "follow-brask"].forEach(state().chooseBloodwardChapterOne);
  state().setGameState("story-hub");
};
beforeEach(() => {
  memory.clear();
  for (let i = 0; i < 3; i++) state().resetProfile(i);
  state().switchProfile(0); state().setGameState("story-hub");
});

describe("courtyard encounter", () => {
  it("starts with independent Jax decision, rejects combat before intervention", () => {
    const run = newCourtyardRun();
    expect(advanceCourtyard(run, route[1])).toBe(run);
    expect(advanceCourtyard(run, { kind: "leave" }).phase).toBe("defeat");
    expect(advanceCourtyard(run, route[0]).phase).toBe("battle");
    expect(run.enemies).toHaveLength(5);
  });
  it("resolves real attack, retaliation, interruption, and paired counter values", () => {
    let run = advanceCourtyard(newCourtyardRun(), route[0]);
    expect(nextCourtyardThreat(run)?.id).toBe("brask");
    expect(advanceCourtyard(run, { kind: "jax-counter", target: "brask" })).toBe(run);
    const solo = advanceCourtyard(run, { kind: "jax-strike", target: "tell" });
    expect(solo.kai).toBe(62);
    expect(solo.enemies.find(e => e.id === "tell")?.health).toBe(21);
    run = advanceCourtyard(run, route[1]);
    expect(run.kai).toBe(76);
    expect(run.mark).toBe("brask");
    run = advanceCourtyard(run, route[2]);
    expect(run.jax).toBe(78);
    expect(run.enemies.find(e => e.id === "brask")?.health).toBe(14);
    expect(run.synchronized).toBe(1);
    expect(run.mark).toBeNull();
  });
  it("wins with the actual five-opponent route and completes only after statements", () => {
    const won = route.slice(0, -1).reduce(advanceCourtyard, newCourtyardRun());
    expect(won.phase).toBe("aftermath");
    expect(won.enemies.map(e => e.health)).toEqual([0, 0, 0, 0, 0]);
    expect([won.kai, won.jax, won.synchronized]).toEqual([63, 50, 6]);
    expect(readChapterTwoReceipt({ ruleset: 1, actions: won.actions })).toBeNull();
    const complete = advanceCourtyard(won, route[route.length - 1]);
    expect(complete.phase).toBe("complete");
    expect(readChapterTwoReceipt({ ruleset: 1, actions: route })).toEqual({ ruleset: 1, actions: route });
    expect(advanceCourtyard(complete, route[route.length - 1])).toBe(complete);
  });
  it("solo attacks cannot break Brask's guard; repeated bad decisions cause genuine stamina defeat", () => {
    let run = advanceCourtyard(newCourtyardRun(), route[0]);
    for (let i = 0; i < 20 && run.phase === "battle"; i++) run = advanceCourtyard(run, { kind: "jax-strike", target: "brask" });
    expect(run.phase).toBe("defeat");
    expect(run.kai === 0 || run.jax === 0).toBe(true);
    expect(run.enemies.find(e => e.id === "brask")?.health).toBe(1);
    expect(readChapterTwoReceipt({ ruleset: 1, actions: run.actions })).toBeNull();
  });
  it("rejects bogus, early, or altered receipts and dead targets", () => {
    for (const v of [null, true, {ruleset: 2, actions: route}, {ruleset: 1, actions: [route[route.length - 1]]},
      {ruleset: 1, actions: [...route, route[route.length - 1]]}, {ruleset: 1, actions: [route[0], {kind: "kai-bind", target: "ghost"}]},
      {ruleset: 1, actions: [route[0], route[2], ...route.slice(3)]}]) expect(readChapterTwoReceipt(v)).toBeNull();
    const partiallyWon = route.slice(0, 5).reduce(advanceCourtyard, newCourtyardRun());
    expect(advanceCourtyard(partiallyWon, { kind: "kai-strike", target: "hyena-one" })).toBe(partiallyWon);
  });
});
describe("chapter two save authority", () => {
  it("rejects direct launch and legacy progress on a fresh profile", () => {
    state().setMissionCompleted("story_act1_m1"); state().startBloodwardChapterTwo();
    expect(state().gameState).toBe("story-hub");
    state().setGameState("bloodward-chapter-two"); state().actBloodwardChapterTwo(route[0]);
    expect(state().bloodwardChapterTwoRun).toBeNull();
    expect(saved().profiles[0].bloodwardChapterTwoReceipt).toBeNull();
  });
  it("earns the receipt through actual runtime actions, reloads and replays without duplication", async () => {
    clearChapterOne(); state().startBloodwardChapterTwo();
    expect(state().selectedCharacter).toBe("jax");
    state().actBloodwardChapterTwo({ kind: "leave" });
    expect(saved().profiles[0].bloodwardChapterTwoReceipt).toBeNull();
    state().retryBloodwardChapterTwo();
    route.slice(0, -1).forEach(state().actBloodwardChapterTwo);
    expect(state().bloodwardChapterTwoRun?.phase).toBe("aftermath");
    expect(saved().profiles[0].bloodwardChapterTwoReceipt).toBeNull();
    state().actBloodwardChapterTwo(route[route.length - 1]!);
    expect(saved().profiles[0].bloodwardChapterTwoReceipt).toEqual({ ruleset: 1, actions: route });
    expect(saved().profiles[0].completedStoryMissionIds).toEqual([]);
    expect(saved().profiles[0].campaignCompletedNodes).toEqual([]);
    expect(saved().profiles[1].bloodwardChapterTwoReceipt).toBeNull();
    await useRunner.persist.rehydrate();
    expect(state().gameState).toBe("title");
    expect(state().bloodwardChapterTwoRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterTwoReceipt?.actions).toEqual(route);
    state().setGameState("story-hub"); state().startBloodwardChapterTwo(); route.forEach(state().actBloodwardChapterTwo);
    expect(saved().profiles[0].bloodwardChapterTwoReceipt?.actions).toEqual(route);
  });
  it("invalidates unfinished fight after exit, profile switch, and active reset", () => {
    clearChapterOne(); state().startBloodwardChapterTwo();
    route.slice(0, -1).forEach(state().actBloodwardChapterTwo);
    state().switchProfile(1); state().actBloodwardChapterTwo(route[route.length - 1]!);
    expect(state().gameState).toBe("story-hub");
    expect(state().profiles[0].bloodwardChapterTwoReceipt).toBeNull();
    expect(state().profiles[1].bloodwardChapterTwoReceipt).toBeNull();
    state().switchProfile(0); state().startBloodwardChapterTwo();
    state().setGameState("menu"); expect(state().bloodwardChapterTwoRun).toBeNull();
    state().setGameState("story-hub"); state().startBloodwardChapterTwo(); state().resetProfile(0);
    expect(state().bloodwardChapterTwoRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterOneReceipt).toBeNull();
  });
  it("discards a forged or predecessor-less receipt at rehydration", async () => {
    clearChapterOne();
    const profiles = saved().profiles;
    profiles[0].bloodwardChapterTwoReceipt = { ruleset: 1, actions: route.slice(0, -1) };
    profiles[1].bloodwardChapterTwoReceipt = { ruleset: 1, actions: route };
    memory.set("kai-jax-save", JSON.stringify({version: 1, state: {activeProfileIndex: 0, profiles}}));
    await useRunner.persist.rehydrate();
    expect(state().profiles.map(p => p.bloodwardChapterTwoReceipt)).toEqual([null, null, null]);
  });
});

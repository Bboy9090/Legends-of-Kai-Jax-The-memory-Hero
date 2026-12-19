import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readChapterNineReceipt,
  DRILL_RULESET,
  advanceDrill,
  newDrillRun,
} from "./bloodwardChapterNine";
import type { BattleAction } from "./bloodwardChapterTwo";
const path = [
  "intercept-guard",
  "intercept-guard",
  "anchor-cart",
  "disrupt-collector",
  "bind-wrist",
  "pressure-counter",
  "guide-family",
  "ember-support",
  "intercept-hooks",
  "pressure-hold",
  "redirect-silk",
  "clear-family",
  "cover-mara",
  "observe-hinge",
  "strike-hinge",
  "protect-names",
  "compress-blast",
  "compress-blast",
  "contain",
  "recognize-signal",
  "introductions",
  "record-departure",
];
const memory = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => memory.set(k, v),
  removeItem: (k: string) => memory.delete(k),
});
const { useRunner } = await import("./stores/useRunner");
const state = () => useRunner.getState();
const saved = () => JSON.parse(memory.get("kai-jax-save")!).state;
const clearOne = () => {
  state().startBloodwardChapterOne();
  [
    "clear-filter",
    "reset-and-seal",
    "return-bracelet",
    "climb-and-vent",
    "follow-brask",
  ].forEach(state().chooseBloodwardChapterOne);
  state().setGameState("story-hub");
};
const combat: BattleAction[] = [
  { kind: "intervene" },
  { kind: "kai-bind", target: "brask" },
  { kind: "jax-counter", target: "brask" },
  { kind: "kai-bind", target: "hyena-one" },
  { kind: "jax-counter", target: "hyena-one" },
  { kind: "kai-bind", target: "brask" },
  { kind: "jax-counter", target: "brask" },
  { kind: "kai-bind", target: "tell" },
  { kind: "jax-counter", target: "tell" },
  { kind: "kai-bind", target: "hyena-two" },
  { kind: "jax-counter", target: "hyena-two" },
  { kind: "kai-bind", target: "goat" },
  { kind: "jax-counter", target: "goat" },
  { kind: "kai-bind", target: "goat" },
  { kind: "give-statements" },
];
const clearTwo = () => {
  clearOne();
  state().startBloodwardChapterTwo();
  combat.forEach(state().actBloodwardChapterTwo);
  state().setGameState("story-hub");
};
const clearThree = () => {
  clearTwo();
  state().startBloodwardChapterThree();
  [
    "separate-testimony",
    "permit-care",
    "wrap-tooth",
    "leave-together",
    "low-hearth",
    "step-apart",
    "step-closer",
    "confirm-distance",
    "cross-chalk",
    "share-rolls",
    "mark-and-follow",
    "approach-together",
  ].forEach(state().actBloodwardChapterThree);
  state().setGameState("story-hub");
};
const clearFour = () => {
  clearThree();
  state().startBloodwardChapterFour();
  [
    "drainage",
    "pressure",
    "pressure",
    "bind",
    "wrap-jar",
    "brace-beam",
    "lift-beam",
    "escort-family",
    "mark-channel",
    "decoy",
    "redirect",
    "evade",
    "anchor-stall",
    "escort-stall",
    "lift-panel",
    "pull-tamo",
    "direct-tamo",
    "brace-cart",
    "free-cart",
    "tether",
    "break-chain",
    "kai-guard",
    "jax-guard",
    "hold-lane",
    "acknowledge",
  ].forEach(state().actBloodwardChapterFour);
  state().setGameState("story-hub");
};
beforeEach(() => {
  memory.clear();
  for (let i = 0; i < 3; i++) state().resetProfile(i);
  state().switchProfile(0);
  state().setGameState("story-hub");
});
const route =
  "web jaw heel restraint sacks hook north silk/left pulse/centre pulse/right bandage seam boundary taps chalk glass fire pace".split(
    " ",
  );
function launch() {
  clearFour();
  state().startBloodwardChapterSix();
  expect(state().bloodwardChapterSixRun).toBeNull();
  state().startBloodwardChapterFive();
  path.forEach(state().actBloodwardChapterFive);
  state().setGameState("story-hub");
  state().startBloodwardChapterSix();
  expect(state().bloodwardChapterSixRun?.step).toBe(0);
}
const camp =
  "serve storm balance cup reserve train terms swap-road swap-ridge swap-stream swap-tree swap-shale wheel privacy roots brush".split(
    " ",
  );
function enter() {
  launch();
  state().setGameState("story-hub");
  state().startBloodwardChapterSeven();
  expect(state().bloodwardChapterSevenRun).toBeNull();
  state().startBloodwardChapterSix();
  route.forEach(state().actBloodwardChapterSix);
  state().setGameState("story-hub");
  state().startBloodwardChapterSeven();
  expect(state().bloodwardChapterSevenRun?.step).toBe(0);
}
const oath =
  "account witness limit review terms oath mirror hinge detour quiet thread hang thread hang thread hang space test".split(
    " ",
  );
function begin() {
  enter();
  state().setGameState("story-hub");
  state().startBloodwardChapterEight();
  expect(state().bloodwardChapterEightRun).toBeNull();
  state().startBloodwardChapterSeven();
  camp.forEach(state().actBloodwardChapterSeven);
  state().setGameState("story-hub");
  state().startBloodwardChapterEight();
  expect(state().bloodwardChapterEightRun?.step).toBe(0);
}
const drill =
  "branches ridge rear left right warm catch current window dust door drive shift food guard lure cut release rope check give plant give climb ease ease debrief".split(
    " ",
  );
function start() {
  begin();
  state().setGameState("story-hub");
  state().startBloodwardChapterNine();
  expect(state().bloodwardChapterNineRun).toBeNull();
  state().startBloodwardChapterEight();
  oath.forEach(state().actBloodwardChapterEight);
  state().setGameState("story-hub");
  state().startBloodwardChapterNine();
  expect(state().bloodwardChapterNineRun?.step).toBe(0);
}
const at = (i: number) => drill.slice(0, i).reduce(advanceDrill, newDrillRun());
describe("Sharp Early Morning", () => {
  it("requires independent control and scouting", () => {
    for (const [i, a] of [
      [2, "flame"],
      [3, "raised"],
      [9, "enter"],
      [16, "cut-risk"],
    ] as const)
      expect(advanceDrill(at(i), a).phase).toBe("defeat");
    const r = at(3);
    expect(advanceDrill(r, "rear")).toBe(r);
    expect(advanceDrill(r, "catch")).toBe(r);
  });
  it("prevents hauling, extra slack, skipping a foothold and early release", () => {
    for (const [i, a] of [
      [20, "pull"],
      [20, "plant"],
      [21, "give"],
      [21, "climb"],
      [23, "ease"],
      [24, "give"],
    ] as const)
      expect(advanceDrill(at(i), a).phase).toBe("defeat");
    expect(at(25)).toMatchObject({
      height: 2,
      slack: 0,
      pressure: 1,
      phase: "active",
    });
    expect(at(26).pressure).toBe(0);
  });
  it("rejects each omitted input and a substituted rescue action", () => {
    for (const [i] of drill.entries())
      expect(
        readChapterNineReceipt({
          ruleset: DRILL_RULESET,
          actions: drill.filter((_, j) => i !== j),
        }),
      ).toBeNull();
    expect(
      readChapterNineReceipt({
        ruleset: DRILL_RULESET,
        actions: drill.map((a) => (a === "plant" ? "pull" : a)),
      }),
    ).toBeNull();
  });
  it("requires debrief after retry, survives reload, preserves first clear and invalidates broken ancestry", async () => {
    start();
    const act = state().actBloodwardChapterNine;
    drill.slice(0, 20).forEach(act);
    act("pull");
    expect(state().bloodwardChapterNineRun?.phase).toBe("defeat");
    drill.forEach(act);
    expect(saved().profiles[0].bloodwardChapterNineReceipt).toBeNull();
    state().retryBloodwardChapterNine();
    drill.slice(0, -1).forEach(act);
    expect(saved().profiles[0].bloodwardChapterNineReceipt).toBeNull();
    act("debrief");
    await useRunner.persist.rehydrate();
    const receipt = state().profiles[0].bloodwardChapterNineReceipt;
    expect(receipt?.actions).toEqual(drill);
    expect(state().profiles[1].bloodwardChapterNineReceipt).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterNine();
    const replay = [...drill];
    replay.splice(8, 2, "dust", "window");
    replay.splice(2, 4, "warm", "right", "left", "rear");
    replay.forEach(act);
    expect(state().bloodwardChapterNineRun?.phase).toBe("complete");
    expect(state().profiles[0].bloodwardChapterNineReceipt).toEqual(receipt);
    const data = JSON.parse(memory.get("kai-jax-save")!);
    data.state.profiles[0].bloodwardChapterEightReceipt.actions.pop();
    memory.set("kai-jax-save", JSON.stringify(data));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterNineReceipt).toBeNull();
  });
  it("discards partial runs on profile switch", () => {
    start();
    state().switchProfile(1);
    expect(state().bloodwardChapterNineRun?.step).toBeUndefined();
  });
});

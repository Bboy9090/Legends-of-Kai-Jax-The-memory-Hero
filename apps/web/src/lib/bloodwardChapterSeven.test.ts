import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readChapterSevenReceipt,
  CAMP_RULESET,
  advanceCamp,
  newCampRun,
  campScene,
} from "./bloodwardChapterSeven";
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
describe("Routekeepers", () => {
  it("requires a restored perimeter and both routes after retry and preserves the first receipt", async () => {
    enter();
    const act = state().actBloodwardChapterSeven;
    act("brush");
    expect(state().bloodwardChapterSevenRun?.step).toBe(0);
    act("serve-risk");
    expect(state().bloodwardChapterSevenRun?.phase).toBe("defeat");
    camp.forEach(act);
    expect(saved().profiles[0].bloodwardChapterSevenReceipt).toBeNull();
    state().retryBloodwardChapterSeven();
    camp.slice(0, -1).forEach(act);
    expect(saved().profiles[0].bloodwardChapterSevenReceipt).toBeNull();
    act("brush");
    await useRunner.persist.rehydrate();
    const receipt = state().profiles[0].bloodwardChapterSevenReceipt;
    expect(receipt?.actions).toEqual(camp);
    expect(state().profiles[1].bloodwardChapterSevenReceipt).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterSeven();
    const alternate = [...camp];
    alternate.splice(7, 0, "swap-ridge", "swap-tree");
    alternate.forEach(act);
    expect(state().bloodwardChapterSevenRun?.phase).toBe("complete");
    expect(state().profiles[0].bloodwardChapterSevenReceipt).toEqual(receipt);
    const data = JSON.parse(memory.get("kai-jax-save")!);
    data.state.profiles[0].bloodwardChapterSixReceipt.actions.pop();
    memory.set("kai-jax-save", JSON.stringify(data));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterSevenReceipt).toBeNull();
  });
  it("fails on exhausted swaps and refuses a memorial shortcut", () => {
    let r = camp.slice(0, 7).reduce(advanceCamp, newCampRun());
    expect(advanceCamp(r, "wheel")).toBe(r);
    for (let i = 0; i < 9; i++)
      r = advanceCamp(r, i % 2 ? "swap-tree" : "swap-ridge");
    expect(r.phase).toBe("defeat");
    expect(
      readChapterSevenReceipt({ ruleset: CAMP_RULESET, actions: r.actions }),
    ).toBeNull();
  });
  it("offers only real swaps and rejects omitted steps, extra actions and wrong versions", () => {
    let r = newCampRun();
    for (const [i, a] of camp.entries()) {
      expect(campScene(r).choices.map((c) => c.id)).toContain(a);
      r = advanceCamp(r, a);
      expect(
        readChapterSevenReceipt({
          ruleset: CAMP_RULESET,
          actions: camp.filter((_, j) => i !== j),
        }),
      ).toBeNull();
    }
    expect(r.board).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(
      readChapterSevenReceipt({
        ruleset: CAMP_RULESET,
        actions: [...camp, "brush"],
      }),
    ).toBeNull();
    expect(
      readChapterSevenReceipt({ ruleset: "other", actions: camp }),
    ).toBeNull();
  });
  it("discards a live camp on profile switch", () => {
    enter();
    state().switchProfile(1);
    expect(state().bloodwardChapterSevenRun).toBeNull();
  });
});

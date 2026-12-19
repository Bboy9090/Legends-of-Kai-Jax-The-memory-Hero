import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readChapterEightReceipt,
  OATH_RULESET,
  advanceOath,
  newOathRun,
} from "./bloodwardChapterEight";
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
describe("The Brother He Does Not Name", () => {
  it("requires both observations before the bypass", () => {
    const r = oath.slice(0, 7).reduce(advanceOath, newOathRun());
    for (const a of ["mirror", "detour", "test"])
      expect(advanceOath(r, a)).toBe(r);
    for (const a of ["cross", "shout"])
      expect(advanceOath(r, a).phase).toBe("defeat");
  });
  it("rejects missing rings, touching rings and a gap too wide to close", () => {
    for (const n of [10, 15, 16, 18]) {
      const r = [
        ...oath.slice(0, Math.min(n, 17)),
        ...(n === 18 ? ["space"] : []),
        "test",
      ].reduce(advanceOath, newOathRun());
      expect(r.phase).toBe("defeat");
    }
  });
  it("rejects omissions and invalid histories", () => {
    for (const [i] of oath.entries())
      expect(
        readChapterEightReceipt({
          ruleset: OATH_RULESET,
          actions: oath.filter((_, j) => i !== j),
        }),
      ).toBeNull();
    for (const bad of ["mirror", "cross", "detour"])
      expect(
        readChapterEightReceipt({
          ruleset: OATH_RULESET,
          actions: oath.map((a) => (a === "hinge" ? bad : a)),
        }),
      ).toBeNull();
  });
  it("persists after retry, spacing correction and reload, rejects invalid predecessor", async () => {
    begin();
    const act = state().actBloodwardChapterEight;
    oath.slice(0, 6).forEach(act);
    act("shout");
    expect(state().bloodwardChapterEightRun?.phase).toBe("defeat");
    expect(saved().profiles[0].bloodwardChapterEightReceipt).toBeNull();
    state().retryBloodwardChapterEight();
    oath.slice(0, -1).forEach(act);
    for (let i = 0; i < 3; i++) act("space");
    expect(saved().profiles[0].bloodwardChapterEightReceipt).toBeNull();
    act("test");
    await useRunner.persist.rehydrate();
    const receipt = state().profiles[0].bloodwardChapterEightReceipt;
    expect(receipt?.actions).toEqual(oath);
    expect(state().profiles[1].bloodwardChapterEightReceipt).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterEight();
    const replay = [...oath];
    replay.splice(6, 2, "hinge", "mirror");
    replay.forEach(act);
    expect(state().bloodwardChapterEightRun?.phase).toBe("complete");
    expect(state().profiles[0].bloodwardChapterEightReceipt).toEqual(receipt);
    const data = JSON.parse(memory.get("kai-jax-save")!);
    data.state.profiles[0].bloodwardChapterSevenReceipt.actions.pop();
    memory.set("kai-jax-save", JSON.stringify(data));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterEightReceipt).toBeNull();
  });
  it("drops partial runs on profile change", () => {
    begin();
    state().switchProfile(1);
    expect(state().bloodwardChapterEightRun).toBeNull();
  });
});

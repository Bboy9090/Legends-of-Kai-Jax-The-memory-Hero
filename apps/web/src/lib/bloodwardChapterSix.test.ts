import { beforeEach, describe, expect, it, vi } from "vitest";
import { readChapterSixReceipt, WARNING_RULESET } from "./bloodwardChapterSix";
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
describe("The Last Warning", () => {
  it("requires a full escape after a failed defense, survives reload and rejects broken ancestry", async () => {
    launch();
    const act = state().actBloodwardChapterSix;
    act("pace");
    expect(state().bloodwardChapterSixRun?.step).toBe(0);
    route.slice(0, 8).forEach(act);
    act("silk/right");
    expect(state().bloodwardChapterSixRun?.phase).toBe("defeat");
    route.forEach(act);
    expect(saved().profiles[0].bloodwardChapterSixReceipt).toBeNull();
    state().retryBloodwardChapterSix();
    route.slice(0, -1).forEach(act);
    expect(saved().profiles[0].bloodwardChapterSixReceipt).toBeNull();
    act("pace");
    await useRunner.persist.rehydrate();
    const receipt = state().profiles[0].bloodwardChapterSixReceipt;
    expect(receipt?.actions).toEqual(route);
    expect(state().profiles[1].bloodwardChapterSixReceipt).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterSix();
    const alternate = [...route];
    alternate.splice(7, 3, "pulse/right", "pulse/left", "silk/centre");
    alternate.forEach(act);
    expect(state().bloodwardChapterSixRun?.phase).toBe("complete");
    expect(state().profiles[0].bloodwardChapterSixReceipt).toEqual(receipt);
    const data = JSON.parse(memory.get("kai-jax-save")!);
    data.state.profiles[0].bloodwardChapterFiveReceipt.actions.pop();
    memory.set("kai-jax-save", JSON.stringify(data));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterSixReceipt).toBeNull();
  });
  it("rejects every omitted step, crossed memory boundary and repeated lane", () => {
    for (let i = 0; i < route.length; i++)
      expect(
        readChapterSixReceipt({
          ruleset: WARNING_RULESET,
          actions: route.filter((_, j) => j !== i),
        }),
      ).toBeNull();
    for (const bad of ["boundary-risk", "pulse/right"])
      expect(
        readChapterSixReceipt({
          ruleset: WARNING_RULESET,
          actions: route.map((a) =>
            a === (bad === "pulse/right" ? "pulse/centre" : "boundary")
              ? bad
              : a,
          ),
        }),
      ).toBeNull();
  });
  it("drops the run on profile switch", () => {
    launch();
    state().switchProfile(1);
    expect(state().bloodwardChapterSixRun).toBeNull();
  });
});

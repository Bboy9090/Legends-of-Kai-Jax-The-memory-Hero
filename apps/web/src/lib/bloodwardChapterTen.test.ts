import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readChapterTenReceipt,
  LOFT_RULESET,
  advanceLoft,
  newLoftRun,
} from "./bloodwardChapterTen";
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
const loft =
  "seal kai jax token cup collars shoes roof aid boards rooms voice consent stop stay invite bolt handle unlock tools maps open closer".split(
    " ",
  );
function visit() {
  start();
  state().setGameState("story-hub");
  state().startBloodwardChapterTen();
  expect(state().bloodwardChapterTenRun).toBeNull();
  state().startBloodwardChapterNine();
  drill.forEach(state().actBloodwardChapterNine);
  state().setGameState("story-hub");
  state().startBloodwardChapterTen();
  expect(state().bloodwardChapterTenRun?.step).toBe(0);
}
const through = (i: number) =>
  loft.slice(0, i).reduce(advanceLoft, newLoftRun());
describe("Bloodward Loft", () => {
  it("requires independent names and a jointly written agreement", () => {
    expect(advanceLoft(through(1), "proxy").phase).toBe("defeat");
    for (const [i, a] of [
      [2, "token"],
      [13, "stay"],
      [20, "open"],
    ] as const) {
      const r = through(i);
      expect(advanceLoft(r, a)).toBe(r);
    }
  });
  it("distinguishes opening an unlocked door from testing the bolt", () => {
    const r = through(16);
    const peek = advanceLoft(r, "handle");
    expect(peek.actions).toEqual(r.actions);
    expect(peek.bolt).toBe("free");
    expect(advanceLoft(through(17), "unlock").bolt).toBe("locked");
    expect(through(18).bolt).toBe("tested");
    expect(through(19).bolt).toBe("released");
  });
  it("can leave freely without credit", () => {
    visit();
    const act = state().actBloodwardChapterTen;
    loft.slice(0, 14).forEach(act);
    act("leave");
    expect(state().bloodwardChapterTenRun?.phase).toBe("left");
    loft.forEach(act);
    expect(saved().profiles[0].bloodwardChapterTenReceipt).toBeNull();
    expect(saved().profiles[0].bloodwardChapterNineReceipt.actions).toEqual(
      drill,
    );
  });
  it("rejects omitted, reordered bolt and substituted actions", () => {
    const read = (actions: string[]) =>
      readChapterTenReceipt({ ruleset: LOFT_RULESET, actions });
    for (const [i] of loft.entries())
      expect(read(loft.filter((_, j) => i !== j))).toBeNull();
    const wrong = [...loft];
    wrong.splice(16, 3, "handle", "bolt", "unlock");
    expect(read(wrong)).toBeNull();
    expect(read(loft.map((a) => (a === "closer" ? "leave" : a)))).toBeNull();
  });
  it("preserves the first clearance through replay, exit and reload and rejects damaged ancestry", async () => {
    visit();
    const act = state().actBloodwardChapterTen;
    act("drawer");
    expect(state().bloodwardChapterTenRun?.phase).toBe("defeat");
    state().retryBloodwardChapterTen();
    loft.slice(0, -1).forEach(act);
    expect(saved().profiles[0].bloodwardChapterTenReceipt).toBeNull();
    act("closer");
    await useRunner.persist.rehydrate();
    const receipt = state().profiles[0].bloodwardChapterTenReceipt;
    expect(receipt?.actions).toEqual(loft);
    expect(state().profiles[1].bloodwardChapterTenReceipt).toBeNull();
    for (const finish of ["leave", "closer"]) {
      state().setGameState("story-hub");
      state().startBloodwardChapterTen();
      const replay = [...loft];
      replay.splice(1, 2, "jax", "kai");
      replay.splice(10, 4, "stop", "rooms", "consent", "voice");
      replay[22] = finish;
      replay.forEach(act);
      expect(state().bloodwardChapterTenRun?.phase).toBe(
        finish === "leave" ? "left" : "complete",
      );
      expect(state().profiles[0].bloodwardChapterTenReceipt).toEqual(receipt);
    }
    const data = JSON.parse(memory.get("kai-jax-save")!);
    data.state.profiles[0].bloodwardChapterNineReceipt.actions.pop();
    memory.set("kai-jax-save", JSON.stringify(data));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterTenReceipt).toBeNull();
  });
  it("drops partial progress on profile switch", () => {
    visit();
    state().switchProfile(1);
    expect(state().bloodwardChapterTenRun).toBeNull();
  });
});

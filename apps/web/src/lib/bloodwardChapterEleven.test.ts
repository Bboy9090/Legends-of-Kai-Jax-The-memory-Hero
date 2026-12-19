import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readChapterElevenReceipt,
  HOUSEHOLD_RULESET,
  advanceHousehold,
  householdComplete,
  newHouseholdRun,
} from "./bloodwardChapterEleven";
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

// Independent expected route from Chapter Eleven's manuscript-derived objectives;
// never derive the success oracle by inspecting whatever the reducer allows.
const household =
  "door cup roof free-return breakfast offer-spoon first-bite second-bite other-side wait jax-eat kai-eat venn fish-bowl green-bowl flower-bowl wash clean-cloth ask-token respect-drawer window route-board green amber red black reinforcement recognize-effort credits train glass respect-memory bell lockboxes kai-private jax-private place-train place-glass knock separate-meal sleep-free reject-gray kai-cup jax-cup boryn-cup acknowledge-own".split(" ");

const at = (action: string) =>
  household.slice(0, household.indexOf(action)).reduce(advanceHousehold, newHouseholdRun());
const complete = () => household.reduce(advanceHousehold, newHouseholdRun());
const receipt = (actions: string[] = household) => ({ ruleset: HOUSEHOLD_RULESET, actions });

function visitHousehold() {
  visit();
  // Chapter Ten is still active and not settled. Leaving it does not confer progress.
  state().setGameState("story-hub");
  state().startBloodwardChapterEleven();
  expect(state().bloodwardChapterElevenRun).toBeNull();
  state().startBloodwardChapterTen();
  loft.forEach(state().actBloodwardChapterTen);
  expect(state().profiles[0].bloodwardChapterTenReceipt?.actions).toEqual(loft);
  state().setGameState("story-hub");
  state().startBloodwardChapterEleven();
  expect(state().bloodwardChapterElevenRun).not.toBeNull();
}

function finishHousehold() {
  household.forEach(state().actBloodwardChapterEleven);
  expect(state().bloodwardChapterElevenRun?.phase).toBe("complete");
}

describe("Bloodward · One Bowl, Three Spoons", () => {
  it("settles the independent market ledger using manuscript known-answer prices", () => {
    const afterGrant = at("train");
    expect(afterGrant.credits.kai).toBe(8);
    expect(afterGrant.credits.jax).toBe(8);
    const afterTrain = advanceHousehold(afterGrant, "train");
    expect(afterTrain.credits.jax).toBe(4);
    expect(afterTrain.credits.kai).toBe(8);
    expect(advanceHousehold(afterTrain, "train")).toBe(afterTrain);
    const afterGlass = advanceHousehold(afterTrain, "glass");
    expect(afterGlass.credits.kai).toBe(6);
    expect(afterGlass.credits.jax).toBe(4);
    expect(advanceHousehold(afterGlass, "glass")).toBe(afterGlass);
    const afterBell = advanceHousehold(at("bell"), "bell");
    expect(afterBell.credits).toMatchObject({ kai: 6, jax: 4, luroBellSpent: 1 });
    expect(advanceHousehold(afterBell, "bell")).toBe(afterBell);
    const result = complete();
    expect(householdComplete(result)).toBe(true);
    expect(result.credits).toMatchObject({ kai: 6, jax: 4, luroBellSpent: 1 });
  });

  it("requires distinct consent, bowls, and private personal belongings rather than a shared identity", () => {
    const result = complete();
    expect(result.morning).toEqual({ exitChecked: true, cupRetained: true, jaxLocated: true, canLeave: true, returned: true });
    expect(at("jax-eat").breakfast).toMatchObject({ borynJoined: true, observed: true, jaxAte: false, kaiAte: false });
    expect(at("kai-eat").breakfast).toMatchObject({ jaxAte: true, kaiAte: false });
    expect(result.breakfast).toMatchObject({ borynJoined: true, jaxAte: true, kaiAte: true });
    expect(result.supplies).toEqual({ bowls: 3, cups: 3, blankets: 2, kettle: 1 });
    expect(result.bowls).toEqual({ kai: "green-rim", jax: "fish-painted", boryn: "yellow-flowers" });
    expect(result.drawer).toEqual({ asked: true, unopened: true, furtherQuestionsAllowed: true });
    expect(result.purchases).toEqual({ skyTrain: "jax", violetGlass: "kai", bell: "household" });
    expect(result.lockboxes).toEqual({
      kai: { controller: "kai", contents: ["broken-tooth", "two-transit-credits", "wooden-training-bead"] },
      jax: { controller: "jax", contents: ["route-map", "pepper-roll", "three-bent-bolts", "unidentified-private-object"] },
    });
    expect(result.cups).toEqual({ kai: "blue-repaired-handle", jax: "dented-steel", boryn: "red-chipped-rim" });
    expect(result).toMatchObject({ cleanCloth: true, trainRepairedAndShelved: true, glassAndMapPlaced: true, borynKnocked: true, separateMeals: true, sleptByChoice: true, ownershipAcknowledged: true });
    // A fabricated terminal phase is insufficient if specific settlement invariants are violated.
    expect(householdComplete({ ...result, breakfast: { ...result.breakfast, kaiAte: false } })).toBe(false);
    expect(householdComplete({ ...result, bowls: { ...result.bowls, kai: result.bowls.jax } })).toBe(false);
    expect(householdComplete({ ...result, lockboxes: { ...result.lockboxes, jax: null } })).toBe(false);
    expect(householdComplete({ ...result, credits: { ...result.credits, luroBellSpent: 0 } })).toBe(false);
    expect(householdComplete({ ...result, cups: { ...result.cups, boryn: null } })).toBe(false);
  });

  it("assigns every source-grounded route mark and allows correction without recording an invalid mark", () => {
    expect(at("green").routeBoard).toEqual({});
    for (const [color, meaning] of [
      ["green", "ordinary-travel"],
      ["amber", "uncertain-danger"],
      ["red", "active-pursuit"],
      ["black", "covenant-surveillance"],
    ] as const) {
      const run = at(color);
      const incorrect = advanceHousehold(run, "wrong-" + color);
      expect(incorrect.actions).toEqual(run.actions);
      expect(incorrect.step).toBe(run.step);
      expect(incorrect.routeBoard).toEqual(run.routeBoard);
      expect(incorrect.message).toMatch(/does not describe the agreed risk/i);
      expect(advanceHousehold(incorrect, color).routeBoard[color]).toBe(meaning);
    }
    const final = complete();
    expect(final.routeBoard).toEqual({ green: "ordinary-travel", amber: "uncertain-danger", red: "active-pursuit", black: "covenant-surveillance" });
    expect(householdComplete({ ...final, routeBoard: { ...final.routeBoard, black: undefined } })).toBe(false);
  });

  it("does not award clearance until the final ownership acknowledgement", () => {
    const coda = at("acknowledge-own");
    expect(coda.phase).toBe("active");
    expect(householdComplete(coda)).toBe(false);
    expect(readChapterElevenReceipt(receipt(household.slice(0, -1)))).toBeNull();
    const finished = advanceHousehold(coda, "acknowledge-own");
    expect(finished.phase).toBe("complete");
    expect(readChapterElevenReceipt(receipt())).toEqual(receipt());
  });

  it("permits departure at every active stage without settlement and rejects coerced participation or intrusion", () => {
    for (let i = 0; i < household.length; i++) {
      const run = household.slice(0, i).reduce(advanceHousehold, newHouseholdRun());
      const left = advanceHousehold(run, "leave");
      expect(left.phase, household[i]).toBe("left");
      expect(householdComplete(left)).toBe(false);
      expect(advanceHousehold(left, household[i])).toBe(left);
    }
    for (const [before, invalid] of [
      ["breakfast", "force-breakfast"],
      ["ask-token", "open-drawer"],
      ["credits", "confiscate"],
      ["kai-private", "inspect-private"],
      ["jax-private", "inspect-private"],
    ]) {
      const defeated = advanceHousehold(at(before), invalid);
      expect(defeated.phase, invalid).toBe("defeat");
      expect(householdComplete(defeated)).toBe(false);
      expect(advanceHousehold(defeated, before)).toBe(defeated);
    }
  });

  it("rejects malformed, partial, substituted, duplicate, reordered and trailing histories", () => {
    for (const invalid of [
      null, {},
      { ruleset: "wrong", actions: household },
      { ruleset: HOUSEHOLD_RULESET, actions: "complete" },
      { ruleset: HOUSEHOLD_RULESET, actions: [null] },
      { ruleset: HOUSEHOLD_RULESET, actions: [42] },
      { ruleset: HOUSEHOLD_RULESET, complete: true },
      receipt([...household, "door"]),
      receipt(["leave", ...household]),
    ]) expect(readChapterElevenReceipt(invalid)).toBeNull();
    for (let i = 0; i < household.length; i++) {
      expect(readChapterElevenReceipt(receipt(household.filter((_, j) => i !== j))), "omit " + household[i]).toBeNull();
      expect(readChapterElevenReceipt(receipt(household.map((a, j) => i === j ? "unknown" : a))), "replace " + household[i]).toBeNull();
      expect(readChapterElevenReceipt(receipt([...household.slice(0, i), household[i], ...household.slice(i)])), "duplicate " + household[i]).toBeNull();
    }
    // Ordered independent choices that cannot be interchanged: consent and purchase.
    const wrong = [...household];
    const grantIndex = wrong.indexOf("credits");
    const trainIndex = wrong.indexOf("train");
    [wrong[grantIndex], wrong[trainIndex]] = ["train", "credits"];
    expect(readChapterElevenReceipt(receipt(wrong))).toBeNull();
  });

  it("disallows entry without the actual predecessor chain, even after legacy completion", () => {
    state().startBloodwardChapterEleven();
    expect(state().bloodwardChapterElevenRun).toBeNull();
    state().setMissionCompleted("ashblock_story_m1");
    state().setCampaignCompleted("final-boss");
    state().startBloodwardChapterEleven();
    expect(state().bloodwardChapterElevenRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
  });

  it("runs, fails, retries and voluntarily leaves without granting a receipt", () => {
    visitHousehold();
    const act = state().actBloodwardChapterEleven;
    household.slice(0, household.indexOf("breakfast")).forEach(act);
    act("force-breakfast");
    expect(state().bloodwardChapterElevenRun?.phase).toBe("defeat");
    household.forEach(act);
    expect(saved().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
    state().retryBloodwardChapterEleven();
    household.slice(0, household.indexOf("train")).forEach(act);
    act("leave");
    expect(state().bloodwardChapterElevenRun?.phase).toBe("left");
    household.forEach(act);
    expect(saved().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
    expect(saved().profiles[0].bloodwardChapterTenReceipt.actions).toEqual(loft);
  });

  it("settles once for the active profile, preserves prior receipts, and awards no global progress", async () => {
    visitHousehold();
    const previous = JSON.parse(JSON.stringify(state().profiles[0]));
    household.slice(0, -1).forEach(state().actBloodwardChapterEleven);
    expect(saved().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
    state().actBloodwardChapterEleven("acknowledge-own");
    expect(saved().profiles[0]).toEqual({ ...previous, bloodwardChapterElevenReceipt: receipt() });
    expect(saved().profiles[1].bloodwardChapterElevenReceipt).toBeNull();
    // Real reducer/store actions completed all chapters; no injected successful fixture.
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toEqual(receipt());
    expect(state().bloodwardChapterElevenRun).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterEleven();
    state().actBloodwardChapterEleven("leave");
    expect(saved().profiles[0].bloodwardChapterElevenReceipt).toEqual(receipt());
    state().setGameState("story-hub");
    state().startBloodwardChapterEleven();
    finishHousehold();
    expect(saved().profiles[0]).toEqual({ ...previous, bloodwardChapterElevenReceipt: receipt() });
    state().switchProfile(1);
    state().setGameState("story-hub");
    state().startBloodwardChapterEleven();
    expect(state().bloodwardChapterElevenRun).toBeNull();
    expect(state().profiles[1].bloodwardChapterElevenReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toEqual(receipt());
  });

  it("rejects each damaged predecessor upon hydration (isolated negative storage fixtures)", async () => {
    visitHousehold();
    finishHousehold();
    const good = memory.get("kai-jax-save")!;
    for (const name of ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"]) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0]["bloodwardChapter" + name + "Receipt"] = null;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterElevenReceipt, name).toBeNull();
      state().setGameState("story-hub");
      state().startBloodwardChapterEleven();
      expect(state().bloodwardChapterElevenRun, name).toBeNull();
    }
    const forged = JSON.parse(good);
    forged.state.profiles[0].bloodwardChapterElevenReceipt = { ruleset: HOUSEHOLD_RULESET, actions: ["acknowledge-own"], complete: true };
    memory.set("kai-jax-save", JSON.stringify(forged));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
    const old = JSON.parse(good);
    delete old.state.profiles[0].bloodwardChapterElevenReceipt;
    memory.set("kai-jax-save", JSON.stringify(old));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterTenReceipt?.actions).toEqual(loft);
  });

  it("revalidates ancestry before each action and retry, including the final settlement (negative runtime fixtures)", () => {
    visitHousehold();
    household.slice(0, -1).forEach(state().actBloodwardChapterEleven);
    const before = state().bloodwardChapterElevenRun;
    const valid = state().profiles;
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterTwoReceipt: null }, valid[1], valid[2]] });
    state().actBloodwardChapterEleven("acknowledge-own");
    expect(state().bloodwardChapterElevenRun).toBe(before);
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
    useRunner.setState({ profiles: valid });
    state().setGameState("story-hub");
    state().startBloodwardChapterEleven();
    household.slice(0, household.indexOf("breakfast")).forEach(state().actBloodwardChapterEleven);
    state().actBloodwardChapterEleven("force-breakfast");
    expect(state().bloodwardChapterElevenRun?.phase).toBe("defeat");
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterTenReceipt: null }, valid[1], valid[2]] });
    state().retryBloodwardChapterEleven();
    expect(state().bloodwardChapterElevenRun?.phase).toBe("defeat");
  });

  it("clears partial chapter runtime on navigation, profile switch, reset, and hydration", async () => {
    visitHousehold();
    state().actBloodwardChapterEleven("door");
    state().setGameState("story-hub");
    expect(state().bloodwardChapterElevenRun).toBeNull();
    state().startBloodwardChapterEleven();
    state().actBloodwardChapterEleven("door");
    state().switchProfile(1);
    expect(state().bloodwardChapterElevenRun).toBeNull();
    state().switchProfile(0);
    state().setGameState("story-hub");
    state().startBloodwardChapterEleven();
    state().actBloodwardChapterEleven("door");
    await useRunner.persist.rehydrate();
    expect(state().bloodwardChapterElevenRun).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterEleven();
    state().actBloodwardChapterEleven("door");
    state().resetProfile(0);
    expect(state().bloodwardChapterElevenRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterTenReceipt).toBeNull();
  });
});

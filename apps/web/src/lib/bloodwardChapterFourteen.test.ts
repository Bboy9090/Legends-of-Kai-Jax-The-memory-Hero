import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  advanceTraining,
  newTrainingRun,
  trainingComplete,
  trainingReceipt,
  readChapterFourteenReceipt,
  TRAINING_RULESET,
  type ChapterFourteenReceipt,
} from "./bloodwardChapterFourteen";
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
const { useRunner, hasBloodwardThroughEleven, hasBloodwardThroughTwelve, hasBloodwardThroughThirteen } = await import("./stores/useRunner");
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

// Exercise the shipped predecessor reducers and store entrypoints, never grant
// progress by assigning a successful fixture. The independent expected paths
// above are inherited from the previously qualified Chapter Eleven journey.
function reachChapterEleven() {
  visit();
  loft.forEach(state().actBloodwardChapterTen);
  expect(state().profiles[0].bloodwardChapterTenReceipt?.actions).toEqual(loft);
  state().setGameState("story-hub");
  state().startBloodwardChapterEleven();
  expect(state().bloodwardChapterElevenRun?.step).toBe(0);
}

function enterShelter() {
  reachChapterEleven();
  state().setGameState("story-hub");
  expect(hasBloodwardThroughEleven(state().profiles[0])).toBe(false);
  state().startBloodwardChapterTwelve();
  expect(state().bloodwardChapterTwelveRun).toBeNull();
  state().startBloodwardChapterEleven();
  household.forEach(state().actBloodwardChapterEleven);
  expect(state().profiles[0].bloodwardChapterElevenReceipt?.actions).toEqual(household);
  state().setGameState("story-hub");
  expect(hasBloodwardThroughEleven(state().profiles[0])).toBe(true);
  state().startBloodwardChapterTwelve();
  expect(state().bloodwardChapterTwelveRun?.step).toBe(0);
}

// Independent manuscript-derived expected order, not generated from scene IDs.
// PDF pages 134–144: the morning law, negotiated route policy, consent to
// visitors and care, the revised emergency envelope, training, personal laws.
const shelter =
  "release-ankle apologize sleep-law nightmares law-wall shared-laws known-blade remove-blades refuse-purpose appeal amber red black knock-wait route-map route-corrections danger-marks admit-tamo ask-tamo explain-care care-law ask-brother question-law apply-to-boryn start-drill household-stay choose-floor mattress-choice bread leave-free roof-note ask-company explain-knock admit-hare cub-consent unlicensed care-cub repair-valve test-valve-1 test-valve-2 test-valve-3 potato-barter share-laws boryn-route boryn-amber request-not-command open-envelope remove-control no-separation sign-envelope return-dinner explain-seams separate-attempt kai-anchor jax-read cooperate first-cup record-results unanimity".split(" ");

// The oracle is independent of scene metadata. These are the ordered interactions
// expected from the manuscript (PDF pp. 145–154), not inferred from the reducer.
const school =
  "read-records permission-record front-arch intake-amber kai-provisional jax-reader nemi-intervenes respect-student-only question-assignment appeal-unreliable kai-reading jax-assessment meal-segregation nemi-list memory-contact acknowledge-reading refuse-1 refuse-2 refuse-3 refuse-4 refuse-5 refuse-6 reject-resolution scanner-current stop-celebration boryn-enters show-list surveillance-black remove-relay teach-public lock-mechanism release-spark residents empty-van fourth-bell lunch-table orri-question tray-codes confirm-rations reject-compliance kai-dl jax-dl keep-trays hollen-volunteers senn-volunteers orri-volunteers collect-trays names-not-labels reports memory-law name-game kai-refuses seli-entry kai-edit objects-assignment jax-refuses kai-cup end-assignment".split(" ");
function enterSchool() {
  enterShelter();
  state().setGameState("story-hub");
  expect(hasBloodwardThroughTwelve(state().profiles[0])).toBe(false);
  state().startBloodwardChapterThirteen();
  expect(state().bloodwardChapterThirteenRun).toBeNull();
  state().startBloodwardChapterTwelve();
  shelter.forEach(state().actBloodwardChapterTwelve);
  expect(state().profiles[0].bloodwardChapterTwelveReceipt?.actions).toEqual(shelter);
  state().setGameState("story-hub");
  expect(hasBloodwardThroughTwelve(state().profiles[0])).toBe(true);
  state().startBloodwardChapterThirteen();
  expect(state().bloodwardChapterThirteenRun?.step).toBe(0);
}


// These predecessor routes traverse the actual shipped store and reducers;
// a synthetic receipt is never used as the successful prerequisite.
function finishSchool() {
  enterSchool();
  school.forEach(state().actBloodwardChapterThirteen);
  expect(state().bloodwardChapterThirteenRun?.phase).toBe("complete");
  expect(saved().profiles[0].bloodwardChapterThirteenReceipt.actions).toEqual(school);
  state().setGameState("story-hub");
}
const chapterNames = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen"] as const;
function enterTraining() {
  finishSchool();
  expect(hasBloodwardThroughThirteen(state().profiles[0])).toBe(true);
  state().startBloodwardChapterFourteen();
  expect(state().bloodwardChapterFourteenRun?.step).toBe(0);
}

describe("Bloodward · Eight Limbs, No Mercy · profile qualification", () => {
  it("requires genuine Chapter Thirteen completion, not legacy progress, partial training or an independent receipt", async () => {
    state().setMissionCompleted("ashblock_story_m1");
    state().setCampaignCompleted("final-boss");
    state().startBloodwardChapterFourteen();
    expect(state().bloodwardChapterFourteenRun).toBeNull();
    const isolated = JSON.parse(memory.get("kai-jax-save")!);
    isolated.state.profiles[0].bloodwardChapterFourteenReceipt = receipt();
    memory.set("kai-jax-save", JSON.stringify(isolated));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();

    state().setGameState("story-hub");
    enterSchool();
    school.slice(0, -1).forEach(state().actBloodwardChapterThirteen);
    expect(hasBloodwardThroughThirteen(state().profiles[0])).toBe(false);
    state().setGameState("story-hub");
    state().startBloodwardChapterFourteen();
    expect(state().bloodwardChapterFourteenRun).toBeNull();
    state().startBloodwardChapterThirteen();
    school.forEach(state().actBloodwardChapterThirteen);
    state().setGameState("story-hub");
    expect(hasBloodwardThroughThirteen(state().profiles[0])).toBe(true);
    state().startBloodwardChapterFourteen();
    expect(state().bloodwardChapterFourteenRun?.step).toBe(0);
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
  });

  it("settles the final action, retains the first same-profile receipt, and awards no unrelated rewards or unlocks", async () => {
    enterTraining();
    const previous = structuredClone(state().profiles);
    trainingRoute.slice(0, -1).forEach(state().actBloodwardChapterFourteen);
    expect(saved().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
    expect(state().bloodwardChapterFourteenRun?.phase).toBe("active");
    state().actBloodwardChapterFourteen(trainingRoute[trainingRoute.length - 1]);
    const wanted = structuredClone(previous);
    wanted[0] = { ...wanted[0], bloodwardChapterFourteenReceipt: receipt() };
    expect(state().bloodwardChapterFourteenRun?.phase).toBe("complete");
    expect(saved().profiles).toEqual(wanted);
    await useRunner.persist.rehydrate();
    expect(state().profiles).toEqual(wanted);
    expect(state().bloodwardChapterFourteenRun).toBeNull();

    state().setGameState("story-hub");
    state().startBloodwardChapterFourteen();
    state().actBloodwardChapterFourteen("leave");
    expect(saved().profiles).toEqual(wanted);
    state().setGameState("story-hub");
    state().startBloodwardChapterFourteen();
    trainingRoute.forEach(state().actBloodwardChapterFourteen);
    expect(state().bloodwardChapterFourteenRun?.phase).toBe("complete");
    expect(saved().profiles).toEqual(wanted);

    state().switchProfile(1);
    state().setGameState("story-hub");
    state().startBloodwardChapterFourteen();
    expect(state().bloodwardChapterFourteenRun).toBeNull();
    expect(state().profiles).toEqual(wanted);
  });

  it("rejects every missing predecessor and damaged or isolated receipt on hydration", async () => {
    enterTraining();
    trainingRoute.forEach(state().actBloodwardChapterFourteen);
    expect(saved().profiles[0].bloodwardChapterFourteenReceipt).toEqual(receipt());
    const good = memory.get("kai-jax-save")!;
    for (const name of chapterNames) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0]["bloodwardChapter" + name + "Receipt"] = null;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterFourteenReceipt, name).toBeNull();
      expect(hasBloodwardThroughThirteen(state().profiles[0]), name).toBe(false);
      state().setGameState("story-hub");
      state().startBloodwardChapterFourteen();
      expect(state().bloodwardChapterFourteenRun, name).toBeNull();
    }
    for (const forged of [receipt(trainingRoute.slice(1)), { ...receipt([trainingRoute[trainingRoute.length - 1]]), complete: true }, undefined]) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0].bloodwardChapterFourteenReceipt = forged;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
      expect(state().profiles[0].bloodwardChapterThirteenReceipt?.actions).toEqual(school);
    }
    const foreign = JSON.parse(good);
    foreign.state.profiles[1].bloodwardChapterFourteenReceipt = foreign.state.profiles[0].bloodwardChapterFourteenReceipt;
    memory.set("kai-jax-save", JSON.stringify(foreign));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toEqual(receipt());
    expect(state().profiles[1].bloodwardChapterFourteenReceipt).toBeNull();
    // A complete consistent copied save chain is NOT cryptographically authenticated.
  });

  it("revalidates predecessors immediately before action and settlement", () => {
    enterTraining();
    trainingRoute.slice(0, -1).forEach(state().actBloodwardChapterFourteen);
    const pending = state().bloodwardChapterFourteenRun;
    const valid = state().profiles;
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterThirteenReceipt: null }, valid[1], valid[2]] });
    state().actBloodwardChapterFourteen(trainingRoute[trainingRoute.length - 1]);
    expect(state().bloodwardChapterFourteenRun).toBe(pending);
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
    useRunner.setState({ profiles: valid });
    state().actBloodwardChapterFourteen(trainingRoute[trainingRoute.length - 1]);
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toEqual(receipt());
  });

  it("discards uncompleted runtime on navigation, profile switch, hydration and reset", async () => {
    enterTraining();
    state().actBloodwardChapterFourteen(trainingRoute[0]);
    state().setGameState("story-hub");
    expect(state().bloodwardChapterFourteenRun).toBeNull();
    state().startBloodwardChapterFourteen();
    state().actBloodwardChapterFourteen(trainingRoute[0]);
    state().switchProfile(1);
    expect(state().bloodwardChapterFourteenRun).toBeNull();
    state().switchProfile(0);
    state().setGameState("story-hub");
    state().startBloodwardChapterFourteen();
    state().actBloodwardChapterFourteen(trainingRoute[0]);
    await useRunner.persist.rehydrate();
    expect(state().bloodwardChapterFourteenRun).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterFourteen();
    state().actBloodwardChapterFourteen(trainingRoute[0]);
    state().resetProfile(0);
    expect(state().bloodwardChapterFourteenRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
  });
});

// Independent expected route from manuscript PDF pp. 155–165 (printed
// pp. 151–161); no deriving allowed actions from the scene implementation.
const trainingRoute =
  "inspect-chains jax-first-crossing appeal-changed-rule jax-displacement kai-blocks kai-stop jax-supports-stop anchor-first anchor-second shield-jax catch-chain release-lever name-failure transfer-sessions explain-doctrine end-day repair-mechanism hear-venn preserve-loft-choice public-admission no-winner shared-load ask-before-web jax-refuses-web find-alternative jax-stop halt-immediately jax-continue cross-together hear-history terms-of-practice test-beam distribute-four-limbs jax-anchor-route free-boryn record-law donate-spring contextualize-evidence object-scope move-table stabilize-table rescue-six finish-lesson".split(" ");
const before = (action: string) => {
  const index = trainingRoute.indexOf(action);
  expect(index, "unknown test route action " + action).toBeGreaterThanOrEqual(0);
  return trainingRoute.slice(0, index).reduce(advanceTraining, newTrainingRun());
};
const complete = () => trainingRoute.reduce(advanceTraining, newTrainingRun());
const receipt = (actions: string[] = trainingRoute): ChapterFourteenReceipt => ({ ruleset: TRAINING_RULESET, actions });

describe("Bloodward · Eight Limbs, No Mercy · narrative integrity", () => {
  it("establishes the twelve chains and three markers without treating changed rules and injuries as success", () => {
    const initial = newTrainingRun();
    expect(initial.drill).toMatchObject({ chains: 0, markers: 0, jaxClipped: false, appealDenied: false, kaiInjured: false, stopIgnored: false });
    expect(advanceTraining(initial, "inspect-chains").drill).toMatchObject({ chains: 12, markers: 3 });
    expect(before("appeal-changed-rule").drill).toMatchObject({ jaxClipped: true, appealDenied: false });
    expect(before("jax-displacement").drill.appealDenied).toBe(true);
    expect(before("kai-stop").drill.kaiInjured).toBe(true);
    expect(before("jax-supports-stop").drill.stopIgnored).toBe(true);
    expect(before("release-lever").drill.stopped).toBe(false);
    expect(before("name-failure").drill.stopped).toBe(true);
    expect(trainingComplete(before("name-failure"))).toBe(false);
  });

  it("allows no extra or repeated limb action and no premature mastery, fusion or substitute accomplishment", () => {
    const start = before("anchor-first");
    expect(start.drill.limbs).toEqual(["folded", "folded", "folded", "folded"]);
    expect(start.drill.jaxSupported).toBe(true);
    const one = advanceTraining(start, "anchor-first");
    expect(one.drill.limbs).toEqual(["anchor", "folded", "folded", "folded"]);
    expect(advanceTraining(start, "shield-jax")).toBe(start);
    expect(advanceTraining(one, "anchor-first")).toBe(one);
    const two = advanceTraining(one, "anchor-second");
    expect(two.drill.limbs).toEqual(["anchor", "anchor", "folded", "folded"]);
    expect(advanceTraining(two, "catch-chain")).toBe(two);
    const shield = advanceTraining(two, "shield-jax");
    expect(shield.drill.limbs).toEqual(["anchor", "anchor", "shield", "folded"]);
    const caught = advanceTraining(shield, "catch-chain");
    expect(caught.drill.limbs).toEqual(["anchor", "anchor", "shield", "catch"]);
    expect(caught.drill.memoryPressure).toBe(true);
    // The prior upper-right block was a painful interruption of Jax's burst,
    // not mastery. The separate emergency roles do not grant a fifth limb.
    expect(caught.drill).toMatchObject({ jaxBurstDisrupted: true, kaiInjured: true });
    expect(advanceTraining(caught, "anchor-first")).toBe(caught);
    expect(advanceTraining(caught, "fifth-dorsal-limb")).toBe(caught);
    expect(advanceTraining(caught, "fuse")).toBe(caught);
    expect(caught.drill.stopped).toBe(false);
    expect(advanceTraining(caught, "release-lever").drill.stopped).toBe(true);
  });

  it("requires Boryn to acknowledge wrongdoing and transfer authority, not merely stop the chains", () => {
    expect(before("name-failure").repair.instructorFailure).toBeFalsy();
    expect(before("transfer-sessions").repair.instructorFailure).toBeTruthy();
    expect(before("end-day").repair).toMatchObject({ sessionsTransferred: 3, doctrineAcknowledged: true });
    expect(before("repair-mechanism").repair.endedForDay).toBe(true);
    expect(before("hear-venn").repair).toMatchObject({ springRemoved: true, visibleSignals: true });
    expect(before("preserve-loft-choice").repair.vennAdvice).toBe(true);
    expect(before("public-admission").repair.loftAvailable).toBe(true);
    expect(trainingComplete(before("public-admission"))).toBe(false);
  });

  it("accepts Jax's explicit refusal, insists on another method, and stops before resuming by his permission", () => {
    expect(before("ask-before-web").yard.sharedLoad).toBe(true);
    const awaitingRefusal = before("jax-refuses-web");
    expect(awaitingRefusal.yard.webConsent).toBeNull();
    expect(awaitingRefusal.yard.permissionAsked).toBe(true);
    expect(advanceTraining(awaitingRefusal, "force-web").phase).toBe("defeat");
    const refused = advanceTraining(awaitingRefusal, "jax-refuses-web");
    expect(refused.yard.webConsent).toBe("refused");
    expect(refused.yard.alternative).toBeFalsy();
    expect(advanceTraining(refused, "jax-stop")).toBe(refused);
    const alternative = advanceTraining(refused, "find-alternative");
    expect(alternative.yard.alternative).toBeTruthy();
    const stopped = advanceTraining(alternative, "jax-stop");
    expect(stopped.yard.stopCalled).toBe(true);
    expect(stopped.yard.resumed).toBe(false);
    expect(advanceTraining(stopped, "cross-together")).toBe(stopped);
    const halted = advanceTraining(stopped, "halt-immediately");
    expect(halted.yard.halted).toBe(true);
    expect(halted.yard.resumed).toBe(false);
    expect(advanceTraining(halted, "cross-together")).toBe(halted);
    expect(advanceTraining(halted, "continue-without-jax").phase).toBe("defeat");
    const consented = advanceTraining(halted, "jax-continue");
    expect(consented.yard.resumed).toBe(true);
    expect(advanceTraining(consented, "cross-together").yard.crossed).toBe(3);
    expect(trainingComplete(consented)).toBe(false);
  });

  it("requires both brothers' separate rescue contributions before any release, without sacrificing a rescuer", () => {
    expect(before("test-beam").rescue).toMatchObject({ borynFreed: false, allSafe: false });
    const tested = advanceTraining(before("test-beam"), "test-beam");
    expect(tested.rescue).toMatchObject({ studentTerms: true, testedBeam: 2, limbsDistributing: 0, jaxAnchors: false });
    expect(advanceTraining(tested, "free-boryn")).toBe(tested);
    const kai = advanceTraining(tested, "distribute-four-limbs");
    expect(kai.rescue).toMatchObject({ limbsDistributing: 4, jaxAnchors: false });
    expect(advanceTraining(kai, "free-boryn")).toBe(kai);
    const jax = advanceTraining(kai, "jax-anchor-route");
    expect(jax.rescue).toMatchObject({ jaxAnchors: true, borynFreed: false });
    const rescued = advanceTraining(jax, "free-boryn");
    expect(rescued.rescue).toMatchObject({ borynFreed: true, allSafe: true });
    expect(trainingComplete(rescued)).toBe(false);
    expect(trainingComplete(before("record-law"))).toBe(false);
    expect(advanceTraining(rescued, "record-law").rescue.law).toBe("NO MERCY IS NOT THE SAME AS NO WEAKNESS.");
  });

  it("requires accountable public evidence, limited personal permission and all six school rescue blocks", () => {
    expect(before("contextualize-evidence").evidence.springGivenToNemi).toBe(true);
    expect(before("object-scope").evidence.contextRecorded).toBe(true);
    expect(before("move-table").evidence.objectScope).toBe("spring-only");
    expect(before("stabilize-table").evidence.tableMoved).toBe(true);
    expect(before("rescue-six").evidence).toMatchObject({ blocksRescued: 0, tableLimbs: 2 });
    const final = before("finish-lesson");
    expect(final.evidence.blocksRescued).toBe(6);
    expect(final.phase).toBe("active");
    expect(trainingComplete(final)).toBe(false);
    expect(readChapterFourteenReceipt(receipt(trainingRoute.slice(0, -1)))).toBeNull();
    expect(advanceTraining(final, "claim-mastery").phase).toBe("defeat");
    const result = advanceTraining(final, "finish-lesson");
    expect(result.phase).toBe("complete");
    expect(result.evidence.lesson).toBe("A SYSTEM CAN LOOK COMPLETE WHILE HIDING AN UNUSED ROUTE.");
    expect(trainingReceipt(result)).toEqual(receipt());
    expect(trainingReceipt(final)).toBeNull();
    expect(result.actions).toEqual(trainingRoute);
    expect(trainingComplete(result)).toBe(true);
    expect(readChapterFourteenReceipt(receipt())).toEqual(receipt());
    expect(advanceTraining(result, "finish-lesson")).toBe(result);
  });

  it("fails closed in every scene, rejects future/unknown actions and prevents completion after leaving", () => {
    for (let i = 0; i < trainingRoute.length; i++) {
      const run = before(trainingRoute[i]);
      expect(advanceTraining(run, "not-a-training-action")).toBe(run);
      if (i + 1 < trainingRoute.length) expect(advanceTraining(run, trainingRoute[i + 1])).toBe(run);
      const left = advanceTraining(run, "leave");
      expect(left.phase, trainingRoute[i]).toBe("left");
      expect(trainingComplete(left)).toBe(false);
      expect(advanceTraining(left, trainingRoute[i])).toBe(left);
    }
    for (const [action, unsafe] of [
      ["appeal-changed-rule", "demand-obedience"],
      ["kai-stop", "ignore-stop"],
      ["jax-refuses-web", "force-web"],
      ["jax-continue", "continue-without-jax"],
      ["test-beam", "rush-beam"],
      ["finish-lesson", "claim-mastery"],
    ]) {
      const failed = advanceTraining(before(action), unsafe);
      expect(failed.phase, unsafe).toBe("defeat");
      expect(trainingComplete(failed)).toBe(false);
      expect(advanceTraining(failed, action)).toBe(failed);
    }
  });

  it("rejects forged receipts, malformed actions and any omission, substitution, duplicate or reorder", () => {
    for (const invalid of [
      null, {}, { ruleset: "foreign-chapter", actions: trainingRoute },
      { ruleset: TRAINING_RULESET, actions: "complete" },
      { ruleset: TRAINING_RULESET, actions: [null] },
      { ruleset: TRAINING_RULESET, actions: [42] },
      { ruleset: TRAINING_RULESET, complete: true },
      receipt([...trainingRoute, "finish-lesson"]), receipt(["leave", ...trainingRoute]),
    ]) expect(readChapterFourteenReceipt(invalid)).toBeNull();
    for (let i = 0; i < trainingRoute.length; i++) {
      expect(readChapterFourteenReceipt(receipt(trainingRoute.filter((_, j) => j !== i))), "omit " + trainingRoute[i]).toBeNull();
      expect(readChapterFourteenReceipt(receipt(trainingRoute.map((a, j) => i === j ? "unknown" : a))), "replace " + trainingRoute[i]).toBeNull();
      expect(readChapterFourteenReceipt(receipt([...trainingRoute.slice(0, i), trainingRoute[i], ...trainingRoute.slice(i)])), "duplicate " + trainingRoute[i]).toBeNull();
      if (i + 1 < trainingRoute.length) {
        const swapped = [...trainingRoute];
        [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
        expect(readChapterFourteenReceipt(receipt(swapped)), "reorder " + trainingRoute[i]).toBeNull();
      }
    }
  });

  it("does not treat a completed phase as sufficient semantic evidence", () => {
    const result = complete();
    expect(trainingComplete(result)).toBe(true);
    expect(trainingComplete({ ...result, drill: { ...result.drill, stopped: false } })).toBe(false);
    expect(trainingComplete({ ...result, drill: { ...result.drill, limbs: ["anchor", "anchor", "shield", "folded"] } })).toBe(false);
    expect(trainingComplete({ ...result, drill: { ...result.drill, jaxBurstDisrupted: false } })).toBe(false);
    expect(trainingComplete({ ...result, repair: { ...result.repair, sessionsTransferred: 2 } })).toBe(false);
    expect(trainingComplete({ ...result, yard: { ...result.yard, resumed: false } })).toBe(false);
    expect(trainingComplete({ ...result, yard: { ...result.yard, webConsent: null } })).toBe(false);
    expect(trainingComplete({ ...result, rescue: { ...result.rescue, allSafe: false } })).toBe(false);
    expect(trainingComplete({ ...result, rescue: { ...result.rescue, testedBeam: 1 } })).toBe(false);
    expect(trainingComplete({ ...result, rescue: { ...result.rescue, limbsDistributing: 8 } })).toBe(false);
    expect(trainingComplete({ ...result, rescue: { ...result.rescue, jaxAnchors: false } })).toBe(false);
    expect(trainingComplete({ ...result, evidence: { ...result.evidence, objectScope: null } })).toBe(false);
    expect(trainingComplete({ ...result, evidence: { ...result.evidence, blocksRescued: 5 } })).toBe(false);
  });

  it("permits retry only after failure and refuses to settle a failed or voluntarily ended history", () => {
    enterTraining();
    trainingRoute.slice(0, trainingRoute.indexOf("kai-stop")).forEach(state().actBloodwardChapterFourteen);
    state().actBloodwardChapterFourteen("ignore-stop");
    expect(state().bloodwardChapterFourteenRun?.phase).toBe("defeat");
    trainingRoute.forEach(state().actBloodwardChapterFourteen);
    expect(saved().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();

    const valid = state().profiles;
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterThirteenReceipt: null }, valid[1], valid[2]] });
    state().retryBloodwardChapterFourteen();
    expect(state().bloodwardChapterFourteenRun?.phase).toBe("defeat");
    useRunner.setState({ profiles: valid });
    state().retryBloodwardChapterFourteen();
    expect(state().bloodwardChapterFourteenRun?.step).toBe(0);
    trainingRoute.slice(0, trainingRoute.indexOf("jax-refuses-web")).forEach(state().actBloodwardChapterFourteen);
    state().actBloodwardChapterFourteen("leave");
    expect(state().bloodwardChapterFourteenRun?.phase).toBe("left");
    state().retryBloodwardChapterFourteen();
    expect(state().bloodwardChapterFourteenRun?.phase).toBe("left");
    trainingRoute.forEach(state().actBloodwardChapterFourteen);
    expect(saved().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
    expect(saved().profiles[0].bloodwardChapterThirteenReceipt.actions).toEqual(school);
  });
});

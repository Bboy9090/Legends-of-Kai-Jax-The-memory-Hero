import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  advanceHiddenArms,
  newHiddenArmsRun,
  hiddenArmsComplete,
  readChapterFifteenReceipt,
  HIDDEN_ARMS_RULESET,
  type ChapterFifteenReceipt,
} from "./bloodwardChapterFifteen";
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
const { useRunner, hasBloodwardThroughEleven, hasBloodwardThroughTwelve, hasBloodwardThroughThirteen, hasBloodwardThroughFourteen } = await import("./stores/useRunner");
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
const trainingRoute =
  "inspect-chains jax-first-crossing appeal-changed-rule jax-displacement kai-blocks kai-stop jax-supports-stop anchor-first anchor-second shield-jax catch-chain release-lever name-failure transfer-sessions explain-doctrine end-day repair-mechanism hear-venn preserve-loft-choice public-admission no-winner shared-load ask-before-web jax-refuses-web find-alternative jax-stop halt-immediately jax-continue cross-together hear-history terms-of-practice test-beam distribute-four-limbs jax-anchor-route free-boryn record-law donate-spring contextualize-evidence object-scope move-table stabilize-table rescue-six finish-lesson".split(" ");

const chapterNames = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen"] as const;

function enterTraining() {
  finishSchool();
  expect(hasBloodwardThroughThirteen(state().profiles[0])).toBe(true);
  state().startBloodwardChapterFourteen();
  expect(state().bloodwardChapterFourteenRun?.step).toBe(0);
}

function reachHiddenArms() {
  enterTraining();
  trainingRoute.forEach(state().actBloodwardChapterFourteen);
  expect(state().bloodwardChapterFourteenRun?.phase).toBe("complete");
  expect(state().profiles[0].bloodwardChapterFourteenReceipt?.actions).toEqual(trainingRoute);
  state().setGameState("story-hub");
  expect(hasBloodwardThroughFourteen(state().profiles[0])).toBe(true);
  state().startBloodwardChapterFifteen();
  expect(state().bloodwardChapterFifteenRun?.step).toBe(0);
}

describe("Bloodward · Kai's Hidden Arms · profile qualification", () => {
  it("requires genuine Chapter Fourteen, not legacy progress, partial training or an isolated valid receipt", async () => {
    state().setMissionCompleted("ashblock_story_m1");
    state().setCampaignCompleted("final-boss");
    state().startBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun).toBeNull();
    const isolated = JSON.parse(memory.get("kai-jax-save")!);
    isolated.state.profiles[0].bloodwardChapterFifteenReceipt = receipt();
    memory.set("kai-jax-save", JSON.stringify(isolated));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();

    state().setGameState("story-hub");
    enterTraining();
    trainingRoute.slice(0, -1).forEach(state().actBloodwardChapterFourteen);
    expect(hasBloodwardThroughFourteen(state().profiles[0])).toBe(false);
    state().setGameState("story-hub");
    state().startBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun).toBeNull();
    state().startBloodwardChapterFourteen();
    trainingRoute.forEach(state().actBloodwardChapterFourteen);
    state().setGameState("story-hub");
    expect(hasBloodwardThroughFourteen(state().profiles[0])).toBe(true);
    state().startBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun?.step).toBe(0);
    expect(state().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
  });

  it("settles only the final interaction, retains the first same-profile receipt and grants no unrelated progression", async () => {
    reachHiddenArms();
    const previous = structuredClone(state().profiles);
    hiddenRoute.slice(0, -1).forEach(state().actBloodwardChapterFifteen);
    expect(saved().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
    expect(state().bloodwardChapterFifteenRun?.phase).toBe("active");
    state().actBloodwardChapterFifteen(hiddenRoute[hiddenRoute.length - 1]);
    const wanted = structuredClone(previous);
    wanted[0] = { ...wanted[0], bloodwardChapterFifteenReceipt: receipt() };
    expect(state().bloodwardChapterFifteenRun?.phase).toBe("complete");
    expect(saved().profiles).toEqual(wanted);
    await useRunner.persist.rehydrate();
    expect(state().profiles).toEqual(wanted);
    expect(state().bloodwardChapterFifteenRun).toBeNull();

    state().setGameState("story-hub");
    state().startBloodwardChapterFifteen();
    state().actBloodwardChapterFifteen("leave");
    expect(saved().profiles).toEqual(wanted);
    state().setGameState("story-hub");
    state().startBloodwardChapterFifteen();
    hiddenRoute.forEach(state().actBloodwardChapterFifteen);
    expect(state().bloodwardChapterFifteenRun?.phase).toBe("complete");
    expect(saved().profiles).toEqual(wanted);

    state().switchProfile(1);
    state().setGameState("story-hub");
    state().startBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun).toBeNull();
    expect(state().profiles).toEqual(wanted);
  });

  it("rejects every missing predecessor and damaged or isolated receipt on hydration", async () => {
    reachHiddenArms();
    hiddenRoute.forEach(state().actBloodwardChapterFifteen);
    expect(saved().profiles[0].bloodwardChapterFifteenReceipt).toEqual(receipt());
    const good = memory.get("kai-jax-save")!;
    for (const name of chapterNames) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0]["bloodwardChapter" + name + "Receipt"] = null;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterFifteenReceipt, name).toBeNull();
      expect(hasBloodwardThroughFourteen(state().profiles[0]), name).toBe(false);
      state().setGameState("story-hub");
      state().startBloodwardChapterFifteen();
      expect(state().bloodwardChapterFifteenRun, name).toBeNull();
    }
    for (const forged of [receipt(hiddenRoute.slice(1)), { ...receipt([hiddenRoute[hiddenRoute.length - 1]]), complete: true }, undefined]) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0].bloodwardChapterFifteenReceipt = forged;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
      expect(state().profiles[0].bloodwardChapterFourteenReceipt?.actions).toEqual(trainingRoute);
    }
    const invalidPrior = JSON.parse(good);
    invalidPrior.state.profiles[0].bloodwardChapterFourteenReceipt.actions[0] = "claim-mastery";
    memory.set("kai-jax-save", JSON.stringify(invalidPrior));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun).toBeNull();

    const foreign = JSON.parse(good);
    foreign.state.profiles[1].bloodwardChapterFifteenReceipt = foreign.state.profiles[0].bloodwardChapterFifteenReceipt;
    memory.set("kai-jax-save", JSON.stringify(foreign));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterFifteenReceipt).toEqual(receipt());
    expect(state().profiles[1].bloodwardChapterFifteenReceipt).toBeNull();
    // Full consistent copied save chains are not cryptographically authenticated.
  });

  it("revalidates all predecessors immediately before action and settlement", () => {
    reachHiddenArms();
    hiddenRoute.slice(0, -1).forEach(state().actBloodwardChapterFifteen);
    const pending = state().bloodwardChapterFifteenRun;
    const valid = state().profiles;
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterFourteenReceipt: null }, valid[1], valid[2]] });
    state().actBloodwardChapterFifteen(hiddenRoute[hiddenRoute.length - 1]);
    expect(state().bloodwardChapterFifteenRun).toBe(pending);
    expect(state().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
    useRunner.setState({ profiles: valid });
    state().actBloodwardChapterFifteen(hiddenRoute[hiddenRoute.length - 1]);
    expect(state().profiles[0].bloodwardChapterFifteenReceipt).toEqual(receipt());
  });

  it("discards uncompleted runtime on navigation, profile switch, hydration and reset", async () => {
    reachHiddenArms();
    state().actBloodwardChapterFifteen(hiddenRoute[0]);
    state().setGameState("story-hub");
    expect(state().bloodwardChapterFifteenRun).toBeNull();
    state().startBloodwardChapterFifteen();
    state().actBloodwardChapterFifteen(hiddenRoute[0]);
    state().switchProfile(1);
    expect(state().bloodwardChapterFifteenRun).toBeNull();
    state().switchProfile(0);
    state().setGameState("story-hub");
    state().startBloodwardChapterFifteen();
    state().actBloodwardChapterFifteen(hiddenRoute[0]);
    await useRunner.persist.rehydrate();
    expect(state().bloodwardChapterFifteenRun).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterFifteen();
    state().actBloodwardChapterFifteen(hiddenRoute[0]);
    state().resetProfile(0);
    expect(state().bloodwardChapterFifteenRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterFourteenReceipt).toBeNull();
  });
});

// Independently pinned order from Bloodward Chapter Fifteen, manuscript PDF
// pp. 166–178 / printed 162–174; not generated from reducer scene metadata.
const hiddenRoute = (
  "reopen-school private-fitting unfold-for-siva review-limb-ranges choose-concealed retain-open " +
  "deescalate-hollen memory-danger involuntary-unfold offer-hand jax-reaches nemi-clears-class lower-beam " +
  "ask-before-touch reject-blame lunch defer-exam jax-shields-lens voluntary-exam acknowledge-two-inheritances repair-release-seams " +
  "egg-pressure egg-heat egg-wind light-distraction-consent fear-reflex recall-limb choose-again switch-beads recover-bead independent-beads retain-bead " +
  "choose-open demonstrate-four-objects choose-disclosure register-evacuation read-door distribute-loads jax-controlled-pulses hollen-carries first-exit record-missed-carrier " +
  "decline-company mark-wing-coat accept-decoration wear-ring second-hollen-load second-jax-route second-kai-load second-exit " +
  "failed-card-shuffle choose-visible-market decline-crate finish-lesson"
).split(" ");

const before = (action: string) => {
  const index = hiddenRoute.indexOf(action);
  expect(index, "unknown test route action " + action).toBeGreaterThanOrEqual(0);
  return hiddenRoute.slice(0, index).reduce(advanceHiddenArms, newHiddenArmsRun());
};
const complete = () => hiddenRoute.reduce(advanceHiddenArms, newHiddenArmsRun());
const receipt = (actions: string[] = hiddenRoute): ChapterFifteenReceipt => ({ ruleset: HIDDEN_ARMS_RULESET, actions });

const unsafeChoices = [
  ["unfold-for-siva", "force-unfold"],
  ["deescalate-hollen", "escalate-hollen"],
  ["ask-before-touch", "authorize-touch"],
  ["defer-exam", "public-exam"],
  ["light-distraction-consent", "surprise-distraction"],
  ["recall-limb", "grab-limb"],
  ["read-door", "blast-door"],
  ["record-missed-carrier", "claim-all-saved"],
  ["decline-company", "force-company"],
  ["finish-lesson", "claim-mastery"],
] as const;

describe("Bloodward · Kai's Hidden Arms · narrative integrity", () => {
  it("differentiates temporary school suspension, private fitting and voluntary garment choice", () => {
    const initial = newHiddenArmsRun();
    expect(initial.garment).toMatchObject({ schoolSuspended: false, privateFitting: false, consent: false, measured: 0, options: 0, selected: null });
    const reopened = advanceHiddenArms(initial, "reopen-school");
    expect(reopened.garment.schoolSuspended).toBe(true);
    const privateFitting = advanceHiddenArms(reopened, "private-fitting");
    expect(privateFitting.garment.privateFitting).toBe(true);
    expect(privateFitting.garment.consent).toBe(false);
    const permitted = advanceHiddenArms(privateFitting, "unfold-for-siva");
    expect(permitted.garment.consent).toBe(true);
    const measured = advanceHiddenArms(permitted, "review-limb-ranges");
    expect(measured.garment).toMatchObject({ measured: 4, options: 3, selected: null });
    const conceal = advanceHiddenArms(measured, "choose-concealed");
    expect(conceal.garment.selected).toBe("concealed");
    expect(advanceHiddenArms(conceal, "retain-open").garment.openKept).toBe(true);
    expect(hiddenArmsComplete(conceal)).toBe(false);
  });

  it("treats the stairwell response as involuntary remembered danger, with four separate limb roles and independent rescuers", () => {
    const green = advanceHiddenArms(before("deescalate-hollen"), "deescalate-hollen");
    expect(green.stairwell.green).toBe(true);
    const sensed = advanceHiddenArms(green, "memory-danger");
    expect(sensed.stairwell.pressure).toBe(true);
    const unfolded = advanceHiddenArms(sensed, "involuntary-unfold");
    expect(unfolded.stairwell.trigger).toBe("memory");
    expect(unfolded.stairwell.limbs).toEqual(["rail-anchor", "stone-anchor", "beam-support", "senn-support"]);
    expect(unfolded.stairwell.jaxRescued).toBe(false);
    expect(unfolded.visibility.trigger).toBeNull();
    expect(advanceHiddenArms(unfolded, "fuse")).toBe(unfolded);
    expect(advanceHiddenArms(unfolded, "fifth-dorsal-limb")).toBe(unfolded);
    expect(advanceHiddenArms(unfolded, "lower-beam")).toBe(unfolded);
    const hand = advanceHiddenArms(unfolded, "offer-hand");
    expect(hand.stairwell.handOffered).toBe(true);
    expect(hand.stairwell.jaxRescued).toBe(false);
    const jax = advanceHiddenArms(hand, "jax-reaches");
    expect(jax.stairwell.jaxRescued).toBe(true);
    expect(jax.stairwell.nemiCleared).toBe(false);
    expect(advanceHiddenArms(jax, "lower-beam")).toBe(jax);
    const clear = advanceHiddenArms(jax, "nemi-clears-class");
    expect(clear.stairwell.nemiCleared).toBe(true);
    expect(advanceHiddenArms(clear, "lower-beam").stairwell.beamLowered).toBe(true);
    expect(hiddenArmsComplete(clear)).toBe(false);
  });

  it("preserves bodily consent, privacy, acceptance and the balanced dual inheritance without resolving lineage or granting power", () => {
    const boundary = advanceHiddenArms(before("ask-before-touch"), "ask-before-touch");
    expect(boundary.stairwell.touchBoundary).toBe(true);
    expect(advanceHiddenArms(boundary, "reject-blame").stairwell.blameRejected).toBe(true);
    expect(before("defer-exam").stairwell.included).toBe(true);
    const defer = advanceHiddenArms(before("defer-exam"), "defer-exam");
    expect(defer.care.examDeferred).toBe(true);
    expect(defer.care.voluntaryExam).toBe(false);
    const shield = advanceHiddenArms(defer, "jax-shields-lens");
    expect(shield.care.lensCovered).toBe(true);
    expect(shield.care.assessment).toBeNull();
    const exam = advanceHiddenArms(shield, "voluntary-exam");
    expect(exam.care).toMatchObject({ voluntaryExam: true, assessment: "stress-swelling-no-fracture" });
    expect(advanceHiddenArms(exam, "acknowledge-two-inheritances").care.dualInheritance).toBe(true);
    expect(before("egg-pressure").care.releaseSeams).toBe(true);
  });

  it("records broken eggs and heat/wind mistakes instead of pretending the drill succeeded", () => {
    const pressure = advanceHiddenArms(before("egg-pressure"), "egg-pressure");
    expect(pressure.drill.eggAttempts).toBe(1);
    expect(pressure.drill.eggsSurvived).toBe(3);
    const heat = advanceHiddenArms(pressure, "egg-heat");
    expect(heat.drill.heatError).toBe(true);
    expect(heat.drill.eggsSurvived).toBe(2);
    const wind = advanceHiddenArms(heat, "egg-wind");
    expect(wind.drill).toMatchObject({ eggAttempts: 4, eggsSurvived: 0, heatError: true, windError: true });
    expect(wind.drill.independentLimbs).toBe(0);
    expect(hiddenArmsComplete(wind)).toBe(false);
  });

  it("requires permission before light distraction, acknowledges an involuntary fear reflex and recalls it without force", () => {
    const noConsent = before("light-distraction-consent");
    expect(noConsent.drill.consent).toBeNull();
    const consent = advanceHiddenArms(noConsent, "light-distraction-consent");
    expect(consent.drill.consent).toBe("light");
    expect(consent.drill.reflexTrigger).toBeNull();
    const reflex = advanceHiddenArms(consent, "fear-reflex");
    expect(reflex.drill.reflexTrigger).toBe("fear");
    expect(reflex.drill.recalled).toBe(false);
    expect(advanceHiddenArms(reflex, "choose-again")).toBe(reflex);
    const recalled = advanceHiddenArms(reflex, "recall-limb");
    expect(recalled.drill.recalled).toBe(true);
    expect(recalled.drill.again).toBe(false);
    expect(advanceHiddenArms(recalled, "choose-again").drill.again).toBe(true);
    expect(hiddenArmsComplete(recalled)).toBe(false);
  });

  it("allows bead recovery and four independent movements while keeping the drill fallible", () => {
    const beads = advanceHiddenArms(before("switch-beads"), "switch-beads");
    expect(beads.drill.beads).toBe(true);
    expect(beads.drill.beadRecovered).toBe(false);
    expect(advanceHiddenArms(beads, "independent-beads")).toBe(beads);
    const recovered = advanceHiddenArms(beads, "recover-bead");
    expect(recovered.drill.beadRecovered).toBe(true);
    const independent = advanceHiddenArms(recovered, "independent-beads");
    expect(independent.drill).toMatchObject({ independentLimbs: 4, eggAttempts: 4, eggsSurvived: 0 });
    expect(advanceHiddenArms(independent, "retain-bead").drill.keptBead).toBe(true);
    expect(hiddenArmsComplete(independent)).toBe(false);
    const chosen = advanceHiddenArms(before("choose-open"), "choose-open");
    expect(chosen.garment.selected).toBe("open");
    expect(chosen.visibility.trigger).toBe("voluntary");
    expect(chosen.visibility.heldObjects).toBe(0);
    expect(advanceHiddenArms(chosen, "demonstrate-four-objects").visibility.heldObjects).toBe(4);
    expect(before("register-evacuation").visibility.disclosure).toBe(true);
  });

  it("records separate evacuation roles, acknowledges an omitted carrier and requires the deliberate second attempt", () => {
    const read = advanceHiddenArms(before("read-door"), "read-door");
    expect(read.evacuation.cards).toBe(6);
    expect(read.evacuation.readDoor).toBe(true);
    const kai = advanceHiddenArms(read, "distribute-loads");
    expect(kai.evacuation.limbs).toEqual(["ceiling-brace", "dummy-shoulders", "medicine-and-identity", "door-frame"]);
    expect(kai.evacuation.jaxPulses).toBeFalsy();
    expect(kai.evacuation.hollenLegs).toBe(false);
    expect(advanceHiddenArms(kai, "first-exit")).toBe(kai);
    const jax = advanceHiddenArms(kai, "jax-controlled-pulses");
    expect(jax.evacuation.jaxPulses).toBeTruthy();
    expect(jax.evacuation.hollenLegs).toBe(false);
    const hollen = advanceHiddenArms(jax, "hollen-carries");
    expect(hollen.evacuation.hollenLegs).toBe(true);
    const exit = advanceHiddenArms(hollen, "first-exit");
    expect(exit.evacuation.firstExit).toBe(true);
    expect(exit.evacuation.carrierMissed).toBe(false);
    const missed = advanceHiddenArms(exit, "record-missed-carrier");
    expect(missed.evacuation.carrierMissed).toBe(true);
    expect(missed.evacuation.secondExit).toBe(false);
    expect(missed.evacuation.secondsFaster).toBeNull();
    expect(hiddenArmsComplete(missed)).toBe(false);
    const secondHollen = advanceHiddenArms(before("second-hollen-load"), "second-hollen-load");
    expect(secondHollen.evacuation).toMatchObject({ secondHollen: true, secondJax: false, secondKai: false });
    expect(advanceHiddenArms(secondHollen, "second-exit")).toBe(secondHollen);
    const secondJax = advanceHiddenArms(secondHollen, "second-jax-route");
    expect(secondJax.evacuation.secondJax).toBe(true);
    const secondKai = advanceHiddenArms(secondJax, "second-kai-load");
    expect(secondKai.evacuation.secondKai).toBe(true);
    expect(advanceHiddenArms(secondKai, "second-exit").evacuation).toMatchObject({ secondExit: true, secondsFaster: 11, carrierMissed: true });
  });

  it("keeps tailor work, the purely decorative ring, failed card shuffle and ordinary refusal independent from ability unlocks", () => {
    const declined = advanceHiddenArms(before("decline-company"), "decline-company");
    expect(declined.tailor.declinedCompany).toBe(true);
    const wing = advanceHiddenArms(declined, "mark-wing-coat");
    expect(wing.tailor.wingCoat).toBe(true);
    const gift = advanceHiddenArms(wing, "accept-decoration");
    expect(gift.tailor.ringGift).toBe(true);
    const worn = advanceHiddenArms(gift, "wear-ring");
    expect(worn.tailor.ringWorn).toBe(true);
    // Decorative ring may only affect chapter narrative state, not either drill
    // or rescue capacity; profile-level whole-object comparison separately
    // verifies no persistent gameplay stat / mastery / equipment buff.
    expect(worn.drill).toEqual(gift.drill);
    expect(worn.evacuation).toEqual(gift.evacuation);
    expect(before("choose-visible-market").tailor.cardShuffleFailed).toBe(true);
    expect(advanceHiddenArms(before("choose-visible-market"), "choose-visible-market").visibility.openMarket).toBe(true);
    const refused = advanceHiddenArms(before("decline-crate"), "decline-crate");
    expect(refused.visibility.ordinaryRefusal).toBe(true);
    expect(hiddenArmsComplete(refused)).toBe(false);
    expect(advanceHiddenArms(refused, "claim-mastery").phase).toBe("defeat");
    const result = advanceHiddenArms(refused, "finish-lesson");
    expect(result.phase).toBe("complete");
    expect(result.actions).toEqual(hiddenRoute);
    expect(hiddenArmsComplete(result)).toBe(true);
    expect(readChapterFifteenReceipt(receipt())).toEqual(receipt());
    expect(advanceHiddenArms(result, "finish-lesson")).toBe(result);
  });

  it("fails closed in every scene, rejects future/unknown actions and prevents completion after leaving", () => {
    for (let i = 0; i < hiddenRoute.length; i++) {
      const run = before(hiddenRoute[i]);
      expect(advanceHiddenArms(run, "not-a-hidden-arms-action")).toBe(run);
      if (i + 1 < hiddenRoute.length) expect(advanceHiddenArms(run, hiddenRoute[i + 1])).toBe(run);
      const left = advanceHiddenArms(run, "leave");
      expect(left.phase, hiddenRoute[i]).toBe("left");
      expect(hiddenArmsComplete(left)).toBe(false);
      expect(advanceHiddenArms(left, hiddenRoute[i])).toBe(left);
    }
    for (const [action, unsafe] of unsafeChoices) {
      const failed = advanceHiddenArms(before(action), unsafe);
      expect(failed.phase, unsafe).toBe("defeat");
      expect(hiddenArmsComplete(failed)).toBe(false);
      expect(advanceHiddenArms(failed, action)).toBe(failed);
    }
  });

  it("rejects forged receipts, invalid action values and every omission, substitution, duplication and reorder", () => {
    for (const invalid of [
      null, {}, { ruleset: "foreign-chapter", actions: hiddenRoute },
      { ruleset: HIDDEN_ARMS_RULESET, actions: "complete" },
      { ruleset: HIDDEN_ARMS_RULESET, actions: [null] },
      { ruleset: HIDDEN_ARMS_RULESET, actions: [42] },
      { ruleset: HIDDEN_ARMS_RULESET, actions: hiddenRoute.map((a, i) => i === 12 ? null : a) },
      { ruleset: HIDDEN_ARMS_RULESET, actions: hiddenRoute.map((a, i) => i === 12 ? { action: a } : a) },
      { ruleset: HIDDEN_ARMS_RULESET, complete: true },
      receipt([...hiddenRoute, "finish-lesson"]), receipt(["leave", ...hiddenRoute]),
    ]) expect(readChapterFifteenReceipt(invalid)).toBeNull();
    for (let i = 0; i < hiddenRoute.length; i++) {
      expect(readChapterFifteenReceipt(receipt(hiddenRoute.filter((_, j) => j !== i))), "omit " + hiddenRoute[i]).toBeNull();
      expect(readChapterFifteenReceipt(receipt(hiddenRoute.map((a, j) => i === j ? "unknown" : a))), "replace " + hiddenRoute[i]).toBeNull();
      expect(readChapterFifteenReceipt(receipt([...hiddenRoute.slice(0, i), hiddenRoute[i], ...hiddenRoute.slice(i)])), "duplicate " + hiddenRoute[i]).toBeNull();
      if (i + 1 < hiddenRoute.length) {
        const swapped = [...hiddenRoute];
        [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
        expect(readChapterFifteenReceipt(receipt(swapped)), "reorder " + hiddenRoute[i]).toBeNull();
      }
    }
  });

  it("rejects complete-state claims when the canonical semantic evidence is missing", () => {
    const result = complete();
    expect(hiddenArmsComplete(result)).toBe(true);
    expect(hiddenArmsComplete({ ...result, garment: { ...result.garment, options: 2 } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, stairwell: { ...result.stairwell, trigger: null } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, stairwell: { ...result.stairwell, jaxRescued: false } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, stairwell: { ...result.stairwell, nemiCleared: false } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, care: { ...result.care, dualInheritance: false } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, drill: { ...result.drill, eggsSurvived: 1 } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, drill: { ...result.drill, consent: null } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, drill: { ...result.drill, reflexTrigger: null } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, drill: { ...result.drill, independentLimbs: 8 } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, evacuation: { ...result.evacuation, carrierMissed: false } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, evacuation: { ...result.evacuation, secondJax: false } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, evacuation: { ...result.evacuation, secondsFaster: 0 } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, tailor: { ...result.tailor, ringWorn: false } })).toBe(false);
    expect(hiddenArmsComplete({ ...result, visibility: { ...result.visibility, ordinaryRefusal: false } })).toBe(false);
  });

  it("permits retry only after failure; no terminal receipt from an unsafe or voluntarily ended attempt", () => {
    reachHiddenArms();
    hiddenRoute.slice(0, hiddenRoute.indexOf("light-distraction-consent")).forEach(state().actBloodwardChapterFifteen);
    state().actBloodwardChapterFifteen("surprise-distraction");
    expect(state().bloodwardChapterFifteenRun?.phase).toBe("defeat");
    hiddenRoute.forEach(state().actBloodwardChapterFifteen);
    expect(saved().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
    const valid = state().profiles;
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterFourteenReceipt: null }, valid[1], valid[2]] });
    state().retryBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun?.phase).toBe("defeat");
    useRunner.setState({ profiles: valid });
    state().retryBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun?.step).toBe(0);
    state().actBloodwardChapterFifteen(hiddenRoute[0]);
    const active = state().bloodwardChapterFifteenRun;
    state().retryBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun).toBe(active);
    state().actBloodwardChapterFifteen("leave");
    expect(state().bloodwardChapterFifteenRun?.phase).toBe("left");
    state().retryBloodwardChapterFifteen();
    expect(state().bloodwardChapterFifteenRun?.phase).toBe("left");
    hiddenRoute.forEach(state().actBloodwardChapterFifteen);
    expect(saved().profiles[0].bloodwardChapterFifteenReceipt).toBeNull();
    expect(saved().profiles[0].bloodwardChapterFourteenReceipt.actions).toEqual(trainingRoute);
  });
});

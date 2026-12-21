import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readChapterTwelveReceipt,
  SHELTER_RULESET,
  advanceShelter,
  shelterComplete,
  newShelterRun,
  type ChapterTwelveReceipt,
} from "./bloodwardChapterTwelve";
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
const { useRunner, hasBloodwardThroughEleven } = await import("./stores/useRunner");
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

const at = (action: string) =>
  shelter.slice(0, shelter.indexOf(action)).reduce(advanceShelter, newShelterRun());
const complete = () => shelter.reduce(advanceShelter, newShelterRun());
const receipt = (actions: string[] = shelter): ChapterTwelveReceipt => ({ ruleset: SHELTER_RULESET, actions });
const finishShelter = () => {
  shelter.forEach(state().actBloodwardChapterTwelve);
  expect(state().bloodwardChapterTwelveRun?.phase).toBe("complete");
};

describe("Bloodward · Terms of Shelter", () => {
  it("negotiates household laws and retains the real route-policy hierarchy without compelled disclosure", () => {
    const result = complete();
    expect(result.waking).toEqual({ ankleReleased: true, apology: true, sleepLaw: true, nightmaresExcluded: true });
    expect(result.lawWall.columns).toEqual(["law", "exception", "consequence", "appeal", "who-proposed-it"]);
    expect(result.lawWall.sharedLaws).toEqual([
      "outer-door-consent-or-explained-danger", "no-answers-under-threat", "no-person-as-property",
      "knock-before-bedroom-entry", "no-food-confiscation", "no-hidden-active-bleeding",
      "anyone-may-stop-training", "anyone-may-appeal", "no-weapons-on-meal-table",
    ]);
    expect(result.lawWall).toMatchObject({ knownEmergencyBlade: true, concealedBladesRemoved: 2, rulesQuestionable: true, appliesToBoryn: true });
    expect(at("appeal").routePolicy).toMatchObject({ purposeRefusable: true, appealAccepted: false, routeRequired: false });
    expect(at("red").routePolicy).toMatchObject({ appealAccepted: true, routeRequired: true,
      expectedReturnRequired: true, purposeRefusalRisk: "amber", activePursuitRisk: null, surveillanceOverride: null });
    expect(at("black").routePolicy.activePursuitRisk).toBe("red");
    expect(result.routePolicy).toEqual({ purposeRefusable: true, appealAccepted: true,
      routeRequired: true, expectedReturnRequired: true, purposeRefusalRisk: "amber", activePursuitRisk: "red", surveillanceOverride: "black" });
    expect(result.routeBoard).toEqual({ bedroomKnockWait: true, mapped: true, corrections: 3, dangerMarks: true });
    expect(result.brother).toEqual({ goneNotDeclaredDead: true, ruleQuestioned: true });
    expect(shelterComplete({ ...result, routePolicy: { ...result.routePolicy, surveillanceOverride: "red" } })).toBe(false);
    expect(shelterComplete({ ...result, routePolicy: { ...result.routePolicy, purposeRefusable: false } })).toBe(false);
    expect(shelterComplete({ ...result, waking: { ...result.waking, nightmaresExcluded: false } })).toBe(false);
  });

  it("keeps medical care and overnight shelter as consensual narrative choices, not a license or forced protection", () => {
    expect(at("ask-tamo").firstCare).toEqual({ admittedByHousehold: true, permission: false, explainedAndChoiceRespected: false });
    expect(at("explain-care").firstCare).toEqual({ admittedByHousehold: true, permission: true, explainedAndChoiceRespected: false });
    const result = complete();
    expect(result.firstCare).toEqual({ admittedByHousehold: true, permission: true, explainedAndChoiceRespected: true });
    expect(result.lawWall.careRequiresExplanation).toBe(true);
    expect(result.shelter).toEqual({ householdConsent: true, location: "floor-near-stove", mattressVoluntary: true,
      breadOffered: true, departureFree: true, noFollowRefusal: true, roofRoute: "green", companyAsked: true });
    expect(at("cub-consent").secondCare).toMatchObject({ protectionExplained: true, householdAdmission: true,
      cubPermission: false, licenseTruthful: false, careExplained: false });
    expect(at("care-cub").secondCare).toMatchObject({ cubPermission: true, licenseTruthful: true, careExplained: false });
    const beforeTest = at("test-valve-1");
    expect(beforeTest.secondCare).toMatchObject({ valveRepaired: true, valveTests: 0 });
    const afterOne = advanceShelter(beforeTest, "test-valve-1");
    expect(afterOne.secondCare.valveTests).toBe(1);
    expect(advanceShelter(afterOne, "test-valve-1")).toBe(afterOne);
    expect(advanceShelter(afterOne, "test-valve-3")).toBe(afterOne);
    expect(at("test-valve-3").secondCare.valveTests).toBe(2);
    expect(result.secondCare).toEqual({ protectionExplained: true, householdAdmission: true, cubPermission: true,
      licenseTruthful: true, careExplained: true, valveRepaired: true, valveTests: 3, barterOffered: "two-potatoes", voluntaryRuleCopy: true });
    expect(shelterComplete({ ...result, firstCare: { ...result.firstCare, permission: false } })).toBe(false);
    expect(shelterComplete({ ...result, shelter: { ...result.shelter, mattressVoluntary: false } })).toBe(false);
    expect(shelterComplete({ ...result, secondCare: { ...result.secondCare, cubPermission: false } })).toBe(false);
    expect(shelterComplete({ ...result, secondCare: { ...result.secondCare, valveTests: 2 } })).toBe(false);
  });

  it("revises the emergency envelope before the voluntary departure and retains source return time", () => {
    expect(at("boryn-amber").borynTrip).toMatchObject({ route: "west tram / Red Foundry stairs", expectedReturn: "before midnight", purposePrivate: true, risk: null });
    expect(at("remove-control").borynTrip).toMatchObject({ requestNotCommand: true, envelopeReviewed: true, controllingInstructionsRemoved: 0 });
    expect(at("sign-envelope").borynTrip).toMatchObject({ controllingInstructionsRemoved: 2,
      brothersDecideTogetherness: true, noAutomaticAdultAuthority: true, envelopeSigned: false });
    const result = complete();
    expect(result.borynTrip).toEqual({ route: "west tram / Red Foundry stairs", expectedReturn: "before midnight",
      purposePrivate: true, risk: "amber", requestNotCommand: true, envelopeReviewed: true, controllingInstructionsRemoved: 2,
      brothersDecideTogetherness: true, noAutomaticAdultAuthority: true, envelopeSigned: true, returned: "23:37", dinnerSaved: true });
    expect(shelterComplete({ ...result, borynTrip: { ...result.borynTrip, noAutomaticAdultAuthority: false } })).toBe(false);
    expect(shelterComplete({ ...result, borynTrip: { ...result.borynTrip, envelopeSigned: false } })).toBe(false);
  });

  it("does not skip the interrupted training explanation, preserves the separate roles and records only the first cup", () => {
    expect(at("explain-seams").training).toMatchObject({ interrupted: true, explained: false, separateAttempt: false, cupsReached: 0 });
    expect(at("cooperate").training).toMatchObject({ explained: true, separateAttempt: true,
      kaiAnchored: true, jaxReadDistance: true, separateAttemptFailed: true, coordinated: false, cupsReached: 0 });
    const result = complete();
    expect(result.training).toEqual({ interrupted: true, explained: true, separateAttempt: true, kaiAnchored: true,
      jaxReadDistance: true, separateAttemptFailed: true, coordinated: true, cupsReached: 1,
      cooperation: "inconsistent", teacherExplanations: "improving" });
    expect(result.lawWall.personalUnanimity).toBe(true);
    expect(result.lawWall.personalSuspension).toEqual(["body", "room", "memory", "name"]);
    expect(shelterComplete({ ...result, training: { ...result.training, explained: false } })).toBe(false);
    expect(shelterComplete({ ...result, training: { ...result.training, cupsReached: 3 } })).toBe(false);
    expect(shelterComplete({ ...result, lawWall: { ...result.lawWall, personalUnanimity: false } })).toBe(false);
    expect(shelterComplete({ ...result, lawWall: { ...result.lawWall, personalSuspension: ["body"] } })).toBe(false);
  });

  it("requires the final personal-law settlement, never merely the first successful practice cup", () => {
    const coda = at("unanimity");
    expect(coda.actions).toEqual(shelter.slice(0, -1));
    expect(coda.phase).toBe("active");
    expect(shelterComplete(coda)).toBe(false);
    expect(readChapterTwelveReceipt(receipt(shelter.slice(0, -1)))).toBeNull();
    const result = advanceShelter(coda, "unanimity");
    expect(result.actions).toEqual(shelter);
    expect(result.phase).toBe("complete");
    expect(shelterComplete(result)).toBe(true);
    expect(readChapterTwelveReceipt(receipt())).toEqual(receipt());
    expect(advanceShelter(result, "unanimity")).toBe(result);
  });

  it("rejects invalid risk choices without falsely advancing the negotiated route record", () => {
    for (const risk of ["amber", "red", "black"]) {
      const run = at(risk);
      const incorrect = advanceShelter(run, "wrong-" + risk);
      expect(incorrect.actions).toEqual(run.actions);
      expect(incorrect.step).toBe(run.step);
      expect(incorrect.phase).toBe("active");
      expect(advanceShelter(incorrect, risk).actions).toEqual([...run.actions, risk]);
    }
    const amber = at("amber");
    expect(advanceShelter(amber, "black")).toBe(amber);
  });

  it("preserves free departure at every incomplete stage and refuses coercion", () => {
    for (let i = 0; i < shelter.length; i++) {
      const run = shelter.slice(0, i).reduce(advanceShelter, newShelterRun());
      const left = advanceShelter(run, "leave");
      expect(left.phase, shelter[i]).toBe("left");
      expect(shelterComplete(left)).toBe(false);
      expect(advanceShelter(left, shelter[i])).toBe(left);
    }
    for (const [before, unsafe] of [
      ["sleep-law", "touch-sleeping"],
      ["refuse-purpose", "force-purpose"],
      ["knock-wait", "enter-without-knock"],
      ["ask-tamo", "force-tamo"],
      ["choose-floor", "force-shelter"],
      ["cub-consent", "force-cub"],
      ["boryn-route", "conceal-route"],
      ["no-separation", "keep-separation"],
      ["unanimity", "override-personal"],
    ]) {
      const rejected = advanceShelter(at(before), unsafe);
      expect(rejected.phase, unsafe).toBe("defeat");
      expect(shelterComplete(rejected)).toBe(false);
      expect(advanceShelter(rejected, before)).toBe(rejected);
    }
  });

  it("rejects partial, malformed, reordered, duplicated, omitted, substituted and trailing receipts", () => {
    for (const invalid of [
      null, {}, { ruleset: "wrong", actions: shelter },
      { ruleset: SHELTER_RULESET, actions: "complete" },
      { ruleset: SHELTER_RULESET, actions: [null] },
      { ruleset: SHELTER_RULESET, actions: [42] },
      { ruleset: SHELTER_RULESET, complete: true },
      receipt([...shelter, "unanimity"]),
      receipt(["leave", ...shelter]),
    ]) expect(readChapterTwelveReceipt(invalid)).toBeNull();

    for (let i = 0; i < shelter.length; i++) {
      expect(readChapterTwelveReceipt(receipt(shelter.filter((_, j) => i !== j))), "omit " + shelter[i]).toBeNull();
      expect(readChapterTwelveReceipt(receipt(shelter.map((a, j) => i === j ? "unknown" : a))), "replace " + shelter[i]).toBeNull();
      expect(readChapterTwelveReceipt(receipt([...shelter.slice(0, i), shelter[i], ...shelter.slice(i)])), "duplicate " + shelter[i]).toBeNull();
    }
    for (const [before, after] of [
      ["ask-tamo", "explain-care"], ["cub-consent", "care-cub"],
      ["red", "black"], ["open-envelope", "sign-envelope"],
      ["explain-seams", "first-cup"], ["record-results", "unanimity"]
    ]) {
      const sequence = [...shelter];
      const i = sequence.indexOf(before);
      const j = sequence.indexOf(after);
      [sequence[i], sequence[j]] = [sequence[j], sequence[i]];
      expect(readChapterTwelveReceipt(receipt(sequence)), before + " / " + after).toBeNull();
    }
  });

  it("does not unlock Chapter Twelve from legacy missions, campaign completion, or unrelated progress", () => {
    state().startBloodwardChapterTwelve();
    expect(state().bloodwardChapterTwelveRun).toBeNull();
    state().setMissionCompleted("ashblock_story_m1");
    state().setCampaignCompleted("final-boss");
    state().startBloodwardChapterTwelve();
    expect(state().bloodwardChapterTwelveRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();
  });

  it("does not settle unsafe or voluntary exit attempts and retries only a failed scene", () => {
    enterShelter();
    shelter.slice(0, shelter.indexOf("sleep-law")).forEach(state().actBloodwardChapterTwelve);
    state().actBloodwardChapterTwelve("touch-sleeping");
    expect(state().bloodwardChapterTwelveRun?.phase).toBe("defeat");
    shelter.forEach(state().actBloodwardChapterTwelve);
    expect(saved().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();
    state().retryBloodwardChapterTwelve();
    expect(state().bloodwardChapterTwelveRun?.step).toBe(0);
    shelter.slice(0, shelter.indexOf("leave-free")).forEach(state().actBloodwardChapterTwelve);
    state().actBloodwardChapterTwelve("leave");
    expect(state().bloodwardChapterTwelveRun?.phase).toBe("left");
    state().retryBloodwardChapterTwelve();
    expect(state().bloodwardChapterTwelveRun?.phase).toBe("left");
    shelter.forEach(state().actBloodwardChapterTwelve);
    expect(saved().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();
    expect(saved().profiles[0].bloodwardChapterElevenReceipt.actions).toEqual(household);
  });

  it("settles only the active profile once, reloads the original receipt, and awards no unrelated progress", async () => {
    enterShelter();
    const previous = structuredClone(state().profiles);
    shelter.slice(0, -1).forEach(state().actBloodwardChapterTwelve);
    expect(saved().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();
    state().actBloodwardChapterTwelve("unanimity");
    const wanted = structuredClone(previous);
    wanted[0] = { ...previous[0], bloodwardChapterTwelveReceipt: receipt() };
    expect(saved().profiles).toEqual(wanted);
    await useRunner.persist.rehydrate();
    expect(state().profiles).toEqual(wanted);
    expect(state().bloodwardChapterTwelveRun).toBeNull();

    state().setGameState("story-hub");
    state().startBloodwardChapterTwelve();
    state().actBloodwardChapterTwelve("leave");
    expect(saved().profiles).toEqual(wanted);
    state().setGameState("story-hub");
    state().startBloodwardChapterTwelve();
    finishShelter();
    expect(saved().profiles).toEqual(wanted);

    state().switchProfile(1);
    state().setGameState("story-hub");
    state().startBloodwardChapterTwelve();
    expect(state().bloodwardChapterTwelveRun).toBeNull();
    expect(state().profiles).toEqual(wanted);
  });

  it("fails closed on every damaged predecessor on hydration and rejects a forged or old Chapter Twelve receipt", async () => {
    enterShelter();
    finishShelter();
    const good = memory.get("kai-jax-save")!;
    const previous = JSON.parse(good).state.profiles[0];
    for (const name of ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven"]) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0]["bloodwardChapter" + name + "Receipt"] = null;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterTwelveReceipt, name).toBeNull();
      expect(hasBloodwardThroughEleven(state().profiles[0]), name).toBe(false);
      state().setGameState("story-hub");
      state().startBloodwardChapterTwelve();
      expect(state().bloodwardChapterTwelveRun, name).toBeNull();
    }
    for (const forged of [{ ruleset: SHELTER_RULESET, actions: ["unanimity"], complete: true }, undefined]) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0].bloodwardChapterTwelveReceipt = forged;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();
      expect(state().profiles[0].bloodwardChapterElevenReceipt).toEqual(previous.bloodwardChapterElevenReceipt);
    }
  });

  it("revalidates the full chain before actions, retries and final settlement", () => {
    enterShelter();
    shelter.slice(0, -1).forEach(state().actBloodwardChapterTwelve);
    const before = state().bloodwardChapterTwelveRun;
    const valid = state().profiles;
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterElevenReceipt: null }, valid[1], valid[2]] });
    state().actBloodwardChapterTwelve("unanimity");
    expect(state().bloodwardChapterTwelveRun).toBe(before);
    expect(state().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();

    useRunner.setState({ profiles: valid });
    state().setGameState("story-hub");
    state().startBloodwardChapterTwelve();
    shelter.slice(0, shelter.indexOf("sleep-law")).forEach(state().actBloodwardChapterTwelve);
    state().actBloodwardChapterTwelve("touch-sleeping");
    expect(state().bloodwardChapterTwelveRun?.phase).toBe("defeat");
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterFiveReceipt: null }, valid[1], valid[2]] });
    state().retryBloodwardChapterTwelve();
    expect(state().bloodwardChapterTwelveRun?.phase).toBe("defeat");
  });

  it("discards incomplete runtime on navigation, profile switch, hydration and reset", async () => {
    enterShelter();
    state().actBloodwardChapterTwelve("release-ankle");
    state().setGameState("story-hub");
    expect(state().bloodwardChapterTwelveRun).toBeNull();
    state().startBloodwardChapterTwelve();
    state().actBloodwardChapterTwelve("release-ankle");
    state().switchProfile(1);
    expect(state().bloodwardChapterTwelveRun).toBeNull();
    state().switchProfile(0);
    state().setGameState("story-hub");
    state().startBloodwardChapterTwelve();
    state().actBloodwardChapterTwelve("release-ankle");
    await useRunner.persist.rehydrate();
    expect(state().bloodwardChapterTwelveRun).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterTwelve();
    state().actBloodwardChapterTwelve("release-ankle");
    state().resetProfile(0);
    expect(state().bloodwardChapterTwelveRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterElevenReceipt).toBeNull();
  });
});

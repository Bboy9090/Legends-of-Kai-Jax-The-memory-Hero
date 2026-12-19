import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readChapterThirteenReceipt,
  SCHOOL_RULESET,
  advanceSchool,
  schoolComplete,
  newSchoolRun,
  type ChapterThirteenReceipt,
} from "./bloodwardChapterThirteen";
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
const { useRunner, hasBloodwardThroughEleven, hasBloodwardThroughTwelve } = await import("./stores/useRunner");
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
const before = (action: string) => {
  const index = school.indexOf(action);
  expect(index, `unknown test route action ${action}`).toBeGreaterThanOrEqual(0);
  return school.slice(0, index).reduce(advanceSchool, newSchoolRun());
};
const complete = () => school.reduce(advanceSchool, newSchoolRun());
const receipt = (actions: string[] = school): ChapterThirteenReceipt => ({ ruleset: SCHOOL_RULESET, actions });
const chapterNames = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"] as const;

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

function finishSchool() {
  school.forEach(state().actBloodwardChapterThirteen);
  expect(state().bloodwardChapterThirteenRun?.phase).toBe("complete");
  expect(saved().profiles[0].bloodwardChapterThirteenReceipt).toEqual(receipt());
}

describe("Bloodward · School for Registered Blood", () => {
  it("preserves their own identities, distinguishes cover records from blood, and respects Nemi's student-only boundary", () => {
    const initial = newSchoolRun();
    expect(initial.records.coverRead).toBe(false);
    expect(initial.records.permissionConfirmed).toBe(false);
    expect(before("front-arch").records).toMatchObject({ coverRead: true, permissionConfirmed: true,
      coverName: "KAISON QUILL", documentedGuardian: "bird", identitiesSeparate: true });
    expect(before("kai-provisional").intake.amberRespected).toBe(true);
    expect(before("jax-reader").intake).toMatchObject({ kaiPlacement: "provisional", failedTerminal: false });
    expect(before("nemi-intervenes").intake).toMatchObject({ failedTerminal: true,
      symbols: ["crossed-fang", "storm-crown", "ember-shield", "open-web-eye"] });
    expect(before("respect-student-only").intake.studentOnly).toBe(false);
    const result = complete();
    expect(result.records.frontArch).toBe(true);
    expect(result.intake).toMatchObject({ teacher: "Nemi", studentOnly: true, guardianWait: "fourth-bell" });
    expect(schoolComplete({ ...result, records: { ...result.records, identitiesSeparate: false } })).toBe(false);
    expect(schoolComplete({ ...result, intake: { ...result.intake, studentOnly: false } })).toBe(false);
  });

  it("records the unfair assessment and seven selected children without making memory intrusion legitimate", () => {
    const beforeRead = before("kai-reading");
    expect(beforeRead.classroom).toMatchObject({ assignmentQuestioned: true, appealReliable: false, corrections: 0 });
    expect(before("meal-segregation").classroom).toMatchObject({ corrections: 2, kaiResult: "advanced", jaxAssessment: "rail-routes" });
    const beforeMemory = before("memory-contact");
    expect(beforeMemory.lunch).toMatchObject({ segregated: true, intakeChildren: 7, categories: ["strength", "endurance", "docility", "transfer-suitability"],
      chosenNamesCount: 7, route: "Ironvein", memoryContact: false, unauthorizedReading: false });
    const actualRead = before("acknowledge-reading");
    expect(actualRead.lunch).toMatchObject({ memoryContact: true, unauthorizedReading: true, selectionEvidence: true, withdrawal: true, acknowledgment: false });
    const result = complete();
    expect(result.lunch).toMatchObject({ unauthorizedReading: true, withdrawal: true, acknowledgment: true });
    expect(schoolComplete({ ...result, lunch: { ...result.lunch, acknowledgment: false } })).toBe(false);
    expect(schoolComplete({ ...result, lunch: { ...result.lunch, unauthorizedReading: false } })).toBe(false);
  });

  it("records six independent refusals, one lineage-resolution refusal and no premature revolution", () => {
    for (let n = 1; n <= 6; n++) {
      const run = before(`refuse-${n}`);
      expect(run.compliance.refusals).toBe(n - 1);
      const next = advanceSchool(run, `refuse-${n}`);
      expect(next.compliance.refusals).toBe(n);
      expect(next.compliance.seventhRefused).toBe(false);
      expect(advanceSchool(next, `refuse-${n}`)).toBe(next);
    }
    const refused = before("scanner-current");
    expect(refused.compliance).toMatchObject({ refusals: 6, seventhRefused: true, panelFailure: false, doorsUnlocked: false, dividerRetracted: false, alarm: false });
    expect(before("stop-celebration").compliance).toMatchObject({ panelFailure: true, doorsUnlocked: true, dividerRetracted: true, alarm: true, celebrationStopped: false });
    const beforeBlack = before("surveillance-black");
    expect(beforeBlack.compliance).toMatchObject({ celebrationStopped: true, borynEntry: "unlocked", evidenceShown: true, relayRemoved: false });
    const wrong = advanceSchool(beforeBlack, "wrong-risk");
    expect(wrong.actions).toEqual(beforeBlack.actions);
    expect(wrong.step).toBe(beforeBlack.step);
    expect(wrong.phase).toBe("active");
    expect(advanceSchool(wrong, "surveillance-black").compliance.risk).toBe("black");
    const result = complete();
    expect(result.compliance).toMatchObject({ risk: "black", relayRemoved: true, teacherPromise: true });
    expect(schoolComplete({ ...result, compliance: { ...result.compliance, refusals: 5 } })).toBe(false);
    expect(schoolComplete({ ...result, compliance: { ...result.compliance, relayRemoved: false } })).toBe(false);
  });

  it("requires distinct mechanism-bound work and collective witnesses for all seven rescued children", () => {
    const beforeKai = before("lock-mechanism");
    expect(beforeKai.rescue).toMatchObject({ kaiThread: false, jaxSpark: false, childrenRescued: 0, vanEmpty: false });
    expect(advanceSchool(beforeKai, "release-spark")).toBe(beforeKai);
    const beforeJax = before("release-spark");
    expect(beforeJax.rescue).toMatchObject({ memoryScope: "mechanism-and-prior-handlers", kaiThread: true, jaxSpark: false, childrenRescued: 0 });
    expect(before("residents").rescue).toMatchObject({ kaiThread: true, jaxSpark: true, childrenRescued: 0 });
    const result = complete();
    expect(result.rescue).toMatchObject({ memoryScope: "mechanism-and-prior-handlers", kaiThread: true, jaxSpark: true,
      collectiveWitnesses: 40, neighbors: ["Auntie Venn", "Tamo’s mother", "four neighbors"], childrenRescued: 7,
      vanEmpty: true, fourthBellReturn: true, expulsion: "threatened" });
    expect(schoolComplete({ ...result, rescue: { ...result.rescue, kaiThread: false } })).toBe(false);
    expect(schoolComplete({ ...result, rescue: { ...result.rescue, jaxSpark: false } })).toBe(false);
    expect(schoolComplete({ ...result, rescue: { ...result.rescue, childrenRescued: 6 } })).toBe(false);
    expect(schoolComplete({ ...result, rescue: { ...result.rescue, collectiveWitnesses: 0 } })).toBe(false);
  });

  it("keeps labels and evidence personal and accepts surrendered trays only from volunteers", () => {
    const beforeLabel = before("kai-dl");
    expect(beforeLabel.evidence).toMatchObject({ codes: { Senn: "Q-2", Hollen: "S-1", Orri: "N-4" },
      rationsConfirmed: true, highComplianceRejected: true, kaiCode: null, jaxCode: null, ownOnly: true });
    expect(before("jax-dl").evidence).toMatchObject({ kaiCode: "D-L", jaxCode: null });
    expect(before("hollen-volunteers").evidence).toMatchObject({ kaiCode: "D-L", jaxCode: "D-L", wrapped: true, volunteers: [] });
    expect(before("collect-trays").evidence.volunteers).toEqual(["Hollen", "Senn", "Orri"]);
    const result = complete();
    expect(result.evidence).toMatchObject({ trayCount: 26, namesPosted: true, reports: 4,
      volunteers: ["Hollen", "Senn", "Orri"], ownOnly: true });
    expect(schoolComplete({ ...result, evidence: { ...result.evidence, trayCount: 25 } })).toBe(false);
    expect(schoolComplete({ ...result, evidence: { ...result.evidence, volunteers: ["Hollen", "Senn"] } })).toBe(false);
    expect(schoolComplete({ ...result, evidence: { ...result.evidence, ownOnly: false } })).toBe(false);
  });

  it("requires the ethics and voluntary-object coda; rescue is not chapter settlement", () => {
    expect(schoolComplete(before("memory-law"))).toBe(false);
    expect(before("name-game").aftermath.memoryLaw).toBe("NECESSITY MUST BE EXPLAINED. GOOD RESULTS DO NOT ERASE THE COST.");
    expect(before("seli-entry").aftermath).toMatchObject({ game: "Name Everything Wrong", kaiInitialRefusal: true, seliEntry: false });
    expect(before("objects-assignment").aftermath).toMatchObject({ seliEntry: true, kaiEdited: true });
    expect(before("jax-refuses").aftermath.assignments).toEqual(["Hollen: security collar", "Senn: clay whistle", "Rikka: scorched spoon"]);
    expect(before("kai-cup").aftermath).toMatchObject({ jaxRefusal: true, kaiCup: false });
    const coda = before("end-assignment");
    expect(coda.aftermath).toMatchObject({ kaiCup: true, earlyEnd: false });
    expect(coda.phase).toBe("active");
    expect(schoolComplete(coda)).toBe(false);
    expect(readChapterThirteenReceipt(receipt(school.slice(0, -1)))).toBeNull();
    const result = advanceSchool(coda, "end-assignment");
    expect(result.phase).toBe("complete");
    expect(result.aftermath.earlyEnd).toBe(true);
    expect(result.actions).toEqual(school);
    expect(schoolComplete(result)).toBe(true);
    expect(readChapterThirteenReceipt(receipt())).toEqual(receipt());
    expect(advanceSchool(result, "end-assignment")).toBe(result);
    expect(schoolComplete({ ...result, aftermath: { ...result.aftermath, memoryLaw: null } })).toBe(false);
    expect(schoolComplete({ ...result, aftermath: { ...result.aftermath, jaxRefusal: false } })).toBe(false);
  });

  it("does not award partial, out-of-order or duplicate actions, and all unsafe decisions fail closed", () => {
    for (let i = 0; i < school.length; i++) {
      const current = before(school[i]);
      expect(advanceSchool(current, "not-a-school-action")).toBe(current);
      if (i + 1 < school.length) expect(advanceSchool(current, school[i + 1])).toBe(current);
      const left = advanceSchool(current, "leave");
      expect(left.phase, school[i]).toBe("left");
      expect(schoolComplete(left)).toBe(false);
      expect(advanceSchool(left, school[i])).toBe(left);
    }
    for (const [expected, unsafe] of [
      ["read-records", "claim-cover-truth"], ["respect-student-only", "force-entry"],
      ["question-assignment", "declare-destiny"], ["acknowledge-reading", "justify-memory"],
      ["reject-resolution", "accept-resolution"], ["stop-celebration", "celebrate-victory"],
      ["lock-mechanism", "read-children"], ["hollen-volunteers", "force-tray"],
      ["kai-refuses", "force-identity"], ["jax-refuses", "force-object"],
    ]) {
      const failed = advanceSchool(before(expected), unsafe);
      expect(failed.phase, unsafe).toBe("defeat");
      expect(schoolComplete(failed)).toBe(false);
      expect(advanceSchool(failed, expected)).toBe(failed);
    }
  });

  it("replays receipt actions and rejects malformed, skipped, reordered, duplicate, substituted or trailing histories", () => {
    for (const invalid of [
      null, {}, { ruleset: "foreign-chapter", actions: school },
      { ruleset: SCHOOL_RULESET, actions: "complete" },
      { ruleset: SCHOOL_RULESET, actions: [null] }, { ruleset: SCHOOL_RULESET, actions: [42] },
      { ruleset: SCHOOL_RULESET, complete: true }, receipt([...school, "end-assignment"]), receipt(["leave", ...school]),
    ]) expect(readChapterThirteenReceipt(invalid)).toBeNull();
    for (let i = 0; i < school.length; i++) {
      expect(readChapterThirteenReceipt(receipt(school.filter((_, j) => i !== j))), "omit " + school[i]).toBeNull();
      expect(readChapterThirteenReceipt(receipt(school.map((a, j) => i === j ? "unknown" : a))), "replace " + school[i]).toBeNull();
      expect(readChapterThirteenReceipt(receipt([...school.slice(0, i), school[i], ...school.slice(i)])), "duplicate " + school[i]).toBeNull();
      if (i + 1 < school.length) {
        const swapped = [...school];
        [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
        expect(readChapterThirteenReceipt(receipt(swapped)), "reorder " + school[i]).toBeNull();
      }
    }
  });

  it("cannot unlock from legacy missions, campaign flags or a thirteenth receipt without its twelve predecessors", async () => {
    state().setMissionCompleted("ashblock_story_m1");
    state().setCampaignCompleted("final-boss");
    state().startBloodwardChapterThirteen();
    expect(state().bloodwardChapterThirteenRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
    const envelope = JSON.parse(memory.get("kai-jax-save")!);
    envelope.state.profiles[0].bloodwardChapterThirteenReceipt = receipt();
    memory.set("kai-jax-save", JSON.stringify(envelope));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
    expect(hasBloodwardThroughTwelve(state().profiles[0])).toBe(false);
  });

  it("settles only after the final action and retains exactly the first active-profile receipt without legacy rewards", async () => {
    enterSchool();
    const previous = structuredClone(state().profiles);
    school.slice(0, -1).forEach(state().actBloodwardChapterThirteen);
    expect(saved().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
    state().actBloodwardChapterThirteen("end-assignment");
    const wanted = structuredClone(previous);
    wanted[0] = { ...previous[0], bloodwardChapterThirteenReceipt: receipt() };
    expect(saved().profiles).toEqual(wanted);
    await useRunner.persist.rehydrate();
    expect(state().profiles).toEqual(wanted);
    expect(state().bloodwardChapterThirteenRun).toBeNull();

    state().setGameState("story-hub");
    state().startBloodwardChapterThirteen();
    state().actBloodwardChapterThirteen("leave");
    expect(saved().profiles).toEqual(wanted);
    state().setGameState("story-hub");
    state().startBloodwardChapterThirteen();
    finishSchool();
    expect(saved().profiles).toEqual(wanted);

    state().switchProfile(1);
    state().setGameState("story-hub");
    state().startBloodwardChapterThirteen();
    expect(state().bloodwardChapterThirteenRun).toBeNull();
    expect(state().profiles).toEqual(wanted);
  });

  it("rejects every damaged predecessor on hydration and an isolated receipt copied into another profile", async () => {
    enterSchool();
    finishSchool();
    const good = memory.get("kai-jax-save")!;
    for (const name of chapterNames) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0]["bloodwardChapter" + name + "Receipt"] = null;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterThirteenReceipt, name).toBeNull();
      expect(hasBloodwardThroughTwelve(state().profiles[0]), name).toBe(false);
      state().setGameState("story-hub");
      state().startBloodwardChapterThirteen();
      expect(state().bloodwardChapterThirteenRun, name).toBeNull();
    }
    for (const forged of [{ ruleset: SCHOOL_RULESET, actions: ["end-assignment"], complete: true }, undefined]) {
      const envelope = JSON.parse(good);
      envelope.state.profiles[0].bloodwardChapterThirteenReceipt = forged;
      memory.set("kai-jax-save", JSON.stringify(envelope));
      await useRunner.persist.rehydrate();
      expect(state().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
      expect(state().profiles[0].bloodwardChapterTwelveReceipt?.actions).toEqual(shelter);
    }
    const foreign = JSON.parse(good);
    foreign.state.profiles[1].bloodwardChapterThirteenReceipt = foreign.state.profiles[0].bloodwardChapterThirteenReceipt;
    memory.set("kai-jax-save", JSON.stringify(foreign));
    await useRunner.persist.rehydrate();
    expect(state().profiles[0].bloodwardChapterThirteenReceipt).toEqual(receipt());
    expect(state().profiles[1].bloodwardChapterThirteenReceipt).toBeNull();
    // Local replay verifies consistency, not authentication: a *whole* copied valid chain is not claimed to be detectable.
  });

  it("supports defeat retry, respects voluntary departure and never awards a failed history", () => {
    enterSchool();
    school.slice(0, school.indexOf("respect-student-only")).forEach(state().actBloodwardChapterThirteen);
    state().actBloodwardChapterThirteen("force-entry");
    expect(state().bloodwardChapterThirteenRun?.phase).toBe("defeat");
    school.forEach(state().actBloodwardChapterThirteen);
    expect(saved().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
    state().retryBloodwardChapterThirteen();
    expect(state().bloodwardChapterThirteenRun?.step).toBe(0);
    school.slice(0, school.indexOf("jax-refuses")).forEach(state().actBloodwardChapterThirteen);
    state().actBloodwardChapterThirteen("leave");
    expect(state().bloodwardChapterThirteenRun?.phase).toBe("left");
    state().retryBloodwardChapterThirteen();
    expect(state().bloodwardChapterThirteenRun?.phase).toBe("left");
    school.forEach(state().actBloodwardChapterThirteen);
    expect(saved().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
    expect(saved().profiles[0].bloodwardChapterTwelveReceipt.actions).toEqual(shelter);
  });

  it("revalidates predecessors before action, retry and settlement, not just launch", () => {
    enterSchool();
    school.slice(0, -1).forEach(state().actBloodwardChapterThirteen);
    const pending = state().bloodwardChapterThirteenRun;
    const valid = state().profiles;
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterTwelveReceipt: null }, valid[1], valid[2]] });
    state().actBloodwardChapterThirteen("end-assignment");
    expect(state().bloodwardChapterThirteenRun).toBe(pending);
    expect(state().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();

    useRunner.setState({ profiles: valid });
    state().setGameState("story-hub");
    state().startBloodwardChapterThirteen();
    state().actBloodwardChapterThirteen("claim-cover-truth");
    expect(state().bloodwardChapterThirteenRun?.phase).toBe("defeat");
    useRunner.setState({ profiles: [{ ...valid[0], bloodwardChapterFiveReceipt: null }, valid[1], valid[2]] });
    state().retryBloodwardChapterThirteen();
    expect(state().bloodwardChapterThirteenRun?.phase).toBe("defeat");
  });

  it("discards unfinished runtime on navigation, profile switch, hydration and reset", async () => {
    enterSchool();
    state().actBloodwardChapterThirteen("read-records");
    state().setGameState("story-hub");
    expect(state().bloodwardChapterThirteenRun).toBeNull();
    state().startBloodwardChapterThirteen();
    state().actBloodwardChapterThirteen("read-records");
    state().switchProfile(1);
    expect(state().bloodwardChapterThirteenRun).toBeNull();
    state().switchProfile(0);
    state().setGameState("story-hub");
    state().startBloodwardChapterThirteen();
    state().actBloodwardChapterThirteen("read-records");
    await useRunner.persist.rehydrate();
    expect(state().bloodwardChapterThirteenRun).toBeNull();
    state().setGameState("story-hub");
    state().startBloodwardChapterThirteen();
    state().actBloodwardChapterThirteen("read-records");
    state().resetProfile(0);
    expect(state().bloodwardChapterThirteenRun).toBeNull();
    expect(state().profiles[0].bloodwardChapterThirteenReceipt).toBeNull();
    expect(state().profiles[0].bloodwardChapterTwelveReceipt).toBeNull();
  });
});

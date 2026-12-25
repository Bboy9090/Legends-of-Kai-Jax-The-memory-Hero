/**
 * Linear Bloodward story (owner direction, 2026-12-24): the chapters no longer ask
 * the player to pick between options. Each screen shows the story beat and one
 * Continue button that plays the canonical next step.
 *
 * The chapter rules, text and save receipts are unchanged. For each chapter this
 * module searches the chapter's own reducer, over the same options the screen used
 * to offer, for the shortest route to completion, and returns its next step. Failure
 * branches are never taken, so a chapter can no longer be lost by a wrong pick.
 */
import { CHAPTER_ONE_BEATS, advanceChapterOne, isChapterOneReceipt, type ChapterOneRun } from "./bloodwardChapterOne";
import { COURTYARD_ROSTER, advanceCourtyard, type BattleAction, type CourtyardRun } from "./bloodwardChapterTwo";
import { HEARING_BEATS, advanceHearing, hearingComplete, type HearingRun } from "./bloodwardChapterThree";
import { advanceRescue, rescueChoices, rescueComplete, type RescueRun } from "./bloodwardChapterFour";
import { advanceHighRoad, highRoadChoices, highRoadComplete, type HighRoadRun } from "./bloodwardChapterFive";
import { advanceWarning, warningComplete, warningScene, type WarningRun } from "./bloodwardChapterSix";
import { advanceCamp, campComplete, campScene, type CampRun } from "./bloodwardChapterSeven";
import { advanceOath, oathComplete, oathScene, type OathRun } from "./bloodwardChapterEight";
import { advanceDrill, drillComplete, drillScene, type DrillRun } from "./bloodwardChapterNine";
import { advanceLoft, loftComplete, loftScene, type LoftRun } from "./bloodwardChapterTen";
import { advanceHousehold, householdComplete, householdScene, type HouseholdRun } from "./bloodwardChapterEleven";
import { advanceShelter, shelterComplete, shelterScene, type ShelterRun } from "./bloodwardChapterTwelve";
import { advanceSchool, schoolComplete, schoolScene, type SchoolRun } from "./bloodwardChapterThirteen";
import { advanceTraining, trainingComplete, trainingScene, type TrainingRun } from "./bloodwardChapterFourteen";
import { advanceHiddenArms, hiddenArmsComplete, hiddenArmsScene, type HiddenArmsRun } from "./bloodwardChapterFifteen";

export interface LinearStep<A> {
  action: A;
  /** The canonical step's text, shown as narration above Continue. */
  label: string;
}

interface Option<A> { action: A; label: string }

interface ChapterRules<R, A> {
  options: (run: R) => Option<A>[];
  advance: (run: R, action: A) => R;
  complete: (run: R) => boolean;
  /** Optional state key; defaults to the run minus narration with the log reduced to its length. */
  key?: (run: R) => string;
}

const MAX_STATES = 60_000;

/** Run state with the action log reduced to its length and narration dropped, so equivalent states merge. */
function stateKey(run: unknown): string {
  return JSON.stringify(run, (key, value) =>
    key === "message" ? undefined : key === "actions" && Array.isArray(value) ? value.length : value);
}

/** Breadth-first search for the shortest route from `start` to completion. */
export function solveLinearRoute<R, A>(start: R, rules: ChapterRules<R, A>): LinearStep<A>[] | null {
  if (rules.complete(start)) return [];
  type Node = { run: R; parent: Node | null; step: LinearStep<A> | null };
  const queue: Node[] = [{ run: start, parent: null, step: null }];
  const keyOf = rules.key ?? stateKey;
  const seen = new Set([keyOf(start)]);
  for (let head = 0; head < queue.length && seen.size < MAX_STATES; head++) {
    const node = queue[head];
    for (const option of rules.options(node.run)) {
      const next = rules.advance(node.run, option.action);
      if (next === node.run) continue;
      const child: Node = { run: next, parent: node, step: { action: option.action, label: option.label } };
      if (rules.complete(next)) {
        const route: LinearStep<A>[] = [];
        for (let n: Node | null = child; n?.step; n = n.parent) route.unshift(n.step);
        return route;
      }
      const key = keyOf(next);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(child);
    }
  }
  return null;
}

/**
 * Key for tactical chapters where a wrong move only costs stamina and adds a log
 * entry: states with the same objectives merge, and breadth-first order keeps the
 * shortest (least-damaging) route to each.
 */
const objectiveKey = (run: unknown) =>
  JSON.stringify(run, (key, value) => (["actions", "message", "kai", "jax", "boryn"].includes(key) ? undefined : value));

const routeCache = new WeakMap<object, LinearStep<unknown>[] | null>();

function nextStep<R extends object, A>(run: R | null | undefined, rules: ChapterRules<R, A>): LinearStep<A> | null {
  if (!run) return null;
  if (!routeCache.has(run)) routeCache.set(run, solveLinearRoute(run, rules) as LinearStep<unknown>[] | null);
  const route = routeCache.get(run) as LinearStep<A>[] | null;
  return route?.[0] ?? null;
}

const fromScene = <R,>(scene: (run: R) => { choices: { id: string; label: string }[] }) =>
  (run: R) => scene(run).choices.map((c) => ({ action: c.id, label: c.label }));
const fromChoices = <R,>(choices: (run: R) => { id: string; label: string }[]) =>
  (run: R) => choices(run).map((c) => ({ action: c.id, label: c.label }));

const ENEMY_NAME = Object.fromEntries(COURTYARD_ROSTER.map((e) => [e.id, e.name]));
const COURTYARD_ROUTE: BattleAction[] = [
  { kind: "intervene" },
  { kind: "kai-bind", target: "brask" }, { kind: "jax-counter", target: "brask" },
  { kind: "kai-bind", target: "hyena-one" }, { kind: "jax-counter", target: "hyena-one" },
  { kind: "kai-bind", target: "brask" }, { kind: "jax-counter", target: "brask" },
  { kind: "kai-bind", target: "tell" }, { kind: "jax-counter", target: "tell" },
  { kind: "kai-bind", target: "hyena-two" }, { kind: "jax-counter", target: "hyena-two" },
  { kind: "kai-bind", target: "goat" }, { kind: "jax-counter", target: "goat" },
  { kind: "kai-bind", target: "goat" },
  { kind: "give-statements" },
];
const COURTYARD_VERB: Record<string, string> = {
  "kai-strike": "Kai strikes",
  "jax-strike": "Jax strikes",
  "kai-bind": "Kai sets up silk on",
  "jax-counter": "Jax lands the paired counter on",
};

export const BLOODWARD_RULES = {
  one: {
    options: (r: ChapterOneRun) => (CHAPTER_ONE_BEATS[r.choices.length]?.choices ?? []).map((c) => ({ action: c.id, label: c.label })),
    advance: advanceChapterOne,
    complete: (r: ChapterOneRun) => !r.failure && isChapterOneReceipt(r.choices),
  } satisfies ChapterRules<ChapterOneRun, string>,
  two: {
    // The courtyard fight has too many states to search, so Continue plays the
    // certified route from the chapter tests: Kai sets up silk, Jax lands the paired
    // counter, target by target. Off-route runs fall back to the same pairing rule.
    options: (r: CourtyardRun): Option<BattleAction>[] => {
      const label = (a: BattleAction) =>
        "target" in a ? `${COURTYARD_VERB[a.kind]} ${ENEMY_NAME[a.target]}` : a.kind === "intervene" ? "Jax steps in to help Kai" : "Give separate statements to Ossa";
      const onRoute = r.actions.every((a, i) => JSON.stringify(a) === JSON.stringify(COURTYARD_ROUTE[i]));
      const scripted = onRoute ? COURTYARD_ROUTE[r.actions.length] : undefined;
      if (scripted) return [{ action: scripted, label: label(scripted) }];
      if (r.phase === "decision") return [{ action: { kind: "intervene" }, label: label({ kind: "intervene" }) }];
      if (r.phase === "aftermath") return [{ action: { kind: "give-statements" }, label: label({ kind: "give-statements" }) }];
      if (r.phase !== "battle") return [];
      const target = r.mark ?? r.enemies.find((e) => e.health > 0)?.id;
      if (!target) return [];
      const action: BattleAction = { kind: r.mark ? "jax-counter" : "kai-bind", target };
      return [{ action, label: label(action) }];
    },
    advance: (r: CourtyardRun, a: BattleAction) => advanceCourtyard(r, a),
    complete: (r: CourtyardRun) => r.phase === "complete",
  } satisfies ChapterRules<CourtyardRun, BattleAction>,
  three: {
    options: (r: HearingRun) => (HEARING_BEATS[r.actions.length]?.choices ?? []).map((c) => ({ action: c.id, label: c.label })),
    advance: (r: HearingRun, a: string) => advanceHearing(r, a),
    complete: hearingComplete,
  } satisfies ChapterRules<HearingRun, string>,
  four: { options: fromChoices(rescueChoices), advance: (r: RescueRun, a: string) => advanceRescue(r, a), complete: rescueComplete, key: objectiveKey } satisfies ChapterRules<RescueRun, string>,
  five: { options: fromChoices(highRoadChoices), advance: (r: HighRoadRun, a: string) => advanceHighRoad(r, a), complete: highRoadComplete, key: objectiveKey } satisfies ChapterRules<HighRoadRun, string>,
  six: { options: fromScene(warningScene), advance: advanceWarning, complete: warningComplete } satisfies ChapterRules<WarningRun, string>,
  seven: { options: fromScene(campScene), advance: advanceCamp, complete: campComplete } satisfies ChapterRules<CampRun, string>,
  eight: { options: fromScene(oathScene), advance: advanceOath, complete: oathComplete } satisfies ChapterRules<OathRun, string>,
  nine: { options: fromScene(drillScene), advance: advanceDrill, complete: drillComplete } satisfies ChapterRules<DrillRun, string>,
  ten: { options: fromScene(loftScene), advance: advanceLoft, complete: loftComplete } satisfies ChapterRules<LoftRun, string>,
  eleven: { options: fromScene(householdScene), advance: advanceHousehold, complete: householdComplete } satisfies ChapterRules<HouseholdRun, string>,
  twelve: { options: fromScene(shelterScene), advance: advanceShelter, complete: shelterComplete } satisfies ChapterRules<ShelterRun, string>,
  thirteen: { options: fromScene(schoolScene), advance: advanceSchool, complete: schoolComplete } satisfies ChapterRules<SchoolRun, string>,
  fourteen: { options: fromScene(trainingScene), advance: advanceTraining, complete: trainingComplete } satisfies ChapterRules<TrainingRun, string>,
  fifteen: { options: fromScene(hiddenArmsScene), advance: advanceHiddenArms, complete: hiddenArmsComplete } satisfies ChapterRules<HiddenArmsRun, string>,
};

export type BloodwardChapterKey = keyof typeof BLOODWARD_RULES;

/** The canonical next step for an in-progress chapter run, or null when none remains. */
export function bloodwardNextStep<K extends BloodwardChapterKey>(
  chapter: K,
  run: Parameters<(typeof BLOODWARD_RULES)[K]["complete"]>[0] | null | undefined,
): LinearStep<Parameters<(typeof BLOODWARD_RULES)[K]["advance"]>[1]> | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- keyed union of per-chapter rule shapes
  return nextStep(run as any, BLOODWARD_RULES[chapter] as any) as any;
}

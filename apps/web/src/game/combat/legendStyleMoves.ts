import type { AttackType } from "./moveData";

export type StyleGrade = "D" | "C" | "B" | "A" | "S" | "SS" | "LEGEND";

export type LegendStyleMoveId =
  | "memory_claw_rush"
  | "storm_current_sweep"
  | "nine_tail_flash_cancel"
  | "bloodward_breaker"
  | "sovereign_rift_finale";

export interface LegendStyleMoveDef {
  readonly id: LegendStyleMoveId;
  readonly name: string;
  readonly command: string;
  readonly attackTypes: readonly AttackType[];
  readonly minGrade: StyleGrade;
  readonly basePoints: number;
  readonly synergyBonus: number;
  readonly staminaHint: number;
  readonly description: string;
}

export interface StyleGradeMeta {
  readonly grade: StyleGrade;
  readonly title: string;
  readonly accentHex: string;
  readonly badgeText: string;
  readonly damageMultiplier: number;
}

export interface StyleHitEvent {
  readonly attackType: AttackType;
  readonly attackTag?: string;
  readonly damage?: number;
  readonly counterHit?: boolean;
  readonly resonancePct?: number;
}

export interface LegendStyleState {
  readonly score: number;
  readonly grade: StyleGrade;
  readonly peakGrade: StyleGrade;
  readonly hitStreak: number;
  readonly decayTimerSec: number;
  readonly recentMoves: readonly string[];
  readonly uniqueMoveCount: number;
  readonly finisherUnlocked: boolean;
  readonly lastTriggeredLegendMove: LegendStyleMoveId | null;
}

export const LEGEND_STYLE_MOVES: readonly LegendStyleMoveDef[] = Object.freeze([
  Object.freeze({
    id: "memory_claw_rush",
    name: "Memory Claw Rush",
    command: "J, J, J",
    attackTypes: Object.freeze(["punch", "punch", "punch"] as const),
    minGrade: "D",
    basePoints: 25,
    synergyBonus: 10,
    staminaHint: 15,
    description: "Three-beat memory claw rush that anchors combo chains.",
  }),
  Object.freeze({
    id: "storm_current_sweep",
    name: "Storm Current Sweep",
    command: "J → K",
    attackTypes: Object.freeze(["punch", "kick"] as const),
    minGrade: "C",
    basePoints: 35,
    synergyBonus: 15,
    staminaHint: 18,
    description: "Light-to-kick velocity link that catches guarding foes.",
  }),
  Object.freeze({
    id: "nine_tail_flash_cancel",
    name: "Nine-Tail Flash Cancel",
    command: "J/K → L",
    attackTypes: Object.freeze(["kick", "special"] as const),
    minGrade: "B",
    basePoints: 50,
    synergyBonus: 20,
    staminaHint: 30,
    description: "Cancel active recovery into Memory Burst for rapid style escalation.",
  }),
  Object.freeze({
    id: "bloodward_breaker",
    name: "Bloodward Breaker",
    command: "Heavy → L",
    attackTypes: Object.freeze(["ultimate", "special"] as const),
    minGrade: "A",
    basePoints: 65,
    synergyBonus: 25,
    staminaHint: 40,
    description: "Super-armor guard shatter chained straight into a Bloodward surge.",
  }),
  Object.freeze({
    id: "sovereign_rift_finale",
    name: "Sovereign Rift Finale",
    command: "Style A+ & Resonance 100%",
    attackTypes: Object.freeze(["ultimate"] as const),
    minGrade: "A",
    basePoints: 120,
    synergyBonus: 35,
    staminaHint: 0,
    description: "Unleashes Bloodward, Storm Current, and Memory Weave as a Legend Finisher.",
  }),
]);

const GRADE_ORDER: readonly StyleGrade[] = ["D", "C", "B", "A", "S", "SS", "LEGEND"];

const GRADE_META_BY_KEY: Readonly<Record<StyleGrade, StyleGradeMeta>> = Object.freeze({
  D: Object.freeze({
    grade: "D",
    title: "Flicker Spark",
    accentHex: "#94a3b8",
    badgeText: "D • FLICKER",
    damageMultiplier: 1.0,
  }),
  C: Object.freeze({
    grade: "C",
    title: "Cruising Beat",
    accentHex: "#38bdf8",
    badgeText: "C • CRUISING",
    damageMultiplier: 1.03,
  }),
  B: Object.freeze({
    grade: "B",
    title: "Blazing Rhythm",
    accentHex: "#34d399",
    badgeText: "B • BLAZING",
    damageMultiplier: 1.06,
  }),
  A: Object.freeze({
    grade: "A",
    title: "Apex Weave",
    accentHex: "#a855f7",
    badgeText: "A • APEX",
    damageMultiplier: 1.1,
  }),
  S: Object.freeze({
    grade: "S",
    title: "Storm Sovereign",
    accentHex: "#f472b6",
    badgeText: "S • SOVEREIGN",
    damageMultiplier: 1.15,
  }),
  SS: Object.freeze({
    grade: "SS",
    title: "Supernova Pulse",
    accentHex: "#fb923c",
    badgeText: "SS • SUPERNOVA",
    damageMultiplier: 1.2,
  }),
  LEGEND: Object.freeze({
    grade: "LEGEND",
    title: "Memory Legend",
    accentHex: "#fbbf24",
    badgeText: "LEGEND • KAI-JAX",
    damageMultiplier: 1.25,
  }),
});

const MAX_STYLE_SCORE = 1000;
const BASE_DECAY_HOLD_SEC = 3.2;
const DECAY_RATE_PER_SEC = 55;

function clampNonNegFinite(value: number | undefined, fallback = 0): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.max(0, value);
}

function gradeRank(grade: StyleGrade): number {
  return GRADE_ORDER.indexOf(grade);
}

function higherGrade(a: StyleGrade, b: StyleGrade): StyleGrade {
  return gradeRank(a) >= gradeRank(b) ? a : b;
}

function matchesSuffix(recent: readonly string[], suffix: readonly AttackType[]): boolean {
  if (recent.length < suffix.length) return false;
  const start = recent.length - suffix.length;
  for (let i = 0; i < suffix.length; i += 1) {
    if (recent[start + i] !== suffix[i]) return false;
  }
  return true;
}

export function createLegendStyleState(): LegendStyleState {
  return {
    score: 0,
    grade: "D",
    peakGrade: "D",
    hitStreak: 0,
    decayTimerSec: 0,
    recentMoves: [],
    uniqueMoveCount: 0,
    finisherUnlocked: false,
    lastTriggeredLegendMove: null,
  };
}

export function resolveStyleGrade(rawScore: number): StyleGrade {
  const score = clampNonNegFinite(rawScore, 0);
  if (score >= 520) return "LEGEND";
  if (score >= 380) return "SS";
  if (score >= 260) return "S";
  if (score >= 170) return "A";
  if (score >= 100) return "B";
  if (score >= 45) return "C";
  return "D";
}

export function getStyleGradeMeta(grade: StyleGrade): StyleGradeMeta {
  return GRADE_META_BY_KEY[grade] ?? GRADE_META_BY_KEY.D;
}

export function deriveStyleGradeFromCombo(
  comboCount: number,
  comboDamage: number,
  resonancePct = 0,
): StyleGrade {
  const hits = clampNonNegFinite(comboCount, 0);
  const dmg = clampNonNegFinite(comboDamage, 0);
  const res = Math.min(100, clampNonNegFinite(resonancePct, 0));
  const syntheticScore = hits * 32 + dmg * 2.5 + (res >= 100 ? 60 : 0);
  return resolveStyleGrade(syntheticScore);
}

export function canTriggerLegendFinisher(
  state: LegendStyleState,
  resonancePct: number,
): boolean {
  const res = clampNonNegFinite(resonancePct, 0);
  return gradeRank(state.grade) >= gradeRank("A") && res >= 100;
}

export function recordStyleMoveHit(
  state: LegendStyleState,
  event: StyleHitEvent,
): LegendStyleState {
  const tag = event.attackTag ? `${event.attackType}:${event.attackTag}` : event.attackType;
  const damage = clampNonNegFinite(event.damage, 8);
  const resonance = Math.min(100, clampNonNegFinite(event.resonancePct, 0));

  const recentTagged = state.recentMoves;
  let repeatCount = 0;
  for (let i = recentTagged.length - 1; i >= 0; i -= 1) {
    if (recentTagged[i] === tag) {
      repeatCount += 1;
    } else {
      break;
    }
  }

  const nextWindow = [...recentTagged, tag].slice(-4);
  const distinctRecent = new Set(nextWindow).size;

  let freshnessMult = 1.0;
  if (repeatCount >= 2) {
    freshnessMult = 0.35;
  } else if (repeatCount === 1) {
    freshnessMult = 0.6;
  } else if (distinctRecent >= 3) {
    freshnessMult = 1.5;
  } else if (distinctRecent >= 2) {
    freshnessMult = 1.25;
  }

  const counterMult = event.counterHit ? 1.25 : 1.0;
  const rawGain = (18 + Math.min(40, damage)) * freshnessMult * counterMult;

  const baseTypeWindow: string[] = nextWindow.map((entry) => entry.split(":")[0] ?? entry);
  let matchedMove: LegendStyleMoveDef | null = null;

  for (const def of [...LEGEND_STYLE_MOVES].reverse()) {
    if (gradeRank(state.grade) < gradeRank(def.minGrade)) continue;
    if (def.id === "sovereign_rift_finale" && !canTriggerLegendFinisher(state, resonance)) {
      continue;
    }
    if (matchesSuffix(baseTypeWindow, def.attackTypes)) {
      matchedMove = def;
      break;
    }
  }

  const moveBonus = matchedMove ? matchedMove.synergyBonus : 0;
  const nextScore = Math.min(MAX_STYLE_SCORE, Math.round(state.score + rawGain + moveBonus));
  const nextGrade = resolveStyleGrade(nextScore);
  const nextPeak = higherGrade(state.peakGrade, nextGrade);

  const nextState: LegendStyleState = {
    score: nextScore,
    grade: nextGrade,
    peakGrade: nextPeak,
    hitStreak: state.hitStreak + 1,
    decayTimerSec: BASE_DECAY_HOLD_SEC,
    recentMoves: nextWindow,
    uniqueMoveCount: distinctRecent,
    finisherUnlocked: gradeRank(nextGrade) >= gradeRank("A") && resonance >= 100,
    lastTriggeredLegendMove: matchedMove ? matchedMove.id : state.lastTriggeredLegendMove,
  };

  return nextState;
}

export function decayLegendStyle(
  state: LegendStyleState,
  dtSec: number,
): LegendStyleState {
  const dt = clampNonNegFinite(dtSec, 0);
  if (dt === 0 || (state.score === 0 && state.decayTimerSec === 0)) {
    return state;
  }

  if (state.decayTimerSec > dt) {
    return {
      ...state,
      decayTimerSec: Number((state.decayTimerSec - dt).toFixed(4)),
    };
  }

  const excessDt = dt - state.decayTimerSec;
  const nextScore = Math.max(0, Math.round(state.score - excessDt * DECAY_RATE_PER_SEC));
  const nextGrade = resolveStyleGrade(nextScore);

  return {
    ...state,
    score: nextScore,
    grade: nextGrade,
    hitStreak: nextScore === 0 ? 0 : state.hitStreak,
    decayTimerSec: 0,
    recentMoves: nextScore === 0 ? [] : state.recentMoves,
    uniqueMoveCount: nextScore === 0 ? 0 : state.uniqueMoveCount,
    finisherUnlocked: nextScore > 0 && state.finisherUnlocked,
    lastTriggeredLegendMove: nextScore === 0 ? null : state.lastTriggeredLegendMove,
  };
}

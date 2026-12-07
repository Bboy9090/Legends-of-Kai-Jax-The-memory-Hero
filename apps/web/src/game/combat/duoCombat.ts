/**
 * Duo combat layer for adventure mode (Master Suite batch 1).
 *
 * Pure, deterministic rules for:
 *  - combo strings: a hit counter with a decay timer, plus named strings
 *    recognised from the light/heavy/skill sequence;
 *  - overhead counters: a counter window at the end of an enemy wind-up
 *    (the existing `telegraph` AI state), shown as a cue above the enemy;
 *  - four elemental forces (Pyraxis, Thryxen, Kar-Voth, Myrr'Kai) with live switching;
 *  - the Kai/Jax tag-team: a shared Duo Meter, partner swaps and a fusion
 *    finisher when the meter is full.
 *
 * Canon note: Kai (the warrior) and Jax (the scholar) are the brothers who fuse
 * into Kai-Jax; partner traits follow that split. The four forces use the
 * owner-confirmed canon names (see AshblockHeightsScript.ts echoes): Pyraxis
 * (offensive heat), Thryxen (temporal-cryo lock), Kar-Voth (arc/chain impact),
 * Myrr'Kai (spatial flow). Colours follow the canon portrait palette.
 *
 * Nothing here touches stores, timers or rendering. Runtime code executes the
 * returned verdicts.
 */

export type DuoPartner = "kai" | "jax";
export type ElementalForce = "pyraxis" | "thryxen" | "kar-voth" | "myrrkai";
/** L = light chain (light1-3), H = heavy, S = skill. */
export type AttackToken = "L" | "H" | "S";
export type CounterVerdict = "success" | "early" | "no-target";

export const ELEMENTAL_FORCES: readonly ElementalForce[] = Object.freeze([
  "pyraxis",
  "thryxen",
  "kar-voth",
  "myrrkai",
]);

export interface ElementProfile {
  id: ElementalForce;
  label: string;
  color: string;
  /** Multiplies hit damage. */
  damageMultiplier: number;
  /** Extra enemy stun (seconds) on hit. */
  stunBonusSec: number;
  /** Push the struck enemy away from the player by this many units. */
  knockback: number;
  /** Fraction of the hit's damage that arcs to one other nearby enemy. */
  chainFraction: number;
  chainRange: number;
}

export const ELEMENT_PROFILES: Readonly<Record<ElementalForce, ElementProfile>> = Object.freeze({
  // Pyraxis: offensive heat (damage).
  pyraxis: Object.freeze({
    id: "pyraxis", label: "Pyraxis", color: "#ff8a3d",
    damageMultiplier: 1.25, stunBonusSec: 0, knockback: 0, chainFraction: 0, chainRange: 0,
  }),
  // Thryxen: temporal-cryo lock (longer stun).
  thryxen: Object.freeze({
    id: "thryxen", label: "Thryxen", color: "#3dd6ff",
    damageMultiplier: 1, stunBonusSec: 0.45, knockback: 0, chainFraction: 0, chainRange: 0,
  }),
  // Kar-Voth: arc/chain impact to a nearby enemy.
  "kar-voth": Object.freeze({
    id: "kar-voth", label: "Kar-Voth", color: "#d44a4a",
    damageMultiplier: 1, stunBonusSec: 0, knockback: 0, chainFraction: 0.4, chainRange: 3.5,
  }),
  // Myrr'Kai: spatial flow (knockback).
  myrrkai: Object.freeze({
    id: "myrrkai", label: "Myrr'Kai", color: "#b76dff",
    damageMultiplier: 0.95, stunBonusSec: 0, knockback: 1.8, chainFraction: 0, chainRange: 0,
  }),
});

export interface PartnerProfile {
  id: DuoPartner;
  label: string;
  damageMultiplier: number;
  /** Seconds added to the counter window (Jax reads attacks earlier). */
  counterWindowBonusSec: number;
  meterGainMultiplier: number;
}

export const PARTNER_PROFILES: Readonly<Record<DuoPartner, PartnerProfile>> = Object.freeze({
  kai: Object.freeze({
    id: "kai", label: "Kai", damageMultiplier: 1.15, counterWindowBonusSec: 0, meterGainMultiplier: 1,
  }),
  jax: Object.freeze({
    id: "jax", label: "Jax", damageMultiplier: 1, counterWindowBonusSec: 0.12, meterGainMultiplier: 1.2,
  }),
});

export interface ComboStringDef {
  id: string;
  name: string;
  sequence: readonly AttackToken[];
  damageBonus: number;
}

/** Longest first so the most specific string wins. */
export const COMBO_STRINGS: readonly ComboStringDef[] = Object.freeze([
  Object.freeze({ id: "rising-breaker", name: "Rising Breaker", sequence: Object.freeze(["L", "L", "L", "H"] as AttackToken[]), damageBonus: 1.35 }),
  Object.freeze({ id: "triple-strike", name: "Triple Strike", sequence: Object.freeze(["L", "L", "L"] as AttackToken[]), damageBonus: 1.15 }),
  Object.freeze({ id: "force-burst", name: "Force Burst", sequence: Object.freeze(["L", "L", "S"] as AttackToken[]), damageBonus: 1.3 }),
  Object.freeze({ id: "guard-crush", name: "Guard Crush", sequence: Object.freeze(["H", "S"] as AttackToken[]), damageBonus: 1.25 }),
]);

export const DUO_TUNING = Object.freeze({
  comboDropSec: 2.0,
  comboDamagePerHit: 0.03,
  comboDamageCap: 1.45,
  sequenceMemory: 4,
  meterMax: 100,
  meterPerHit: 4,
  meterPerString: 8,
  meterPerCounter: 18,
  /** Counter window = the last N seconds of an enemy wind-up. */
  counterWindowSec: 0.38,
  counterRange: 4.5,
  counterDamage: 14,
  counterStunSec: 1.1,
  counterInvulnSec: 0.4,
  /** Lockout after a mistimed counter so the button cannot be mashed. */
  counterWhiffLockoutSec: 0.45,
  tagCooldownSec: 1.5,
  tagAssistSec: 1.2,
  tagAssistDamageBonus: 1.4,
  elementCooldownSec: 0.6,
  finisherDamage: 60,
  finisherRange: 6,
  finisherInvulnSec: 1.0,
  feedbackSec: 1.1,
});

export interface DuoCombatState {
  partner: DuoPartner;
  element: ElementalForce;
  comboCount: number;
  comboTimer: number;
  sequence: AttackToken[];
  lastString: string | null;
  meter: number;
  tagCooldown: number;
  tagAssistTimer: number;
  elementCooldown: number;
  counterLockout: number;
  lastCounter: CounterVerdict | null;
  feedbackTimer: number;
  countersLanded: number;
  finishersFired: number;
}

export function initialDuoState(partner: DuoPartner = "kai"): DuoCombatState {
  return {
    partner,
    element: "pyraxis",
    comboCount: 0,
    comboTimer: 0,
    sequence: [],
    lastString: null,
    meter: 0,
    tagCooldown: 0,
    tagAssistTimer: 0,
    elementCooldown: 0,
    counterLockout: 0,
    lastCounter: null,
    feedbackTimer: 0,
    countersLanded: 0,
    finishersFired: 0,
  };
}

function clampMeter(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(DUO_TUNING.meterMax, value));
}

function down(value: number, dt: number): number {
  return Math.max(0, value - dt);
}

export function tickDuo(state: DuoCombatState, dtSec: number): DuoCombatState {
  const dt = Number.isFinite(dtSec) && dtSec > 0 ? dtSec : 0;
  if (dt === 0) return state;
  const comboTimer = down(state.comboTimer, dt);
  const dropped = state.comboCount > 0 && comboTimer === 0;
  const feedbackTimer = down(state.feedbackTimer, dt);
  return {
    ...state,
    comboTimer,
    comboCount: dropped ? 0 : state.comboCount,
    sequence: dropped ? [] : state.sequence,
    lastString: feedbackTimer === 0 ? null : state.lastString,
    lastCounter: feedbackTimer === 0 ? null : state.lastCounter,
    feedbackTimer,
    tagCooldown: down(state.tagCooldown, dt),
    tagAssistTimer: down(state.tagAssistTimer, dt),
    elementCooldown: down(state.elementCooldown, dt),
    counterLockout: down(state.counterLockout, dt),
  };
}

export function comboDamageMultiplier(comboCount: number): number {
  const hits = Math.max(0, Math.floor(comboCount));
  return Math.min(DUO_TUNING.comboDamageCap, 1 + hits * DUO_TUNING.comboDamagePerHit);
}

export function matchComboString(sequence: readonly AttackToken[]): ComboStringDef | null {
  for (const def of COMBO_STRINGS) {
    const n = def.sequence.length;
    if (sequence.length < n) continue;
    const tail = sequence.slice(sequence.length - n);
    if (tail.every((token, i) => token === def.sequence[i])) return def;
  }
  return null;
}

export function attackTokenFor(attackType: string | null | undefined): AttackToken | null {
  if (!attackType) return null;
  if (attackType.startsWith("light") || attackType === "punch" || attackType === "kick") return "L";
  if (attackType === "heavy" || attackType === "ultimate") return "H";
  if (attackType === "skill" || attackType === "special") return "S";
  return null;
}

export interface AttackHitResult {
  state: DuoCombatState;
  /** Multiply the move's base damage by this. */
  damageMultiplier: number;
  comboString: ComboStringDef | null;
  element: ElementProfile;
}

/**
 * Register one attack that connected with `hitCount` enemies (>= 1).
 * Combo count rises per enemy hit; the string sequence advances once per attack.
 */
export function registerAttackHit(
  state: DuoCombatState,
  token: AttackToken,
  hitCount: number,
): AttackHitResult {
  const element = ELEMENT_PROFILES[state.element];
  const hits = Math.max(0, Math.floor(hitCount));
  if (hits === 0) return { state, damageMultiplier: 1, comboString: null, element };

  const sequence = [...state.sequence, token].slice(-DUO_TUNING.sequenceMemory);
  const comboString = matchComboString(sequence);
  const partner = PARTNER_PROFILES[state.partner];
  const assist = state.tagAssistTimer > 0 ? DUO_TUNING.tagAssistDamageBonus : 1;

  const damageMultiplier =
    comboDamageMultiplier(state.comboCount) *
    element.damageMultiplier *
    partner.damageMultiplier *
    assist *
    (comboString ? comboString.damageBonus : 1);

  const meterGain =
    (DUO_TUNING.meterPerHit * hits + (comboString ? DUO_TUNING.meterPerString : 0)) *
    partner.meterGainMultiplier;

  return {
    state: {
      ...state,
      comboCount: state.comboCount + hits,
      comboTimer: DUO_TUNING.comboDropSec,
      // A completed string resets the sequence so it cannot re-trigger on the next tap.
      sequence: comboString ? [] : sequence,
      lastString: comboString ? comboString.name : state.lastString,
      feedbackTimer: comboString ? DUO_TUNING.feedbackSec : state.feedbackTimer,
      meter: clampMeter(state.meter + meterGain),
      tagAssistTimer: 0,
    },
    damageMultiplier,
    comboString,
    element,
  };
}

/** Getting hit breaks the combo string (meter is kept). */
export function registerPlayerHit(state: DuoCombatState): DuoCombatState {
  if (state.comboCount === 0 && state.sequence.length === 0) return state;
  return { ...state, comboCount: 0, comboTimer: 0, sequence: [] };
}

export function switchElement(
  state: DuoCombatState,
  target?: ElementalForce,
): { state: DuoCombatState; switched: boolean } {
  if (state.elementCooldown > 0) return { state, switched: false };
  const next = target ?? ELEMENTAL_FORCES[(ELEMENTAL_FORCES.indexOf(state.element) + 1) % ELEMENTAL_FORCES.length];
  if (!ELEMENTAL_FORCES.includes(next) || next === state.element) return { state, switched: false };
  return {
    state: { ...state, element: next, elementCooldown: DUO_TUNING.elementCooldownSec },
    switched: true,
  };
}

export function tagSwap(state: DuoCombatState): { state: DuoCombatState; swapped: boolean } {
  if (state.tagCooldown > 0) return { state, swapped: false };
  return {
    state: {
      ...state,
      partner: state.partner === "kai" ? "jax" : "kai",
      tagCooldown: DUO_TUNING.tagCooldownSec,
      tagAssistTimer: DUO_TUNING.tagAssistSec,
    },
    swapped: true,
  };
}

export interface CounterWindowInput {
  telegraphTimer: number;
  telegraphDuration: number;
}

export function counterWindowSec(partner: DuoPartner): number {
  return DUO_TUNING.counterWindowSec + PARTNER_PROFILES[partner].counterWindowBonusSec;
}

/** True when the wind-up is in its final `counterWindowSec` seconds. */
export function isCounterWindowOpen(input: CounterWindowInput, partner: DuoPartner): boolean {
  const duration = Math.max(0, input.telegraphDuration);
  const timer = Math.max(0, input.telegraphTimer);
  if (duration <= 0 || timer >= duration) return false;
  return duration - timer <= counterWindowSec(partner);
}

export interface CounterCandidate extends CounterWindowInput {
  id: string;
  distance: number;
}

export interface CounterAttemptResult {
  state: DuoCombatState;
  verdict: CounterVerdict | null;
  targetId: string | null;
}

/**
 * Resolve a counter press against enemies that are currently winding up.
 * `verdict === null` means the press was swallowed by the whiff lockout.
 */
export function attemptCounter(
  state: DuoCombatState,
  candidates: readonly CounterCandidate[],
): CounterAttemptResult {
  if (state.counterLockout > 0) return { state, verdict: null, targetId: null };

  const inRange = candidates.filter(
    (c) => Number.isFinite(c.distance) && c.distance <= DUO_TUNING.counterRange,
  );
  const open = inRange
    .filter((c) => isCounterWindowOpen(c, state.partner))
    .sort((a, b) => a.distance - b.distance);

  if (open.length === 0) {
    const verdict: CounterVerdict = inRange.length > 0 ? "early" : "no-target";
    return {
      state: {
        ...state,
        counterLockout: DUO_TUNING.counterWhiffLockoutSec,
        lastCounter: verdict,
        feedbackTimer: DUO_TUNING.feedbackSec,
      },
      verdict,
      targetId: null,
    };
  }

  const gain = DUO_TUNING.meterPerCounter * PARTNER_PROFILES[state.partner].meterGainMultiplier;
  return {
    state: {
      ...state,
      meter: clampMeter(state.meter + gain),
      comboCount: state.comboCount + 1,
      comboTimer: DUO_TUNING.comboDropSec,
      lastCounter: "success",
      feedbackTimer: DUO_TUNING.feedbackSec,
      countersLanded: state.countersLanded + 1,
    },
    verdict: "success",
    targetId: open[0].id,
  };
}

export function isFinisherReady(state: DuoCombatState): boolean {
  return state.meter >= DUO_TUNING.meterMax;
}

export function tryFinisher(state: DuoCombatState): { state: DuoCombatState; fired: boolean } {
  if (!isFinisherReady(state)) return { state, fired: false };
  return {
    state: {
      ...state,
      meter: 0,
      comboCount: state.comboCount + 1,
      comboTimer: DUO_TUNING.comboDropSec,
      sequence: [],
      lastString: "Kai-Jax Fusion Finisher",
      feedbackTimer: DUO_TUNING.feedbackSec * 1.5,
      finishersFired: state.finishersFired + 1,
    },
    fired: true,
  };
}

/**
 * Unified duo combat layer for adventure mode (Master Suite + Local Kai/Jax integration).
 *
 * Pure, deterministic rules for:
 *  - combo strings: a hit counter with a decay timer, plus named strings
 *    recognised from the light/heavy/uppercut/skill sequence;
 *  - overhead counters: a counter window at the end of an enemy wind-up
 *    (the `telegraph` AI state), shown as a cue above the enemy;
 *  - four elemental forces with live switching. Internal ids keep the divine
 *    sources (pyraxis/thryxen/kar-voth/myrrkai); the player sees EMBER / STORM /
 *    FERAL / MEMORY and each brother's own ability names (duoAbilities.ts);
 *  - the Kai/Jax tag-team: a shared Duo Meter, partner swaps, identity resolution,
 *    forward-arc checks, and a fusion finisher when the meter is full.
 *
 * Nothing here touches stores, timers or rendering. Runtime code executes the
 * returned verdicts.
 */

import {
  COUNTER_ABILITIES,
  DUO_FINISHER_ABILITY,
  ELEMENT_PRESENTATION,
  SIGNATURE_ABILITIES,
} from "./duoAbilities";

export type DuoPartner = "kai" | "jax";
export type DuoHeroId = DuoPartner;
export type ElementalForce = "pyraxis" | "thryxen" | "kar-voth" | "myrrkai";
/** L = light chain (light1-3), H = heavy/uppercut/ultimate, S = skill/special. */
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
  /** Player-facing HUD name (EMBER/STORM/FERAL/MEMORY), never the god's name. */
  label: string;
  title: string;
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
  /** Multiplies Duo Meter gain while active. */
  duoMeterMultiplier: number;
  /** Fraction of dealt damage restored to player health on hit. */
  healOnHitFraction: number;
}

export const ELEMENT_PROFILES: Readonly<Record<ElementalForce, ElementProfile>> = Object.freeze({
  // Pyraxis: offensive heat & sacrifice (damage + heal-on-hit).
  pyraxis: Object.freeze({
    id: "pyraxis",
    label: ELEMENT_PRESENTATION["pyraxis"].displayName,
    title: "SACRIFICE",
    color: "#ff8a3d",
    damageMultiplier: 1.25,
    stunBonusSec: 0,
    knockback: 0,
    chainFraction: 0,
    chainRange: 0,
    duoMeterMultiplier: 1,
    healOnHitFraction: 0.08,
  }),
  // Thryxen: temporal-cryo lock (longer stun).
  thryxen: Object.freeze({
    id: "thryxen",
    label: ELEMENT_PRESENTATION["thryxen"].displayName,
    title: "LAW",
    color: "#3dd6ff",
    damageMultiplier: 1,
    stunBonusSec: 0.45,
    knockback: 0,
    chainFraction: 0,
    chainRange: 0,
    duoMeterMultiplier: 1,
    healOnHitFraction: 0,
  }),
  // Kar-Voth: arc/chain impact to a nearby enemy.
  "kar-voth": Object.freeze({
    id: "kar-voth",
    label: ELEMENT_PRESENTATION["kar-voth"].displayName,
    title: "HUNGER",
    color: "#d44a4a",
    damageMultiplier: 1,
    stunBonusSec: 0,
    knockback: 0,
    chainFraction: 0.4,
    chainRange: 3.5,
    duoMeterMultiplier: 0.9,
    healOnHitFraction: 0,
  }),
  // Myrr'Kai: spatial flow & memory (knockback + higher meter gain).
  myrrkai: Object.freeze({
    id: "myrrkai",
    label: ELEMENT_PRESENTATION["myrrkai"].displayName,
    title: "MEMORY",
    color: "#b76dff",
    damageMultiplier: 0.95,
    stunBonusSec: 0,
    knockback: 1.8,
    chainFraction: 0,
    chainRange: 0,
    duoMeterMultiplier: 1.35,
    healOnHitFraction: 0,
  }),
});

/** Compatibility alias for HUD, aura, and local duo store callers. */
export const ELEMENTAL_COMBAT_PROFILES = ELEMENT_PROFILES;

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

export const DUO_METER_MAX = DUO_TUNING.meterMax;
export const DUO_FINISHER_COST = DUO_TUNING.meterMax;
export const DUO_METER_PER_CONFIRMED_HIT = 8;
export const DUO_METER_PER_COUNTER = DUO_TUNING.meterPerCounter;
export const DUO_METER_PER_PIZZA = 35;

export interface DuoCombatState {
  partner: DuoPartner;
  element: ElementalForce;
  comboCount: number;
  comboTimer: number;
  sequence: AttackToken[];
  lastString: string | null;
  /** Name of the ability that just executed (signature, counter or finisher), for HUD feedback. */
  lastAbility: string | null;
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
    lastAbility: null,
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

export function addDuoMeter(current: number, amount: number): number {
  const safeCurrent = clampMeter(current);
  if (!Number.isFinite(amount) || amount <= 0) return safeCurrent;
  return clampMeter(safeCurrent + amount);
}

export interface DuoPairResolution {
  enabled: boolean;
  leadHero: string;
  partnerHero: DuoHeroId;
}

export function resolveDuoPair(characterId: string): DuoPairResolution {
  const normalized = characterId.trim().toLowerCase();
  if (normalized === "jax") return { enabled: true, leadHero: "jax", partnerHero: "kai" };
  if (normalized === "kai" || normalized === "kai-jax" || normalized === "kaijax" || normalized === "kai_jax") {
    return { enabled: true, leadHero: "kai", partnerHero: "jax" };
  }
  return { enabled: false, leadHero: characterId, partnerHero: "jax" };
}

export function nextElementalForce(current: ElementalForce): ElementalForce {
  const index = ELEMENTAL_FORCES.indexOf(current);
  return ELEMENTAL_FORCES[(index + 1 + ELEMENTAL_FORCES.length) % ELEMENTAL_FORCES.length];
}

export interface CombatActorPosition {
  posX: number;
  posZ: number;
  rotY: number;
}

export interface CombatTargetPosition {
  posX: number;
  posZ: number;
}

export function isTargetInFrontArc(
  actor: CombatActorPosition,
  target: CombatTargetPosition,
  maxDistance: number,
  minimumFacingDot = 0.25,
): boolean {
  const dx = target.posX - actor.posX;
  const dz = target.posZ - actor.posZ;
  const distance = Math.hypot(dx, dz);
  if (!Number.isFinite(distance) || distance <= 0.001 || distance > maxDistance) return false;
  const facingX = Math.sin(actor.rotY);
  const facingZ = Math.cos(actor.rotY);
  const dot = (dx / distance) * facingX + (dz / distance) * facingZ;
  return dot >= minimumFacingDot;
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
    lastAbility: feedbackTimer === 0 ? null : state.lastAbility,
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
  if (attackType === "heavy" || attackType === "uppercut" || attackType === "ultimate") return "H";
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
    partner.meterGainMultiplier *
    element.duoMeterMultiplier;

  return {
    state: {
      ...state,
      comboCount: state.comboCount + hits,
      comboTimer: DUO_TUNING.comboDropSec,
      // A completed string resets the sequence so it cannot re-trigger on the next tap.
      sequence: comboString ? [] : sequence,
      lastString: comboString ? comboString.name : state.lastString,
      // A connected skill attack is the active brother's signature for this element.
      lastAbility: token === "S" ? SIGNATURE_ABILITIES[state.partner][state.element].name : state.lastAbility,
      feedbackTimer: comboString || token === "S" ? DUO_TUNING.feedbackSec : state.feedbackTimer,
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
  const next = target ?? nextElementalForce(state.element);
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
  const { telegraphDuration: duration, telegraphTimer: timer } = input;
  if (!Number.isFinite(duration) || !Number.isFinite(timer) || duration <= 0 || timer < 0 || timer >= duration) return false;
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

function inRangeCounterCandidates(candidates: readonly CounterCandidate[]): CounterCandidate[] {
  return candidates.filter((c) =>
    Number.isFinite(c.distance) && c.distance >= 0 && c.distance <= DUO_TUNING.counterRange,
  );
}

function openCounterCandidates(partner: DuoPartner, candidates: readonly CounterCandidate[]): CounterCandidate[] {
  return candidates.filter((c) => isCounterWindowOpen(c, partner)).sort((a, b) => a.distance - b.distance);
}

/** HUD cues and inputs use this same timing, range and lockout contract. */
export function isCounterReady(
  state: Pick<DuoCombatState, "partner" | "counterLockout">,
  candidates: readonly CounterCandidate[],
): boolean {
  return state.counterLockout === 0 && openCounterCandidates(state.partner, inRangeCounterCandidates(candidates)).length > 0;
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

  const inRange = inRangeCounterCandidates(candidates);
  const open = openCounterCandidates(state.partner, inRange);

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
      lastAbility: COUNTER_ABILITIES[state.partner].name,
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
      lastString: null,
      lastAbility: DUO_FINISHER_ABILITY.name,
      feedbackTimer: DUO_TUNING.feedbackSec * 1.5,
      finishersFired: state.finishersFired + 1,
    },
    fired: true,
  };
}

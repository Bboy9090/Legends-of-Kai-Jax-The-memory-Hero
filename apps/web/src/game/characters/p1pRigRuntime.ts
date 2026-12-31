/**
 * Runtime behaviour of the original Android Studio (P1-P) hero rigs, ported from
 * `apps/kaijax-android/src/game/engine/GLBCharacterController.ts` on
 * `integration/p1p-unified-reconciliation` (4d1556da).
 *
 * The web build loads the same five master GLBs (Kai, Jax, Kai-Jax, Boryn, Borax).
 * These helpers reproduce how the original engine presented them:
 *  - one uniform scale for every hero, so the authored height differences survive
 *    (Jax 1.94, Kai 2.08, Boryn 2.12, Borax 2.20, Kai-Jax 2.28 native units),
 *  - walk / run / sprint chosen by speed with stride-matched playback rate,
 *  - the original cross-fade timing matrix,
 *  - spring-lagged tails, dorsal spider limbs and storm-mane crests,
 *  - turn banking, forward lean, braking settle and landing squash,
 *  - automatic blink plus snarl / roar / pain / focus expressions.
 * All functions are pure (state in, state out) so they can be unit tested.
 */

export type P1PHeroId = "kai" | "jax" | "kaijax" | "boryn" | "borax";

const P1P_HERO_MODEL = /\/models\/characters\/(kai|jax|kaijax|boryn|borax)_master\.glb(?:[?#].*)?$/;

/** Returns the hero id when the model URL is one of the five P1-P master rigs. */
export function p1pHeroForModel(url: string | undefined | null): P1PHeroId | null {
  const match = url ? P1P_HERO_MODEL.exec(url) : null;
  return match ? (match[1] as P1PHeroId) : null;
}

/** Native (unscaled) hero heights measured from the P1-P masters. */
export const P1P_NATIVE_HEIGHT: Record<P1PHeroId, number> = {
  kai: 2.08,
  jax: 1.939,
  kaijax: 2.28,
  boryn: 2.12,
  borax: 2.2,
};

/**
 * The original engine rendered every hero at native scale. The web arena is
 * framed for a 2.45-unit Kai, so all heroes share Kai's factor instead of being
 * stretched to one height.
 */
export const P1P_HERO_SCALE = 2.45 / P1P_NATIVE_HEIGHT.kai;

export type LocomotionClip = "idle" | "walk" | "run" | "sprint";

/** Original reference speeds (native units/s) at which each clip's feet do not slide. */
const CLIP_REFERENCE_SPEED = { walk: 2.62, run: 6.85, sprint: 10.1 } as const;

/**
 * Preserves the original clip selection thresholds and upper rate bound.
 * At partial analog travel the walk cycle may need to play below the original
 * 0.62 floor; that floor advances the feet faster than the moving root.
 * Run/sprint retain their authored timing bounds until separately qualified.
 */
export function selectP1PLocomotion(
  worldSpeed: number,
  sprinting: boolean,
  scale: number,
): { clip: LocomotionClip; timeScale: number } {
  const speed = Math.max(0, worldSpeed) / Math.max(1e-6, scale);
  let clip: LocomotionClip = "idle";
  if (speed > 8.4 || (sprinting && speed > 4.6)) clip = "sprint";
  else if (speed > 3.4) clip = "run";
  else if (speed > 0.28) clip = "walk";
  if (clip === "idle") return { clip, timeScale: 1 };
  return { clip, timeScale: clamp(speed / CLIP_REFERENCE_SPEED[clip], clip === "walk" ? 0 : 0.62, 1.38) };
}

const COMBAT_START = new Set(["attack_1", "attack_2", "attack_3", "heavy_strike", "parry", "dodge", "hit_reaction"]);
const COMBAT = new Set(["attack_1", "attack_2", "attack_3", "heavy_strike", "parry", "ability_cast"]);
const LOCOMOTION = new Set(["walk", "run", "sprint"]);

/** The original context-aware cross-fade matrix (seconds). */
export function p1pCrossFade(previous: string | null, next: string, fallback: number): number {
  if (!previous || previous === next) return fallback;
  if (COMBAT_START.has(next)) return 0.045;
  if (COMBAT.has(previous) && LOCOMOTION.has(next)) return 0.13;
  if (COMBAT.has(previous) && next === "idle") return 0.19;
  if ((previous === "sprint" || previous === "run") && next === "idle") return 0.22;
  return fallback;
}

export type SecondaryKind = "tail" | "spider" | "mane";

export function secondaryKind(boneName: string): SecondaryKind | null {
  if (boneName.startsWith("tail")) return "tail";
  if (boneName.startsWith("spider_")) return "spider";
  if (boneName.startsWith("mane_0")) return "mane";
  return null;
}

export interface RigMotionSample {
  planarSpeed: number;
  sprinting: boolean;
  grounded: boolean;
  verticalVel: number;
  /** Turn input in the original's units: clamp(yawStep / dt * 0.09, ±1.35). */
  turnYawDelta: number;
  landingImpact: number;
  attackActive: boolean;
  /** Special / skill / ultimate: the original "ability" attack. */
  abilityActive: boolean;
  hurtActive: boolean;
  guardActive: boolean;
  isDefeat: boolean;
}

export interface RigDynamicsState {
  wasGrounded: boolean;
  prevPlanarSpeed: number;
  brakePitch: number;
  yawTrailVel: number;
  vertTrailVel: number;
  bankRoll: number;
  forwardPitch: number;
  landingSquash: number;
  blinkTimer: number;
}

export function createRigDynamics(): RigDynamicsState {
  return {
    wasGrounded: true,
    prevPlanarSpeed: 0,
    brakePitch: 0,
    yawTrailVel: 0,
    vertTrailVel: 0,
    bankRoll: 0,
    forwardPitch: 0,
    landingSquash: 0,
    blinkTimer: 1.8,
  };
}

export interface RigPose {
  /** Additive rotation (radians) for each secondary bone, by chain index. */
  secondary: (kind: SecondaryKind, index: number) => { x: number; y: number };
  bank: number;
  pitch: number;
  scaleXZ: number;
  scaleY: number;
  morphs: { blink: number; snarl: number; roar: number; pain: number; focus: number };
}

/** THREE.MathUtils.damp without the three dependency. */
function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * Advances the secondary-motion state by dt and returns the pose to apply after the
 * animation mixer has run, mirroring the original update() order and constants.
 * `state` is mutated in place.
 */
export function stepRigDynamics(state: RigDynamicsState, s: RigMotionSample, dt: number, elapsed: number): RigPose {
  if (!state.wasGrounded && s.grounded) {
    const impact = Math.max(s.landingImpact, s.planarSpeed < 3.5 ? 0.36 : 0.22);
    state.landingSquash = Math.min(1, Math.max(state.landingSquash, impact));
  }
  state.wasGrounded = s.grounded;

  const speedAccel = dt > 1e-4 ? (s.planarSpeed - state.prevPlanarSpeed) / dt : 0;
  state.prevPlanarSpeed = s.planarSpeed;
  if (speedAccel < -12 && s.grounded) {
    state.brakePitch = Math.max(state.brakePitch, Math.min(0.11, -speedAccel * 0.0032));
  }
  state.brakePitch = damp(state.brakePitch, 0, 9.5, dt);

  const targetYawLag = clamp(-s.turnYawDelta * 0.35, -0.32, 0.32);
  const targetVertLag = clamp(-s.verticalVel * 0.028, -0.26, 0.26);
  state.yawTrailVel = damp(state.yawTrailVel, targetYawLag, 8.5, dt);
  state.vertTrailVel = damp(state.vertTrailVel, targetVertLag, 7.5, dt);

  const leaning = s.grounded && !s.attackActive;
  const targetBank = leaning ? clamp(-s.turnYawDelta * 0.16, -0.22, 0.22) : 0;
  const targetPitch = leaning
    ? (s.sprinting && s.planarSpeed > 5.2 ? 0.075 : s.planarSpeed > 3.4 ? 0.036 : 0) - state.brakePitch
    : 0;
  state.bankRoll = damp(state.bankRoll, targetBank, 11, dt);
  state.forwardPitch = damp(state.forwardPitch, targetPitch, 9.5, dt);
  state.landingSquash = damp(state.landingSquash, 0, 12, dt);

  state.blinkTimer -= dt;
  let blink = 0;
  if (state.blinkTimer <= 0) {
    blink = state.blinkTimer > -0.11 ? 1 : 0;
    if (state.blinkTimer <= -0.12) state.blinkTimer = 2.4 + (elapsed % 1.9);
  }

  const yaw = state.yawTrailVel;
  const vert = state.vertTrailVel;
  return {
    secondary: (kind, i) => {
      if (kind === "tail") {
        const f = 0.22 * ((i % 4) + 1);
        return { x: vert * f, y: yaw * f };
      }
      if (kind === "spider") {
        const f = 0.14 * ((i % 3) + 1);
        return { x: vert * f * 0.75, y: yaw * f * 0.65 };
      }
      return { x: Math.max(-0.18, vert * 0.55), y: yaw * 0.28 };
    },
    bank: state.bankRoll,
    pitch: state.forwardPitch,
    scaleXZ: 1 + state.landingSquash * 0.055,
    scaleY: 1 - state.landingSquash * 0.095,
    morphs: {
      blink: s.isDefeat ? 0.85 : blink,
      snarl: s.attackActive ? 0.85 : 0,
      roar: s.abilityActive ? 0.9 : 0,
      pain: s.hurtActive ? 0.9 : 0,
      focus: s.guardActive ? 0.75 : 0,
    },
  };
}

/** The original turn input: per-frame yaw change scaled to its banking units. */
export function turnYawDeltaFromStep(yawStep: number, dt: number): number {
  return clamp((yawStep / Math.max(0.008, dt)) * 0.09, -1.35, 1.35);
}

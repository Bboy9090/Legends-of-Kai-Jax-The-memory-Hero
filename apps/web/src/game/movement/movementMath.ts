/** Move toward a target without overshooting and oscillating around it. */
export function moveTowards(current: number, target: number, maxDelta: number): number {
  const delta = target - current;
  const step = Math.max(0, maxDelta);
  if (Math.abs(delta) <= step) return target;
  return current + Math.sign(delta) * step;
}

export interface ResponsiveAxisTuning {
  /** Exponential rate (1/s) while speeding up toward a held direction. */
  accelDamp: number;
  /** Exponential rate (1/s) while slowing down or releasing the stick. */
  decelDamp: number;
  /** Exponential rate (1/s) when the held direction opposes current motion. */
  pivotDamp: number;
  /** Reversals faster than this speed use the pivot brake. */
  pivotMinSpeed: number;
  /** Linear floor (units/s²) so the velocity always lands exactly on target. */
  minAccel: number;
  /** Linear floor (units/s²) while slowing down. */
  minDecel: number;
}

/**
 * Responsive velocity step modelled on the original Android engine:
 * exponential damping toward the target (quick initial response, smooth
 * landing), a stronger pivot brake for direction changes, and a linear floor
 * so it is never slower than the previous constant-rate ramp and always
 * reaches the target exactly.
 */
export function stepResponsiveVelocity(
  current: number,
  target: number,
  delta: number,
  tuning: ResponsiveAxisTuning,
): number {
  if (!(delta > 0)) return current;
  const reversing =
    target !== 0 && current !== 0 && Math.sign(target) !== Math.sign(current) && Math.abs(current) > tuning.pivotMinSpeed;
  const slowing = target === 0 || (Math.sign(target) === Math.sign(current) && Math.abs(target) < Math.abs(current));
  const damp = reversing ? tuning.pivotDamp : slowing ? tuning.decelDamp : tuning.accelDamp;
  const floor = slowing || reversing ? tuning.minDecel : tuning.minAccel;
  const damped = target + (current - target) * Math.exp(-damp * delta);
  const linear = moveTowards(current, target, floor * delta);
  // Take whichever step closes more of the gap; neither can overshoot.
  return Math.abs(target - damped) < Math.abs(target - linear) ? damped : linear;
}

/** Seconds at the end of an attack's recovery where held movement takes over. */
export const ATTACK_MOVE_CANCEL_TAIL_SEC = 0.08;

/**
 * True once an attack's hit window has closed and only the last few recovery
 * frames remain, so a held direction can steer the fighter out of the move.
 */
export function canSteerOutOfAttack(
  elapsed: number,
  timing: { activeEndTime: number; totalTime: number },
  tail = ATTACK_MOVE_CANCEL_TAIL_SEC,
): boolean {
  if (!Number.isFinite(elapsed)) return false;
  return elapsed >= timing.activeEndTime && elapsed >= timing.totalTime - tail;
}

type PlanarPoint = { x: number; z: number };
/** Advance against the rectangular mission boundary and report actual motion.
 * The same resolved displacement drives striding, stamina and proximity. */
export function resolveBoundedPlanarStep(
  position: PlanarPoint,
  requestedVelocity: PlanarPoint,
  delta: number,
  boundary: number,
): { position: PlanarPoint; velocity: PlanarPoint; speed: number } {
  if (!(delta > 0) || !Number.isFinite(delta)) {
    return { position: { ...position }, velocity: { x: 0, z: 0 }, speed: 0 };
  }
  const clamp = (v: number) => Math.max(-boundary, Math.min(boundary, v));
  const x = clamp(position.x + requestedVelocity.x * delta);
  const z = clamp(position.z + requestedVelocity.z * delta);
  const vx = (x - position.x) / delta;
  const vz = (z - position.z) / delta;
  return { position: { x, z }, velocity: { x: vx, z: vz }, speed: Math.hypot(vx, vz) };
}

/** No-op locomotion during a planted combat phase. Keeps movement and animation
 * flags consistent without mutating health, attack windows or save state. */
export const PLANTED_LOCOMOTION = Object.freeze({
  velocityX: 0, velocityZ: 0, speed: 0, isMoving: false, isRunning: false,
});

/** Rotate by the shortest arc, including across the ±π seam. */
export function turnTowardYaw(current: number, target: number, rate: number, delta: number): number {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + difference * Math.min(1, Math.max(0, rate * delta));
}

/** Convert mixed adventure input to unit direction plus a separate speed throttle.
 * A radial deadzone preserves diagonals; analog-only gamepad travel is not
 * promoted to digital full speed. Touch keeps its established response curve. */
export function resolveAdventureMovementInput(
  digital: PlanarPoint, gamepad: PlanarPoint, touch: PlanarPoint | null,
  gamepadDeadzone = 0.18,
): { x: number; z: number; throttle: number; hasInput: boolean } {
  const finite = (n: number) => Number.isFinite(n) ? n : 0;
  const dx = finite(digital.x), dz = finite(digital.z);
  const px = finite(gamepad.x), pz = finite(gamepad.z);
  const padRadius = Math.hypot(px, pz);
  const padActive = padRadius > gamepadDeadzone;
  const x = dx + (padActive ? px : 0) + finite(touch?.x ?? 0);
  const z = dz + (padActive ? pz : 0) + finite(touch?.z ?? 0);
  const length = Math.hypot(x, z);
  if (length <= (touch ? 0.12 : 0.01)) return { x: 0, z: 0, throttle: 0, hasInput: false };
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  const throttle = touch
    ? clamp((length - 0.12) / 0.68)
    : (dx !== 0 || dz !== 0) ? 1
    : clamp((length - gamepadDeadzone) / (1 - gamepadDeadzone));
  return { x: x / length, z: z / length, throttle, hasInput: throttle > 0 };
}

export type PlanarControlBasis = { x: number; z: number };
/** Hold a camera-relative planar basis through a continuous input gesture.
 * A camera following facing must not turn a held strafe into a circle.
 * Neutral input releases the basis, allowing the next gesture to reorient. */
export function resolvePlanarControlBasis(
  previous: PlanarControlBasis | null, cameraForward: PlanarControlBasis,
): PlanarControlBasis {
  if (previous) return previous;
  const length = Math.hypot(cameraForward.x, cameraForward.z);
  return Number.isFinite(length) && length > 1e-6
    ? { x: cameraForward.x / length, z: cameraForward.z / length }
    : { x: 0, z: -1 };
}

export function planarInputToWorld(inputX: number, inputZ: number, forward: PlanarControlBasis): PlanarControlBasis {
  const length = Math.hypot(inputX, inputZ);
  if (!Number.isFinite(length) || length <= 0) return { x: 0, z: 0 };
  const x = inputX / length, z = inputZ / length;
  return { x: -forward.z * x - forward.x * z, z: forward.x * x - forward.z * z };
}

/** A striding body should face its actual resolved travel, not a tempting
 * but contradictory input during the pivot brake or a boundary slide.
 * At rest, intent still permits turning in place; neutral rest preserves yaw. */
export function locomotionTargetYaw(
  currentYaw: number, actualVelocity: PlanarPoint, intent: PlanarPoint,
  motionThreshold = 0.15,
): number {
  const speed = Math.hypot(actualVelocity.x, actualVelocity.z);
  if (Number.isFinite(speed) && speed > motionThreshold) return Math.atan2(actualVelocity.x, actualVelocity.z);
  const intendedSpeed = Math.hypot(intent.x, intent.z);
  return Number.isFinite(intendedSpeed) && intendedSpeed > 1e-6
    ? Math.atan2(intent.x, intent.z) : currentYaw;
}

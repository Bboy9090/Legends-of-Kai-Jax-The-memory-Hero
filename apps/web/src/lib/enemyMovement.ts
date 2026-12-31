/** Pure movement step used by the live enemy AI and frame-based regression tests. */
export function retreatMovementStep(
  enemy: { posX: number; posZ: number },
  player: { posX: number; posZ: number },
  speed: number,
  delta: number,
) {
  const dx = player.posX - enemy.posX;
  const dz = player.posZ - enemy.posZ;
  const distance = Math.hypot(dx, dz);
  // At coincident positions, choose a deterministic escape direction instead of freezing.
  const fleeX = distance > 0 ? -dx / distance : 1;
  const fleeZ = distance > 0 ? -dz / distance : 0;
  const step = Math.max(0, speed) * 1.15 * Math.max(0, delta);
  return {
    nextX: enemy.posX + fleeX * step,
    nextZ: enemy.posZ + fleeZ * step,
    fleeRotation: Math.atan2(fleeX, fleeZ),
  };
}

/** Chase at the existing tier speed, but stop exactly at the melee boundary. */
export function approachMovementStep(
  enemy: { posX: number; posZ: number },
  player: { posX: number; posZ: number },
  speed: number,
  delta: number,
  stopDistance: number,
) {
  const dx = player.posX - enemy.posX;
  const dz = player.posZ - enemy.posZ;
  const distance = Math.hypot(dx, dz);
  const step = Math.min(Math.max(0, speed) * Math.max(0, delta), Math.max(0, distance - Math.max(0, stopDistance)));
  if (distance === 0 || step === 0) return { nextX: enemy.posX, nextZ: enemy.posZ };
  return { nextX: enemy.posX + dx / distance * step, nextZ: enemy.posZ + dz / distance * step };
}

/** A clamped step can land a few ULPs outside the intended radius. Use the
 * same negligible tolerance for pursuit and telegraph admission. */
export function withinAttackRange(distance: number, attackRange: number): boolean {
  return distance <= attackRange + 1e-6;
}

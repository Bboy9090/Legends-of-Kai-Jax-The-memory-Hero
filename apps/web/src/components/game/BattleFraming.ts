import { MOVEMENT_TUNING } from "../../game/tuning/movementTuning";

export const floorY = MOVEMENT_TUNING.battle.groundY;

// Input Y is the simulation anchor. Feet stand on the street at zero.
// Reserve silhouette width, lunge room, near-side depth and HUD clearance.
export function duelFrame(ax: number, ay: number, bx: number, by: number, aspect: number) {
  const halfX = Math.abs(ax - bx) / 2 + 1.32;
  const halfY = Math.abs(ay - by) / 2 + 1.52;
  const fov = 45;
  const tangent = Math.tan(fov * Math.PI / 360);
  const pitch = 0.14;
  const vertical = aspect > 1.4 ? 0.48 : 0.63;
  const distance = 0.85 + halfY * Math.sin(pitch) + Math.max(
    halfX / (Math.max(0.1, aspect) * tangent * 0.88),
    (halfY + 0.12) / (tangent * vertical),
  );
  return {
    x: (ax + bx) / 2, y: (ay + by) / 2 - floorY + 1.24,
    distance, pitch, fov,
  };
}

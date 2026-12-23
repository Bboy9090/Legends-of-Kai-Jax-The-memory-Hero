import { describe, expect, it } from "vitest";
import { MOVEMENT_TUNING } from "../tuning/movementTuning";
import { MOVES } from "../combat/moveData";
import { getMoveFrameTime } from "../combat/frameTiming";
import {
  ATTACK_MOVE_CANCEL_TAIL_SEC,
  canSteerOutOfAttack,
  moveTowards,
  stepResponsiveVelocity,
  type ResponsiveAxisTuning,
} from "./movementMath";

const DT = 1 / 60;
const b = MOVEMENT_TUNING.battle;
const a = MOVEMENT_TUNING.adventure;

const battleTuning: ResponsiveAxisTuning = {
  accelDamp: b.accelDamp,
  decelDamp: b.decelDamp,
  pivotDamp: b.pivotDamp,
  pivotMinSpeed: b.pivotMinSpeed,
  minAccel: b.accel,
  minDecel: b.decel,
};

/** Seconds until |v - target| <= tolerance, stepping at a fixed 60 fps. */
function timeToReach(start: number, target: number, step: (v: number, t: number) => number, tolerance = 0.1) {
  let v = start;
  for (let frame = 1; frame <= 600; frame++) {
    v = step(v, target);
    if (Math.abs(v - target) <= tolerance) return frame * DT;
  }
  return Infinity;
}

const responsive = (tuning: ResponsiveAxisTuning) => (v: number, t: number) => stepResponsiveVelocity(v, t, DT, tuning);
const legacyBattle = (v: number, t: number) => moveTowards(v, t, (t === 0 ? b.decel : b.accel) * DT);

describe("stepResponsiveVelocity (battle)", () => {
  const walk = b.walkMaxSpeed;

  it("reaches walk speed faster than the old linear ramp", () => {
    const now = timeToReach(0, walk, responsive(battleTuning));
    const before = timeToReach(0, walk, legacyBattle);
    expect(now).toBeLessThan(before);
    expect(now).toBeLessThanOrEqual(0.14);
  });

  it("reverses direction with the pivot brake well under the old 316 ms", () => {
    const now = timeToReach(walk, -walk, responsive(battleTuning));
    const before = timeToReach(walk, -walk, legacyBattle);
    expect(now).toBeLessThan(before * 0.6);
    expect(now).toBeLessThanOrEqual(0.2);
  });

  it("stops at least as fast as before and lands exactly on zero", () => {
    let v = walk;
    let frames = 0;
    while (v !== 0 && frames < 600) {
      v = stepResponsiveVelocity(v, 0, DT, battleTuning);
      frames++;
    }
    expect(v).toBe(0);
    expect(frames * DT).toBeLessThanOrEqual(timeToReach(walk, 0, legacyBattle, 0) + 1e-9);
  });

  it("never overshoots the target", () => {
    let v = 0;
    for (let i = 0; i < 120; i++) {
      v = stepResponsiveVelocity(v, walk, DT, battleTuning);
      expect(v).toBeLessThanOrEqual(walk);
    }
    for (let i = 0; i < 120; i++) {
      v = stepResponsiveVelocity(v, -walk, DT, battleTuning);
      expect(v).toBeGreaterThanOrEqual(-walk);
    }
  });

  it("is frame-rate independent within a frame's worth of time", () => {
    const at30 = (() => {
      let v = 0; let t = 0;
      while (Math.abs(v - walk) > 0.1 && t < 2) { v = stepResponsiveVelocity(v, walk, 1 / 30, battleTuning); t += 1 / 30; }
      return t;
    })();
    const at120 = (() => {
      let v = 0; let t = 0;
      while (Math.abs(v - walk) > 0.1 && t < 2) { v = stepResponsiveVelocity(v, walk, 1 / 120, battleTuning); t += 1 / 120; }
      return t;
    })();
    expect(Math.abs(at30 - at120)).toBeLessThanOrEqual(1 / 30 + 1e-9);
  });

  it("ignores zero or invalid delta", () => {
    expect(stepResponsiveVelocity(3, 6, 0, battleTuning)).toBe(3);
    expect(stepResponsiveVelocity(3, 6, Number.NaN, battleTuning)).toBe(3);
  });
});

describe("stepResponsiveVelocity (adventure)", () => {
  const tuning: ResponsiveAxisTuning = {
    accelDamp: a.accelDamp, decelDamp: a.decelDamp, pivotDamp: a.pivotDamp,
    pivotMinSpeed: a.pivotMinSpeed, minAccel: a.moveAccel, minDecel: a.moveDecel,
  };
  const legacy = (v: number, t: number) => moveTowards(v, t, a.moveAccel * DT);

  it("is never slower than the old linear ramp for run speed and reversals", () => {
    expect(timeToReach(0, a.runSpeed, responsive(tuning))).toBeLessThanOrEqual(timeToReach(0, a.runSpeed, legacy));
    expect(timeToReach(a.runSpeed, -a.runSpeed, responsive(tuning))).toBeLessThan(timeToReach(a.runSpeed, -a.runSpeed, legacy));
  });
});

describe("canSteerOutOfAttack", () => {
  it("keeps every move planted through its hit window", () => {
    for (const move of Object.values(MOVES)) {
      const timing = getMoveFrameTime(move);
      expect(canSteerOutOfAttack(timing.activeStartTime, timing)).toBe(false);
      expect(canSteerOutOfAttack(timing.activeEndTime - 1e-6, timing)).toBe(false);
    }
  });

  it("frees a held direction in the final recovery frames", () => {
    for (const move of Object.values(MOVES)) {
      const timing = getMoveFrameTime(move);
      expect(canSteerOutOfAttack(timing.totalTime - 0.001, timing)).toBe(true);
      const tailStart = Math.max(timing.activeEndTime, timing.totalTime - ATTACK_MOVE_CANCEL_TAIL_SEC);
      expect(canSteerOutOfAttack(tailStart - 0.01, timing)).toBe(false);
    }
  });

  it("rejects non-finite elapsed times", () => {
    const timing = getMoveFrameTime(MOVES.light1);
    expect(canSteerOutOfAttack(Number.NaN, timing)).toBe(false);
  });
});

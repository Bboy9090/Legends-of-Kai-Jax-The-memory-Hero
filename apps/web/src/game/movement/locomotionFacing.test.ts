import { describe, expect, it } from "vitest";
import { locomotionTargetYaw, resolveBoundedPlanarStep, turnTowardYaw } from "./movementMath";

describe("travel-aligned locomotion facing", () => {
  it("does not look backward while the pivot is still braking forward travel", () => {
    expect(locomotionTargetYaw(0, { x: 0, z: 4 }, { x: 0, z: -1 })).toBe(0);
    expect(Math.abs(locomotionTargetYaw(0, { x: 0, z: -2 }, { x: 0, z: -1 }))).toBeCloseTo(Math.PI);
  });
  it("faces the actual wall-tangent movement rather than a blocked diagonal", () => {
    const resolved=resolveBoundedPlanarStep({ x:32,z:0 },{ x:3,z:4 },0.05,32);
    expect(resolved.speed).toBeCloseTo(4);
    expect(locomotionTargetYaw(Math.PI/2,resolved.velocity,{ x:1,z:1 })).toBeCloseTo(0);
  });
  it("preserves turn-in-place and neutral rest without a spurious default direction", () => {
    expect(locomotionTargetYaw(1.2,{x:0,z:0},{x:1,z:0})).toBeCloseTo(Math.PI/2);
    expect(locomotionTargetYaw(1.2,{x:0,z:0},{x:0,z:0})).toBe(1.2);
  });
  it("uses the short arc across the yaw seam when travel reverses", () => {
    const yaw=locomotionTargetYaw(3.13,{x:-0.1,z:-5},{x:0,z:-1});
    const turned=turnTowardYaw(3.13,yaw,8,.05);
    expect(Math.abs(turned-3.13)).toBeLessThan(.03);
  });
});

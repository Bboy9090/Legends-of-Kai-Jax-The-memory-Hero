import { describe, expect, it } from "vitest";
import { launchAirborne, stepAirborne, type AirborneMotion } from "./airborneJuggle";

const grounded: AirborneMotion = {
  posX: 0, posY: 0, posZ: 0,
  velocityX: 0, velocityY: 0, velocityZ: 0,
  stunTimer: 0,
};

describe("airborne launch and juggle motion", () => {
  it("launches away from the attacker with a verified upward impulse", () => {
    const launched = launchAirborne(grounded, 0, 1);
    expect(launched.posY).toBeGreaterThan(0);
    expect(launched.velocityY).toBe(6.2);
    expect(launched.velocityZ).toBeGreaterThan(0);
    expect(launched.stunTimer).toBeGreaterThan(0);
  });

  it("extends a juggle without reducing the existing upward velocity", () => {
    const airborne = { ...launchAirborne(grounded, 1, 0), velocityY: 2.5 };
    const juggled = launchAirborne(airborne, 1, 0, 3.2, 0.7);
    expect(juggled.velocityY).toBe(3.2);
    expect(juggled.posY).toBe(airborne.posY);
    expect(juggled.stunTimer).toBeGreaterThanOrEqual(airborne.stunTimer);
  });

  it("integrates gravity and horizontal momentum until landing", () => {
    let state = launchAirborne(grounded, 0, 1);
    let landed = false;
    for (let frame = 0; frame < 120; frame++) {
      const result = stepAirborne(state, 1 / 60);
      state = result.motion;
      if (result.grounded) { landed = true; break; }
    }
    expect(landed).toBe(true);
    expect(state.posY).toBe(0);
    expect(state.velocityY).toBe(0);
    expect(state.posZ).toBeGreaterThan(0);
  });

  it("does not advance on invalid or zero time", () => {
    const state = launchAirborne(grounded, 1, 0);
    expect(stepAirborne(state, 0).motion).toEqual(state);
    expect(stepAirborne(state, Number.NaN).motion).toEqual(state);
  });
});

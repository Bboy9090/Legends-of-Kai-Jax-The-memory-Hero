import { describe, expect, it } from "vitest";
import { resolutionPolicy } from "./PerformanceOptimizer";
import { adaptivePixelRatio } from "./adaptivePixelRatio";

describe("resolutionPolicy", () => {
  it("renders phones and tablets up to 1.5x, never the old fixed 0.5 / 0.42 cut", () => {
    expect(resolutionPolicy("auto", 3)).toEqual({ pixelRatio: 1.5, minPixelRatio: 0.75 });
    expect(resolutionPolicy("medium", 2)).toEqual({ pixelRatio: 1.5, minPixelRatio: 0.75 });
  });

  it("never exceeds the device's own pixel ratio", () => {
    expect(resolutionPolicy("auto", 1).pixelRatio).toBe(1);
    expect(resolutionPolicy("high", 1.25).pixelRatio).toBe(1.25);
  });

  it("caps the low preference at 1x, like the original engine", () => {
    expect(resolutionPolicy("low", 3)).toEqual({ pixelRatio: 1, minPixelRatio: 0.75 });
  });

  it("treats a missing or invalid devicePixelRatio as 1", () => {
    expect(resolutionPolicy("auto", Number.NaN).pixelRatio).toBe(1);
    expect(resolutionPolicy("auto", 0).pixelRatio).toBe(1);
  });
});

describe("adaptivePixelRatio", () => {
  it("spans min to max with the performance factor", () => {
    expect(adaptivePixelRatio(0.75, 1.5, 1)).toBe(1.5);
    expect(adaptivePixelRatio(0.75, 1.5, 0)).toBe(0.75);
    expect(adaptivePixelRatio(0.75, 1.5, 0.5)).toBe(1.15);
  });

  it("clamps bad factors and inverted bounds", () => {
    expect(adaptivePixelRatio(0.75, 1.5, 7)).toBe(1.5);
    expect(adaptivePixelRatio(0.75, 1.5, Number.NaN)).toBe(1.5);
    expect(adaptivePixelRatio(1, 0.75, 0)).toBe(0.75);
  });
});

// Fractional device DPR must never be exceeded when rounding to 0.05 steps.
it("honors fractional device caps and floors after quantization", () => {
  for (const [min,max] of [[0.75,1.28],[0.78,0.78],[0.76,1.29],[0.51,0.51]]) {
    for (const factor of [0,0.01,0.5,0.99,1]) {
      const ratio = adaptivePixelRatio(min,max,factor);
      expect(ratio).toBeGreaterThanOrEqual(min);
      expect(ratio).toBeLessThanOrEqual(max);
    }
  }
});

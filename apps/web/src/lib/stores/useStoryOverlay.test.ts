import { describe, expect, it } from "vitest";
import { isTapOverlayPhase, useStoryOverlay } from "./useStoryOverlay";

describe("story overlay touch priority", () => {
  it("tap-driven story screens take touch priority; play and the wave banner do not", () => {
    for (const phase of ["briefing", "intro", "outro", "results"]) expect(isTapOverlayPhase(phase)).toBe(true);
    for (const phase of ["playing", "wave-transition"]) expect(isTapOverlayPhase(phase)).toBe(false);
  });

  it("defaults to closed and toggles", () => {
    expect(useStoryOverlay.getState().open).toBe(false);
    useStoryOverlay.getState().setOpen(true);
    expect(useStoryOverlay.getState().open).toBe(true);
    useStoryOverlay.getState().setOpen(false);
    expect(useStoryOverlay.getState().open).toBe(false);
  });
});

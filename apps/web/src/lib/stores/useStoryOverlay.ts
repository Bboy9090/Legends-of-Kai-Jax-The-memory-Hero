import { create } from "zustand";

/**
 * Whether a tap-driven story overlay (mission briefing, intro or outro dialogue, results) is
 * on screen. Story overlays render inside the 3D scene container (its own stacking context),
 * so the gameplay touch controls, which sit above that container, would otherwise cover and
 * swallow taps meant for the overlay on phones. The controls hide while this is true.
 */
interface StoryOverlayState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const useStoryOverlay = create<StoryOverlayState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

/** Story phases whose overlay takes taps; play and the wave banner keep the controls. */
export function isTapOverlayPhase(phase: string): boolean {
  return phase === "briefing" || phase === "intro" || phase === "outro" || phase === "results";
}

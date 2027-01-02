import { create } from "zustand";

const KEY = "MK_A11Y_V1";

interface AccessibilityState {
  /** Reduce screen shake, post-FX punch scaling, and motion-heavy cues */
  reduceMotion: boolean;
  /** null until an explicit preference write is attempted. */
  motionPreferenceSaved: boolean | null;
  setReduceMotion: (v: boolean) => void;
  loadFromStorage: () => void;
}

function systemMotionPreference(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch { return false; }
}

function safeLoad(): boolean {
  try {
    if (typeof window === "undefined") return false;
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (typeof o?.reduceMotion === "boolean") return o.reduceMotion;
    }
  } catch { /* System preference remains available if local storage is blocked. */ }
  return systemMotionPreference();
}

function safeSave(v: boolean): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.setItem(KEY, JSON.stringify({ reduceMotion: v }));
    return true;
  } catch {
    return false;
  }
}

export const useAccessibility = create<AccessibilityState>((set) => ({
  reduceMotion: safeLoad(),
  motionPreferenceSaved: null,
  setReduceMotion: (v) => {
    const motionPreferenceSaved = safeSave(v);
    set({ reduceMotion: v, motionPreferenceSaved });
  },
  loadFromStorage: () => set({ reduceMotion: safeLoad(), motionPreferenceSaved: null }),
}));

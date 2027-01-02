import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAccessibility } from './useAccessibility';
import { readFileSync } from 'node:fs';

const KEY = 'MK_A11Y_V1';
function fixture(systemReduced = false, blocked = false) {
  const values = new Map<string, string>([['unrelated-save', 'preserve-exactly']]);
  // Deliberately isolated localStorage fixture, not owner game data.
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (blocked) throw new Error('fixture storage unavailable');
        values.set(k, v);
      },
    },
    matchMedia: () => ({ matches: systemReduced }),
  });
  useAccessibility.getState().loadFromStorage();
  return values;
}
afterEach(() => { vi.unstubAllGlobals(); useAccessibility.getState().loadFromStorage(); });

describe('motion preference and visibly wired settings', () => {
  it('defaults to system reduced motion and preserves an explicit false preference on reload', () => {
    const values = fixture(true);
    expect(useAccessibility.getState().reduceMotion).toBe(true);
    useAccessibility.getState().setReduceMotion(false);
    expect(JSON.parse(values.get(KEY)!)).toEqual({ reduceMotion: false });
    expect(useAccessibility.getState().motionPreferenceSaved).toBe(true);
    useAccessibility.getState().loadFromStorage();
    expect(useAccessibility.getState().reduceMotion).toBe(false);
    expect(values.get('unrelated-save')).toBe('preserve-exactly');
  });
  it('does not claim persistence when the preference storage write fails', () => {
    const values = fixture(false, true);
    useAccessibility.getState().setReduceMotion(true);
    expect(useAccessibility.getState().reduceMotion).toBe(true);
    expect(useAccessibility.getState().motionPreferenceSaved).toBe(false);
    expect(values.has(KEY)).toBe(false);
    expect(values.get('unrelated-save')).toBe('preserve-exactly');
    useAccessibility.getState().loadFromStorage();
    expect(useAccessibility.getState().reduceMotion).toBe(false);
  });
  it('the reachable Settings UI and actual App connect preference, feedback, and motion suppression', () => {
    const settings = readFileSync(new URL('../../components/game/SettingsMenu.tsx', import.meta.url),'utf8');
    const app = readFileSync(new URL('../../App.tsx', import.meta.url),'utf8');
    const css = readFileSync(new URL('../../styles/kai-jax-vision.css', import.meta.url),'utf8');
    expect(settings).toContain('onClick={() => setReduceMotion(!reduceMotion)}');
    expect(settings).toContain('motionPreferenceSaved === false');
    expect(settings).toContain('aria-pressed={reduceMotion}');
    expect(app).toContain('data-reduce-motion={reduceMotion ? "true" : "false"}');
    expect(app).toContain('if (!reduceMotion && screenShake > 0)');
    expect(css).toContain('[data-reduce-motion="true"]');
    expect(css).toContain('outline: 2px solid var(--kj-gold-bright)');
  });
});

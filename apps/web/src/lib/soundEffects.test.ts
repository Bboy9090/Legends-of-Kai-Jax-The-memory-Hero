import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOUND_EFFECTS, SoundManager } from './soundEffects';

// Isolated browser-media fixture; never substitutes for real device audio.
class TestAudio extends EventTarget {
  static instances: TestAudio[] = [];
  src = '';
  volume = 1;
  preload = '';
  readyState = 0;
  error: object | null = null;
  constructor() {
    super();
    TestAudio.instances.push(this);
  }
  cloneNode = vi.fn(() => ({ play: vi.fn().mockResolvedValue(undefined) }));
}

beforeEach(() => {
  TestAudio.instances = [];
  vi.stubGlobal('Audio', TestAudio);
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe('sound readiness is actual media state', () => {
  it('does not report pending, failed or corrupted media as loaded', async () => {
    const manager = new SoundManager();
    const load = manager.loadSound('hit', SOUND_EFFECTS.hit);
    const audio = TestAudio.instances[0];
    expect(audio.src).toMatch(/\/sounds\/hit\.mp3$/);
    expect(manager.isSoundLoaded('hit')).toBe(false);
    audio.error = {};
    audio.dispatchEvent(new Event('error'));
    expect(await load).toBe(false);
    expect(manager.isSoundLoaded('hit')).toBe(false);
    manager.play('hit');
    expect(audio.cloneNode).not.toHaveBeenCalled();
  });
  it('requires playable media and revokes readiness on a later error', async () => {
    const manager = new SoundManager();
    const load = manager.loadSound('hit', SOUND_EFFECTS.hit);
    const audio = TestAudio.instances[0];
    audio.readyState = 3;
    audio.dispatchEvent(new Event('canplay'));
    expect(await load).toBe(true);
    expect(manager.isSoundLoaded('hit')).toBe(true);
    manager.play('hit');
    expect(audio.cloneNode).toHaveBeenCalledOnce();
    audio.error = {};
    expect(manager.isSoundLoaded('hit')).toBe(false);
  });
  it('reports a deferred preload honestly and recognizes later readiness', async () => {
    const manager = new SoundManager();
    const load = manager.loadSound('hit', SOUND_EFFECTS.hit);
    await vi.advanceTimersByTimeAsync(10000);
    expect(await load).toBe(false);
    expect(manager.isSoundLoaded('hit')).toBe(false);
    TestAudio.instances[0].readyState = 3;
    expect(manager.isSoundLoaded('hit')).toBe(true);
  });
  it('returns per-track results instead of unconditional completion', async () => {
    const manager = new SoundManager();
    const load = manager.loadAllSounds();
    const keys = Object.keys(SOUND_EFFECTS);
    const first = TestAudio.instances[0];
    first.readyState = 3;
    first.dispatchEvent(new Event('canplay'));
    for (const audio of TestAudio.instances.slice(1)) {
      audio.error = {};
      audio.dispatchEvent(new Event('error'));
    }
    expect(await load).toEqual({ ready: [keys[0]], unavailable: keys.slice(1) });
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EncounterDirector } from './EncounterDirector';

// Isolated browser-storage fixture. The production persist adapter, serializer,
// hydration and profile actions remain real; no browser reload is claimed here.
const KEY = 'kai-jax-save';
const BACKUP = KEY + '-backup';
const MISSION = 'story_act1_m1';
const bytes = new Map<string, string>();
const storage = {
  getItem: (key: string) => bytes.get(key) ?? null,
  setItem: vi.fn((key: string, value: string) => { bytes.set(key, value); }),
  removeItem: (key: string) => { bytes.delete(key); },
};

async function freshRunner() {
  vi.resetModules();
  const { useRunner } = await import('../../lib/stores/useRunner');
  expect(useRunner.persist.hasHydrated()).toBe(true);
  return useRunner;
}

function saved() {
  const raw = storage.getItem(KEY);
  expect(raw).not.toBeNull();
  return JSON.parse(raw!);
}

describe('KJ-010B — Persistence & Mission Completion Contract', () => {
  beforeEach(() => {
    bytes.clear();
    storage.setItem.mockClear();
    vi.stubGlobal('localStorage', storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('the independent encounter director reaches victory after all six waves', () => {
    const director = new EncounterDirector();
    const playerPos = { x: 0, y: 0, z: 0 };
    ['WAVE_1', 'WAVE_2', 'WAVE_3', 'WAVE_4', 'ELITE', 'BOSS'].forEach(() => {
      director.getEnemies().forEach((e) => director.applyDamageToEnemy(e.id, 500, true));
      director.update(16, playerPos);
    });
    expect(director.isMissionCompleted()).toBe(true);
  });

  it('writes mission completion to the actual persisted profile exactly once', async () => {
    const runner = await freshRunner();
    storage.setItem.mockClear();
    runner.getState().setMissionCompleted(MISSION);
    expect(saved().state.profiles[0].completedStoryMissionIds).toEqual([MISSION]);
    expect(storage.setItem.mock.calls.filter(([key]) => key === KEY)).toHaveLength(1);
    runner.getState().setMissionCompleted(MISSION);
    expect(saved().state.profiles[0].completedStoryMissionIds).toEqual([MISSION]);
    expect(storage.setItem.mock.calls.filter(([key]) => key === KEY)).toHaveLength(1);
  });

  it('rehydrates a fresh store from saved bytes, isolates slots and resets runtime context', async () => {
    const runner = await freshRunner();
    runner.getState().setMissionCompleted(MISSION);
    runner.getState().grantStoryLoot(['fixture-loot']);
    runner.getState().switchProfile(1);
    runner.getState().setMissionCompleted('story_act1_m2');
    runner.getState().setGameState('playing');
    runner.getState().setActiveStoryMission('story_act1_m2');
    runner.getState().setTrainingSession(true);
    expect(saved().state.activeProfileIndex).toBe(1);
    expect(saved().state).not.toHaveProperty('gameState');
    expect(saved().state).not.toHaveProperty('activeStoryMissionId');
    const reloaded = await freshRunner();
    expect(reloaded).not.toBe(runner);
    expect(reloaded.getState()).toMatchObject({
      activeProfileIndex: 1,
      completedStoryMissionIds: ['story_act1_m2'],
      storyLoot: [],
      gameState: 'title',
      activeStoryMissionId: null,
      trainingSession: false,
    });
    reloaded.getState().switchProfile(0);
    expect(reloaded.getState().completedStoryMissionIds).toEqual([MISSION]);
    expect(reloaded.getState().storyLoot).toEqual(['fixture-loot']);
    reloaded.getState().switchProfile(2);
    expect(reloaded.getState().completedStoryMissionIds).toEqual([]);
  });

  it('recovers the last good backup when primary JSON is corrupted', async () => {
    const runner = await freshRunner();
    runner.getState().setMissionCompleted(MISSION);
    const good = storage.getItem(KEY);
    runner.getState().addScore(10);
    expect(storage.getItem(BACKUP)).toBe(good);
    bytes.set(KEY, '{broken');
    const reloaded = await freshRunner();
    expect(reloaded.getState().completedStoryMissionIds).toEqual([MISSION]);
    expect(reloaded.getState().totalScore).toBe(0);
    reloaded.getState().addScore(5);
    expect(storage.getItem(BACKUP)).toBe(good);
    expect(saved().state.profiles[0].totalScore).toBe(5);
  });

  it('starts with empty progress when both primary and backup JSON are corrupted', async () => {
    bytes.set(KEY, '{broken');
    bytes.set(BACKUP, '{also broken');
    const runner = await freshRunner();
    expect(runner.getState().profiles).toHaveLength(3);
    expect(runner.getState().completedStoryMissionIds).toEqual([]);
    expect(runner.getState().gameState).toBe('title');
  });

  it('normalizes a fractional persisted slot index without losing valid profile progress', async () => {
    const runner = await freshRunner();
    runner.getState().setMissionCompleted(MISSION);
    const payload = saved();
    payload.state.activeProfileIndex = 0.5;
    bytes.set(KEY, JSON.stringify(payload));
    const reloaded = await freshRunner();
    expect(reloaded.getState().activeProfileIndex).toBe(0);
    expect(reloaded.getState().completedStoryMissionIds).toEqual([MISSION]);
  });

  it('ignores invalid reset indices instead of expanding or corrupting save slots', async () => {
    const runner = await freshRunner();
    runner.getState().setMissionCompleted(MISSION);
    const before = storage.getItem(KEY);
    for (const invalid of [-1, 0.5, 3, Number.NaN]) runner.getState().resetProfile(invalid);
    expect(runner.getState().profiles).toHaveLength(3);
    expect(storage.getItem(KEY)).toBe(before);
    expect(runner.getState().completedStoryMissionIds).toEqual([MISSION]);
    runner.getState().resetProfile(0);
    expect(saved().state.profiles[0].completedStoryMissionIds).toEqual([]);
  });
});

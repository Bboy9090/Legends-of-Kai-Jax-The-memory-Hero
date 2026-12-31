import { describe, expect, it } from 'vitest';
import { getAllPlayableCharacters, getPlayableCharacterById, isCharacterPlayable } from './all_playable_characters';
import { BEAST_FIGHTERS, getUnlockedBeastFighters, canUnlockBeastFighter } from './beast_characters';
import { isDefaultUnlockedVersusFighter } from './versusRoster';
import { isArchivedCharacter } from './archivedCharacterIds';
import { STORY_ACTS } from './storyMode';

describe('historical metadata is not a claim of live unlocks', () => {
  it('uses real beast records and preserves explicit historical authored properties', () => {
    expect(BEAST_FIGHTERS.length).toBeGreaterThan(0);
    for (const beast of BEAST_FIGHTERS) {
      expect(beast.description.length).toBeGreaterThan(0);
      expect(beast.bookUnlock).toBeGreaterThanOrEqual(1);
      expect(isArchivedCharacter(beast.id)).toBe(false);
      expect(beast.unlocked).toBe(isDefaultUnlockedVersusFighter(beast.id));
      expect(canUnlockBeastFighter(beast, Number.MAX_SAFE_INTEGER)).toBe(beast.unlocked);
    }
    expect(getUnlockedBeastFighters().every(beast => beast.unlocked)).toBe(true);
  });

  it('does not grant unknown or archived identities access and does not produce fabricated universe labels', () => {
    expect(isCharacterPlayable('NOT_A_REAL_CHARACTER')).toBe(false);
    expect(getPlayableCharacterById('volter')).toBeUndefined();
    expect(isCharacterPlayable('volter')).toBe(false);
    expect(getAllPlayableCharacters().length).toBeGreaterThan(0);
    for (const entry of getAllPlayableCharacters()) {
      expect(entry.description ?? '').not.toContain('undefined');
      expect(entry.unlocked).toBe(isDefaultUnlockedVersusFighter(entry.id));
    }
  });

  it('reports only authored legacy acts; unavailable acts stay missing', () => {
    expect(Object.keys(STORY_ACTS)).toEqual(['1', '2', '3']);
    expect(STORY_ACTS[3]?.number).toBe(3);
    expect(STORY_ACTS[4]).toBeUndefined();
    expect(STORY_ACTS[9]).toBeUndefined();
  });
});

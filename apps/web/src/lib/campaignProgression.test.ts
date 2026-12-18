import { describe, expect, it } from 'vitest';
import { ALL_STORY_MISSIONS, ASHBLOCK_STORY_MISSION } from './story_missions';
import { getLegacyStoryEntry, isLegacyCampaignFighter, normalizeStoryCompletionIds, validateMissionUnlockState } from './campaignProgression';
import { isDefaultUnlockedVersusFighter } from './versusRoster';

const ids = ALL_STORY_MISSIONS.map(m => m.id);

describe('legacy campaign progression (not Bloodward)', () => {
  it('preserves all fifteen ordered legacy mission IDs across three acts', () => {
    expect(ALL_STORY_MISSIONS).toHaveLength(15);
    expect(ALL_STORY_MISSIONS.map(m => m.missionNumber)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(new Set(ids).size).toBe(15);
  });
  it('allows the opening mission and rejects invalid identities', () => {
    expect(validateMissionUnlockState('story_act1_m1', []).isUnlocked).toBe(true);
    expect(validateMissionUnlockState('story_act1_m2', []).isUnlocked).toBe(false);
    expect(validateMissionUnlockState('missing', []).isUnlocked).toBe(false);
    expect(validateMissionUnlockState(null, []).isUnlocked).toBe(false);
  });
  it('requires the complete ordered prefix, not just the immediate predecessor', () => {
    for (let i = 1; i < ids.length; i++) {
      expect(validateMissionUnlockState(ids[i], []).isUnlocked).toBe(false);
      expect(validateMissionUnlockState(ids[i], ids.slice(0, i)).isUnlocked).toBe(true);
      for (let missing = 0; missing < i; missing++) {
        expect(validateMissionUnlockState(ids[i], ids.slice(0, i).filter((_, j) => j !== missing)).isUnlocked).toBe(false);
      }
    }
  });
  it('accepts legacy story-prefixed IDs without counting duplicates, UEE or roam records', () => {
    expect(validateMissionUnlockState(ids[2], [`story:${ids[0]}`, ids[1], ids[1]]).isUnlocked).toBe(true);
    expect(validateMissionUnlockState(ids[2], [`uee:${ids[0]}`, ids[1]]).isUnlocked).toBe(false);
    expect(validateMissionUnlockState(ids[2], [`roam:${ids[0]}`, ids[1]]).isUnlocked).toBe(false);
    expect(normalizeStoryCompletionIds([ids[0], `story:${ids[0]}`]).size).toBe(1);
  });
  it('isolates Ashblock preview from the legacy mission chain', () => {
    expect(validateMissionUnlockState(ASHBLOCK_STORY_MISSION.id, ids).isUnlocked).toBe(false);
    expect(validateMissionUnlockState(ids[1], [ASHBLOCK_STORY_MISSION.id]).isUnlocked).toBe(false);
  });
  it('rejects carried-over Borax and other non-campaign fighters, even on a fully completed legacy save', () => {
    for (const id of ['borax', 'boryn', 'vharok', 'unknown', null]) {
      expect(isLegacyCampaignFighter(id)).toBe(false);
      expect(getLegacyStoryEntry(ids[14], ids, id).isUnlocked).toBe(false);
    }
    for (const id of ['kai', 'jax', 'kai-jax', 'kaijax', 'kai_jax']) {
      expect(getLegacyStoryEntry(ids[14], ids.slice(0, 14), id).isUnlocked).toBe(true);
      expect(getLegacyStoryEntry(ids[14], [], id).isUnlocked).toBe(false);
    }
    expect(isDefaultUnlockedVersusFighter('borax')).toBe(true);
  });
});

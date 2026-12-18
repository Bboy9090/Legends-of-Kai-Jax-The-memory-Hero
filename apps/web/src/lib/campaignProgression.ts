import { ALL_STORY_MISSIONS, type StoryMission } from './story_missions';

export interface MissionAccess {
  isUnlocked: boolean;
  mission?: StoryMission;
  reason?: string;
}

/** Legacy saves sometimes use story:<id>. Never interpret UEE, roam or unknown IDs as story progress. */
export function normalizeStoryCompletionIds(completedIds: readonly string[]): ReadonlySet<string> {
  return new Set(completedIds
    .filter((id): id is string => typeof id === 'string')
    .map(id => id.startsWith('story:') ? id.slice('story:'.length) : id));
}

/** This registry is the pre-Bloodward vertical slice, not Book I completion authority. */
export function validateMissionUnlockState(id: string | null, completedIds: readonly string[]): MissionAccess {
  if (!id) return { isUnlocked: false, reason: 'No mission selected.' };
  const index = ALL_STORY_MISSIONS.findIndex((mission) => mission.id === id);
  if (index < 0) return { isUnlocked: false, reason: `Unknown mission: ${id}` };
  const mission = ALL_STORY_MISSIONS[index];
  const completed = normalizeStoryCompletionIds(completedIds);
  const missing = ALL_STORY_MISSIONS.slice(0, index).find(prerequisite => !completed.has(prerequisite.id));
  if (!missing) return { isUnlocked: true, mission };
  return { isUnlocked: false, mission, reason: `Complete ${missing.title} first.` };
}

/** Only the currently qualified campaign hero cards can enter the legacy story.
 * Versus and Training have their own independent roster and must not use this gate.
 * The Ashblock preview has its own fixed pre-fusion Kai authority.
 */
export function isLegacyCampaignFighter(id: string | null): boolean {
  return id === 'kai' || id === 'jax' || id === 'kai-jax' || id === 'kaijax' || id === 'kai_jax';
}

export function getLegacyStoryEntry(id: string | null, completedIds: readonly string[], fighterId: string | null): MissionAccess {
  const access = validateMissionUnlockState(id, completedIds);
  if (!access.isUnlocked) return access;
  if (!isLegacyCampaignFighter(fighterId)) {
    return { ...access, isUnlocked: false, reason: 'Choose a campaign hero. Mentors are not available in this story.' };
  }
  return access;
}

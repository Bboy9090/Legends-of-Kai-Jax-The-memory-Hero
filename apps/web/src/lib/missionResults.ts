import { ALL_STORY_MISSIONS, type StoryMission } from "./story_missions";
import { normalizeStoryCompletionIds, validateMissionUnlockState } from "./campaignProgression";

/** What actually happened in a story mission, measured during play. */
export interface MissionStats {
  /** Active play time in seconds (pauses excluded). */
  timeSec: number;
  enemiesDefeated: number;
  /** Health at the end divided by max health, 0..1. */
  healthKept: number;
  bestCombo: number;
}

export type MissionGrade = "S" | "A" | "B" | "C" | "D";

/**
 * Par time for a mission: its own time limit when it has one, otherwise
 * 10 seconds per enemy plus 5 seconds per wave.
 */
export function missionParSeconds(mission: Pick<StoryMission, "timeLimit" | "enemyWaves">): number {
  if (mission.timeLimit && mission.timeLimit > 0) return mission.timeLimit;
  const enemies = mission.enemyWaves.reduce((sum, w) => sum + w.count, 0);
  return Math.max(30, enemies * 10 + mission.enemyWaves.length * 5);
}

/**
 * Grade from measured play only: health kept (50%), pace against par (30%)
 * and best combo up to 10 hits (20%). S >= 90, A >= 75, B >= 60, C >= 45.
 */
export function gradeMission(stats: MissionStats, parSec: number): { grade: MissionGrade; score: number } {
  const clamp = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
  const health = clamp(stats.healthKept);
  const pace = stats.timeSec > 0 ? clamp(parSec / stats.timeSec) : 1;
  const combo = clamp(stats.bestCombo / 10);
  const score = Math.round((health * 0.5 + pace * 0.3 + combo * 0.2) * 100);
  const grade: MissionGrade = score >= 90 ? "S" : score >= 75 ? "A" : score >= 60 ? "B" : score >= 45 ? "C" : "D";
  return { grade, score };
}

/** The next campaign mission after `currentId` that is unlocked once it is completed, or null. */
export function nextStoryMissionId(currentId: string, completedIds: readonly string[]): string | null {
  // Saves may hold legacy "story:<id>" records; normalize before comparing.
  const done = new Set(normalizeStoryCompletionIds(completedIds));
  done.add(currentId);
  const doneList = [...done];
  const index = ALL_STORY_MISSIONS.findIndex((m) => m.id === currentId);
  if (index < 0) return null;
  for (const mission of ALL_STORY_MISSIONS.slice(index + 1)) {
    if (!done.has(mission.id) && validateMissionUnlockState(mission.id, doneList).isUnlocked) return mission.id;
  }
  return null;
}

export function formatMissionTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

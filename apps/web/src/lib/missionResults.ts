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

/** Capture scalar telemetry at the terminal gameplay transition. The outro
 * and results screen may render much later, with the live store still changing. */
export function captureMissionStats(
  clock: { activeMs: number; bestCombo: number },
  combat: { enemiesDefeated: number; player: { health: number; maxHealth: number } },
): Readonly<MissionStats> {
  const { health, maxHealth } = combat.player;
  return Object.freeze({
    timeSec: clock.activeMs / 1000,
    enemiesDefeated: combat.enemiesDefeated,
    healthKept: Number.isFinite(health) && Number.isFinite(maxHealth) && maxHealth > 0
      ? Math.max(0, health) / maxHealth : Number.NaN,
    bestCombo: clock.bestCombo,
  });
}

export const UNAVAILABLE_MISSION_STATS: Readonly<MissionStats> = Object.freeze({
  timeSec: Number.NaN, enemiesDefeated: Number.NaN, healthKept: Number.NaN, bestCombo: Number.NaN,
});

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
export type MissionRating = { grade: MissionGrade; score: number } | { grade: null; score: null };

export function gradeMission(stats: MissionStats, parSec: number): MissionRating {
  if (!Number.isFinite(stats.timeSec) || stats.timeSec <= 0 ||
      !Number.isFinite(parSec) || parSec <= 0 ||
      !Number.isFinite(stats.healthKept) || stats.healthKept < 0 || stats.healthKept > 1 ||
      !Number.isSafeInteger(stats.bestCombo) || stats.bestCombo < 0 ||
      !Number.isSafeInteger(stats.enemiesDefeated) || stats.enemiesDefeated < 0) {
    return { grade: null, score: null };
  }
  const health = stats.healthKept;
  const pace = Math.min(1, parSec / stats.timeSec);
  const combo = Math.min(1, stats.bestCombo / 10);
  const score = Math.round((health * 0.5 + pace * 0.3 + combo * 0.2) * 100);
  const grade: MissionGrade = score >= 90 ? "S" : score >= 75 ? "A" : score >= 60 ? "B" : score >= 45 ? "C" : "D";
  return { grade, score };
}

/** Narrative-only missions have no measured combat performance to rank. */
export function gradeStoryMission(mission: Pick<StoryMission, "timeLimit" | "enemyWaves">, stats: MissionStats): MissionRating {
  if (mission.enemyWaves.length === 0) return { grade: null, score: null };
  return gradeMission(stats, missionParSeconds(mission));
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
  if (!Number.isFinite(sec) || sec < 0) return "Unavailable";
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

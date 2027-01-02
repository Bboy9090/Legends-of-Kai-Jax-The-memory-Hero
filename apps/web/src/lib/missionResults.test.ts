import { describe, expect, it } from "vitest";
import { ALL_STORY_MISSIONS } from "./story_missions";
import { captureMissionStats, formatMissionTime, gradeMission, gradeStoryMission, missionParSeconds, nextStoryMissionId, UNAVAILABLE_MISSION_STATS } from "./missionResults";

describe("gradeMission", () => {
  it("awards S for a clean, fast, combo-heavy clear", () => {
    expect(gradeMission({ timeSec: 40, enemiesDefeated: 6, healthKept: 1, bestCombo: 12 }, 60)).toEqual({ grade: "S", score: 100 });
  });
  it("drops with damage taken, slow pace and short combos", () => {
    const mid = gradeMission({ timeSec: 90, enemiesDefeated: 6, healthKept: 0.6, bestCombo: 4 }, 60);
    expect(mid).toEqual({ grade: "C", score: 58 }); // 0.6*50 + (60/90)*30 + 0.4*20
    const low = gradeMission({ timeSec: 240, enemiesDefeated: 6, healthKept: 0.1, bestCombo: 1 }, 60);
    expect(low.grade).toBe("D");
  });
  it("is robust to bad input", () => {
    expect(gradeMission({ timeSec: 0, enemiesDefeated: 0, healthKept: Number.NaN, bestCombo: -3 }, 60)).toEqual({ grade: null, score: null });
    const clean = { timeSec: 40, enemiesDefeated: 6, healthKept: 1, bestCombo: 10 };
    for (const timeSec of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(gradeMission({ ...clean, timeSec }, 60)).toEqual({ grade: null, score: null });
    }
    for (const parSec of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(gradeMission(clean, parSec)).toEqual({ grade: null, score: null });
    }
    for (const stats of [{ ...clean, healthKept: 1.1 }, { ...clean, bestCombo: 1.5 }, { ...clean, enemiesDefeated: -1 }]) {
      expect(gradeMission(stats, 60)).toEqual({ grade: null, score: null });
    }
  });
  it("never ranks the real narrative-only epilogue", () => {
    const mission = ALL_STORY_MISSIONS.find((m) => m.id === "story_act3_m15")!;
    expect(mission.enemyWaves).toHaveLength(0);
    expect(gradeStoryMission(mission, { timeSec: 42, enemiesDefeated: 0, healthKept: 1, bestCombo: 10 })).toEqual({ grade: null, score: null });
  });
});

describe("missionParSeconds", () => {
  it("uses the time limit when present, otherwise enemy and wave counts", () => {
    expect(missionParSeconds({ timeLimit: 120, enemyWaves: [] })).toBe(120);
    expect(missionParSeconds({ enemyWaves: [{ type: "a", count: 4 }, { type: "b", count: 2 }] })).toBe(70);
    expect(missionParSeconds({ enemyWaves: [] })).toBe(30);
  });
});

describe("nextStoryMissionId", () => {
  it("returns the following campaign mission once the current one is done", () => {
    const [first, second] = ALL_STORY_MISSIONS;
    expect(nextStoryMissionId(first.id, [])).toBe(second.id);
  });
  it("skips missions completed under legacy story: ids", () => {
    const [m1, m2, m3] = ALL_STORY_MISSIONS;
    expect(nextStoryMissionId(m1.id, [`story:${m1.id}`, `story:${m2.id}`])).toBe(m3.id);
  });
  it("returns null after the final mission and for unknown ids", () => {
    const all = ALL_STORY_MISSIONS.map((m) => m.id);
    expect(nextStoryMissionId(all[all.length - 1], all.slice(0, -1))).toBeNull();
    expect(nextStoryMissionId("nope", [])).toBeNull();
  });
});

it("formats mission time as m:ss", () => {
  expect(formatMissionTime(65.4)).toBe("1:05");
});

it("reports invalid mission times as unavailable", () => {
  for (const time of [-1, Number.NaN, Number.POSITIVE_INFINITY]) expect(formatMissionTime(time)).toBe("Unavailable");
  expect(formatMissionTime(0)).toBe("0:00");
});

describe("terminal mission snapshot", () => {
  it("keeps the outcome stable if live state changes during the outro", () => {
    const clock = { activeMs: 43200, bestCombo: 7 };
    const combat = { enemiesDefeated: 3, player: { health: 52, maxHealth: 80 } };
    const result = captureMissionStats(clock, combat);
    const before = gradeMission(result, 60);
    clock.activeMs += 20000;
    clock.bestCombo = 10;
    combat.enemiesDefeated += 5;
    combat.player.health = 0;
    expect(result).toEqual({ timeSec: 43.2, bestCombo: 7, enemiesDefeated: 3, healthKept: 0.65 });
    expect(gradeMission(result, 60)).toEqual(before);
    expect(Object.isFrozen(result)).toBe(true);
  });

  it("distinguishes an actual defeat from absent or invalid measurements", () => {
    const clock = { activeMs: 10000, bestCombo: 0 };
    expect(captureMissionStats(clock, { enemiesDefeated: 0, player: { health: -5, maxHealth: 80 } }).healthKept).toBe(0);
    for (const player of [{ health: Infinity, maxHealth: 80 }, { health: 20, maxHealth: 0 }, { health: 20, maxHealth: Infinity }]) {
      const snapshot = captureMissionStats(clock, { enemiesDefeated: 0, player });
      expect(Number.isNaN(snapshot.healthKept)).toBe(true);
      expect(gradeMission(snapshot, 60)).toEqual({ grade: null, score: null });
    }
    expect(gradeMission(UNAVAILABLE_MISSION_STATS, 60)).toEqual({ grade: null, score: null });
  });
});

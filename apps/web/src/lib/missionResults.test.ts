import { describe, expect, it } from "vitest";
import { ALL_STORY_MISSIONS } from "./story_missions";
import { formatMissionTime, gradeMission, missionParSeconds, nextStoryMissionId } from "./missionResults";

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
    expect(gradeMission({ timeSec: 0, enemiesDefeated: 0, healthKept: Number.NaN, bestCombo: -3 }, 60).score).toBe(30);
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

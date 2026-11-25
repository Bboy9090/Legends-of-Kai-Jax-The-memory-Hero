import { describe, expect, it } from "vitest";
import {
  LEGEND_STYLE_MOVES,
  canTriggerLegendFinisher,
  createLegendStyleState,
  decayLegendStyle,
  deriveStyleGradeFromCombo,
  getStyleGradeMeta,
  recordStyleMoveHit,
  resolveStyleGrade,
} from "./legendStyleMoves";

describe("legendStyleMoves", () => {
  it("rewards move variety while diminishing repeated-move spam", () => {
    let varied = createLegendStyleState();
    varied = recordStyleMoveHit(varied, { attackType: "punch", attackTag: "j1", damage: 10 });
    varied = recordStyleMoveHit(varied, { attackType: "kick", attackTag: "k1", damage: 12 });
    varied = recordStyleMoveHit(varied, { attackType: "special", attackTag: "l1", damage: 16 });

    let spammed = createLegendStyleState();
    spammed = recordStyleMoveHit(spammed, { attackType: "punch", attackTag: "j1", damage: 10 });
    spammed = recordStyleMoveHit(spammed, { attackType: "punch", attackTag: "j1", damage: 10 });
    spammed = recordStyleMoveHit(spammed, { attackType: "punch", attackTag: "j1", damage: 10 });

    expect(varied.uniqueMoveCount).toBe(3);
    expect(spammed.uniqueMoveCount).toBe(1);
    expect(varied.score).toBeGreaterThan(spammed.score);
  });

  it("progresses through D -> C -> B -> A -> S -> SS -> LEGEND and tracks peakGrade", () => {
    expect(resolveStyleGrade(0)).toBe("D");
    expect(resolveStyleGrade(45)).toBe("C");
    expect(resolveStyleGrade(100)).toBe("B");
    expect(resolveStyleGrade(170)).toBe("A");
    expect(resolveStyleGrade(260)).toBe("S");
    expect(resolveStyleGrade(380)).toBe("SS");
    expect(resolveStyleGrade(520)).toBe("LEGEND");

    const meta = getStyleGradeMeta("LEGEND");
    expect(meta.damageMultiplier).toBe(1.25);

    let state = createLegendStyleState();
    const sequence = [
      { attackType: "punch" as const, attackTag: "a", damage: 22, counterHit: true },
      { attackType: "kick" as const, attackTag: "b", damage: 24, counterHit: true },
      { attackType: "special" as const, attackTag: "c", damage: 30, counterHit: true },
      { attackType: "ultimate" as const, attackTag: "d", damage: 36, counterHit: true },
      { attackType: "special" as const, attackTag: "e", damage: 30, counterHit: true },
      { attackType: "punch" as const, attackTag: "f", damage: 25, counterHit: true },
      { attackType: "kick" as const, attackTag: "g", damage: 28, counterHit: true },
      { attackType: "ultimate" as const, attackTag: "h", damage: 38, counterHit: true, resonancePct: 100 },
    ];
    for (const hit of sequence) {
      state = recordStyleMoveHit(state, hit);
    }

    expect(state.grade).toBe("LEGEND");
    expect(state.peakGrade).toBe("LEGEND");
    expect(state.finisherUnlocked).toBe(true);
  });

  it("detects all 5 signature Legend Style Move chains and gates Sovereign Rift Finale on A+ and 100% resonance", () => {
    expect(LEGEND_STYLE_MOVES).toHaveLength(5);

    // 1. Memory Claw Rush (punch, punch, punch)
    let rush = createLegendStyleState();
    rush = recordStyleMoveHit(rush, { attackType: "punch", attackTag: "1" });
    rush = recordStyleMoveHit(rush, { attackType: "punch", attackTag: "2" });
    rush = recordStyleMoveHit(rush, { attackType: "punch", attackTag: "3" });
    expect(rush.lastTriggeredLegendMove).toBe("memory_claw_rush");

    // 2. Storm Current Sweep (punch -> kick at C+)
    let sweep = createLegendStyleState();
    sweep = recordStyleMoveHit(sweep, { attackType: "punch", damage: 35 });
    sweep = recordStyleMoveHit(sweep, { attackType: "kick", damage: 20 });
    expect(sweep.lastTriggeredLegendMove).toBe("storm_current_sweep");

    // 3. Nine-Tail Flash Cancel (kick -> special at B+)
    let cancelState = { ...sweep, score: 110, grade: resolveStyleGrade(110), recentMoves: ["kick:k"] };
    cancelState = recordStyleMoveHit(cancelState, { attackType: "special", damage: 22 });
    expect(cancelState.lastTriggeredLegendMove).toBe("nine_tail_flash_cancel");

    // 4. Bloodward Breaker (ultimate/heavy -> special at A+)
    let breaker = { ...cancelState, score: 185, grade: resolveStyleGrade(185), recentMoves: ["ultimate:hv"] };
    breaker = recordStyleMoveHit(breaker, { attackType: "special", damage: 25 });
    expect(breaker.lastTriggeredLegendMove).toBe("bloodward_breaker");

    // 5. Sovereign Rift Finale gated on Grade A+ and Resonance 100%
    expect(canTriggerLegendFinisher(breaker, 99)).toBe(false);
    expect(canTriggerLegendFinisher(breaker, 100)).toBe(true);

    const blockedFinale = recordStyleMoveHit(breaker, { attackType: "ultimate", damage: 40, resonancePct: 50 });
    expect(blockedFinale.lastTriggeredLegendMove).not.toBe("sovereign_rift_finale");

    const firedFinale = recordStyleMoveHit(breaker, { attackType: "ultimate", damage: 40, resonancePct: 100 });
    expect(firedFinale.lastTriggeredLegendMove).toBe("sovereign_rift_finale");
  });

  it("decays style score after hold window expires and preserves peakGrade", () => {
    let state = createLegendStyleState();
    state = recordStyleMoveHit(state, { attackType: "punch", damage: 25 });
    state = recordStyleMoveHit(state, { attackType: "kick", damage: 25 });
    const peak = state.peakGrade;

    // Within hold window: score preserved while timer shrinks
    const holding = decayLegendStyle(state, 1.5);
    expect(holding.score).toBe(state.score);
    expect(holding.decayTimerSec).toBeLessThan(state.decayTimerSec);

    // Past hold window: score decays to 0 while peakGrade stays intact
    const depleted = decayLegendStyle(holding, 20);
    expect(depleted.score).toBe(0);
    expect(depleted.grade).toBe("D");
    expect(depleted.hitStreak).toBe(0);
    expect(depleted.peakGrade).toBe(peak);
  });

  it("sanitizes NaN, negative, and Infinity inputs in deriveStyleGradeFromCombo & resolveStyleGrade", () => {
    expect(resolveStyleGrade(Number.NaN)).toBe("D");
    expect(resolveStyleGrade(-500)).toBe("D");
    expect(resolveStyleGrade(Number.POSITIVE_INFINITY)).toBe("D");
    expect(deriveStyleGradeFromCombo(Number.NaN, -50, Number.POSITIVE_INFINITY)).toBe("D");
    expect(deriveStyleGradeFromCombo(6, 120, 100)).toBe("LEGEND");
  });
});

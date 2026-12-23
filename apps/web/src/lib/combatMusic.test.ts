import { describe, expect, it } from "vitest";
import { isBossEngaged, isBossOpponent } from "./combatMusic";

const enemy = (tier: string, over: Partial<{ isDead: boolean; isAggro: boolean }> = {}) =>
  ({ tier, isDead: false, isAggro: true, ...over });

describe("isBossEngaged", () => {
  it("is true only for a living, aggro boss-tier enemy", () => {
    expect(isBossEngaged([enemy("minion1"), enemy("boss1")])).toBe(true);
    expect(isBossEngaged([enemy("boss2")])).toBe(true);
    expect(isBossEngaged([enemy("minion1"), enemy("minion2")])).toBe(false);
    expect(isBossEngaged([enemy("boss1", { isDead: true })])).toBe(false);
    expect(isBossEngaged([enemy("boss1", { isAggro: false })])).toBe(false);
    expect(isBossEngaged([])).toBe(false);
  });
});

describe("isBossOpponent", () => {
  it("matches boss-class roster entries", () => {
    expect(isBossOpponent("hollow-architect")).toBe(true);
    expect(isBossOpponent("kai")).toBe(false);
    expect(isBossOpponent("not-a-fighter")).toBe(false);
  });
});

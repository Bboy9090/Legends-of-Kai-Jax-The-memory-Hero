import { describe, expect, it } from "vitest";
import { FIGHTERS } from "./characters";
import { CHARACTER_DATA_MAP } from "./characterStats";
import { VERSUS_ROSTER, VERSUS_ROSTER_IDS, isCanonRosterId } from "./versusRoster";

describe("canon roster filter", () => {
  it("accepts every canon id and the Kai-Jax aliases", () => {
    for (const entry of VERSUS_ROSTER) expect(isCanonRosterId(entry.id), entry.id).toBe(true);
    expect(isCanonRosterId("kaijax")).toBe(true);
    expect(isCanonRosterId(" Kai-Jax ")).toBe(true);
  });

  it("rejects the old extended roster and retired characters", () => {
    for (const id of ["kaison", "jaxon", "silver", "zephyr-drake", "croak-hawk", "peacock-frog", "sparky", "vharck"]) {
      expect(isCanonRosterId(id), id).toBe(false);
    }
  });

  it("leaves Beast Preview with each canon fighter that has a model exactly once", () => {
    const shown = FIGHTERS.filter((f) => VERSUS_ROSTER_IDS.includes(f.id)).map((f) => f.id);
    expect(shown.sort()).toEqual(["borax", "boryn", "jax", "kai", "kai-jax"]);
  });

  it("leaves the Codex with only canon characters", () => {
    const codex = VERSUS_ROSTER.map((e) => e.id).filter((id) => id in CHARACTER_DATA_MAP);
    expect(codex).toContain("kai-jax");
    expect(codex).not.toContain("kaison");
    expect(codex).not.toContain("silver");
    expect(codex.every(isCanonRosterId)).toBe(true);
  });
});

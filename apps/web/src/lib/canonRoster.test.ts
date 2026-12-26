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

  it("gives Kai a canon Codex entry and points Jax at Kai, not Kaison", () => {
    const codex = VERSUS_ROSTER.map((e) => e.id).filter((id) => id in CHARACTER_DATA_MAP);
    expect(codex.slice(0, 3)).toEqual(["kai", "jax", "kai-jax"]);
    const kai = CHARACTER_DATA_MAP.kai;
    expect(kai.portraitPath).toBe("/images/canon/portraits/kai.webp");
    expect(`${kai.description} ${kai.bio}`).toMatch(/four .*spider limbs/i);
    expect(kai.visualIdentity.silhouette).not.toMatch(/fox|wolf|hedgehog/);
    const jaxLinks = CHARACTER_DATA_MAP.jax.relationships.map((r) => r.characterId);
    expect(jaxLinks).toContain("kai");
    expect(jaxLinks).not.toContain("kaison");
  });

  it("shows Vharok in the Codex under his canon id and name", () => {
    const codex = VERSUS_ROSTER.map((e) => e.id).filter((id) => id in CHARACTER_DATA_MAP);
    expect(codex).toContain("vharok");
    expect(codex).not.toContain("vharck");
    expect(CHARACTER_DATA_MAP.vharok.name).toBe("Vharok");
  });
});

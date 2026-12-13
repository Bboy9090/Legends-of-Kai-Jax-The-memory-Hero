import { describe, expect, it } from "vitest";
import { ARCHIVED_CHARACTER_IDS, isArchivedCharacter } from "./archivedCharacterIds";
import { FIGHTERS, getFighterById } from "./characters";
import { MODEL_REGISTRY, getModelConfig } from "../assets/modelRegistry";
import { VERSUS_ROSTER } from "./versusRoster";
import { buildEncounterEnemies, DISTRICTS } from "./encounters";
import { getCharacterData } from "./characterStats";
import { getCharacterPowerMatrix } from "./abilitySystems";

describe("creator-retired character isolation", () => {
  it.each(ARCHIVED_CHARACTER_IDS)("rejects active registrations for %s", id => {
    expect(isArchivedCharacter(id)).toBe(true);
    expect(getFighterById(id)).toBeNull();
    expect(getModelConfig(id)).toBeNull();
    expect(Object.hasOwn(MODEL_REGISTRY, id)).toBe(false);
    expect(VERSUS_ROSTER.some(entry => entry.id === id)).toBe(false);
    expect(getCharacterData(id)).toBeUndefined();
    expect(getCharacterPowerMatrix(id)).toBeUndefined();
  });
  it("preserves all five protected identities", () => {
    for (const id of ["kai", "jax", "kaijax", "borax", "boryn"]) {
      expect(isArchivedCharacter(id)).toBe(false);
      expect(FIGHTERS.some(f => f.id === id)).toBe(true);
      expect(getModelConfig(id)).not.toBeNull();
    }
  });
  it("does not generate retired district enemies or change encounter counts", () => {
    for (const district of Object.values(DISTRICTS)) {
      district.encounters.forEach((spec, encounterIndex) => {
        const enemies = buildEncounterEnemies({districtId: district.id, encounterIndex, spec});
        expect(enemies.length).toBe(spec.minionCount + Number(spec.includeBoss));
        for (const enemy of enemies) {
          expect(isArchivedCharacter(enemy.fighterId)).toBe(false);
          expect(getModelConfig(enemy.fighterId)).not.toBeNull();
        }
      });
    }
  });
});

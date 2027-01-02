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
    expect(Object.prototype.hasOwnProperty.call(MODEL_REGISTRY, id)).toBe(false);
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

import { useTransformations } from "./stores/useTransformations";
import { getMissionById as getLegacyMission, getAvailableMissions, MISSION_REGISTRY } from "./missionRegistry";
import { getMissionById as getActMission, ACT_I_MISSIONS } from "./missions";

describe("archived mission and transformation boundaries", () => {
  it("does not expose retired missions and preserves the next prerequisite", () => {
    expect(getLegacyMission(7)).toBeUndefined();
    expect(getLegacyMission(8)?.prerequisites).toEqual([6]);
    expect(getAvailableMissions([1,2,3,4,5,6]).some(m => m.id === 8)).toBe(true);
    expect(getAvailableMissions([1,2,3,4,5]).some(m => m.id === 8)).toBe(false);
    const ids = new Set(MISSION_REGISTRY.map(m => m.id));
    for (const m of MISSION_REGISTRY) for (const dep of m.prerequisites ?? []) expect(ids.has(dep)).toBe(true);
    expect(getActMission("act1_m4")).toBeUndefined();
    expect(ACT_I_MISSIONS.some(m => m.id === "act1_m4")).toBe(false);
  });
  it.each([...ARCHIVED_CHARACTER_IDS, "lunara-solis", "SPARKY"])("rejects transformation actions for %s", id => {
    const before = useTransformations.getState();
    before.addTransformationEnergy(id, 100);
    before.unlockTransformation(id, 1);
    before.activateTransformation(id, 1);
    before.deactivateTransformation(id);
    before.tickTransformDuration(id);
    const after = useTransformations.getState();
    expect(after).toBe(before);
    expect(after.canTransform(id, 0)).toBe(false);
    expect(after.canTransform(id, 1)).toBe(false);
    expect(after.getHeroTransformation(id)).toBeNull();
  });
  it("retains an existing non-retired transformation path", () => {
    const before = useTransformations.getState();
    try {
      before.addTransformationEnergy("jaxon", 100);
      before.unlockTransformation("jaxon", 1);
      expect(useTransformations.getState().canTransform("jaxon", 1)).toBe(true);
      before.activateTransformation("jaxon", 1);
      expect(useTransformations.getState().transformationLevels.jaxon).toBe(1);
    } finally {
      useTransformations.setState(before, true);
    }
  });
});

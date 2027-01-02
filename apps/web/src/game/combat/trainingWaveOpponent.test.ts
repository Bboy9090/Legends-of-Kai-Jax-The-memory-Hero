import { describe, expect, it } from "vitest";
import { selectWaveOpponent } from "./trainingWaveOpponent";
import { MODEL_REGISTRY } from "../../assets/modelRegistry";
import { admitsEnemyRegistryModel, enemyRegistryId } from "../characters/modelPresentation";

describe("Training opponent identity isolation", () => {
  it("uses actual individually registered practice opponents, not renamed masters", () => {
    const cases = [
      ["minion1", 0, "syndicate_brawler"],
      ["minion1", 1, "syndicate_stalker"],
      ["minion2", 2, "syndicate_brawler"],
      ["minion2", 3, "syndicate_stalker"],
      ["boss1", 0, "fang_enforcer"],
    ] as const;
    for (const [tier, index, id] of cases) {
      expect(selectWaveOpponent(tier, index, true)).toBe(id);
      expect(admitsEnemyRegistryModel(id, MODEL_REGISTRY[enemyRegistryId(id)]?.path)).toBe(true);
    }
  });

  it("retains all historical non-Training identities and refuses masquerading", () => {
    expect(selectWaveOpponent("minion1", 0, false)).toBe("vesryn");
    expect(selectWaveOpponent("minion2", 1, false)).toBe("rookan");
    expect(selectWaveOpponent("boss1", 0, false)).toBe("vharok");
    expect(admitsEnemyRegistryModel("vesryn", MODEL_REGISTRY.syndicate_brawler.path)).toBe(false);
    expect(admitsEnemyRegistryModel("rookan", MODEL_REGISTRY.syndicate_stalker.path)).toBe(false);
    expect(admitsEnemyRegistryModel("vharok", MODEL_REGISTRY.fang_enforcer.path)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CHARACTER_DATA_MAP } from "../../../lib/characterStats";

/**
 * Ancestral canon (franchise bible, creator direction 2026-12-12):
 * - Boryn (Sabertooth tiger) and Borax (Sabertooth lion, full storm mane, no stripes) are
 *   sworn/adoptive brothers raised and trained under Vharok, the Elder Fang, who presided over
 *   the selection and training of children for mercenary service.
 * - Boryn took in two unclaimed cubs (Kai and Jax); no biological paternity. His death is permanent.
 * - After Boryn's death Borax becomes their chosen second father; he survives through Book VII.
 * - Kai-Jax formed from Kai and Jax (not the legacy "Kaison and Jaxon"), with exactly three tails.
 */
const SRC = resolve(__dirname, "../../..");
const bio = (id: string) => `${CHARACTER_DATA_MAP[id]?.bio ?? ""} ${CHARACTER_DATA_MAP[id]?.lore ?? ""}`;

describe("ancestral canon in player-facing character data", () => {
  it("Kai-Jax is formed from Kai and Jax, with three tails", () => {
    expect(bio("kai-jax")).not.toMatch(/Kaison|Jaxon/);
    expect(bio("kai-jax")).toMatch(/Kai and Jax/);
    expect(bio("kai-jax")).toMatch(/exactly three tails/);
    expect(bio("kai-jax")).toMatch(/Nine Energy Domains describe progression, not additional physical tails/);
  });

  it("Boryn: Sabertooth tiger, raised under Vharok, father by choice, permanently dead", () => {
    const b = bio("boryn");
    expect(b).toMatch(/Sabertooth tiger/);
    expect(b).toMatch(/Vharok/);
    expect(b).not.toMatch(/bloodline/i);
    expect(b).toMatch(/death is permanent/);
  });

  it("Borax: Sabertooth lion, Boryn's sworn brother, chosen second father", () => {
    const b = bio("borax");
    expect(b).toMatch(/Sabertooth lion/);
    expect(b).toMatch(/sworn brother/);
    expect(b).toMatch(/second father/);
    expect(b).not.toMatch(/stripe/i);
    expect(CHARACTER_DATA_MAP.borax.title).toBe("The Returning Fang");
    expect(b).toMatch(/Alive in Bloodward/);
    expect(b).toMatch(/final telepathic transmission/);
    expect(b).toMatch(/Storm Ronin: The Age of Law/);
  });

  it("Vharok is the Elder Fang who ran the child-selection institution, not a prophet", () => {
    const v = CHARACTER_DATA_MAP["vharok"];
    expect(v?.name).toBe("Vharok");
    expect(v?.displayName).toBe("VHAROK");
    expect(v?.description).not.toMatch(/prophec|prophet/i);
    expect(v?.id).not.toBe(CHARACTER_DATA_MAP.borax.id);
    expect(bio("vharok")).toMatch(/Elder Fang/);
    expect(bio("vharok")).not.toMatch(/prophec|transcended normal lifespans/i);
    expect(v?.id).toBe("vharok");
    expect(CHARACTER_DATA_MAP["vharck"]).toBeUndefined();
    expect(JSON.stringify(v)).not.toMatch(/prophec|prophet|CHRONOS/i);
  });

  it("Legend Select never presents the living Borax as an echo of the dead", () => {
    const legend = readFileSync(join(SRC, "components/game/LegendSelectScreen.tsx"), "utf8");
    expect(legend).not.toMatch(/GUARDIAN ECHO/);
    expect(legend).toMatch(/SECOND FATHER/);
  });
});

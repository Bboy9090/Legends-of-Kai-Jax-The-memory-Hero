import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { CHARACTER_DATA_MAP, VOLTER_DATA } from "./characterStats";
import { isCanonRosterId } from "./versusRoster";

const protectedPortraits = {
  "kai": "kai.webp", "jax": "jax.webp", "kai-jax": "kai-jax.webp",
  "boryn": "boryn.webp", "borax": "borax.webp",
} as const;
const pending = ["vharok", "aurelion", "selene", "miri", "old-moss", "rikka", "mirek", "sable-nine"];

describe("portrait provenance and held artwork", () => {
  it("keeps the five previously bound original portrait paths and files", () => {
    for (const [id, file] of Object.entries(protectedPortraits)) {
      const p = "/images/canon/portraits/" + file;
      expect(CHARACTER_DATA_MAP[id]?.portraitPath, id).toBe(p);
      expect(existsSync(resolve("public", p.slice(1))), id).toBe(true);
    }
  });
  it("does not point held or missing canon identities at imaginary image files", () => {
    for (const id of pending) {
      expect(isCanonRosterId(id), id).toBe(true);
      expect(CHARACTER_DATA_MAP[id], id).toBeDefined();
      expect(CHARACTER_DATA_MAP[id].portraitPath, id).toBeUndefined();
    }
  });
  it("preserves archived stat records while withdrawing obsolete portrait paths", () => {
    expect(CHARACTER_DATA_MAP.kaison.stats.characterId).toBe("kaison");
    expect(CHARACTER_DATA_MAP.silver.stats.characterId).toBe("silver");
    expect(VOLTER_DATA.stats.characterId).toBe("volter");
    expect(CHARACTER_DATA_MAP.kaison.portraitPath).toBeUndefined();
    expect(CHARACTER_DATA_MAP.silver.portraitPath).toBeUndefined();
    expect(VOLTER_DATA.portraitPath).toBeUndefined();
  });
  it("has no dangling path or pre-canon images in the entire runtime data map", () => {
    for (const [id, data] of Object.entries(CHARACTER_DATA_MAP)) {
      if (!data.portraitPath) continue;
      expect(data.portraitPath, id).toMatch(/^\/images\/canon\/portraits\/[a-z-]+\.webp$/);
      expect(existsSync(resolve("public", data.portraitPath.slice(1))), id).toBe(true);
    }
  });
});

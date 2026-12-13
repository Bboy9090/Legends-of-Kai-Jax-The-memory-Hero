import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { CANON_ART, CANON_TURNAROUNDS, canonArtSrc, type CanonId, type CanonView } from "./CanonArt";

const WEB = resolve(__dirname, "../../../..");
const pub = (url: string) => join(WEB, "public", url);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return sourceFiles(p);
    return /\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

describe("canon character art", () => {
  it("ships every declared canon view and turnaround", () => {
    for (const id of Object.keys(CANON_ART) as CanonId[]) {
      for (const view of Object.keys(CANON_ART[id].views) as CanonView[]) {
        expect(existsSync(pub(canonArtSrc(id, view))), `${id} ${view}`).toBe(true);
      }
    }
    for (const t of CANON_TURNAROUNDS) expect(existsSync(pub(t.url)), t.url).toBe(true);
  });

  it("ships the canon portrait crops used by the HUD and Codex", () => {
    for (const id of ["kai-jax", "kai", "jax", "boryn", "borax"]) {
      expect(existsSync(pub(`/images/canon/portraits/${id}.webp`)), id).toBe(true);
    }
  });

  it("refuses views that were never exported", () => {
    expect(() => canonArtSrc("boryn", "back")).toThrow();
  });

  it("no screen references the pre-canon wolf/fox art", () => {
    const offenders = sourceFiles(join(WEB, "src"))
      .map((f) => [f, readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")] as const)
      .filter(([, text]) => /\/brand\/kai-(and-jax-before-merge|jax-vs-architect)\.png|\/images\/lore\/[\w-]+\.png|\/images\/characters\/(kai-jax|jax|boryn|borax)\.png/.test(text))
      .map(([f]) => f.slice(WEB.length + 1));
    expect(offenders).toEqual([]);
  });
});

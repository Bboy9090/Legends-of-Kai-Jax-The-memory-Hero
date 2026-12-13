import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * Canon lock: Kai-Jax has exactly three physical tails. The Nine Energy Domains are
 * progression capabilities, never tails. Player-facing copy must not describe Kai-Jax
 * (or the world) as nine-tailed.
 *
 * Allowed on purpose:
 * - Lunara Solis canonically has nine tails (docs/BEAST_KIN_MASTER_REGISTRY.md), so her dialogue may say so.
 * - systems/TransformationSystem.ts "Nine-Tail Sage" is unreachable legacy code (only its enum is imported);
 *   it is tracked as debt, not shown to players.
 */
const SRC = resolve(__dirname, "../../..");
const ALLOW = [
  { file: "lib/dialogue.ts", text: "Nine tails, one prophecy." },
  { file: "systems/TransformationSystem.ts", text: "Nine-Tail Sage" },
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return files(p);
    return /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });
}

describe("canon terminology: three tails, Nine Energy Domains", () => {
  it("no player-facing nine-tail wording outside the allowlist", () => {
    const hits: string[] = [];
    for (const f of files(SRC)) {
      const rel = f.slice(SRC.length + 1);
      readFileSync(f, "utf8").split("\n").forEach((line, i) => {
        const code = line.replace(/\/\/.*$|^\s*\*.*$|\/\*.*?\*\//g, "");
        if (/\bconsole\.(log|warn|error|info|debug)\(/.test(code)) return; // developer diagnostics (rig bone anchors), not player copy
        if (!/\bnine[- ]?tail|\b9[- ]?tails?\b/i.test(code)) return;
        if (ALLOW.some((a) => a.file === rel && code.includes(a.text))) return;
        hits.push(`${rel}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it("the Lore Hub labels the tails section as three tails and names the Nine Energy Domains", () => {
    const lore = readFileSync(join(SRC, "components/game/LoreHub.tsx"), "utf8");
    expect(lore).toContain("Three Tails");
    expect(lore).toContain("Nine Energy Domains are progression capabilities");
  });
});

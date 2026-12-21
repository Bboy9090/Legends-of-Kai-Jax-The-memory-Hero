/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the Mission 6 devtests. */
import { test, expect, type Page } from "@playwright/test";

/**
 * Regression: the versus/training BattleUI must not paint an opaque backdrop over the
 * 3D battle canvas (same defect class as #482 / AdventureHUD).
 *
 * BattleUI's root was a full-screen fixed .kj-vision-shell with z-index:auto placed
 * AFTER the canvas wrapper in DOM order. A z-index scan misses that, so this test
 * checks (1) every full-viewport element that follows the canvas in DOM order for an
 * opaque fill, and (2) that the battle centre actually shows scene detail.
 * Before the fix the centre was flat #05070b: 9-10 colours, luminance std ~3.5 at
 * 1280x720, 390x844 and 412x915; with the backdrop removed it was 120-334 colours.
 *
 * Chromium evidence only; NOT native WebView evidence.
 */

async function enterTrainingBattle(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
  await page.evaluate(() => (window as any).runnerStore.getState().setGameState("versus-select"));
  await expect(page.getByRole("heading", { name: "Character Select" })).toBeVisible({ timeout: 20000 });
  await page.getByRole("button", { name: /^Kai,.*playable/ }).click();
  await page.getByRole("button", { name: "Training", exact: true }).click();
  await page.waitForFunction(() => (window as any).runnerStore?.getState?.().gameState === "playing", null, { timeout: 20000 });
  await page.waitForFunction(() => (window as any).battleStore?.getState?.().battlePhase === "fighting", null, { timeout: 30000 });
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(2500); // let the scene draw a few frames
}

/** Luminance stats of the central region of a page screenshot. */
async function centreStats(page: Page) {
  const png = await page.screenshot();
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const x0 = Math.floor(img.width * 0.3), y0 = Math.floor(img.height * 0.3);
    const w = Math.floor(img.width * 0.4), h = Math.floor(img.height * 0.4);
    const d = ctx.getImageData(x0, y0, w, h).data;
    let sum = 0, sum2 = 0, n = 0;
    const colours = new Set<number>();
    for (let i = 0; i < d.length; i += 16) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      sum += l; sum2 += l * l; n++;
      colours.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3));
    }
    const mean = sum / n;
    return { mean: +mean.toFixed(1), std: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(1), colours: colours.size };
  }, png.toString("base64"));
}

for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }, { width: 412, height: 915 }]) {
  test(`battle ${vp.width}x${vp.height}: nothing opaque paints over the 3D battle canvas`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(vp);
    await enterTrainingBattle(page);

    const blockers = await page.evaluate(() => {
      const canvas = document.querySelector("canvas")!;
      const out: Array<{ cls: string; bg: string; img: string }> = [];
      for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
        if (el === canvas || el.contains(canvas) || canvas.contains(el)) continue;
        if (!(canvas.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < innerWidth - 1 || r.height < innerHeight - 1) continue;
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed" && cs.position !== "absolute") continue;
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
        const parts = (cs.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1] ?? "").split(",").map((v) => v.trim());
        const alpha = parts.length === 4 ? Number(parts[3]) : parts.length === 3 ? 1 : 0;
        if (alpha > 0.5 || cs.backgroundImage !== "none") {
          out.push({ cls: String(el.className).slice(0, 80), bg: cs.backgroundColor, img: cs.backgroundImage.slice(0, 60) });
        }
      }
      return out;
    });
    const centre = await centreStats(page);
    await page.screenshot({ path: `test-results/battle-visibility-${vp.width}x${vp.height}.png` });
    console.log("BATTLE_VISIBILITY", JSON.stringify({ viewport: vp, blockers, centre }));

    expect(blockers).toEqual([]);
    expect(centre.colours).toBeGreaterThanOrEqual(40);
    // The defect measured std ~3.5 with 9-10 colours. The compact phone battle scene
    // (no sky environment, fighters framed at the floor) measures std ~14.7 with ~80
    // colours, so 8 keeps a wide margin above the opaque-backdrop failure.
    expect(centre.std).toBeGreaterThanOrEqual(8);
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the Mission 6 devtests. */
import { test, expect } from "@playwright/test";

/**
 * Flashback "When the Gods Still Had Bodies": entered from the Lore Hub, it renders the First
 * Sabertooth Gods as beast spirits (non-playable) under the Raging City sky, walks all beats, and
 * returns to the Lore Hub. Checks the spirit GLBs load (HTTP 200) and the canvas is not blank.
 *
 * Chromium + SwiftShader evidence only; NOT physical-GPU or native WebView evidence.
 */
for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(`flashback ${vp.width}x${vp.height}: four god spirits, all beats, returns to the Lore Hub`, async ({ page }) => {
    test.setTimeout(180_000);
    const glbs: string[] = [];
    const failed: string[] = [];
    page.on("response", (r) => {
      if (/characters\/[a-z_]+_sabertooth_god\.glb/.test(r.url())) glbs.push(`${r.status()} ${r.url().replace(/^.*characters\//, "")}`);
      if (r.status() >= 400 && !/favicon/.test(r.url())) failed.push(`${r.status()} ${r.url()}`);
    });
    await page.setViewportSize(vp);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
    await page.waitForTimeout(4200); // let the intro finish
    await page.evaluate(() => (window as any).runnerStore.getState().setGameState("lore-hub"));
    // Story section of the Lore Hub carries the entry point.
    await page.evaluate(() => {
      const b = [...document.querySelectorAll("button")].find((x) => /^story$/i.test(x.textContent?.trim() ?? ""));
      b?.click();
    });
    await page.getByTestId("lorehub-flashback-gods").click();
    await expect(page.getByTestId("flashback-scene")).toBeVisible({ timeout: 20000 });
    await expect.poll(() => glbs.length, { timeout: 30000 }).toBeGreaterThanOrEqual(4);
    await page.waitForTimeout(3500);

    const seen: string[] = [];
    for (let i = 0; i < 8; i++) {
      seen.push(await page.getByTestId("flashback-scene").getAttribute("data-beat") ?? "");
      if (i === 2) {
        const png = await page.locator("canvas").first().screenshot();
        const stats = await page.evaluate(async (b64) => {
          const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
          const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
          const ctx = c.getContext("2d")!; ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, img.width, img.height).data; const cols = new Set<number>();
          for (let k = 0; k < d.length; k += 64) cols.add((d[k] >> 3) << 10 | (d[k + 1] >> 3) << 5 | (d[k + 2] >> 3));
          return { colours: cols.size };
        }, png.toString("base64"));
        console.log("FLASHBACK_CANVAS", JSON.stringify({ viewport: vp, ...stats }));
        expect(stats.colours, "flashback canvas renders the scene").toBeGreaterThan(60);
      }
      if (process.env.SHOT_DIR && (i === 2 || i === 6)) await page.screenshot({ path: `${process.env.SHOT_DIR}/flashback-${vp.width}-${i}.png` });
      await page.getByTestId("flashback-next").click();
      await page.waitForTimeout(300);
    }
    console.log("FLASHBACK_BEATS", JSON.stringify({ seen, glbs, failed }));
    expect(seen).toEqual(["memory", "ulgorr", "pyraxis", "thryxen", "kar-voth", "myrr-kai", "division", "warning"]);
    expect(glbs.filter((g) => g.startsWith("200"))).toHaveLength(4);
    expect(failed).toEqual([]);
    await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().gameState)).toBe("lore-hub");
  });
}

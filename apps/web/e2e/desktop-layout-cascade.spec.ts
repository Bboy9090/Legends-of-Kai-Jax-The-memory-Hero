/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the Mission 6 devtests. */
import { test, expect } from "@playwright/test";

/**
 * Regression: unlayered CSS must not override Tailwind's responsive utilities.
 *
 * bronx_grit.css used to redefine .flex/.flex-col/.fixed/.absolute/... outside any
 * @layer. Tailwind v4 utilities live in @layer utilities and unlayered CSS always wins,
 * so every lg:/sm: variant that conflicted was dead. At desktop widths the Character
 * Select <main> stayed a column and the 3D preview canvas collapsed to 0px tall
 * (1276x0 at 1280x720). Mobile layouts were unaffected.
 *
 * Chromium evidence only; NOT native WebView evidence.
 */
for (const vp of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }, { width: 1024, height: 768 }]) {
  test(`character select ${vp.width}x${vp.height}: desktop layout applies and 3D preview is visible`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(vp);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
    await page.evaluate(() => (window as any).runnerStore.getState().setGameState("versus-select"));
    await expect(page.getByRole("heading", { name: "Character Select" })).toBeVisible({ timeout: 20000 });
    await expect(page.locator("main canvas").first()).toBeAttached({ timeout: 20000 });
    const r = await page.evaluate(() => {
      const main = document.querySelector("main")!;
      const c = main.querySelector("canvas")!.getBoundingClientRect();
      return { dir: getComputedStyle(main).flexDirection, w: Math.round(c.width), h: Math.round(c.height) };
    });
    console.log("DESKTOP_LAYOUT", JSON.stringify({ viewport: vp, ...r }));
    expect(r.dir).toBe("row");
    expect(r.h).toBeGreaterThan(vp.height * 0.5);
    expect(r.w).toBeGreaterThan(vp.width * 0.4);
  });
}

test("main menu 1280x720: positioned kj-vision-panel keeps its Tailwind position", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
  await page.evaluate(() => (window as any).runnerStore.getState().setGameState("menu"));
  const card = page.locator(".kj-vision-panel.absolute").first();
  await expect(card).toBeVisible({ timeout: 20000 });
  expect(await card.evaluate((el) => getComputedStyle(el).position)).toBe("absolute");
  const b = await card.boundingBox();
  expect(b && b.y + b.height <= 720).toBeTruthy();
});

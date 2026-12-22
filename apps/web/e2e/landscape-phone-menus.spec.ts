/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the other e2e specs. */
import { test, expect, type Page } from "@playwright/test";

/**
 * The native apps are landscape-locked (Android sensorLandscape, iPhone
 * landscape only), as the original Android build was. On a ~390px tall screen
 * every menu control must be visible or reachable by scrolling, and versus
 * select must show preview and roster side by side.
 *
 * Chromium phone-sized viewports only; not native WebView evidence.
 */
const SCREENS = ["menu", "story-hub", "campaign-map", "mission-select", "versus-select", "character-select",
  "lore-hub", "settings", "save-slots", "customization", "abilities", "credits"] as const;

async function open(page: Page, state: string) {
  await page.evaluate((s) => (window as any).runnerStore.getState().setGameState(s), state);
  await page.waitForTimeout(1200);
}

for (const vp of [{ width: 844, height: 390 }, { width: 915, height: 412 }]) {
  test(`landscape phone ${vp.width}x${vp.height}: every menu control is on screen or scrollable`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(vp);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
    for (const screen of SCREENS) {
      await open(page, screen);
      const unreachable = await page.evaluate(() => {
        const scrollable = (el: Element) => {
          for (let e = el.parentElement; e; e = e.parentElement) {
            const cs = getComputedStyle(e);
            if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2) return true;
          }
          return (document.scrollingElement?.scrollHeight ?? 0) > innerHeight + 2;
        };
        return [...document.querySelectorAll("button,a[href],[role=button]")]
          .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
          .filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1; })
          .filter((e) => !scrollable(e))
          .map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40));
      });
      expect(unreachable, `${screen} has controls that can never be reached`).toEqual([]);
    }
  });
}

test("landscape phone: versus select puts preview and roster side by side", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
  await open(page, "versus-select");
  await expect(page.getByRole("heading", { name: "Character Select" })).toBeVisible({ timeout: 20000 });
  const roster = page.getByRole("group", { name: "Locked baseline fighter roster" });
  const box = await roster.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThan(844 * 0.4);
  const kai = page.locator('[data-fighter-id="kai"]');
  await kai.click();
  await expect(kai).toHaveAttribute("data-selected", "true");
  await expect(page.getByRole("button", { name: "Training", exact: true })).toBeInViewport();
});

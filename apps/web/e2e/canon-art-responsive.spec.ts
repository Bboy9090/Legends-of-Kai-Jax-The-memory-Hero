/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the Mission 6 devtests. */
import { test, expect, type Page } from "@playwright/test";

/**
 * Canon character art must be present on phones (not hidden), loaded, and never paint over a
 * control. Figures are pointer-events:none, so the obstruction check temporarily makes them
 * hit-testable and asks what is on top at the centre of every visible control. A figure that is
 * a child of the control itself (Legend Select cards are buttons) is art inside the control, not
 * an obstruction.
 *
 * Chromium evidence only; NOT native WebView evidence.
 */
async function measure(page: Page) {
  return page.evaluate(() => {
    const figs = [...document.querySelectorAll("[data-canon-figure]")] as HTMLElement[];
    const visible = figs.filter((f) => {
      const b = f.getBoundingClientRect();
      return b.width > 4 && b.height > 4 && b.bottom > 0 && b.top < innerHeight && getComputedStyle(f).visibility !== "hidden";
    });
    const loaded = visible.every((f) => { const i = f.querySelector("img") as HTMLImageElement; return i.complete && i.naturalWidth > 0; });
    const st = document.createElement("style");
    st.textContent = ".kj-canon-figure,.kj-canon-figure *{pointer-events:auto!important}";
    document.head.appendChild(st);
    const blocked: string[] = [];
    for (const el of [...document.querySelectorAll("button,a,[role=button],input")] as HTMLElement[]) {
      const b = el.getBoundingClientRect();
      if (b.width < 4 || b.height < 4 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
      const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
      const fig = top?.closest(".kj-canon-figure");
      if (fig && !el.contains(fig)) blocked.push((el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40));
    }
    st.remove();
    return { figures: visible.length, loaded, blocked };
  });
}

for (const vp of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 412, height: 915 }]) {
  test(`canon art ${vp.width}x${vp.height}: intro, title and menu show canon figures without covering controls`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(vp);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("intro-portrait-hero-stage")).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(800);
    const intro = await measure(page);
    await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
    await page.waitForTimeout(3500); // let the intro finish
    const results: Record<string, Awaited<ReturnType<typeof measure>>> = { intro };
    for (const s of ["title", "menu", "character-select"]) {
      await page.evaluate((st) => (window as any).runnerStore.getState().setGameState(st), s);
      await page.waitForTimeout(1800);
      results[s] = await measure(page);
    }
    console.log("CANON_ART_RESPONSIVE", JSON.stringify({ viewport: vp, results }));
    for (const [screen, r] of Object.entries(results)) {
      expect(r.figures, `${screen}: canon figures visible`).toBeGreaterThan(0);
      expect(r.loaded, `${screen}: figures loaded`).toBe(true);
      expect(r.blocked, `${screen}: no control covered by art`).toEqual([]);
    }
  });
}

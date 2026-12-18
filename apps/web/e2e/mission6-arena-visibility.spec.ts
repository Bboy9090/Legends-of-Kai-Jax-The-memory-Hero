/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the Mission 6 devtests. */
import { test, expect, type Page } from "@playwright/test";

/**
 * Regression: the Mission 6 HUD must not paint an opaque backdrop over the 3D arena.
 *
 * AdventureHUD once used the menu shell class (.kj-vision-shell), whose full-screen
 * #05070b background covered the WebGL canvas. The canvas was still drawing (frame
 * readback showed Kai-Jax and the counter cue), so the defect was invisible to
 * draw-call counts and to elementFromPoint, which ignores pointer-events:none.
 * This test scans every element that overlaps the arena centre, including
 * pointer-events:none ones, and fails if any above the canvas paints an opaque fill.
 *
 * Chromium evidence only; NOT native WebView evidence.
 */

async function enterMission6(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
  await page.evaluate(() => {
    const runner = (window as any).runnerStore.getState();
    runner.resetProfile(0);
    runner.switchProfile(0);
    runner.setCharacter("kai-jax");
    // Explicit test fixture: legacy missions 1–5 are prerequisites for M6.
    for (let n = 1; n <= 5; n++) runner.setMissionCompleted(`story_act1_m${n}`);
    runner.setActiveStoryMission("story_act2_m6");
    runner.setGameState("story-mode");
  });
  await expect(page.getByRole("heading", { name: "Shadows of the Ashblock" })).toBeVisible({ timeout: 35000 });
  await page.getByRole("button", { name: "Engage Mission" }).click();
  await expect(page.getByText("Transmission Active", { exact: true })).toBeVisible({ timeout: 25000 });
  for (let beat = 0; beat < 2; beat++) {
    await page.getByText("Transmission Active", { exact: true }).click();
    await page.getByText(beat === 0 ? "Ready for next phase" : "Click to engage", { exact: true }).click({ timeout: 30000 });
  }
  await expect(page.getByTestId("duo-combat-hud")).toBeVisible({ timeout: 50000 });
}

test("mission 6: nothing opaque paints over the 3D arena canvas", async ({ page }) => {
  test.setTimeout(240_000);
  await enterMission6(page);

  const report = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return { error: "no canvas" };
    const cr = canvas.getBoundingClientRect();
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;
    const canvasZ = Number(getComputedStyle(canvas).zIndex) || 0;
    const blockers: Array<{ tag: string; cls: string; z: number; bg: string; pe: string }> = [];
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      if (el === canvas || canvas.contains(el) || el.contains(canvas)) continue;
      const b = el.getBoundingClientRect();
      if (b.width < 50 || b.height < 50) continue;
      if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) continue;
      const cs = getComputedStyle(el);
      const z = Number(cs.zIndex);
      if (!Number.isFinite(z) || z <= canvasZ) continue;
      const bgAlpha = (cs.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1] ?? "").split(",").map((s) => s.trim());
      const alpha = bgAlpha.length === 4 ? Number(bgAlpha[3]) : 1;
      const opaqueColor = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && alpha > 0.5;
      const opaqueImage = cs.backgroundImage !== "none";
      if (opaqueColor || opaqueImage) {
        blockers.push({ tag: el.tagName, cls: String(el.className).slice(0, 80), z, bg: cs.backgroundColor + " | " + cs.backgroundImage.slice(0, 60), pe: cs.pointerEvents });
      }
    }
    return { canvasZ, blockers };
  });

  expect(report).not.toHaveProperty("error");
  expect((report as { blockers: unknown[] }).blockers).toEqual([]);
});

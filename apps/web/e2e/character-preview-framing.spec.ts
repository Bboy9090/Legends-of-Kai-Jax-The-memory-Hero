/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the Mission 6 devtests. */
import { test, expect } from "@playwright/test";

/**
 * Regression: the Versus Character Select 3D preview must show the canon GLB at its target size.
 *
 * GLBCharacterModel used to measure the model's bounding box in world space while its inner
 * group already carried the configured scale (3.5–3.8), so every previewed model was normalised
 * to ~1 unit tall instead of its target height and filled ~20% of the preview. This measures the
 * rows of the preview canvas that contain model pixels.
 *
 * Chromium + SwiftShader evidence only; NOT physical-GPU or native WebView evidence.
 */
const PREVIEWS = ["Borax", "Boryn", "Kai", "Jax"];

test("versus preview 1280x720: canon GLBs fill the preview at their target height", async ({ page }) => {
  test.setTimeout(180_000);
  const diag: Record<string, any> = {};
  page.on("console", async (m) => {
    if (!m.text().startsWith("[GLBVisibility]")) return;
    const args = m.args();
    if (args.length >= 3) diag[String(await args[1].jsonValue())] = await args[2].jsonValue().catch(() => null);
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
  await page.evaluate(() => (window as any).runnerStore.getState().setGameState("versus-select"));
  const results: Record<string, number> = {};
  for (const name of PREVIEWS) {
    await page.getByRole("button", { name: new RegExp(`^${name},`) }).first().click();
    await page.waitForTimeout(6500);
    const canvas = page.locator("main canvas").first();
    const png = await canvas.screenshot();
    results[name] = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, img.width, img.height).data;
      let first = -1, last = -1;
      for (let y = 0; y < img.height; y++) {
        let hits = 0;
        // Count sharp horizontal edges: the model has silhouettes and texture, while bloom/accent
        // glow is smooth, so a brightness threshold alone would count the glow as "model".
        const lum = (x: number) => { const i = (y * img.width + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
        for (let x = Math.floor(img.width * 0.25) + 2; x < img.width * 0.75; x += 2) {
          if (Math.abs(lum(x) - lum(x - 2)) > 28) hits++;
        }
        if (hits >= 3) { if (first < 0) first = y; last = y; }
      }
      return first < 0 ? 0 : +((last - first) / img.height).toFixed(3);
    }, png.toString("base64"));
  }
  console.log("PREVIEW_FRAMING", JSON.stringify({ modelHeightFraction: results, diagnostics: diag }));
  for (const [name, frac] of Object.entries(results)) {
    expect(frac, `${name} fills the preview`).toBeGreaterThan(0.45);
    expect(frac, `${name} is not cropped`).toBeLessThan(0.97);
  }
});

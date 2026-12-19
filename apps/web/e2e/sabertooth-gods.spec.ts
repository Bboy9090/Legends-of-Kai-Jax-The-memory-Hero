/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the battle visibility spec. */
import { test, expect, type Page } from "@playwright/test";

/**
 * The First Sabertooth Gods (non-playable beast spirits) in the battle scene and beast preview.
 *
 * - Fusion ignition: an "ultimate" raises all four god rigs behind the arena and burns in their
 *   four symbols; every spirit/symbol GLB must load (HTTP 200) with no page errors.
 * - Elemental invocation: a "special" raises the fighter's echo god.
 * - Beast preview: each god has its own (non-playable) preview stage.
 *
 * Chromium/SwiftShader evidence only; NOT native WebView or real-GPU evidence.
 */

const SHOTS = process.env.GOD_SHOT_DIR;

function trackGodAssets(page: Page) {
  const loaded = new Map<string, number>();
  const errors: string[] = [];
  page.on("response", (r) => {
    const m = r.url().match(/\/models\/(characters\/[a-z_]+_sabertooth_god|symbols\/[a-z_]+)\.glb/);
    if (m) loaded.set(m[1], r.status());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return { loaded, errors };
}

async function enterTrainingBattle(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
  await page.evaluate(() => (window as any).runnerStore.getState().setGameState("versus-select"));
  await expect(page.getByRole("heading", { name: "Character Select" })).toBeVisible({ timeout: 20000 });
  await page.getByRole("button", { name: /^Kai,.*playable/ }).click();
  await page.getByRole("button", { name: "Training", exact: true }).click();
  await page.waitForFunction(() => (window as any).battleStore?.getState?.().battlePhase === "fighting", null, { timeout: 30000 });
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(2000);
}

async function invoke(page: Page, type: "special" | "ultimate") {
  await page.evaluate((t) => {
    const s = (window as any).battleStore;
    s.setState({ playerAttacking: false, playerAttackType: null });
    s.setState({ playerAttacking: true, playerAttackType: t });
  }, type);
}

test("fusion ignition raises all four Sabertooth Gods and their symbols over the arena", async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  const { loaded, errors } = trackGodAssets(page);
  await enterTrainingBattle(page);

  // Assets are preloaded when the battle mounts, before any invocation.
  await expect.poll(() => loaded.size, { timeout: 60000 }).toBe(8);
  expect([...loaded.values()].every((s) => s === 200)).toBe(true);

  const shown = () => page.evaluate(() => document.documentElement.dataset.godInvocation ?? null);
  // Software-rendered CI browsers draw a frame every few seconds; hold each invocation on
  // screen long enough to capture (normal play uses the 3.2 s / 2.4 s defaults).
  await page.evaluate(() => ((window as any).__kjGodInvocationHold = 14));
  await invoke(page, "ultimate");
  await expect.poll(shown, { timeout: 60000 }).toBe("fusion");
  await page.waitForTimeout(5000); // Manifest, mid-hold
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/battle-fusion-ignition.png` });
  await expect.poll(shown, { timeout: 60000 }).toBeNull(); // Recede, then unmount

  await invoke(page, "special");
  await expect.poll(shown, { timeout: 60000 }).toBe("elemental");
  await page.waitForTimeout(5000);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/battle-elemental-invocation.png` });
  await expect.poll(shown, { timeout: 60000 }).toBeNull();
  expect(errors).toEqual([]);
});

test("beast preview shows each Sabertooth God as a non-playable spirit", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  const { loaded, errors } = trackGodAssets(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()), null, { timeout: 30000 });
  await page.evaluate(() => (window as any).runnerStore.getState().setGameState("beast-preview"));
  await expect(page.getByTestId("beast-preview-gods")).toBeVisible({ timeout: 20000 });
  for (const [god, file, title] of [
    ["karVoth", "kar_voth", "The First Fang"],
    ["thryxen", "thryxen", "The Storm Sovereign"],
    ["pyraxis", "pyraxis", "The Bloodward Titan"],
    ["myrrKai", "myrr_kai", "The Memory Eater"],
  ] as const) {
    await page.getByTestId(`beast-preview-god-${god}`).click();
    await expect(page.getByTestId("beast-preview-god-info")).toContainText(title);
    await expect(page.getByTestId("beast-preview-god-info")).toContainText("not playable");
    await expect.poll(() => loaded.get(`characters/${file}_sabertooth_god`), { timeout: 30000 }).toBe(200);
    await page.waitForTimeout(1500);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/preview-${file}.png` });
  }
  expect(errors).toEqual([]);
});

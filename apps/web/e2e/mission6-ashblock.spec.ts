import { test, expect } from "@playwright/test";

test("M6: briefing enters real Ashblock arena with six active Void grunts and three sealed memories", async ({ page }) => {
  test.setTimeout(360_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.waitForFunction(
    () => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()),
    null,
    { timeout: 25_000 },
  );
  await page.getByTestId("game-intro").waitFor({ state: "detached", timeout: 25_000 }).catch(() => {});
  await page.evaluate(() => {
    const store = (window as any).runnerStore.getState();
    store.setCharacter("kai-jax");
    // Explicit test fixture: legacy missions 1–5 are prerequisites for M6.
    for (let n = 1; n <= 5; n++) store.setMissionCompleted(`story_act1_m${n}`);
    store.setActiveStoryMission("story_act2_m6");
    store.setGameState("story-mode");
  });
  await expect(page.getByRole("heading", { name: "Shadows of the Ashblock" })).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Engage Mission" }).click();
  // The intro opens with the Narrator's Cross Point retreat line (added in 630fcc19), then
  // Kai-Jax's shard line. Drive it by the rendered prompt, never by blind key timing: while it
  // reads "Synchronizing..." a press finishes the line; at "Ready for next phase" a press
  // advances. Each press follows a committed render, so none can skip a line, whatever the
  // typewriter's speed. ("Click to engage" is left alone until the shard line is confirmed.)
  await expect(page.getByText("Cross Point has fallen.", { exact: false })).toBeVisible({ timeout: 20_000 });
  const shardLine = page.getByText("I can feel another shard nearby.", { exact: false });
  await expect.poll(async () => {
    if (await shardLine.isVisible()) return true;
    const ready = await page.getByText("Ready for next phase", { exact: true }).isVisible();
    const typing = await page.getByText("Synchronizing...", { exact: true }).isVisible();
    if (ready || typing) await page.keyboard.press("Enter");
    return false;
  }, { timeout: 40_000, intervals: [500] }).toBe(true);
  // Let the last line finish typing, then one press engages the mission.
  await expect(page.getByText("Click to engage", { exact: true })).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press("Enter");
  const hud = page.getByTestId("mission6-memory-hud");
  await expect(hud).toBeVisible({ timeout: 50_000 });
  await expect(hud).toContainText("Trapped Memories 0/3");
  await expect(hud).toContainText("North Memory");
  await expect(hud).toContainText("East Memory");
  await expect(hud).toContainText("South Memory");
  await expect(page.locator("canvas").first()).toBeVisible();
  await expect(page.getByTestId("story-active-enemy-count")).toHaveText("6", { timeout: 30_000 });
  await expect.poll(async () => Number(await page.getByTestId("mission6-ai-telemetry").getAttribute("data-aggro")), {
    timeout: 40_000,
    intervals: [200, 300, 500],
    message: "Actual M6 enemy AI must transition into aggro, not remain static",
  }).toBeGreaterThan(0);
  console.log("M6_AI_FIRST_AGGRO", await page.getByTestId("mission6-ai-telemetry").evaluate(el => ({
    chase: el.getAttribute("data-chasing"),
    nearestDistance: el.getAttribute("data-nearest-distance"),
  })));
  const aiSnapshots: Array<{ elapsed: number, chase: string|null, nearestDistance: string|null, telegraphs: string|null }> = [];
  const aiDebugTicker = setInterval(async () => {
    try {
      const stats = await page.getByTestId("mission6-ai-telemetry").evaluate(el => ({
        chase: el.getAttribute("data-chasing"), nearestDistance: el.getAttribute("data-nearest-distance"),
        telegraphs: el.getAttribute("data-telegraphs"),
      }));
      aiSnapshots.push({ elapsed: Date.now(), ...stats });
      console.log("M6_AI_SNAPSHOT", JSON.stringify(stats));
    } catch { /* navigation or test teardown */ }
  }, 5_000);
  try {
  await expect.poll(async () => Number(await page.getByTestId("mission6-ai-telemetry").getAttribute("data-telegraphs")), {
    timeout: 180_000,
    intervals: [100, 150, 250, 300],
    message: "Actual M6 enemy AI must expose a telegraphed attack window",
  }).toBeGreaterThan(0);
  } finally {
    clearInterval(aiDebugTicker);
  }
  expect(errors).toEqual([]);
});

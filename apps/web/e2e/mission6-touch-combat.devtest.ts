import { test, expect, devices } from "@playwright/test";

/**
 * Real browser-emulated touch -> on-screen STRIKE -> game controller frame
 * -> in-range damage. The test creates a controlled encounter by cloning
 * spawned enemies, but never calls damageEnemy/playerAttack directly.
 * This does NOT qualify native Android or physical handset gameplay.
 */
test("M6 compact touch STRIKE damages near target, never distant target", async ({ browser }) => {
  test.setTimeout(240_000);
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    viewport: { width: 375, height: 667 },
    screen: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()),
      null, { timeout: 25000 },
    );
    await page.evaluate(() => {
      const runner = (window as any).runnerStore.getState();
      runner.resetProfile(0);
      runner.switchProfile(0);
      runner.setCharacter("kai-jax");
      runner.setActiveStoryMission("story_act2_m6");
      runner.setGameState("story-mode");
    });
    await expect(page.getByRole("heading", { name: "Shadows of the Ashblock" }))
      .toBeVisible({ timeout: 35000 });
    await page.getByRole("button", { name: "Engage Mission" }).tap();
    await expect(page.getByText("Transmission Active", { exact: true }))
      .toBeVisible({ timeout: 25000 });
    for (let beat = 0; beat < 2; beat++) {
      await page.getByText("Transmission Active", { exact: true }).tap();
      await page.getByText(beat === 0 ? "Ready for next phase" : "Click to engage", { exact: true })
        .tap({ timeout: 30000 });
    }
    await expect(page.getByTestId("mission6-memory-hud")).toBeVisible({ timeout: 50000 });
    const before = await page.evaluate(async () => {
      const { useAdventure } = await import("/src/lib/stores/useAdventure.ts");
      const s = useAdventure.getState();
      const template = s.enemies.find(e => !e.isDead);
      if (!template) throw new Error("M6 encounter has no actual enemy to clone");
      const hp = 400;
      const near = { ...template, id: "touch-qa-near", health: hp, maxHealth: hp, isDead: false,
        posX: s.player.posX + 0.5, posZ: s.player.posZ + 0.5 };
      const far = { ...template, id: "touch-qa-far", health: hp, maxHealth: hp, isDead: false,
        posX: s.player.posX + 25, posZ: s.player.posZ + 25 };
      useAdventure.getState().spawnEnemies([near, far]);
      return { playerX: s.player.posX, playerZ: s.player.posZ, nearHp: hp, farHp: hp };
    });
    const strike = page.getByTestId("touch-attack");
    await expect(strike).toBeVisible();
    await strike.tap();
    await expect.poll(async () => page.evaluate(async () => {
      const { useAdventure } = await import("/src/lib/stores/useAdventure.ts");
      const enemy = useAdventure.getState().enemies.find(e => e.id === "touch-qa-near");
      return enemy?.health ?? null;
    }), { timeout: 15000, intervals: [100, 200, 400] }).toBeLessThan(before.nearHp);
    const result = await page.evaluate(async () => {
      const { useAdventure } = await import("/src/lib/stores/useAdventure.ts");
      const s = useAdventure.getState();
      const near = s.enemies.find(e => e.id === "touch-qa-near");
      const far = s.enemies.find(e => e.id === "touch-qa-far");
      return { nearHp: near?.health ?? null, farHp: far?.health ?? null,
        enemiesDefeated: s.enemiesDefeated };
    });
    expect(result.nearHp).not.toBeNull();
    expect(result.nearHp!).toBeLessThan(before.nearHp);
    expect(result.farHp).toBe(before.farHp);
    expect(errors).toEqual([]);
    console.log("M6_TOUCH_COMBAT_DAMAGE_PASS", JSON.stringify({ before, result,
      input: "Playwright real TouchEvent via visible STRIKE button",
      damageAuthority: "AdventurePlayerController frame loop", physicalDevice: false }));
  } finally {
    await context.close();
  }
});

import { expect, test, type Page } from "@playwright/test";

/** Chromium layout regression against the real Training route. This is not
 * native-device qualification. Each test gets a fresh Playwright context;
 * no owner save data or progress is used. */
type Rect = { x: number; y: number; width: number; height: number };
const overlap = (a: Rect, b: Rect) =>
  Math.min(a.x + a.width, b.x + b.width) > Math.max(a.x, b.x) + 1 &&
  Math.min(a.y + a.height, b.y + b.height) > Math.max(a.y, b.y) + 1;

async function enterTraining(page: Page, touch = false) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()));
  await page.getByTestId("game-intro").waitFor({ state: "detached", timeout: 20_000 }).catch(() => {});
  await page.evaluate(() => {
    // Route setup only, matching the existing menu-mode certification.
    (window as any).runnerStore.setState({ gameState: "menu", selectedCharacter: "kai-jax", trainingSession: false });
  });
  const button = page.getByRole("button", { name: /^TRAINING\b/i });
  if (touch) await button.tap(); else await button.click();
  await page.waitForFunction(() => (window as any).runnerStore?.getState().trainingSession === true);
}

async function assertDisjoint(page: Page, ids: string[]) {
  // Atomic geometry snapshot to avoid measuring different simulation frames.
  const data = await page.evaluate((ids) => ({
    width: innerWidth, height: innerHeight,
    rects: ids.map(id => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      if (!el) throw new Error(`missing ${id}`);
      const r = el.getBoundingClientRect();
      return { id, x: r.x, y: r.y, width: r.width, height: r.height };
    }),
  }), ids);
  for (const rect of data.rects) {
    expect(rect.width, rect.id).toBeGreaterThan(0);
    expect(rect.height, rect.id).toBeGreaterThan(0);
    expect(rect.x, rect.id).toBeGreaterThanOrEqual(-1);
    expect(rect.y, rect.id).toBeGreaterThanOrEqual(-1);
    expect(rect.x + rect.width, rect.id).toBeLessThanOrEqual(data.width + 1);
    expect(rect.y + rect.height, rect.id).toBeLessThanOrEqual(data.height + 1);
  }
  for (let i = 0; i < data.rects.length; i++) {
    for (let j = i + 1; j < data.rects.length; j++) {
      expect(overlap(data.rects[i], data.rects[j]),
        `${data.rects[i].id} overlaps ${data.rects[j].id}`).toBe(false);
    }
  }
  console.log("TRAINING_HUD_GEOMETRY", JSON.stringify(data));
}

test("Training keyboard HUD: actual cards cannot overlap, command list scrolls and Tab toggles it", async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 713 }); // exact prior diagnostic viewport
  await enterTraining(page);
  const ids = ["adventure-health-card", "duo-combat-hud", "adventure-training-banner",
    "adventure-target-indicator", "adventure-objective-stack", "adventure-command-list", "adventure-keyboard-help"];
  await expect(page.getByTestId("adventure-command-list")).toBeVisible({ timeout: 30_000 });
  // Arrange real player position/facing near a live enemy only for target-lock
  // geometry, not combat evidence. The real controller selects the target.
  await page.waitForFunction(() => (window as any).useAdventure?.getState().enemies.some((e: any) => !e.isDead));
  await page.evaluate(() => {
    const adv = (window as any).useAdventure.getState();
    const enemy = adv.enemies.find((e: any) => !e.isDead);
    adv.setPlayerPos(enemy.posX, 0, enemy.posZ - 2);
    adv.setPlayerRot(0);
  });
  await expect(page.getByTestId("adventure-target-indicator")).toBeVisible({ timeout: 20_000 });
  await assertDisjoint(page, ids);
  await page.setViewportSize({ width: 768, height: 844 });
  await assertDisjoint(page, ids);

  const list = page.getByTestId("adventure-command-list").locator(".custom-scrollbar");
  const scroll = await list.evaluate(el => {
    const initial = el.scrollTop;
    el.scrollTop = el.scrollHeight;
    const last = el.lastElementChild!.getBoundingClientRect();
    const view = el.getBoundingClientRect();
    return { initial, top: el.scrollTop, max: el.scrollHeight - el.clientHeight,
      visibleLastRow: last.bottom <= view.bottom + 1 && last.top >= view.top - 1 };
  });
  expect(scroll.max).toBeGreaterThan(0);
  expect(scroll.top).toBeGreaterThan(scroll.initial);
  expect(scroll.visibleLastRow).toBe(true);

  await page.keyboard.press("Tab");
  await expect(page.getByTestId("adventure-command-list")).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("adventure-command-list")).toBeVisible();
  await assertDisjoint(page, ids);
});

for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test(`Training touch-emulated HUD ${vp.width}x${vp.height}: alert, stats and controls remain disjoint`, async ({ browser }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ viewport: vp, screen: vp, hasTouch: true, isMobile: true });
    try {
      const page = await ctx.newPage();
      await enterTraining(page, true);
      await expect(page.getByTestId("adventure-touch-stats")).toBeVisible({ timeout: 30_000 });
      const controls = ["touch-pause", "touch-joystick", "touch-counter", "touch-attack", "touch-heavy", "touch-dodge", "touch-skill"];
      const ids = ["adventure-touch-stats", ...controls];
      await assertDisjoint(page, ids);
      // Trigger actual negative counter feedback away from foes with real touch
      // input. This exercises a visible alert of nonzero height, not an empty div.
      await page.evaluate(() => (window as any).useAdventure.getState().setPlayerPos(-30, 0, -30));
      await page.getByTestId("touch-counter").tap();
      await expect(page.getByTestId("adventure-touch-alert")).toBeVisible();
      await assertDisjoint(page, [...ids, "adventure-touch-alert"]);
    } finally {
      await ctx.close();
    }
  });
}

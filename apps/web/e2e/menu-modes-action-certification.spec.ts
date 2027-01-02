import { test, expect, type Page, type Response } from '@playwright/test';

async function bootToMenu(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()));
  await page.getByTestId('game-intro').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await page.evaluate(() => {
    const runner = (window as any).runnerStore;
    const game = (window as any).gameStore;
    game?.getState?.().reset?.();
    runner.setState({
      gameState: 'menu',
      selectedCharacter: 'kai-jax',
      trainingSession: false,
    });
  });
  await expect(page.getByRole('button', { name: /^CONTINUE\b/i })).toBeVisible();
}

test('Training performs a live session pause/resume cycle and keeps training authority', async ({ page }) => {
  // Allow the naturally spawned opponent and its actual GLB to resolve in
  // software WebGL before exercising the existing pause/resume assertions.
  test.setTimeout(120_000);
  let practiceModel: Response | undefined;
  page.on('response', response => {
    if (new URL(response.url()).pathname === '/models/enemies/syndicate_brawler_master.glb' && response.ok()) {
      practiceModel = response;
    }
  });
  await bootToMenu(page);

  await page.getByRole('button', { name: /^TRAINING\b/i }).click();
  await page.waitForFunction(
    () => (window as any).runnerStore?.getState?.().gameState === 'adventure'
      && (window as any).runnerStore?.getState?.().trainingSession === true,
  );

  await expect(page.getByText(/TRAINING MODE - IMMORTAL/i)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 20_000 });

  // Observe the live spawn, not a fixture or an enemy injected by this test.
  await expect.poll(() => page.evaluate(() =>
    (window as any).useAdventure?.getState?.().enemies
      .filter((enemy: any) => !enemy.isDead)
      .map((enemy: any) => ({ fighterId: enemy.fighterId, tier: enemy.tier, maxHealth: enemy.maxHealth }))
  ), { timeout: 40_000 }).toEqual([{ fighterId: 'syndicate_brawler', tier: 'minion1', maxHealth: 40 }]);
  await expect.poll(() => Boolean(practiceModel), { timeout: 30_000 }).toBe(true);
  const glb = await practiceModel!.body();
  expect(glb.toString('ascii', 0, 4)).toBe('glTF');
  expect(glb.readUInt32LE(4)).toBe(2);
  expect(glb.readUInt32LE(8)).toBe(glb.length);
  await expect(page.getByText(/Model unavailable:/i)).toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: /^PAUSED$/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Resume$/i })).toBeVisible();

  // Resume through the real keyboard input path instead of evaluating the
  // button inside the page. Software WebGL can monopolize Chromium's main
  // thread long enough for locator.evaluate() to hit the global test timeout
  // even when the pause UI and adventure store are healthy.
  await page.keyboard.press('Escape');
  await expect.poll(
    async () => page.evaluate(() => (window as any).useAdventure?.getState?.().isPaused),
    { timeout: 10_000, intervals: [250, 500, 1_000] },
  ).toBe(false);
  await expect(page.getByRole('heading', { name: /^PAUSED$/i })).toBeHidden();

  const state = await page.evaluate(() => ({
    gameState: (window as any).runnerStore?.getState?.().gameState,
    trainingSession: (window as any).runnerStore?.getState?.().trainingSession,
    paused: (window as any).useAdventure?.getState?.().isPaused,
  }));
  expect(state).toEqual({ gameState: 'adventure', trainingSession: true, paused: false });
});

test('Combat Arena commits a playable fighter into a live battle and supports results navigation', async ({ page }) => {
  test.setTimeout(120_000);
  await bootToMenu(page);

  await page.getByRole('button', { name: /^COMBAT ARENA\b/i }).click();
  await page.waitForFunction(() => (window as any).runnerStore?.getState?.().gameState === 'versus-select');
  await expect(page.getByRole('heading', { name: /Character Select/i })).toBeVisible();

  const fight = page.getByRole('button', { name: /^FIGHT$/i });
  await expect(fight).toBeEnabled();
  await fight.click();

  await page.waitForFunction(
    () => (window as any).runnerStore?.getState?.().gameState === 'playing'
      && (window as any).battleStore?.getState?.().battlePhase === 'fighting',
    null,
    { timeout: 20_000 },
  );

  const live = await page.evaluate(() => {
    const battle = (window as any).battleStore?.getState?.();
    return {
      player: battle?.playerFighterId,
      opponent: battle?.opponentFighterId,
      phase: battle?.battlePhase,
      training: (window as any).runnerStore?.getState?.().trainingSession,
    };
  });
  expect(live.player).toBeTruthy();
  expect(live.opponent).toBeTruthy();
  expect(live.phase).toBe('fighting');
  expect(live.training).toBe(false);

  // Prove the settled scene is still live before forcing a deterministic result.
  // Poll from the Playwright host instead of running an in-page polling loop:
  // software WebGL can monopolize the browser main thread even while the store
  // has already reached the correct stable state.
  await page.waitForTimeout(500);
  await expect.poll(
    async () => page.evaluate(() => (window as any).battleStore?.getState?.().battlePhase ?? null),
    { timeout: 10_000, intervals: [250, 500, 1_000] },
  ).toBe('fighting');

  await page.evaluate(() => (window as any).battleStore?.getState?.().endBattle?.('player'));
  await page.waitForFunction(
    () => (window as any).battleStore?.getState?.().battlePhase === 'results',
    null,
    { timeout: 10_000 },
  );

  const result = await page.evaluate(() => {
    const battle = (window as any).battleStore?.getState?.();
    return { phase: battle?.battlePhase, winner: battle?.winner };
  });
  expect(result).toEqual({ phase: 'results', winner: 'player' });
  await expect(page.getByRole('button', { name: /^REMATCH$/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /^MAIN MENU$/i })).toBeVisible();
  await page.getByRole('button', { name: /^MAIN MENU$/i }).click();
  await page.waitForFunction(() => (window as any).runnerStore?.getState?.().gameState === 'menu');
  await expect(page.getByRole('button', { name: /^COMBAT ARENA\b/i })).toBeVisible();
});

test('Legends Archive exposes canonical character entries and returns to the main menu', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()));
  await page.getByTestId('game-intro').waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await page.evaluate(() => (window as any).runnerStore?.setState?.({ gameState: 'menu' }));

  await page.getByRole('button', { name: /^LEGENDS ARCHIVE\b/i }).click();
  await page.waitForFunction(() => (window as any).runnerStore?.getState?.().gameState === 'lore-hub');

  await page.getByRole('button', { name: /^characters$/i }).click();
  await expect(page.getByText('KAI', { exact: true })).toBeVisible();
  await expect(page.getByText('JAX', { exact: true })).toBeVisible();
  await expect(page.getByText('KAI-JAX', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('BORYN', { exact: true })).toBeVisible();
  await expect(page.getByText('BORAX', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /^Exit to Menu$/i }).click();
  await page.waitForFunction(() => (window as any).runnerStore?.getState?.().gameState === 'menu');
  await expect(page.getByRole('button', { name: /^LEGENDS ARCHIVE\b/i })).toBeVisible();
});

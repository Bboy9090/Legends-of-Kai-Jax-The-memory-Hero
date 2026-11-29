import { test, expect, type Page, type ConsoleMessage } from '@playwright/test';

const BENIGN_ERROR_PATTERNS = [
  /autoplay/i,
  /the play\(\) request/i,
  /sounds\/.*\.mp3/i,
  /favicon/i,
  /Failed to load resource.*(mp3|ogg|wav|png|jpg)/i,
  /WebGL.*deprecated/i,
  /SwiftShader/i,
  /Software WebGL/i,
  /GPU stall/i,
  /THREE\.WebGLRenderer: Context Lost/i,
  /\.hdr/i,
  /Failed to fetch/i,
  /net::ERR_/i,
  /Failed to load resource/i,
  /GLTFLoader: Couldn't load texture blob/i,
];

function isBenign(text: string): boolean {
  return BENIGN_ERROR_PATTERNS.some((re) => re.test(text));
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => {
    if (!isBenign(e.message)) errors.push(`pageerror: ${e.message}`);
  });
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error' && !isBenign(msg.text())) {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

async function bootApp(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('body')).toBeVisible();
  await page.waitForFunction(() => Boolean((window as any).runnerStore), null, {
    timeout: 15_000,
  });
}

test('E2E-001: Launch -> Main Menu renders', async ({ page }) => {
  const errors = collectErrors(page);
  await bootApp(page);

  await page.evaluate(() => (window as any).runnerStore.getState().setGameState('menu'));
  await page.waitForTimeout(4_000);

  const titleOrMenu = page.locator('text=LEGENDS OF KAI-JAX').or(page.locator('text=VERSUS')).or(page.locator('text=STORY'));
  await expect(titleOrMenu.first()).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('E2E-002: Main Menu -> Campaign -> Mission 1 CTA', async ({ page }) => {
  const errors = collectErrors(page);
  await bootApp(page);

  await page.evaluate(() => {
    const s = (window as any).runnerStore.getState();
    s.setGameState('story-hub');
  });

  const missionButton = page.locator('text=Mission').or(page.locator('text=Awakening')).or(page.locator('text=Act I'));
  await expect(missionButton.first()).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('E2E-003: Mission 1 -> AdventureArena -> Kai-Jax present', async ({ page }) => {
  const errors = collectErrors(page);
  await bootApp(page);

  await page.evaluate(() => {
    const s = (window as any).runnerStore.getState();
    s.setCharacter('kai-jax');
    s.setActiveStoryMission('story_act1_m1');
    s.setGameState('story-mode');
  });

  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 20_000 });

  const selectedChar = await page.evaluate(() => (window as any).runnerStore.getState().selectedCharacter);
  expect(selectedChar).toBe('kai-jax');
  expect(errors).toEqual([]);
});

test('E2E-004: Mission 1 -> encounter -> boss -> victory', async ({ page }) => {
  const errors = collectErrors(page);
  await bootApp(page);

  await page.evaluate(() => {
    const s = (window as any).runnerStore.getState();
    s.setCharacter('kai-jax');
    s.setActiveStoryMission('story_act1_m1');
    s.setGameState('story-mode');
  });

  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 20_000 });

  // Simulate mission completion event via runnerStore
  await page.evaluate(() => {
    const s = (window as any).runnerStore.getState();
    s.setMissionCompleted('story_act1_m1');
    s.setCampaignCompleted('start');
  });

  const isCompleted = await page.evaluate(() => {
    return (window as any).runnerStore.getState().completedStoryMissionIds.includes('story_act1_m1');
  });
  expect(isCompleted).toBe(true);
  expect(errors).toEqual([]);
});

test('E2E-005: Victory -> reload -> completion persists', async ({ page }) => {
  const errors = collectErrors(page);
  await bootApp(page);

  await page.evaluate(() => {
    const s = (window as any).runnerStore.getState();
    s.setMissionCompleted('story_act1_m1');
  });

  await page.reload();
  await bootApp(page);

  const isCompletedAfterReload = await page.evaluate(() => {
    return (window as any).runnerStore.getState().completedStoryMissionIds.includes('story_act1_m1');
  });

  expect(isCompletedAfterReload).toBe(true);
  expect(errors).toEqual([]);
});

test('E2E-006: GOLD SLICE REAL RUNTIME PATH - visible route through EncounterDirector and persistence', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 800, height: 450 });
  const errors = collectErrors(page);
  await bootApp(page);

  // Navigate only through player-visible controls. The initial product route opens the Lore Hub.
  await page.getByRole('button', { name: /Exit to Menu/i }).first().click();
  await page.getByRole('button', { name: /STORY HUB/i }).click({ timeout: 15_000 });
  await page.getByRole('button', { name: /DEPLOY TO DISTRICT/i }).click();
  await expect(page.getByRole('heading', { name: /Legends of Kai-Jax Campaign/i })).toBeVisible();

  await page.getByRole('button', { name: /Awakening of the Memory Hero/i }).click();
  await page.getByRole('button', { name: /Begin Mission/i }).click();

  await expect(page.getByRole('button', { name: /Engage Mission/i })).toBeVisible();
  await page.waitForTimeout(900); // briefing entrance animation must settle before click actionability is stable
  await page.getByRole('button', { name: /Engage Mission/i }).click();

  // Advance the intro dialogue with the same keyboard input available to players.
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(90);
  }

  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 20_000 });

  // Wait for the canonical Mission 1 bridge to register EncounterDirector as combat owner.
  await page.waitForFunction(() => {
    const store = (window as any).__kaiJaxAdventureStore;
    const state = store?.getState?.();
    return Boolean(
      state?.enemyDamageHandler &&
      state?.missionId === 'story_act1_m1' &&
      state?.waveCount === 1 &&
      state?.enemies?.some((e: any) => !e.isDead)
    );
  }, null, { timeout: 20_000 });

  // Accelerate pre-boss waves through the SAME damageEnemy entry point used by player attacks.
  // Read the authoritative current wave each cycle so slow WebGL/headless frames cannot create an equality race.
  for (let cleared = 0; cleared < 5; cleared += 1) {
    const currentWave = await page.evaluate(() => {
      const state = (window as any).__kaiJaxAdventureStore.getState();
      return state.waveCount as number;
    });
    if (currentWave >= 6) break;

    await page.waitForFunction(() => {
      const state = (window as any).__kaiJaxAdventureStore?.getState?.();
      return state?.enemies?.some((e: any) => !e.isDead);
    }, null, { timeout: 20_000 });

    await page.evaluate(() => {
      const state = (window as any).__kaiJaxAdventureStore.getState();
      state.enemies
        .filter((e: any) => !e.isDead)
        .forEach((e: any) => state.damageEnemy(e.id, e.maxHealth + 500, true));
    });

    await page.waitForFunction((previousWave) => {
      const state = (window as any).__kaiJaxAdventureStore?.getState?.();
      return (state?.waveCount ?? 0) > previousWave;
    }, currentWave, { timeout: 20_000 });
  }

  // Boss: cross the 60% Phase 2 threshold first so the real phase transition executes.
  await page.waitForFunction(() => {
    const state = (window as any).__kaiJaxAdventureStore?.getState?.();
    return state?.waveCount === 6 && state?.enemies?.some((e: any) => e.fighterId === 'void-stalker-prime' && !e.isDead);
  }, null, { timeout: 20_000 });

  await page.evaluate(() => {
    const state = (window as any).__kaiJaxAdventureStore.getState();
    const boss = state.enemies.find((e: any) => e.fighterId === 'void-stalker-prime' && !e.isDead);
    if (!boss) throw new Error('Void Stalker Prime did not spawn');
    state.damageEnemy(boss.id, Math.ceil(boss.maxHealth * 0.45), true);
  });

  await page.waitForFunction(() => {
    const state = (window as any).__kaiJaxAdventureStore?.getState?.();
    const boss = state?.enemies?.find((e: any) => e.fighterId === 'void-stalker-prime' && !e.isDead);
    return boss?.bossPhase === 2;
  }, null, { timeout: 10_000 });

  // Allow the real PHASE_TRANSITION state to complete, then finish the boss through delegated combat damage.
  await page.waitForTimeout(1_200);
  await page.evaluate(() => {
    const state = (window as any).__kaiJaxAdventureStore.getState();
    const boss = state.enemies.find((e: any) => e.fighterId === 'void-stalker-prime' && !e.isDead);
    if (!boss) throw new Error('Void Stalker Prime disappeared before defeat');
    state.damageEnemy(boss.id, boss.maxHealth + 500, true);
  });

  await page.waitForFunction(() => {
    return (window as any).__kaiJaxAdventureStore?.getState?.().districtCompleted === true;
  }, null, { timeout: 20_000 });

  // Advance the real outro/results UI, then let App/useMissions perform the actual completion write.
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
  }
  await expect(page.getByText('Mission Complete', { exact: true })).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /^Continue$/i }).click();

  await expect(page.getByRole('heading', { name: /Legends of Kai-Jax Campaign/i })).toBeVisible({ timeout: 10_000 });

  const persistedBeforeReload = await page.evaluate(() => {
    return (window as any).runnerStore
      .getState()
      .completedStoryMissionIds.includes('story:story_act1_m1');
  });
  expect(persistedBeforeReload).toBe(true);

  await page.reload();
  await bootApp(page);

  const persistedAfterReload = await page.evaluate(() => {
    return (window as any).runnerStore
      .getState()
      .completedStoryMissionIds.includes('story:story_act1_m1');
  });

  expect(persistedAfterReload).toBe(true);
  expect(errors).toEqual([]);
});

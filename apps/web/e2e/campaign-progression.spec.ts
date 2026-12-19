import { test, expect } from '@playwright/test';

const missionId = (number: number) => `story_act${number <= 5 ? 1 : number <= 10 ? 2 : 3}_m${number}`;

async function enterHub(page: import('@playwright/test').Page, completed: number[]) {
  await page.goto('/');
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()));
  await page.evaluate((ids) => {
    const runner = (window as any).runnerStore;
    runner.setState({ completedStoryMissionIds: ids, gameState: 'story-hub' });
  }, completed.map(missionId));
  await expect(page.getByTestId('campaign-mission-list')).toBeVisible();
}

for (const [name, completed, unlocked, locked] of [
  ['fresh', [], 1, 2],
  ['mission 1 complete', [1], 2, 3],
  ['act 1 nearing completion', [1,2,3,4], 5, 6],
  ['final mission', Array.from({length: 14}, (_, i) => i + 1), 15, null],
] as const) {
  test(`campaign navigation: ${name}`, async ({page}) => {
    test.setTimeout(60000);
    await enterHub(page, [...completed]);
    const unlockedButton = page.locator(`[data-mission-id="${missionId(unlocked)}"]`);
    await expect(unlockedButton).toBeEnabled();
    if (locked !== null) await expect(page.locator(`[data-mission-id="${missionId(locked)}"]`)).toBeDisabled();
    await unlockedButton.click();
    await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().activeStoryMissionId)).toBe(missionId(unlocked));
    await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().gameState)).toBe('character-select');
  });
}

// Relaunch without injecting progress, mocking storage, or setting the screen.
// The initial cinematic and title must remain the normal launch authority.
async function reloadThroughTitle(page: import('@playwright/test').Page) {
  await page.reload();
  await page.waitForFunction(() => Boolean((window as any).runnerStore?.persist?.hasHydrated?.()));
  const runner = await page.evaluate(() => {
    const state = (window as any).runnerStore.getState();
    return { gameState: state.gameState, activeStoryMissionId: state.activeStoryMissionId, trainingSession: state.trainingSession };
  });
  expect(runner).toEqual({ gameState: 'title', activeStoryMissionId: null, trainingSession: false });
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Begin Legends of Kai-Jax' }).click();
  await expect(page.getByRole('button', { name: /^STORY\b/i })).toBeVisible({ timeout: 15_000 });
}

test('save profile progress survives a browser reload and controls actual mission availability', async ({page}) => {
  test.setTimeout(120_000);
  await enterHub(page, []);
  const second = page.locator(`[data-mission-id="${missionId(2)}"]`);
  await expect(second).toBeDisabled();
  // Deterministic persistence fixture: use the production completion action
  // in slot 2 rather than directly patching the store or storage bytes.
  // Actual mission completion is exercised in the Ashblock case below.
  await page.evaluate((id) => {
    const state = (window as any).runnerStore.getState();
    state.switchProfile(1);
    state.setMissionCompleted(id);
  }, missionId(1));
  await expect(second).toBeEnabled();
  const persisted = await page.evaluate(() => {
    const raw = localStorage.getItem('kai-jax-save');
    return raw ? JSON.parse(raw).state : null;
  });
  expect(persisted).toMatchObject({ activeProfileIndex: 1 });
  expect(persisted.profiles[0].completedStoryMissionIds).toEqual([]);
  expect(persisted.profiles[1].completedStoryMissionIds).toEqual([missionId(1)]);

  await reloadThroughTitle(page);
  await expect(page.getByRole('button', { name: /^SLOT 02\b/i })).toBeVisible();
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(page.getByTestId('campaign-mission-list')).toBeVisible();
  await expect(second).toBeEnabled();
  await expect(page.locator(`[data-mission-id="${missionId(3)}"]`)).toBeDisabled();

  // Switch through the shipped UI, not via the store test hook.
  await page.getByRole('button', { name: 'Back to main menu' }).click();
  await page.getByRole('button', { name: /^SLOT 02\b/i }).click();
  await expect(page.getByRole('heading', { name: 'SELECT MEMORY PROFILE' })).toBeVisible();
  await page.getByRole('button', { name: /^Slot 01\b/i }).click();
  await expect(page.getByTestId('campaign-mission-list')).toBeVisible();
  await expect(second).toBeDisabled();
  await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().activeProfileIndex)).toBe(0);
  const afterSwitch = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state);
  expect(afterSwitch.activeProfileIndex).toBe(0);
  expect(afterSwitch.profiles[0].completedStoryMissionIds).toEqual([]);
  expect(afterSwitch.profiles[1].completedStoryMissionIds).toEqual([missionId(1)]);
});

test('sparse legacy completion cannot skip prerequisites in either campaign screen or at launch', async ({ page }) => {
  test.setTimeout(60_000);
  await enterHub(page, [2]);
  const third = page.locator(`[data-mission-id="${missionId(3)}"]`);
  await expect(third).toBeDisabled();

  // Simulate navigation to the other shipped campaign surface, not completion.
  await page.evaluate(() => (window as any).runnerStore.getState().setGameState('campaign-map'));
  await expect(page.getByRole('heading', { name: 'Legends of Kai-Jax Campaign' })).toBeVisible();
  await expect(third).toBeDisabled();
  await page.evaluate((id) => {
    const runner = (window as any).runnerStore.getState();
    runner.setActiveStoryMission(id);
    runner.setGameState('story-mode');
  }, missionId(3));
  await expect(page.getByRole('alert')).toContainText('Complete Awakening of the Memory Hero first.');
});

test('Borax carried over from Versus cannot enter legacy story through direct launch', async ({ page }) => {
  test.setTimeout(60_000);
  await enterHub(page, []);
  await page.evaluate((id) => {
    const runner = (window as any).runnerStore.getState();
    runner.setCharacter('borax');
    runner.setActiveStoryMission(id);
    runner.setGameState('story-mode');
  }, missionId(1));
  await expect(page.getByRole('alert')).toContainText('Choose a campaign hero.');
  await page.getByRole('button', { name: 'Return to story hub' }).click();
  await expect(page.getByTestId('campaign-mission-list')).toBeVisible();
  expect(await page.evaluate(() => (window as any).runnerStore.getState().completedStoryMissionIds)).toEqual([]);
});

// Dialogue oracle captured from the unmodified PR #481 baseline, e318689.
const ASHBLOCK_ORIGINAL_LINES: readonly string[] = ["Ashblock Heights bleeds amber at dusk. Smoke threads up the rebar of a half-collapsed walk-up. Neon stutters across cracked asphalt. The block has not been quiet in a long time.", "Two scouts on the corner, kid. We thin them before more come. Stay tight to me.", "Something's off in the wind. Smells like the ones from last week.", "Fresh meat on the block. Look at the small one — barely a scrap on him.", "Stay tight, kid. Show them the memory of this block. Now.", "That's how Ashblock breathes, kid. You did good. Breathe with it.", "The street folds into a service alley. Concrete sweats. Rusted fire escapes hang above like ribs. Three exits — and Ashblock has a way of closing the wrong ones.", "Three of them. One above us. The angle's wrong on the second one.", "Good eyes. Trust them. Always trust the angle, kid.", "Smell that? Old meat and the small one. We bleed the big one first.", "Back to back. I break what they throw — you take what slips through. Now, kid.", "Memory keeps you alive in alleys, kid. Never forget the angles. The block will test you again — it always does.", "Past the alley, Ashblock opens onto a rooftop crown of broken floodlights. Scaffolding clatters in the wind. The Fang Syndicate's block captain holds court here — the kind of man who collects breath as rent.", "He runs Ashblock for the syndicate. We take him, and the block remembers us — not them. That's worth more than any scrap they hoard.", "He's bigger than the others. Something heavier under his coat.", "This block belongs to the Fang. You either bow on it, you bleed on it, or you bury yourself in it. Choose fast.", "Stay behind me until I move, kid. When I move — you go. Show this block who remembers it. Now.", "You stood, kid. On a block that wanted you down. Remember the weight of that. When I'm not here to call it out for you, you'll still know how to stand. That's enough for now.", "I'll remember."];

test('pre-fusion Ashblock story renders the locked dialogue and real encounter transitions', async ({ page }) => {
  // 19 typed lines and three encounters; CI's software renderer is several times slower than local.
  test.setTimeout(540_000);
  await enterHub(page, []);
  await page.locator('[data-mission-id="ashblock_story_m1"]').click();
  const overlay = page.getByTestId('ashblock-beat-overlay');
  const line = page.getByTestId('beat-line-text');
  await expect(overlay).toBeVisible({ timeout: 60_000 });
  const counts: number[] = [];
  const observed: string[] = [];
  for (const expected of ASHBLOCK_ORIGINAL_LINES) {
    // The typewriter ticks on setInterval, which stalls while software WebGL (CI) holds the
    // main thread. Wait until this line has started (its first typed characters are a prefix
    // of the expected line), then finish it the way a player does: one tap completes the line.
    // Check-and-tap run as one browser task against the committed DOM, so a line that already
    // finished is never skipped.
    await expect.poll(() => line.evaluate((el, full) => {
      const typed = (el.textContent ?? '').replace('\u258d', '');
      return typed.length > 0 && full.startsWith(typed);
    }, expected), { timeout: 30_000 }).toBe(true);
    await line.evaluate((el, full) => {
      if ((el.textContent ?? '').replace('\u258d', '').trim().length < full.length) {
        (el.closest('[data-testid="ashblock-beat-overlay"]') as HTMLElement).click();
      }
    }, expected);
    // The cursor glyph stays in the DOM (hidden by opacity) once a line is complete.
    const escaped = expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await expect(line).toHaveText(new RegExp(`^${escaped}\u258d?$`), { timeout: 10_000 });
    observed.push((await line.textContent())!.replace('\u258d', '').trim());
    const step = await overlay.getAttribute('data-beat-step');
    const encounter = await overlay.getAttribute('data-encounter-id');
    const speaker = await page.getByTestId('beat-speaker').textContent();
    expect(speaker).not.toMatch(/^(Jax|Borax)$/i);
    if (/captain/i.test(speaker ?? '')) expect(encounter).toBe('d1-e3');
    await overlay.click({ position: { x: 100, y: 150 } });
    if (step !== 'escalation') continue;
    await expect.poll(() => page.evaluate(() => (window as any).useAdventure.getState().enemies.filter((e: any) => !e.isDead).length), { timeout: 20_000 }).toBe(counts.length === 0 ? 2 : 3);
    const state = await page.evaluate(() => {
      const s = (window as any).useAdventure.getState();
      return { fighter: s.player.fighterId, duo: s.duoEnabled, roam: s.roamDistrictId,
        mission: s.missionId, wave: s.waveCount, roster: s.enemies.map((e: any) => e.fighterId) };
    });
    expect(state).toMatchObject({ fighter: 'kai', duo: false, roam: null, mission: 'ashblock_story_m1', wave: counts.length + 1 });
    expect(state.roster.filter((id: string) => id === 'fang_enforcer')).toHaveLength(counts.length === 2 ? 1 : 0);
    counts.push(state.roster.length);
    // Deterministic fixture uses the real damage action. This is a state/DOM
    // qualification, not a claim of skill-based physical combat completion.
    await page.evaluate(() => {
      const s = (window as any).useAdventure.getState();
      for (const enemy of s.enemies) s.damageEnemy(enemy.id, enemy.health + 100);
    });
  }
  expect(observed).toEqual(ASHBLOCK_ORIGINAL_LINES);
  expect(counts).toEqual([2,3,3]);
  await expect(page.getByText('Ashblock secured', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().completedStoryMissionIds)).toContain('ashblock_story_m1');
  await expect(page.getByTestId('campaign-mission-list')).toBeVisible();

  // The actual Continue result must reach disk before relaunch. Never insert
  // a completion ID in this path. A fresh browser document must hydrate it.
  const persisted = await page.evaluate(() => {
    const raw = localStorage.getItem('kai-jax-save');
    return raw ? JSON.parse(raw).state : null;
  });
  expect(persisted).not.toBeNull();
  expect(persisted.profiles[persisted.activeProfileIndex].completedStoryMissionIds.filter((id: string) => id === 'ashblock_story_m1')).toHaveLength(1);
  await reloadThroughTitle(page);
  await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().completedStoryMissionIds)).toContain('ashblock_story_m1');
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(page.getByTestId('campaign-mission-list')).toBeVisible();
});

test('Ashblock rejects a missing scoped GLB before story combat can start', async ({ page }) => {
  await enterHub(page, []);
  await page.route('**/models/characters/boryn_master.glb', route => route.fulfill({ status: 404, body: 'fixture: missing GLB' }));
  await page.locator('[data-mission-id="ashblock_story_m1"]').click();
  await expect(page.getByRole('status')).toContainText(/Asset qualification aborted: .*GLB request failed \(404\)/, { timeout: 30_000 });
  await expect(page.getByTestId('ashblock-beat-overlay')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as any).useAdventure.getState().missionId)).not.toBe('ashblock_story_m1');
});


test('Bloodward Chapter 1 requires real player choices, persists per profile and never clears legacy campaign', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  const launch = page.getByTestId('bloodward-chapter-one-launch');
  await launch.click();
  await page.locator('[data-choice-id="raise-pressure"]').click();
  await expect(page.getByText('Objective failed')).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterOneReceipt)).toBeNull();
  await page.getByRole('button', { name: 'Retry chapter' }).click();
  const path = ['clear-filter', 'reset-and-seal', 'return-bracelet', 'climb-and-vent', 'follow-brask'];
  for (const id of path) await page.locator(`[data-choice-id="${id}"]`).click();
  await expect(page.getByTestId('bloodward-chapter-cleared')).toBeVisible();
  const profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(profiles[0].bloodwardChapterOneReceipt).toEqual(path);
  expect(profiles[0].completedStoryMissionIds).toEqual([]);
  expect(profiles[1].bloodwardChapterOneReceipt).toBeNull();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(launch).toContainText('Cleared');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(launch).toContainText('Cleared');
  await expect(page.getByTestId('bloodward-chapter-two-launch')).toBeEnabled();
});



test('Bloodward Chapter 2 locks entry, requires actual courtyard victory and persists after statements', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  const launch = page.getByTestId('bloodward-chapter-two-launch');
  await expect(launch).toBeDisabled();
  await page.getByTestId('bloodward-chapter-one-launch').click();
  for (const id of ['clear-filter', 'reset-and-seal', 'return-bracelet', 'climb-and-vent', 'follow-brask']) {
    await page.locator(`[data-choice-id="${id}"]`).click();
  }
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(launch).toBeEnabled();
  await launch.click();
  await page.getByRole('button', { name: 'Walk away' }).click();
  await expect(page.getByText('Encounter failed')).toBeVisible();
  await page.getByRole('button', { name: 'Retry courtyard' }).click();
  await page.getByRole('button', { name: 'Intervene as Jax' }).click();
  const strike = page.getByRole('button', { name: 'Jax · Strike (15)' });
  for (let i = 0; i < 20 && await strike.isVisible(); i++) await strike.click();
  await expect(page.getByText('Encounter failed')).toBeVisible();
  const receipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterTwoReceipt);
  expect(await receipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry courtyard' }).click();
  await page.getByRole('button', { name: 'Intervene as Jax' }).click();
  const setup = page.getByRole('button', { name: 'Kai · Silk setup (4)' });
  const counter = page.getByRole('button', { name: 'Jax · Paired counter (36)' });
  await expect(counter).toBeDisabled();
  const actions: Array<[string, 'setup' | 'counter']> = [
    ['brask','setup'],['brask','counter'],['hyena-one','setup'],['hyena-one','counter'],
    ['brask','setup'],['brask','counter'],['tell','setup'],['tell','counter'],
    ['hyena-two','setup'],['hyena-two','counter'],['goat','setup'],['goat','counter'],['goat','setup'],
  ];
  for (const [enemy, move] of actions) {
    await page.locator(`[data-enemy-id="${enemy}"]`).click();
    await (move === 'setup' ? setup : counter).click();
  }
  await expect(page.getByTestId('courtyard-victory')).toBeVisible();
  expect(await receipt()).toBeNull();
  await page.getByRole('button', { name: 'Give separate statements to Ossa' }).click();
  await expect(page.getByTestId('bloodward-chapter-two-cleared')).toBeVisible();
  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(persisted[0].bloodwardChapterTwoReceipt.ruleset).toBe(1);
  expect(persisted[0].bloodwardChapterTwoReceipt.actions).toHaveLength(15);
  expect(persisted[0].completedStoryMissionIds).toEqual([]);
  expect(persisted[1].bloodwardChapterTwoReceipt).toBeNull();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(launch).toContainText('Cleared');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(launch).toContainText('Cleared');
  await expect(page.getByTestId('bloodward-chapter-three-launch')).toBeEnabled();
});



test('Bloodward Chapters 3–15 earn progression through real interactions and reload', async ({ page }) => {
  // Genuine Chapters 3–15 progression, including mobile viewports and reloads.
  test.setTimeout(480_000);
  await page.goto('/');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  const launch = page.getByTestId('bloodward-chapter-three-launch');
  const householdLaunch = page.getByTestId('bloodward-chapter-eleven-launch');
  const shelterLaunch = page.getByTestId('bloodward-chapter-twelve-launch');
  const schoolLaunch = page.getByTestId('bloodward-chapter-thirteen-launch');
  const trainingLaunch = page.getByTestId('bloodward-chapter-fourteen-launch');
  const hiddenArmsLaunch = page.getByTestId('bloodward-chapter-fifteen-launch');
  await expect(hiddenArmsLaunch).toBeDisabled();
  await expect(hiddenArmsLaunch).toContainText('Complete Chapter 14 first');
  await expect(trainingLaunch).toBeDisabled();
  await expect(trainingLaunch).toContainText('Complete Chapter 13 first');
  await expect(schoolLaunch).toBeDisabled();
  await expect(schoolLaunch).toContainText('Complete Chapter 12 first');
  await expect(shelterLaunch).toBeDisabled();
  await expect(householdLaunch).toBeDisabled();
  await expect(launch).toBeDisabled();
  await expect(page.getByTestId('bloodward-chapter-four-launch')).toBeDisabled();
  await expect(page.getByTestId('bloodward-chapter-five-launch')).toBeDisabled();
  await page.getByTestId('bloodward-chapter-one-launch').click();
  for (const id of ['clear-filter', 'reset-and-seal', 'return-bracelet', 'climb-and-vent', 'follow-brask'])
    await page.locator(`[data-choice-id="${id}"]`).click();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(launch).toBeDisabled();
  await page.getByTestId('bloodward-chapter-two-launch').click();
  await page.getByRole('button', { name: 'Intervene as Jax' }).click();
  const actions: Array<[string, 'setup' | 'counter']> = [
    ['brask','setup'],['brask','counter'],['hyena-one','setup'],['hyena-one','counter'],
    ['brask','setup'],['brask','counter'],['tell','setup'],['tell','counter'],
    ['hyena-two','setup'],['hyena-two','counter'],['goat','setup'],['goat','counter'],['goat','setup'],
  ];
  for (const [enemy, move] of actions) {
    await page.locator(`[data-enemy-id="${enemy}"]`).click();
    await page.getByRole('button', { name: move === 'setup' ? 'Kai · Silk setup (4)' : 'Jax · Paired counter (36)' }).click();
  }
  await page.getByRole('button', { name: 'Give separate statements to Ossa' }).click();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(launch).toBeEnabled();
  await expect(page.getByTestId('bloodward-chapter-four-launch')).toBeDisabled();
  await expect(page.getByTestId('bloodward-chapter-five-launch')).toBeDisabled();
  await launch.click();
  const clickChoice = (id: string) => page.locator(`[data-hearing-choice="${id}"]`).click();
  await clickChoice('claim-memory-proof');
  await expect(page.getByText('Objective failed')).toBeVisible();
  const receipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterThreeReceipt);
  expect(await receipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry hearing' }).click();
  await clickChoice('separate-testimony'); await clickChoice('permit-care'); await clickChoice('wrap-tooth');
  await expect(page.getByTestId('shelter-exclusion')).toContainText('Shelter access suspended');
  await clickChoice('leave-together'); await clickChoice('low-hearth');
  await expect(page.getByTestId('fang-resonance')).toContainText('Faint glow');
  await clickChoice('step-apart');
  await expect(page.getByTestId('fang-resonance')).toContainText('No glow');
  await clickChoice('step-closer');
  await expect(page.getByTestId('fang-resonance')).toContainText('Faint glow');
  await clickChoice('confirm-distance');
  await expect(page.getByTestId('fang-resonance')).toContainText('No glow');
  await clickChoice('cross-chalk');
  await expect(page.getByTestId('brother-route-mark')).toBeVisible();
  await clickChoice('share-rolls');
  await expect(page.getByTestId('shared-provisions')).toContainText('Kai 2 · Jax 2 · Remaining 0');
  await clickChoice('mark-and-follow');
  expect(await receipt()).toBeNull();
  await clickChoice('approach-together');
  await expect(page.getByTestId('bloodward-chapter-three-cleared')).toBeVisible();
  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(persisted[0].bloodwardChapterThreeReceipt.actions).toHaveLength(12);
  expect(persisted[0].completedStoryMissionIds).toEqual([]);
  expect(persisted[1].bloodwardChapterThreeReceipt).toBeNull();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(launch).toContainText('Cleared');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(launch).toContainText('Cleared');
  const rescueLaunch = page.getByTestId('bloodward-chapter-four-launch');
  await expect(rescueLaunch).toBeEnabled();
  await expect(page.getByTestId('bloodward-chapter-five-launch')).toBeDisabled();
  await rescueLaunch.click();
  const rescueAction = (id: string) => page.locator(`[data-rescue-action="${id}"]`).click();
  await rescueAction('main-road');
  await expect(page.getByText('Rescue attempt failed')).toBeVisible();
  const rescueReceipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterFourReceipt);
  expect(await rescueReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry Low Hearth' }).click();
  await rescueAction('drainage'); await rescueAction('pressure');
  await expect(page.getByTestId('collector-balance')).toContainText('2 / 4');
  await rescueAction('pressure'); await rescueAction('bind'); await rescueAction('wrap-jar');
  await rescueAction('brace-beam'); await rescueAction('lift-beam'); await rescueAction('escort-family');
  await expect(page.getByTestId('rescue-outcomes')).toContainText('Family freed: 4 / 4');
  for (const action of ['mark-channel','decoy','redirect','evade','anchor-stall','escort-stall','lift-panel','pull-tamo','direct-tamo','brace-cart','free-cart','tether','break-chain','kai-guard','jax-guard','hold-lane']) await rescueAction(action);
  await expect(page.getByTestId('rescue-kai-stamina')).toContainText('24 / 82');
  await expect(page.getByTestId('rescue-jax-stamina')).toContainText('29 / 88');
  await expect(page.getByTestId('rescue-outcomes')).toContainText('Final evacuation: unconfirmed');
  expect(await rescueReceipt()).toBeNull();
  await rescueAction('acknowledge');
  await expect(page.getByTestId('bloodward-chapter-four-cleared')).toBeVisible();
  expect((await rescueReceipt()).actions).toHaveLength(25);
  const rescueProfiles = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(rescueProfiles[0].completedStoryMissionIds).toEqual([]);
  expect(rescueProfiles[1].bloodwardChapterFourReceipt).toBeNull();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(rescueLaunch).toContainText('Cleared');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(rescueLaunch).toContainText('Cleared');
  const highRoadLaunch = page.getByTestId('bloodward-chapter-five-launch');
  await expect(highRoadLaunch).toBeEnabled();
  await highRoadLaunch.click();
  const highRoadAction = (id: string) => page.locator(`[data-high-road-action="${id}"]`).click();
  for (let i=0;i<4;i++) await highRoadAction('chase');
  await expect(page.getByText('Protection attempt failed')).toBeVisible();
  const highRoadReceipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterFiveReceipt);
  expect(await highRoadReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry high road' }).click();
  await highRoadAction('intercept-guard');
  await expect(page.getByTestId('giant-guard')).toContainText('3 / 6');
  for (const action of ['intercept-guard','anchor-cart','disrupt-collector','bind-wrist','pressure-counter','guide-family','ember-support','intercept-hooks','pressure-hold']) await highRoadAction(action);
  await expect(page.getByTestId('wall-support')).toContainText('2 / 4');
  await highRoadAction('redirect-silk');
  await expect(page.getByTestId('wall-support')).toContainText('4 / 4');
  await highRoadAction('clear-family');
  await expect(page.getByTestId('high-road-outcomes')).toContainText('Cleared drainage opening');
  for (const action of ['cover-mara','observe-hinge','strike-hinge','protect-names','compress-blast']) await highRoadAction(action);
  await expect(page.getByTestId('blast-pressure')).toContainText('3 / 6');
  await highRoadAction('compress-blast'); await highRoadAction('contain');
  await expect(page.getByTestId('high-road-outcomes')).toContainText('Containment: Secured');
  await highRoadAction('recognize-signal'); await highRoadAction('introductions');
  expect(await highRoadReceipt()).toBeNull();
  await expect(page.getByTestId('high-road-kai-effort')).toContainText('18 / 44');
  await expect(page.getByTestId('high-road-jax-effort')).toContainText('19 / 48');
  await expect(page.getByTestId('high-road-boryn-effort')).toContainText('50 / 100');
  await highRoadAction('record-departure');
  await expect(page.getByTestId('bloodward-chapter-five-cleared')).toBeVisible();
  await expect(page.getByTestId('high-road-outcomes')).toContainText('Refusal recorded');
  expect((await highRoadReceipt()).actions).toHaveLength(22);
  const finalProfiles = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(finalProfiles[0].completedStoryMissionIds).toEqual([]);
  expect(finalProfiles[1].bloodwardChapterFiveReceipt).toBeNull();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(highRoadLaunch).toContainText('Cleared');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(highRoadLaunch).toContainText('Cleared');
  const warningLaunch = page.getByTestId('bloodward-chapter-six-launch');
  const campLaunch = page.getByTestId("bloodward-chapter-seven-launch"); await expect(campLaunch).toBeDisabled();
  await warningLaunch.click();
  await page.locator('[data-warning-action="web-risk"]').click();
  await page.getByRole('button', {name:'Retry pursuit'}).click();
  for (const action of 'web jaw heel restraint sacks hook north silk/left pulse/centre pulse/right bandage seam boundary taps chalk glass fire pace'.split(' ')) {
    await page.locator('[data-warning-action="'+action+'"]').click();
  }
  await expect(page.getByTestId('bloodward-chapter-six-cleared')).toBeVisible();
  await page.getByRole('button', {name:'Finish chapter'}).click();
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(warningLaunch).toContainText('Cleared');
  const oathLaunch = page.getByTestId("bloodward-chapter-eight-launch"); await expect(oathLaunch).toBeDisabled();
  await campLaunch.click();
  await page.locator('[data-camp-action="serve-risk"]').click();
  await page.getByRole('button',{name:'Retry camp'}).click();
  for(const action of 'serve storm balance cup reserve train terms swap-road swap-ridge swap-stream swap-tree swap-shale wheel privacy roots brush'.split(' ')){
    await page.locator('[data-camp-action="'+action+'"]').click();
  }
  await expect(page.getByTestId('bloodward-chapter-seven-cleared')).toBeVisible();
  await page.getByRole('button',{name:'Finish chapter'}).click();
  await reloadThroughTitle(page);
  await page.getByRole('button',{name:/^STORY\b/i}).click();
  await expect(campLaunch).toContainText('Cleared');
  const drillLaunch = page.getByTestId("bloodward-chapter-nine-launch"); await expect(drillLaunch).toBeDisabled();
  await oathLaunch.click();
  await page.locator('[data-oath-action="account-risk"]').click();
  await page.getByRole('button',{name:'Retry oath'}).click();
  for(const action of 'account witness limit review terms oath mirror hinge detour quiet thread hang thread hang thread hang space test'.split(' ')){
    await page.locator('[data-oath-action="'+action+'"]').click();
  }
  await expect(page.getByTestId('bloodward-chapter-eight-cleared')).toBeVisible();
  await page.getByRole('button',{name:'Finish chapter'}).click();
  await reloadThroughTitle(page);
  await page.getByRole('button',{name:/^STORY\b/i}).click();
  await expect(oathLaunch).toContainText('Cleared');
  const loftLaunch = page.getByTestId("bloodward-chapter-ten-launch"); await expect(loftLaunch).toBeDisabled(); await expect(loftLaunch).toContainText("Complete Chapter 9 first");
  await drillLaunch.click();
  await page.locator('[data-drill-action="branches-risk"]').click();
  await page.getByRole('button',{name:'Retry drill'}).click();
  for(const action of 'branches ridge rear left right warm catch current window dust door drive shift food guard lure cut release rope check give plant give climb ease ease debrief'.split(' ')){
    await page.locator('[data-drill-action="'+action+'"]').click();
  }
  await expect(page.getByTestId('bloodward-chapter-nine-cleared')).toBeVisible();
  await page.getByRole('button',{name:'Finish chapter'}).click();
  await reloadThroughTitle(page);
  await page.getByRole('button',{name:/^STORY\b/i}).click();
  await expect(drillLaunch).toContainText('Cleared');
  await expect(householdLaunch).toBeDisabled();
  const loftAction = (action:string) => page.locator('[data-loft-action="'+action+'"]').click();
  const arrival = 'seal kai jax token cup collars shoes roof aid boards rooms voice consent stop'.split(' ');
  await loftLaunch.click();
  for (const action of arrival) await loftAction(action);
  await loftAction('leave');
  await page.getByRole('button',{name:'End visit'}).click();
  await expect(loftLaunch).not.toContainText('Cleared');
  await loftLaunch.click();
  await loftAction('drawer');
  await page.getByRole('button',{name:'Retry loft'}).click();
  for(const action of [...arrival,...'stay invite bolt handle unlock tools maps open closer'.split(' ')]) await loftAction(action);
  await expect(page.getByTestId('bloodward-chapter-ten-cleared')).toBeVisible();
  await page.getByRole('button',{name:'Finish chapter'}).click();
  await reloadThroughTitle(page);
  await page.getByRole('button',{name:/^STORY\b/i}).click();
  await expect(loftLaunch).toContainText('Cleared');
  await expect(householdLaunch).toBeEnabled();
  await expect(shelterLaunch).toBeDisabled();
  // The actual shipped path has earned every predecessor. No progress injection.
  const priorProfile = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0]);
  const householdAction = (action: string) => page.locator('[data-household-action="'+action+'"]').click();
  const householdReceipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterElevenReceipt);
  await page.setViewportSize({ width: 390, height: 844 });
  await householdLaunch.click();
  await expect(page.getByTestId('bloodward-chapter-eleven')).toBeVisible();
  await householdAction('door');
  await householdAction('leave');
  expect(await householdReceipt()).toBeNull();
  await page.getByRole('button', { name: 'End visit' }).click();
  await expect(householdLaunch).not.toContainText('Cleared');
  await householdLaunch.click();
  for (const action of ['door', 'cup', 'roof', 'free-return']) await householdAction(action);
  await householdAction('force-breakfast');
  expect(await householdReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry household' }).click();
  for (const action of 'door cup roof free-return breakfast offer-spoon first-bite second-bite other-side wait jax-eat kai-eat venn fish-bowl green-bowl flower-bowl wash clean-cloth ask-token respect-drawer window route-board'.split(' ')) await householdAction(action);
  await householdAction('wrong-green');
  await expect(page.getByTestId('bloodward-chapter-eleven').getByRole('status')).toContainText('does not describe the agreed risk');
  await expect(page.getByTestId('household-route-green')).toHaveCount(0);
  for (const [mark, label] of [['green', 'Ordinary travel'], ['amber', 'Uncertain danger'], ['red', 'Active pursuit'], ['black', 'Covenant surveillance']]) {
    await householdAction(mark);
    await expect(page.getByTestId('household-route-'+mark)).toContainText(label);
  }
  for (const action of ['reinforcement', 'recognize-effort', 'credits']) await householdAction(action);
  await expect(page.getByTestId('household-kai-credits')).toHaveText('8');
  await expect(page.getByTestId('household-jax-credits')).toHaveText('8');
  await page.setViewportSize({ width: 412, height: 915 });
  await householdAction('train');
  await expect(page.getByTestId('household-jax-credits')).toHaveText('4');
  await householdAction('glass');
  await expect(page.getByTestId('household-kai-credits')).toHaveText('6');
  for (const action of ['respect-memory', 'bell']) await householdAction(action);
  await expect(page.getByTestId('household-luro-bell-spent')).toHaveText('Brass bell · 1 previously earned Luro credit (separate from household credits)');
  await expect(page.getByTestId('household-kai-credits')).toHaveText('6');
  await householdAction('lockboxes');
  await expect(page.getByRole('region', {name: 'Private lockbox controls'})).toContainText("Kai's lockbox · controlled by Kai");
  await expect(page.getByRole('region', {name: 'Private lockbox controls'})).toContainText("Jax's lockbox · controlled by Jax");
  for (const action of 'kai-private jax-private place-train place-glass knock separate-meal sleep-free reject-gray kai-cup jax-cup boryn-cup'.split(' ')) await householdAction(action);
  expect(await householdReceipt()).toBeNull();
  await householdAction('acknowledge-own');
  await expect(page.getByTestId('bloodward-chapter-eleven-cleared')).toBeVisible();
  const settlement = await householdReceipt();
  expect(settlement).toEqual({
    ruleset: 'bloodward-household-v1',
    actions: 'door cup roof free-return breakfast offer-spoon first-bite second-bite other-side wait jax-eat kai-eat venn fish-bowl green-bowl flower-bowl wash clean-cloth ask-token respect-drawer window route-board green amber red black reinforcement recognize-effort credits train glass respect-memory bell lockboxes kai-private jax-private place-train place-glass knock separate-meal sleep-free reject-gray kai-cup jax-cup boryn-cup acknowledge-own'.split(' '),
  });
  const afterHousehold = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(afterHousehold[0]).toEqual({ ...priorProfile, bloodwardChapterElevenReceipt: settlement });
  expect(afterHousehold[1].bloodwardChapterElevenReceipt).toBeNull();
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(householdLaunch).toContainText('Cleared');
  await expect(shelterLaunch).toBeEnabled();
  await expect(schoolLaunch).toBeDisabled();
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(householdLaunch).toContainText('Cleared');
  await expect(shelterLaunch).toBeEnabled();
  expect(await householdReceipt()).toEqual(settlement);

  const shelterAction = (action: string) => page.locator('[data-shelter-action="'+action+'"]').click();
  const shelterReceipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterTwelveReceipt);
  const shelterScreen = page.getByTestId('bloodward-chapter-twelve');
  const beforeShelter = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  await page.setViewportSize({ width: 390, height: 844 });
  await shelterLaunch.click();
  await expect(shelterScreen).toBeVisible();
  await shelterAction('release-ankle');
  await shelterAction('leave');
  expect(await shelterReceipt()).toBeNull();
  await page.getByRole('button', { name: 'End visit' }).click();
  await expect(shelterLaunch).not.toContainText('Cleared');
  await shelterLaunch.click();
  for (const action of ['release-ankle', 'apologize']) await shelterAction(action);
  await shelterAction('touch-sleeping');
  expect(await shelterReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry shelter' }).click();

  // Fixed manuscript-derived sequence, not generated from the production scene table.
  const shelterPath = 'release-ankle apologize sleep-law nightmares law-wall shared-laws known-blade remove-blades refuse-purpose appeal amber red black knock-wait route-map route-corrections danger-marks admit-tamo ask-tamo explain-care care-law ask-brother question-law apply-to-boryn start-drill household-stay choose-floor mattress-choice bread leave-free roof-note ask-company explain-knock admit-hare cub-consent unlicensed care-cub repair-valve test-valve-1 test-valve-2 test-valve-3 potato-barter share-laws boryn-route boryn-amber request-not-command open-envelope remove-control no-separation sign-envelope return-dinner explain-seams separate-attempt kai-anchor jax-read cooperate first-cup record-results unanimity'.split(' ');
  for (const action of shelterPath.slice(0, shelterPath.indexOf('amber'))) await shelterAction(action);
  const routePolicy = page.getByTestId('shelter-route-policy');
  const beforeRisk = await routePolicy.textContent();
  await shelterAction('wrong-amber');
  await expect(routePolicy).toHaveText(beforeRisk!);
  await expect(shelterScreen.getByRole('status')).toContainText('does not describe the agreed risk');
  await expect(routePolicy).not.toContainText('Amber');
  expect(await shelterReceipt()).toBeNull();
  for (const action of shelterPath.slice(shelterPath.indexOf('amber'), shelterPath.indexOf('admit-tamo'))) await shelterAction(action);
  await expect(routePolicy).toContainText('Purpose may be requested or refused');
  await expect(routePolicy).toContainText('Route and expected return are required');
  await expect(routePolicy).toContainText('Amber · Purpose withheld / uncertain risk');
  await expect(routePolicy).toContainText('Red · Active pursuit');
  await expect(routePolicy).toContainText('Black · Covenant surveillance overrides other markings');
  for (const action of shelterPath.slice(shelterPath.indexOf('admit-tamo'), shelterPath.indexOf('repair-valve'))) await shelterAction(action);
  const care = page.getByTestId('shelter-care');
  await expect(care).toContainText('Tamo’s permission received before touch');
  await expect(care).toContainText('The cub grants permission after waiting');
  await expect(care).toContainText('Boryn discloses that he is not licensed');
  await page.setViewportSize({ width: 412, height: 915 });
  for (const action of shelterPath.slice(shelterPath.indexOf('repair-valve'), shelterPath.indexOf('boryn-route'))) await shelterAction(action);
  await expect(page.getByTestId('shelter-valve-tests')).toContainText('3 / 3');
  for (const action of shelterPath.slice(shelterPath.indexOf('boryn-route'), shelterPath.indexOf('explain-seams'))) await shelterAction(action);
  const envelope = page.getByTestId('shelter-envelope');
  await expect(envelope).toContainText('Controlling instructions removed: 2');
  await expect(envelope).toContainText('Kai and Jax choose whether to remain together');
  await expect(envelope).toContainText('No adult gains automatic authority');
  await expect(envelope).toContainText('Returned at 23:37');
  for (const action of shelterPath.slice(shelterPath.indexOf('explain-seams'), -1)) await shelterAction(action);
  const training = page.getByTestId('shelter-training');
  await expect(training).toContainText('The seam rule has been explained');
  await expect(training).toContainText('Separate attempts failed');
  await expect(training).toContainText('Cups reached: 1 / 3');
  await expect(training).toContainText('Cooperation: inconsistent');
  await expect(training).toContainText('Teacher explanations: improving');
  expect(await shelterReceipt()).toBeNull();
  await shelterAction('unanimity');
  await expect(page.getByTestId('bloodward-chapter-twelve-cleared')).toBeVisible();
  const personalRule = page.getByTestId('shelter-personal-rule');
  await expect(personalRule).toContainText('Personal rules require unanimity to create');
  await expect(personalRule).toContainText('body, room, memory, name');
  const shelterSettlement = await shelterReceipt();
  expect(shelterSettlement).toEqual({ ruleset: 'bloodward-shelter-v1', actions: shelterPath });
  const afterShelter = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(afterShelter).toEqual([{ ...beforeShelter[0], bloodwardChapterTwelveReceipt: shelterSettlement }, beforeShelter[1], beforeShelter[2]]);
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(shelterLaunch).toContainText('Cleared');
  await expect(schoolLaunch).toBeEnabled();
  await expect(schoolLaunch).not.toContainText('Cleared');
  await expect(trainingLaunch).toBeDisabled();
  await expect(hiddenArmsLaunch).toBeDisabled();
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(shelterLaunch).toContainText('Cleared');
  expect(await shelterReceipt()).toEqual(shelterSettlement);
  expect(await householdReceipt()).toEqual(settlement);
  await expect(schoolLaunch).toBeEnabled();

  const schoolAction = (action: string) => page.locator('[data-school-action="'+action+'"]').click();
  const schoolReceipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterThirteenReceipt);
  const schoolScreen = page.getByTestId('bloodward-chapter-thirteen');
  const beforeSchool = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(await schoolReceipt()).toBeNull();
  await page.setViewportSize({ width: 390, height: 844 });
  await schoolLaunch.click();
  await expect(schoolScreen).toBeVisible();
  await schoolAction('read-records');
  await schoolAction('leave');
  expect(await schoolReceipt()).toBeNull();
  await page.getByRole('button', { name: 'End visit' }).click();
  await expect(schoolLaunch).not.toContainText('Cleared');
  await schoolLaunch.click();
  await schoolAction('claim-cover-truth');
  await expect(schoolScreen.getByRole('heading', { name: 'Attempt failed' })).toBeVisible();
  expect(await schoolReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry school' }).click();

  // A manuscript-derived route, deliberately independent of the production scene table.
  const schoolPath = 'read-records permission-record front-arch intake-amber kai-provisional jax-reader nemi-intervenes respect-student-only question-assignment appeal-unreliable kai-reading jax-assessment meal-segregation nemi-list memory-contact acknowledge-reading refuse-1 refuse-2 refuse-3 refuse-4 refuse-5 refuse-6 reject-resolution scanner-current stop-celebration boryn-enters show-list surveillance-black remove-relay teach-public lock-mechanism release-spark residents empty-van fourth-bell lunch-table orri-question tray-codes confirm-rations reject-compliance kai-dl jax-dl keep-trays hollen-volunteers senn-volunteers orri-volunteers collect-trays names-not-labels reports memory-law name-game kai-refuses seli-entry kai-edit objects-assignment jax-refuses kai-cup end-assignment'.split(' ');
  for (const action of schoolPath.slice(0, schoolPath.indexOf('surveillance-black'))) await schoolAction(action);
  await expect(schoolScreen.getByRole('region', { name: 'Intake and memory evidence' })).toContainText('Kai read memory without permission. The knowledge does not excuse the breach.');
  const compliance = page.getByTestId('school-compliance');
  await expect(compliance).toContainText('Compliance refusals: 6 / 6');
  await expect(compliance).toContainText('Jax refused lineage resolution.');
  // A wrong risk label must not advance, mutate the risk state or earn a receipt.
  const complianceBeforeRisk = await compliance.textContent();
  await schoolAction('wrong-risk');
  await expect(compliance).toHaveText(complianceBeforeRisk!);
  await expect(compliance).not.toContainText('Black · Covenant surveillance');
  await expect(schoolScreen.getByRole('status')).toContainText('Observed Covenant surveillance overrides amber. Record black before continuing.');
  await expect(page.locator('[data-school-action="surveillance-black"]')).toBeVisible();
  expect(await schoolReceipt()).toBeNull();
  await schoolAction('surveillance-black');
  await expect(compliance).toContainText('Black · Covenant surveillance');
  for (const action of schoolPath.slice(schoolPath.indexOf('surveillance-black') + 1, schoolPath.indexOf('fourth-bell'))) await schoolAction(action);
  const schoolRescue = page.getByTestId('school-rescue');
  await expect(schoolRescue).toContainText('Kai: memory of the mechanism, not the children.');
  await expect(schoolRescue).toContainText('Jax: a separate, precise spark.');
  await expect(schoolRescue).toContainText('Children rescued: 7 / 7');
  await expect(schoolRescue).toContainText('Seven children reached the market crowd.');
  await expect(schoolRescue).toContainText('Van left empty.');
  expect(await schoolReceipt()).toBeNull();
  await page.setViewportSize({ width: 412, height: 915 });
  for (const action of schoolPath.slice(schoolPath.indexOf('fourth-bell'), schoolPath.indexOf('memory-law'))) await schoolAction(action);
  const schoolEvidence = page.getByTestId('school-evidence');
  await expect(schoolEvidence).toContainText('26 voluntary trays preserved.');
  await expect(schoolEvidence).toContainText('Kai: D-L');
  await expect(schoolEvidence).toContainText('Jax: D-L');
  await expect(schoolEvidence).toContainText('Hollen rejects that a compliance label represents consent.');
  await schoolAction('memory-law');
  await expect(page.getByTestId('school-memory-law')).toContainText('NECESSITY MUST BE EXPLAINED. GOOD RESULTS DO NOT ERASE THE COST.');
  for (const action of schoolPath.slice(schoolPath.indexOf('name-game'), -1)) await schoolAction(action);
  const objectChoices = page.getByTestId('school-object-choices');
  await expect(objectChoices).toContainText('Jax refused the assignment.');
  await expect(objectChoices).toContainText('Kai shared his repaired blue cup by choice.');
  expect(await schoolReceipt()).toBeNull();
  await schoolAction('end-assignment');
  await expect(page.getByTestId('bloodward-chapter-thirteen-cleared')).toBeVisible();
  const schoolSettlement = await schoolReceipt();
  expect(schoolSettlement).toEqual({ ruleset: 'bloodward-school-v1', actions: schoolPath });
  const afterSchool = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(afterSchool).toEqual([{ ...beforeSchool[0], bloodwardChapterThirteenReceipt: schoolSettlement }, beforeSchool[1], beforeSchool[2]]);
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(schoolLaunch).toContainText('Cleared');
  await expect(trainingLaunch).toBeEnabled();
  await expect(trainingLaunch).not.toContainText('Cleared');
  await expect(hiddenArmsLaunch).toBeDisabled();
  await expect(hiddenArmsLaunch).toContainText('Complete Chapter 14 first');
  await expect(page.getByTestId('bloodward-chapter-sixteen-launch')).toHaveCount(0);
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(schoolLaunch).toContainText('Cleared');
  expect(await schoolReceipt()).toEqual(schoolSettlement);
  expect(await shelterReceipt()).toEqual(shelterSettlement);
  expect(await householdReceipt()).toEqual(settlement);
  await expect(trainingLaunch).toBeEnabled();

  const trainingAction = (action: string) => page.locator('[data-training-action="'+action+'"]').click();
  const trainingReceipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterFourteenReceipt);
  const trainingScreen = page.getByTestId('bloodward-chapter-fourteen');
  const beforeTraining = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(await trainingReceipt()).toBeNull();
  await page.setViewportSize({ width: 390, height: 844 });
  await trainingLaunch.click();
  await expect(trainingScreen).toBeVisible();
  await expect(trainingScreen.getByRole('heading', { name: 'Eight Limbs, No Mercy' })).toBeVisible();
  await trainingAction('inspect-chains');
  await trainingAction('leave');
  expect(await trainingReceipt()).toBeNull();
  await page.getByRole('button', { name: 'End visit' }).click();
  await expect(trainingLaunch).not.toContainText('Cleared');
  await expect(hiddenArmsLaunch).toBeDisabled();

  // Manuscript-derived, fixed player input sequence; not obtained from the scene table.
  const trainingPath = 'inspect-chains jax-first-crossing appeal-changed-rule jax-displacement kai-blocks kai-stop jax-supports-stop anchor-first anchor-second shield-jax catch-chain release-lever name-failure transfer-sessions explain-doctrine end-day repair-mechanism hear-venn preserve-loft-choice public-admission no-winner shared-load ask-before-web jax-refuses-web find-alternative jax-stop halt-immediately jax-continue cross-together hear-history terms-of-practice test-beam distribute-four-limbs jax-anchor-route free-boryn record-law donate-spring contextualize-evidence object-scope move-table stabilize-table rescue-six finish-lesson'.split(' ');
  // The two refusals are actual failure gates, not optional dialogue for a receipt.
  await trainingLaunch.click();
  for (const action of trainingPath.slice(0, trainingPath.indexOf('jax-refuses-web'))) await trainingAction(action);
  await trainingAction('force-web');
  await expect(trainingScreen.getByRole('heading', { name: 'Attempt failed' })).toBeVisible();
  expect(await trainingReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry training' }).click();
  for (const action of trainingPath.slice(0, trainingPath.indexOf('jax-continue'))) await trainingAction(action);
  await trainingAction('continue-without-jax');
  await expect(trainingScreen.getByRole('heading', { name: 'Attempt failed' })).toBeVisible();
  expect(await trainingReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry training' }).click();

  for (const action of trainingPath.slice(0, trainingPath.indexOf('anchor-first'))) await trainingAction(action);
  const limbs = page.getByTestId('training-limbs');
  await trainingAction('anchor-first');
  await expect(limbs.getByRole('listitem')).toHaveCount(4);
  await expect(limbs.getByRole('listitem').filter({ hasText: /: anchor$/ })).toHaveCount(1);
  await trainingAction('anchor-second');
  await expect(limbs.getByRole('listitem').filter({ hasText: /: anchor$/ })).toHaveCount(2);
  await trainingAction('shield-jax');
  await expect(limbs.getByRole('listitem').filter({ hasText: /: shield$/ })).toHaveCount(1);
  await trainingAction('catch-chain');
  await expect(limbs.getByRole('listitem')).toHaveCount(4);
  await expect(limbs.getByRole('listitem').filter({ hasText: /: anchor$/ })).toHaveCount(2);
  await expect(limbs.getByRole('listitem').filter({ hasText: /: shield$/ })).toHaveCount(1);
  await expect(limbs.getByRole('listitem').filter({ hasText: /: catch$/ })).toHaveCount(1);
  await expect(limbs).toContainText('Chapter-local control, not permanent mastery.');
  expect(await trainingReceipt()).toBeNull();
  for (const action of trainingPath.slice(trainingPath.indexOf('release-lever'), trainingPath.indexOf('jax-refuses-web'))) await trainingAction(action);
  const accountability = page.getByTestId('training-accountability');
  await expect(accountability).toContainText("Boryn ignored Kai's stop call.");
  await expect(accountability).toContainText('Instructor failure recorded.');
  await expect(accountability).toContainText('Student-controlled sessions granted: 3 / 3');
  await expect(accountability).toContainText('Hidden acceleration spring removed.');
  await expect(accountability).toContainText('Visible signals replace misleading bells.');
  await trainingAction('jax-refuses-web');
  const consent = page.getByTestId('training-consent');
  await expect(consent).toContainText('Jax refused web assistance.');
  await expect(consent).not.toContainText('Alternative route chosen.');
  expect(await trainingReceipt()).toBeNull();
  await trainingAction('find-alternative');
  await expect(consent).toContainText('Alternative route chosen.');
  for (const action of ['jax-stop', 'halt-immediately']) await trainingAction(action);
  await expect(consent).toContainText('Drill stopped immediately.');
  await expect(consent).not.toContainText('Jax chose to continue.');
  await expect(page.locator('[data-training-action="jax-continue"]')).toBeVisible();
  await expect(page.locator('[data-training-action="cross-together"]')).toHaveCount(0);
  expect(await trainingReceipt()).toBeNull();
  await trainingAction('jax-continue');
  await expect(consent).toContainText('Drill stopped immediately.');
  await expect(consent).toContainText('Jax chose to continue.');
  await page.setViewportSize({ width: 412, height: 915 });
  for (const action of trainingPath.slice(trainingPath.indexOf('cross-together'), trainingPath.indexOf('donate-spring'))) await trainingAction(action);
  await expect(consent).toContainText('All three crossed together.');
  const trainingRescue = page.getByTestId('training-rescue');
  await expect(trainingRescue).toContainText('Beam tested: 2 / 2');
  await expect(trainingRescue).toContainText('Kai distributes the load across four dorsal limbs.');
  await expect(trainingRescue).toContainText('Jax moves between the anchors rather than sprinting.');
  await expect(trainingRescue).toContainText('Boryn freed; both rescuers safe.');
  await expect(trainingRescue).toContainText('Simulated civilians rescued: 0 / 6');
  for (const action of trainingPath.slice(trainingPath.indexOf('donate-spring'), -1)) await trainingAction(action);
  const trainingEvidence = page.getByTestId('training-evidence');
  await expect(trainingEvidence).toContainText('Kai gave the spring to Nemi.');
  await expect(trainingEvidence).toContainText('Boryn recorded what happened and what changed.');
  await expect(trainingEvidence).toContainText('Permission applies to this object, not every story about Kai.');
  await expect(trainingRescue).toContainText('Classroom table moved to reveal a safe route.');
  await expect(trainingRescue).toContainText('Simulated civilians rescued: 6 / 6');
  expect(await trainingReceipt()).toBeNull();
  await trainingAction('finish-lesson');
  await expect(page.getByTestId('bloodward-chapter-fourteen-cleared')).toBeVisible();
  const trainingSettlement = await trainingReceipt();
  expect(trainingSettlement).toEqual({ ruleset: 'bloodward-training-v1', actions: trainingPath });
  const afterTraining = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(afterTraining).toEqual([{ ...beforeTraining[0], bloodwardChapterFourteenReceipt: trainingSettlement }, beforeTraining[1], beforeTraining[2]]);
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(trainingLaunch).toContainText('Cleared');
  await expect(hiddenArmsLaunch).toBeEnabled();
  await expect(hiddenArmsLaunch).not.toContainText('Cleared');
  await expect(page.getByTestId('bloodward-chapter-sixteen-launch')).toHaveCount(0);
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(trainingLaunch).toContainText('Cleared');
  expect(await trainingReceipt()).toEqual(trainingSettlement);
  expect(await schoolReceipt()).toEqual(schoolSettlement);
  expect(await shelterReceipt()).toEqual(shelterSettlement);
  expect(await householdReceipt()).toEqual(settlement);
  await expect(hiddenArmsLaunch).toBeEnabled();
  await expect(hiddenArmsLaunch).not.toContainText('Cleared');

  const hiddenArmsAction = (action: string) => page.locator('[data-hidden-arms-action="'+action+'"]').click();
  const hiddenArmsReceipt = () => page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0].bloodwardChapterFifteenReceipt);
  const hiddenArmsScreen = page.getByTestId('bloodward-chapter-fifteen');
  const beforeHiddenArms = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(await hiddenArmsReceipt()).toBeNull();
  await page.setViewportSize({ width: 390, height: 844 });
  await hiddenArmsLaunch.click();
  await expect(hiddenArmsScreen).toBeVisible();
  await expect(hiddenArmsScreen.getByRole('heading', { name: /Kai.s Hidden Arms/ })).toBeVisible();
  await hiddenArmsAction('reopen-school');
  await hiddenArmsAction('leave');
  expect(await hiddenArmsReceipt()).toBeNull();
  await page.getByRole('button', { name: 'End visit' }).click();
  await expect(hiddenArmsLaunch).not.toContainText('Cleared');
  await expect(page.getByTestId('bloodward-chapter-sixteen-launch')).toHaveCount(0);

  // Fixed manuscript-derived choices, not generated from scene definitions.
  const hiddenArmsPath = 'reopen-school private-fitting unfold-for-siva review-limb-ranges choose-concealed retain-open deescalate-hollen memory-danger involuntary-unfold offer-hand jax-reaches nemi-clears-class lower-beam ask-before-touch reject-blame lunch defer-exam jax-shields-lens voluntary-exam acknowledge-two-inheritances repair-release-seams egg-pressure egg-heat egg-wind light-distraction-consent fear-reflex recall-limb choose-again switch-beads recover-bead independent-beads retain-bead choose-open demonstrate-four-objects choose-disclosure register-evacuation read-door distribute-loads jax-controlled-pulses hollen-carries first-exit record-missed-carrier decline-company mark-wing-coat accept-decoration wear-ring second-hollen-load second-jax-route second-kai-load second-exit failed-card-shuffle choose-visible-market decline-crate finish-lesson'.split(' ');

  // Neither forced exposure nor a false all-saved claim can earn the receipt.
  await hiddenArmsLaunch.click();
  for (const action of hiddenArmsPath.slice(0, hiddenArmsPath.indexOf('unfold-for-siva'))) await hiddenArmsAction(action);
  await hiddenArmsAction('force-unfold');
  await expect(hiddenArmsScreen.getByRole('heading', { name: 'Attempt failed' })).toBeVisible();
  expect(await hiddenArmsReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry chapter' }).click();
  for (const action of hiddenArmsPath.slice(0, hiddenArmsPath.indexOf('record-missed-carrier'))) await hiddenArmsAction(action);
  await hiddenArmsAction('claim-all-saved');
  await expect(hiddenArmsScreen.getByRole('heading', { name: 'Attempt failed' })).toBeVisible();
  expect(await hiddenArmsReceipt()).toBeNull();
  await page.getByRole('button', { name: 'Retry chapter' }).click();

  for (const action of hiddenArmsPath.slice(0, hiddenArmsPath.indexOf('involuntary-unfold') + 1)) await hiddenArmsAction(action);
  const hiddenArmsPrivacy = page.getByTestId('hidden-arms-privacy');
  await expect(hiddenArmsPrivacy).toContainText('Kai consented to the private fitting.');
  await expect(hiddenArmsPrivacy).toContainText('Siva measured all four dorsal limbs individually.');
  await expect(hiddenArmsPrivacy).toContainText('Three garment options: concealed, quick-release, open.');
  await expect(hiddenArmsPrivacy).toContainText('Chosen jacket: concealed');
  const hiddenArmsLimbs = page.getByTestId('hidden-arms-stairwell');
  await expect(hiddenArmsLimbs).toContainText('Involuntary response: remembered danger.');
  await expect(hiddenArmsLimbs.getByRole('listitem')).toHaveCount(4);
  for (const role of ['rail-anchor', 'stone-anchor', 'beam-support', 'senn-support'])
    await expect(hiddenArmsLimbs.getByRole('listitem').filter({ hasText: role })).toHaveCount(1);
  const hiddenArmsRescue = hiddenArmsLimbs;
  await hiddenArmsAction('offer-hand');
  await hiddenArmsAction('jax-reaches');
  await expect(hiddenArmsRescue).toContainText('Jax pulled Senn toward the landing.');
  await expect(hiddenArmsRescue).not.toContainText('Nemi moved the class away from danger.');
  await hiddenArmsAction('nemi-clears-class');
  await expect(hiddenArmsRescue).toContainText('Nemi moved the class away from danger.');
  expect(await hiddenArmsReceipt()).toBeNull();

  for (const action of hiddenArmsPath.slice(hiddenArmsPath.indexOf('lower-beam'), hiddenArmsPath.indexOf('fear-reflex') + 1)) await hiddenArmsAction(action);
  const hiddenArmsCare = page.getByTestId('hidden-arms-care');
  await expect(hiddenArmsLimbs).toContainText('Senn apologized; ask before touching Kai.');
  await expect(hiddenArmsCare).toContainText('Kai chose examination at home.');
  await expect(hiddenArmsCare).toContainText('Jax covered the scanning lens.');
  await expect(hiddenArmsCare).toContainText('Kai unfolded the limbs voluntarily for examination.');
  const hiddenArmsTraining = page.getByTestId('hidden-arms-training');
  await expect(hiddenArmsTraining).toContainText('Egg drill: 4 / 4 attempts recorded; eggs surviving: 0.');
  await expect(hiddenArmsTraining).toContainText('Panic heat damaged an egg.');
  await expect(hiddenArmsTraining).toContainText('Wind and the fourth limb hitting the stand ended the egg drill.');
  await expect(hiddenArmsTraining).toContainText('Kai agreed to light distraction only.');
  await expect(hiddenArmsTraining).toContainText('Involuntary defensive reflex after padded contact.');
  await hiddenArmsAction('recall-limb');
  await expect(hiddenArmsTraining).toContainText('Kai consciously recalled the limb.');
  for (const action of ['choose-again', 'switch-beads', 'recover-bead', 'independent-beads']) await hiddenArmsAction(action);
  await expect(hiddenArmsTraining).toContainText('Independent limb practice: 4 / 4. Not perfect; enough.');
  await expect(hiddenArmsTraining).toContainText('A slipping bead was recovered.');
  expect(await hiddenArmsReceipt()).toBeNull();

  await page.setViewportSize({ width: 412, height: 915 });
  for (const action of hiddenArmsPath.slice(hiddenArmsPath.indexOf('retain-bead'), hiddenArmsPath.indexOf('record-missed-carrier') + 1)) await hiddenArmsAction(action);
  const hiddenArmsEvacuation = page.getByTestId('hidden-arms-evacuation');
  const hiddenArmsVisibility = page.getByTestId('hidden-arms-visibility');
  await expect(hiddenArmsVisibility).toContainText('Kai chose the open jacket.');
  await expect(hiddenArmsVisibility).toContainText('Everyday objects held: 4.');
  await expect(hiddenArmsVisibility).toContainText('Kai chose what to tell Hollen.');
  await expect(hiddenArmsEvacuation).toContainText('Jax independently released hinge pressure.');
  await expect(hiddenArmsEvacuation).toContainText('Hollen carried the dummy’s legs.');
  await expect(hiddenArmsEvacuation).toContainText('First attempt left the pet carrier behind; repeat required.');
  await expect(hiddenArmsEvacuation).not.toContainText('Second evacuation completed, 11 seconds faster in the manuscript.');
  await expect(page.getByTestId('bloodward-chapter-fifteen-cleared')).toHaveCount(0);
  expect(await hiddenArmsReceipt()).toBeNull();
  for (const action of ['decline-company', 'mark-wing-coat', 'accept-decoration', 'wear-ring']) await hiddenArmsAction(action);
  const hiddenArmsChoices = page.getByTestId('hidden-arms-tailor');
  await expect(hiddenArmsChoices).toContainText('Silver ring: decoration only, no gameplay buff.');
  for (const action of ['second-hollen-load', 'second-jax-route', 'second-kai-load', 'second-exit']) await hiddenArmsAction(action);
  await expect(hiddenArmsEvacuation).toContainText('Second attempt: Hollen carried the medicine and pet carrier.');
  await expect(hiddenArmsEvacuation).toContainText('Jax opened the route.');
  await expect(hiddenArmsEvacuation).toContainText('Kai carried the dummy and braced the ceiling.');
  await expect(hiddenArmsEvacuation).toContainText('Second evacuation completed, 11 seconds faster in the manuscript.');
  for (const action of ['failed-card-shuffle', 'choose-visible-market', 'decline-crate']) await hiddenArmsAction(action);
  await expect(hiddenArmsVisibility).toContainText('Kai declined to fetch the crate; the seller accepted.');
  await expect(hiddenArmsChoices).toContainText('Card shuffling failed; the students collected the cards.');
  expect(await hiddenArmsReceipt()).toBeNull();
  await hiddenArmsAction('finish-lesson');
  await expect(page.getByTestId('bloodward-chapter-fifteen-cleared')).toBeVisible();
  const hiddenArmsSettlement = await hiddenArmsReceipt();
  expect(hiddenArmsSettlement).toEqual({ ruleset: 'bloodward-hidden-arms-v1', actions: hiddenArmsPath });
  // No earlier receipt, unrelated reward, skill upgrade, inventory or other slot changes.
  const afterHiddenArms = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(afterHiddenArms).toEqual([{ ...beforeHiddenArms[0], bloodwardChapterFifteenReceipt: hiddenArmsSettlement }, beforeHiddenArms[1], beforeHiddenArms[2]]);
  await page.getByRole('button', { name: 'Finish chapter' }).click();
  await expect(hiddenArmsLaunch).toContainText('Cleared');
  await expect(page.getByTestId('bloodward-chapter-sixteen-launch')).toHaveCount(0);
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await expect(hiddenArmsLaunch).toContainText('Cleared');
  expect(await hiddenArmsReceipt()).toEqual(hiddenArmsSettlement);
  expect(await trainingReceipt()).toEqual(trainingSettlement);
  expect(await schoolReceipt()).toEqual(schoolSettlement);
  expect(await shelterReceipt()).toEqual(shelterSettlement);
  expect(await householdReceipt()).toEqual(settlement);

  await page.getByRole('button', { name: 'Back to main menu' }).click();
  await page.getByRole('button', { name: /^SLOT 01\b/i }).click();
  await page.getByRole('button', { name: /^Slot 02\b/i }).click();
  await expect(householdLaunch).toBeDisabled();
  await expect(shelterLaunch).toBeDisabled();
  await expect(schoolLaunch).toBeDisabled();
  await expect(trainingLaunch).toBeDisabled();
  await expect(hiddenArmsLaunch).toBeDisabled();
  expect(await hiddenArmsReceipt()).toEqual(hiddenArmsSettlement);
  expect(await trainingReceipt()).toEqual(trainingSettlement);
  expect(await householdReceipt()).toEqual(settlement);
  expect(await shelterReceipt()).toEqual(shelterSettlement);
  expect(await schoolReceipt()).toEqual(schoolSettlement);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[1].bloodwardChapterThirteenReceipt)).toBeNull();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[1].bloodwardChapterFourteenReceipt)).toBeNull();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[1].bloodwardChapterFifteenReceipt)).toBeNull();
});

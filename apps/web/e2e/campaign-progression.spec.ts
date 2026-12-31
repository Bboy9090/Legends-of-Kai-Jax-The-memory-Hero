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
  const play = page.getByTestId('ashblock-play');
  await expect(play).toBeVisible();
  await expect(play).toContainText('Play');
  await expect(page.getByTestId('bloodward-chapter-one-launch')).toBeHidden();
  const baseline = await page.evaluate(() => {
    const state = (window as any).runnerStore.getState();
    return { score: state.totalScore, profile: state.activeProfileIndex, other: state.profiles[1] };
  });
  await play.click();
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
    // Fail the actual primary save only at final dialogue completion. The
    // in-memory first-clear settlement must not be mistaken for durable data.
    if (expected === ASHBLOCK_ORIGINAL_LINES[ASHBLOCK_ORIGINAL_LINES.length - 1]) {
      await page.evaluate(() => {
        const original = Storage.prototype.setItem;
        (window as any).__restoreAshblockPrimarySave = () => { Storage.prototype.setItem = original; };
        Storage.prototype.setItem = function (key, value) {
          if (key === 'kai-jax-save') throw new DOMException('fixture primary quota failure', 'QuotaExceededError');
          return original.call(this, key, value);
        };
      });
    }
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
  await expect(page.getByTestId('ashblock-mission-save-warning')).toBeVisible();
  const proceed = page.getByRole('button', { name: 'Continue', exact: true });
  const returnToHub = page.getByRole('button', { name: 'Return to story hub', exact: true });
  await expect(proceed).toBeDisabled();
  await expect(returnToHub).toBeDisabled();
  const failed = await page.evaluate(() => {
    const state = (window as any).runnerStore.getState();
    const saved = JSON.parse(localStorage.getItem('kai-jax-save')!).state;
    return { score: state.totalScore, persistedIds: saved.profiles[state.activeProfileIndex].completedStoryMissionIds };
  });
  expect(failed.score).toBe(baseline.score + 155);
  expect(failed.persistedIds).not.toContain('ashblock_story_m1');
  await page.evaluate(() => {
    (window as any).__restoreAshblockPrimarySave();
    delete (window as any).__restoreAshblockPrimarySave;
  });
  await page.getByRole('button', { name: 'Retry save', exact: true }).click();
  await expect(page.getByTestId('ashblock-mission-save-warning')).toHaveCount(0);
  await expect(page.getByTestId('ashblock-mission-reward-status')).toContainText('155');
  await expect(proceed).toBeEnabled();
  await expect(returnToHub).toBeEnabled();
  await proceed.click();
  await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().completedStoryMissionIds)).toContain('ashblock_story_m1');
  await expect(page.getByTestId('campaign-mission-list')).toBeVisible();

  // The actual Continue result must reach disk before relaunch. Never insert
  // a completion ID in this path. A fresh browser document must hydrate it.
  const persisted = await page.evaluate(() => {
    const raw = localStorage.getItem('kai-jax-save');
    return raw ? JSON.parse(raw).state : null;
  });
  expect(persisted).not.toBeNull();
  expect(persisted.activeProfileIndex).toBe(baseline.profile);
  expect(persisted.profiles[persisted.activeProfileIndex].completedStoryMissionIds.filter((id: string) => id === 'ashblock_story_m1')).toHaveLength(1);
  expect(persisted.profiles[persisted.activeProfileIndex].totalScore).toBe(baseline.score + 155);
  expect(persisted.profiles[1]).toEqual(baseline.other);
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



// Bloodward is a linear story (owner direction 2026-12-24): each beat shows what
// happens next and one Continue button. No option lists, no failure branches.
const BLOODWARD = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen'] as const;
const LEGACY_CHOICE_SELECTOR = [
  'data-choice-id', 'data-hearing-choice', 'data-rescue-action', 'data-high-road-action', 'data-warning-action', 'data-camp-action',
  'data-oath-action', 'data-drill-action', 'data-loft-action', 'data-household-action', 'data-shelter-action', 'data-school-action',
  'data-training-action', 'data-hidden-arms-action',
].map(attr => `[${attr}]`).join(', ');
async function openBloodwardArchive(page: import('@playwright/test').Page) {
  const archive = page.getByTestId('bloodward-narrative-archive');
  await expect(archive).toBeVisible();
  if (await archive.getAttribute('open') === null) {
    await expect(page.getByTestId('bloodward-chapter-one-launch')).toBeHidden();
    await page.getByTestId('bloodward-archive-toggle').click();
  }
  await expect(archive).toHaveAttribute('open', '');
  await expect(page.getByTestId('bloodward-chapter-one-launch')).toBeVisible();
}

const bloodwardReceipt = (page: import('@playwright/test').Page, chapter: string, profile = 0) =>
  page.evaluate(([c, i]) => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[i as number][`bloodwardChapter${c}Receipt`], [chapter, profile] as const);

/** Plays an open chapter to the end using only Continue, checking no option list appears. */
async function playBloodwardChapter(page: import('@playwright/test').Page) {
  const proceed = page.locator('[data-story-continue]');
  const finish = page.getByRole('button', { name: 'Story hub', exact: true });
  for (let beat = 0; beat < 120; beat++) {
    await expect(proceed.or(finish)).toBeVisible();
    await expect(page.locator(LEGACY_CHOICE_SELECTOR)).toHaveCount(0);
    if (await finish.isVisible()) return beat;
    await expect(page.locator('[data-story-beat]')).not.toBeEmpty();
    await proceed.click();
  }
  throw new Error('Chapter did not finish within 120 beats');
}

test('Bloodward Chapter 1 is linear, persists per profile and never clears legacy campaign', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await openBloodwardArchive(page);
  const launch = page.getByTestId('bloodward-chapter-one-launch');
  await expect(page.getByTestId('bloodward-chapter-two-launch')).toBeDisabled();
  await launch.click();
  await expect(page.locator('[data-story-continue]')).toHaveCount(1);
  await expect(page.locator(LEGACY_CHOICE_SELECTOR)).toHaveCount(0);
  expect(await bloodwardReceipt(page, 'One')).toBeNull();
  const beats = await playBloodwardChapter(page);
  expect(beats).toBe(5);
  await expect(page.getByTestId('bloodward-chapter-cleared')).toBeVisible();
  const profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles);
  expect(profiles[0].bloodwardChapterOneReceipt).toEqual(['clear-filter', 'reset-and-seal', 'return-bracelet', 'climb-and-vent', 'follow-brask']);
  expect(profiles[0].completedStoryMissionIds).toEqual([]);
  expect(profiles[1].bloodwardChapterOneReceipt).toBeNull();
  await page.getByRole('button', { name: 'Story hub', exact: true }).click();
  await openBloodwardArchive(page);
  await expect(launch).toContainText('Cleared');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await openBloodwardArchive(page);
  await expect(launch).toContainText('Cleared');
  await expect(page.getByTestId('bloodward-chapter-two-launch')).toBeEnabled();
});

test('Bloodward Chapters 1–15 clear through Continue only, save receipts and survive reloads', async ({ page }) => {
  test.setTimeout(480_000);
  await page.goto('/');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await openBloodwardArchive(page);
  const launchOf = (chapter: string) => page.getByTestId(`bloodward-chapter-${chapter.toLowerCase()}-launch`);
  await expect(launchOf('Fifteen')).toBeDisabled();
  await expect(launchOf('Fifteen')).toContainText('Complete Chapter 14 first');
  for (const [index, chapter] of BLOODWARD.entries()) {
    if (chapter === 'Eleven') await page.setViewportSize({ width: 390, height: 844 });
    if (chapter === 'Thirteen') await page.setViewportSize({ width: 412, height: 915 });
    const launch = launchOf(chapter);
    await expect(launch).toBeEnabled();
    if (index + 1 < BLOODWARD.length) await expect(launchOf(BLOODWARD[index + 1])).toBeDisabled();
    await launch.click();
    await playBloodwardChapter(page);
    const receipt = await bloodwardReceipt(page, chapter);
    expect(receipt, `Chapter ${chapter} receipt`).toBeTruthy();
    expect(await bloodwardReceipt(page, chapter, 1), `Chapter ${chapter} profile 2`).toBeNull();
    if (chapter === 'Two') expect(receipt.actions).toHaveLength(15);
    await expect(page.locator(`[data-chapter-summary="${index + 1}"]`)).toBeVisible();
    if (index + 1 < BLOODWARD.length) await expect(page.locator(`[data-chapter-continue="${index + 2}"]`)).toBeVisible();
    await page.getByRole('button', { name: 'Story hub', exact: true }).click();
    await openBloodwardArchive(page);
    await expect(launch).toContainText('Cleared');
    if (chapter === 'Five' || chapter === 'Ten' || chapter === 'Fifteen') {
      await reloadThroughTitle(page);
      await page.getByRole('button', { name: /^STORY\b/i }).click();
      await openBloodwardArchive(page);
      for (const done of BLOODWARD.slice(0, index + 1)) await expect(launchOf(done)).toContainText('Cleared');
    }
  }
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('kai-jax-save')!).state.profiles[0]);
  expect(profile.completedStoryMissionIds).toEqual([]);
});

test('Bloodward chapter summary Continue starts the next chapter directly', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await reloadThroughTitle(page);
  await page.getByRole('button', { name: /^STORY\b/i }).click();
  await openBloodwardArchive(page);
  await page.getByTestId('bloodward-chapter-one-launch').click();
  await playBloodwardChapter(page);
  await expect(page.getByTestId('chapter-summary-beats')).toHaveText('5');
  await page.locator('[data-chapter-continue="2"]').click();
  await expect(page.getByTestId('bloodward-chapter-two')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().gameState)).toBe('bloodward-chapter-two');
});

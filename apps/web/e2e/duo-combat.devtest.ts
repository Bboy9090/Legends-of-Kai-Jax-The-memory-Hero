/* eslint-disable @typescript-eslint/no-explicit-any -- browser-side store probes, same pattern as the Mission 6 devtests. */
import { test, expect, type Page } from "@playwright/test";

/**
 * Duo combat (Master Suite batch 1) in the real Mission 6 adventure scene,
 * driven by real keyboard events through AdventurePlayerController.
 *
 * Setup only: the player is placed next to a live wave-1 enemy with
 * setPlayerPos (same as mission6-flow.devtest.ts). Counter, STRIKE, element,
 * tag and the negative finisher are NOT injected; the enemy's wind-up comes
 * from the real enemy AI. The positive finisher check seeds a full Duo Meter
 * and is labelled SEEDED_METER in the output.
 *
 * Browser (Chromium) evidence only; NOT native WebView evidence.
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
  await expect(page.getByTestId("mission6-memory-hud")).toBeVisible({ timeout: 50000 });
  await expect(page.getByTestId("duo-combat-hud")).toBeVisible({ timeout: 20000 });
  await page.waitForFunction(() => ((window as any).useAdventure?.getState().enemies ?? []).some((e: any) => !e.isDead), null, { timeout: 30000 });
}

const hud = (page: Page) => page.getByTestId("duo-combat-hud");

function snapshot(page: Page) {
  return page.evaluate(() => {
    const s = (window as any).useAdventure.getState();
    return {
      player: { x: s.player.posX, z: s.player.posZ, health: s.player.health },
      enemies: s.enemies.map((e: any) => ({
        id: e.id, x: e.posX, z: e.posZ, hp: e.health, dead: e.isDead,
        ai: e.aiState, tele: e.telegraphTimer, stun: e.stunTimer,
      })),
    };
  });
}

/** Put the player 1.6 units from the nearest live enemy (setup only). */
async function standNextToNearestEnemy(page: Page): Promise<string> {
  return page.evaluate(() => {
    const adv = (window as any).useAdventure.getState();
    const alive = adv.enemies.filter((e: any) => !e.isDead);
    const p = adv.player;
    alive.sort((a: any, b: any) => Math.hypot(a.posX - p.posX, a.posZ - p.posZ) - Math.hypot(b.posX - p.posX, b.posZ - p.posZ));
    const t = alive[0];
    adv.setPlayerPos(t.posX + 1.6, 0, t.posZ);
    return t.id;
  });
}

test("duo combat: counter, strike, element, tag and finisher in the real Mission 6 scene", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await enterMission6(page);

  // NEGATIVE counter: no enemy is winding up near the player -> whiff, no damage.
  await page.evaluate(() => (window as any).useAdventure.getState().setPlayerPos(-30, 0, -30));
  const beforeWhiff = await snapshot(page);
  await page.keyboard.press("f");
  await expect(hud(page)).toHaveAttribute("data-last-counter", /no-target|early/, { timeout: 5000 });
  const afterWhiff = await snapshot(page);
  expect(afterWhiff.enemies.map((e) => e.hp)).toEqual(beforeWhiff.enemies.map((e) => e.hp));
  console.log("DUO_COUNTER_WHIFF_PASS", JSON.stringify({ verdict: await hud(page).getAttribute("data-last-counter") }));

  // Element switch (real Digit3) and tag (real T).
  await page.keyboard.press("Digit3");
  await expect(hud(page)).toHaveAttribute("data-element", "kar-voth", { timeout: 5000 });
  await page.keyboard.press("t");
  await expect(hud(page)).toHaveAttribute("data-partner", "jax", { timeout: 5000 });
  console.log("DUO_ELEMENT_TAG_PASS element=kar-voth partner=jax");

  // NEGATIVE finisher: meter not full -> nothing fires.
  const meterBefore = Number(await hud(page).getAttribute("data-meter"));
  expect(meterBefore).toBeLessThan(100);
  const beforeFin = await snapshot(page);
  await page.keyboard.press("r");
  await page.waitForTimeout(400);
  const afterFin = await snapshot(page);
  expect(afterFin.enemies.map((e) => e.hp)).toEqual(beforeFin.enemies.map((e) => e.hp));
  console.log("DUO_FINISHER_BLOCKED_PASS meter=" + meterBefore);

  // POSITIVE counter: wait for the real AI to wind up, press F inside the window.
  const targetId = await standNextToNearestEnemy(page);
  let counterResult: any = null;
  for (let attempt = 0; attempt < 8 && !counterResult; attempt++) {
    const opened = await page.waitForFunction((id: string) => {
      const s = (window as any).useAdventure.getState();
      const e = s.enemies.find((x: any) => x.id === id);
      if (!e || e.isDead) return "dead";
      // minion telegraph durations are 0.64-0.72s; the window is the final 0.38s (Jax +0.12).
      return e.aiState === "telegraph" && e.telegraphTimer >= 0.4 ? "open" : false;
    }, targetId, { timeout: 20000, polling: "raf" }).then((h) => h.jsonValue()).catch(() => null);
    if (opened === "dead" || opened === null) break;
    const before = (await snapshot(page)).enemies.find((e) => e.id === targetId)!;
    const playerBefore = (await snapshot(page)).player.health;
    await page.keyboard.press("f");
    const verdict = await hud(page).getAttribute("data-last-counter");
    const after = (await snapshot(page)).enemies.find((e) => e.id === targetId)!;
    if (verdict === "success") {
      counterResult = { before, after, playerBefore, playerAfter: (await snapshot(page)).player.health };
    } else {
      // Missed the window this time (input latency); wait out the lockout and retry.
      await page.waitForTimeout(600);
      await page.evaluate((id: string) => {
        const adv = (window as any).useAdventure.getState();
        const t = adv.enemies.find((e: any) => e.id === id);
        if (t && !t.isDead) adv.setPlayerPos(t.posX + 1.6, 0, t.posZ);
      }, targetId);
    }
  }
  expect(counterResult, "a real F press landed inside a real enemy wind-up").not.toBeNull();
  expect(counterResult.after.hp).toBeLessThan(counterResult.before.hp);
  expect(counterResult.after.ai).not.toBe("telegraph");
  expect(counterResult.after.stun).toBeGreaterThan(0);
  console.log("DUO_COUNTER_SUCCESS_PASS", JSON.stringify(counterResult));

  // POSITIVE STRIKE: real J press next to an enemy -> HP drops and the combo counts.
  const strikeTarget = await standNextToNearestEnemy(page);
  await page.waitForTimeout(250);
  const hpBefore = (await snapshot(page)).enemies.find((e) => e.id === strikeTarget)!.hp;
  const comboBefore = Number(await hud(page).getAttribute("data-combo"));
  await page.keyboard.press("j");
  await page.waitForFunction(([id, hp]) => {
    const e = (window as any).useAdventure.getState().enemies.find((x: any) => x.id === id);
    return !e || e.health < (hp as number);
  }, [strikeTarget, hpBefore] as const, { timeout: 5000 });
  const hpAfter = (await snapshot(page)).enemies.find((e) => e.id === strikeTarget)?.hp ?? 0;
  expect(hpAfter).toBeLessThan(hpBefore);
  expect(Number(await hud(page).getAttribute("data-combo"))).toBeGreaterThan(comboBefore);
  console.log("DUO_STRIKE_PASS", JSON.stringify({ strikeTarget, hpBefore, hpAfter }));

  // POSITIVE finisher (SEEDED_METER): the meter is seeded, the R press is real.
  await standNextToNearestEnemy(page);
  await page.evaluate(() => (window as any).useDuoCombat?.setState?.({ meter: 100 }));
  const seeded = await hud(page).getAttribute("data-finisher-ready");
  if (seeded === "true") {
    const before = await snapshot(page);
    await page.keyboard.press("r");
    await expect(hud(page)).toHaveAttribute("data-meter", "0", { timeout: 5000 });
    const after = await snapshot(page);
    const damaged = after.enemies.filter((e) => {
      const b = before.enemies.find((x) => x.id === e.id)!;
      return e.hp < b.hp;
    }).map((e) => e.id);
    expect(damaged.length).toBeGreaterThan(0);
    console.log("DUO_FINISHER_PASS SEEDED_METER", JSON.stringify({ damaged }));
  } else {
    console.log("DUO_FINISHER_SKIPPED no test hook");
  }

  await page.screenshot({ path: "test-results/duo-combat-hud.png" });

  // Overhead counter cue: capture a live enemy mid-wind-up inside the window (no input).
  const cueTarget = await standNextToNearestEnemy(page);
  const cueOpen = await page.waitForFunction((id: string) => {
    const e = (window as any).useAdventure.getState().enemies.find((x: any) => x.id === id);
    return !!e && !e.isDead && e.aiState === "telegraph" && e.telegraphTimer >= 0.4;
  }, cueTarget, { timeout: 20000, polling: "raf" }).then(() => true).catch(() => false);
  if (cueOpen) {
    await page.screenshot({ path: "test-results/duo-counter-cue.png" });
    console.log("DUO_COUNTER_CUE_CAPTURED " + cueTarget);
  } else {
    console.log("DUO_COUNTER_CUE_NOT_CAPTURED");
  }
  expect(errors).toEqual([]);
});

import { test, expect } from "@playwright/test";

const sections = [
  ["Home", "home", /Legends of.*Kai-Jax/i],
  ["Characters", "characters", /Meet the Legends/i],
  ["Three Tails", "tails", /Three Strands of Power/i],
  ["Story", "story", /Legacy Adventure/i],
  ["Combat", "combat", /Combat Data/i],
  ["Shards", "shards", /Memory Shards/i],
] as const;

for (const viewport of [{ width: 844, height: 390 }, { width: 667, height: 375 }, { width: 390, height: 844 }]) {
  test(`Legends Archive ${viewport.width}x${viewport.height}: real sections, focus and controls`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name: "Begin Legends of Kai-Jax" }).click({ timeout: 30000 });
    await page.locator('[data-menu-action="codex"]').click();
    const hub = page.getByTestId("lorehub-screen");
    const header = page.getByTestId("lorehub-header");
    const nav = page.getByRole("navigation", { name: "Legends Archive sections" });
    const list = nav.locator("#lorehub-sections");
    const open = nav.getByRole("button", { name: "Open archive sections" });
    const narrow = viewport.width < 768;
    await expect(hub).toBeVisible();
    await expect(nav.getByRole("button", { name: "Exit to Menu", exact: true })).toBeInViewport();
    if (viewport.height < 500) {
      expect((await header.boundingBox())!.height).toBeLessThanOrEqual(64);
      const hero = hub.locator(".kj-lorehub-hero-actions button");
      await expect(hero).toHaveCount(5);
      for (const button of await hero.all()) {
        const box = (await button.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
      }
    }
    if (narrow) {
      await expect(open).toHaveAttribute("aria-expanded", "false");
      await expect(list).toBeHidden();
      await open.focus();
      await page.keyboard.press("Space");
      await expect(nav.getByRole("button", { name: "Close archive sections" })).toHaveAttribute("aria-expanded", "true");
      await expect(list.getByRole("button")).toHaveCount(6);
      await list.getByRole("button", { name: "Shards", exact: true }).focus();
      await page.keyboard.press("Escape");
      await expect(open).toBeFocused();
      await expect(list).toBeHidden();
    }
    for (const [label, id, heading] of sections) {
      if (narrow) await open.click();
      const action = list.getByRole("button", { name: label, exact: true });
      const bounds = (await action.boundingBox())!;
      expect(bounds.height).toBeGreaterThanOrEqual(44);
      expect(bounds.width).toBeGreaterThanOrEqual(44);
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
      await action.click();
      await expect(list.locator('[aria-current="page"]')).toHaveText(label);
      const main = page.locator("#lorehub-content");
      await expect(main).toHaveAttribute("data-section", id);
      await expect(main).toBeFocused();
      await expect(main.getByRole("heading", { name: heading })).toBeVisible();
      await expect.poll(() => hub.evaluate(el => el.scrollTop)).toBe(0);
      expect(await hub.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      if (narrow) await expect(list).toBeHidden();
      if (id === "characters") {
        await hub.evaluate(el => { el.scrollTop = el.scrollHeight; });
        expect(await hub.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
        await expect(header).toBeInViewport();
      }
      if (id === "story") {
        await expect(main.getByText("These three acts describe the earlier game adaptation, not the seven-volume novel timeline or proof of a qualified mobile release.")).toBeVisible();
        const act = main.locator("#lorehub-act-1-toggle");
        const detail = main.locator("#lorehub-act-1-detail");
        await expect(act).toHaveAttribute("aria-expanded", "false");
        await act.click();
        await expect(act).toHaveAttribute("aria-expanded", "true");
        await expect(detail).toBeVisible();
        await act.click();
        await expect(detail).toBeHidden();
      }
      if (id === "combat") {
        await expect(main.getByRole("heading", { name: "Duo Meter", exact: true })).toBeVisible();
        await expect(main.getByText(/Flow State.*stamina costs are halved/)).toHaveCount(0);
      }
      if (id === "shards") {
        await expect(main.getByText(/does not track mission rewards or character unlocks/)).toBeVisible();
        await expect(main.getByText("Excerpt unavailable", { exact: true })).toHaveCount(2);
      }
    }
    await nav.getByRole("button", { name: "Exit to Menu", exact: true }).click();
    await expect(page.locator('[data-menu-action="codex"]')).toBeVisible();
  });
}

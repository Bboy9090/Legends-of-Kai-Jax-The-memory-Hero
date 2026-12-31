import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("Archive identifies unavailable canon artwork without replacing it, then recovers on revisit", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const missingArt = "**/images/canon/kai-front.webp";
  let aborted = 0;
  await page.route(missingArt, async route => {
    aborted += 1;
    await route.abort("failed");
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Begin Legends of Kai-Jax" }).click({ timeout: 30_000 });
  await page.locator('[data-menu-action="codex"]').click();
  const hub = page.getByTestId("lorehub-screen");
  const sections = hub.locator("#lorehub-sections");
  await sections.getByRole("button", { name: "Characters", exact: true }).click();
  await expect(hub.getByRole("img", { name: "KAI — artwork unavailable", exact: true })).toBeVisible();
  expect(aborted).toBeGreaterThan(0);
  await expect(hub.getByText("Artwork unavailable", { exact: true }).first()).toBeInViewport();
  await expect.poll(() => hub.locator('img[alt="JAX"]').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(hub.locator('img[src="/icon.svg"]')).toHaveCount(0);
  await page.unroute(missingArt);
  await sections.getByRole("button", { name: "Home", exact: true }).click();
  await sections.getByRole("button", { name: "Characters", exact: true }).click();
  await expect.poll(() => hub.locator('img[alt="KAI"]').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(hub.getByRole("img", { name: "KAI — artwork unavailable", exact: true })).toHaveCount(0);
});

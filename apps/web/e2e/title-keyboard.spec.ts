import { test, expect } from "@playwright/test";

/** Actual browser routes, not direct store transitions. */
for (const key of ["Enter", "Space"]) {
  for (const { accessibleName, expectedRoute } of [
    { accessibleName: "Settings — open settings", expectedRoute: "settings" },
    { accessibleName: "Profile — switch profile", expectedRoute: "save-slots" },
    { accessibleName: "Begin Legends of Kai-Jax", expectedRoute: "menu" },
  ]) {
    test(`title ${key} activates only focused ${expectedRoute}`, async ({ page }) => {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.goto("/");
      await expect(page.getByTestId("title-screen")).toBeVisible({ timeout: 30000 });
      await page.waitForFunction(() => !!(window as any).runnerStore?.persist?.hasHydrated?.());
      const control = page.getByRole("button", { name: accessibleName, exact: true });
      await control.focus();
      await expect(control).toBeFocused();
      await page.keyboard.press(key);
      await expect.poll(() => page.evaluate(() => (window as any).runnerStore.getState().gameState)).toBe(expectedRoute);
    });
  }
}

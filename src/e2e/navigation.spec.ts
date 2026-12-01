import { test, expect } from "./helpers/appFixture";
import { clickButton } from "./helpers/navigationHelpers";

test.describe("Navigation Component - No File Loaded", () => {
  test("should display the sleek logo", async ({ page }) => {
    const logo = page.locator("#navigation li.logo");
    await expect(logo).toHaveText("sleek");
  });

  test("should show Open File, Settings and Hide Navigation buttons", async ({
    page,
  }) => {
    await expect(
      page.locator("[data-testid='navigation-button-open-file']"),
    ).toBeVisible();
    await expect(
      page.locator("[data-testid='navigation-button-show-settings']"),
    ).toBeVisible();
    await expect(
      page.locator("[data-testid='navigation-button-hide-navigation']"),
    ).toBeVisible();
  });

  test("should NOT show Add Todo, Toggle Drawer or Archive buttons when no file loaded", async ({
    page,
  }) => {
    await expect(
      page.locator("[data-testid='navigation-button-add-todo']"),
    ).not.toBeVisible();
    await expect(
      page.locator("[data-testid='navigation-button-toggle-drawer']"),
    ).not.toBeVisible();
    await expect(
      page.locator("[data-testid='navigation-button-archive-todos']"),
    ).not.toBeVisible();
  });
});

test.describe("Navigation Toggle - Hide/Show", () => {
  test("should toggle navigation hidden and visible", async ({ page }) => {
    const hideButton = page.locator(
      "[data-testid='navigation-button-hide-navigation']",
    );
    const showButton = page.locator(
      "[data-testid='navigation-button-show-navigation']",
    );
    const hiddenFlexContainer = page.locator(".flexContainer.hideNavigation");

    await hideButton.click();
    await expect(hiddenFlexContainer).toHaveCount(1);
    await expect(showButton).toBeVisible();

    await showButton.click();
    await expect(hiddenFlexContainer).toHaveCount(0);
    await expect(hideButton).toBeVisible();
  });

  test("should open Settings dialog when Settings button clicked", async ({
    page,
  }) => {
    await clickButton(page, "navigation-button-show-settings");

    // Settings opens as a dialog with role='dialog'
    await expect(page.locator("[role='dialog']").first()).toBeVisible();
  });
});

import { test, expect } from "./helpers/appFixture";
import { initTestDir, cleanupTestDir } from "./helpers/fileHelper";

/**
 * E2E tests for the splash screen state when no files are loaded
 */
test.describe("Splash Screen - No Files State", () => {
  test.beforeEach(() => {
    initTestDir();
  });

  test.afterEach(() => {
    cleanupTestDir();
  });

  test("should display buttons with correct text", async ({ page }) => {
    const openFileBtn = page.locator(
      "[data-testid='splashscreen-button-open-file']",
    );
    await expect(openFileBtn).toHaveText("Open file"); // lowercase in translations
    await expect(openFileBtn).toBeEnabled();

    const createFileBtn = page.locator(
      "[data-testid='splashscreen-button-create-file']",
    );
    await expect(createFileBtn).toHaveText("Create file"); // lowercase in translations
    await expect(createFileBtn).toBeEnabled();
  });

  test("should display and verify help link", async ({ page }) => {
    const helpLink = page.locator("#splashScreen p a");
    await expect(helpLink).toBeVisible();
    await expect(helpLink.locator("svg")).toBeVisible();
    await expect(helpLink).toBeEnabled();
  });

  test("should display splash screen content", async ({ page }) => {
    await expect(page.locator("#splashScreen")).toBeVisible();
    await expect(page.locator("#splashScreen svg").first()).toBeVisible();
    await expect(page.locator("#splashScreen p").first()).toContainText(
      "todo.txt",
    );
  });

  test("should not respond to Ctrl+F, Ctrl+Enter or Escape keys", async ({
    page,
  }) => {
    await page.keyboard.press("Control+F");
    await expect(
      page.locator("[data-testid='header-search-icon']"),
    ).not.toBeVisible();

    await page.keyboard.press("Control+Enter");
    await expect(page.locator("#DialogComponent")).not.toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.locator("#splashScreen")).toBeVisible();
  });

  test("should not display drawer, grid, header or file tabs", async ({
    page,
  }) => {
    await expect(page.locator("#drawer")).not.toBeVisible();
    await expect(
      page.locator("[data-testid='drawer-tab-attributes']"),
    ).not.toBeVisible();
    await expect(page.locator(".MuiList-root")).not.toBeVisible();
    await expect(page.locator("[id='grid']")).not.toBeVisible();
    await expect(
      page.locator("[data-testid='header-search-icon']"),
    ).not.toBeVisible();
    await expect(
      page.locator("[data-testid^='header-filetabs-tab-']"),
    ).not.toBeVisible();
  });
});

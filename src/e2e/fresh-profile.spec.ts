import { appFixtureFreshProfile, expect } from "./helpers/appFixture";

const test = appFixtureFreshProfile;

/**
 * Regression test for a crash on a fresh installation (no config files yet).
 *
 * Before the fix the settings store had no defaults, so `files` was undefined
 * and the main process crashed while reading the active file.
 *
 * Documented Playwright APIs used:
 * - page.pageErrors(): https://playwright.dev/docs/api/class-page#page-page-errors
 * - page.consoleMessages(): https://playwright.dev/docs/api/class-page#page-console-messages
 * - electronApplication.process(): https://playwright.dev/docs/api/class-electronapplication#electron-application-process
 */
test.describe("Fresh profile", () => {
  test("should start without errors on a fresh profile", async ({ app }) => {
    let mainProcessStderr = "";
    app.process().stderr?.on("data", (chunk: Buffer) => {
      mainProcessStderr += chunk.toString();
    });

    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");

    await expect(page.locator("body")).toBeVisible();
    await expect(page.locator("#welcomeScreen")).toBeVisible();
    await expect(
      page.locator("[data-testid='welcome-button-decline']"),
    ).toBeVisible();
    await expect(page.locator("[data-testid='snackbar-error']")).toHaveCount(0);

    const pageErrors = await page.pageErrors();
    expect(pageErrors.map((error) => error.message)).toEqual([]);

    const consoleMessages = await page.consoleMessages();
    const consoleErrors = consoleMessages
      .filter((message) => message.type() === "error")
      .map((message) => message.text());
    expect(consoleErrors).toEqual([]);

    // Listening starts after launch, so output written before this line is not seen.
    // The page checks above cover the renderer side of the crash.
    expect(mainProcessStderr).not.toContain("TypeError");
  });

  test("should show the splash screen with no files after accepting analytics", async ({
    app,
  }) => {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");

    await page.locator("[data-testid='welcome-button-accept']").click();
    await expect(page.locator("#welcomeScreen")).not.toBeVisible();

    await expect(page.locator("#splashScreen")).toBeVisible();
    await expect(
      page.locator("[data-testid='splashscreen-button-open-file']"),
    ).toBeVisible();
    await expect(page.locator("[data-testid='snackbar-error']")).toHaveCount(0);

    const pageErrors = await page.pageErrors();
    expect(pageErrors.map((error) => error.message)).toEqual([]);
  });
});

import { test, expect } from "./helpers/appFixture";
import {
  createTodoFile,
  initTestDir,
  cleanupTestDir,
} from "./helpers/fileHelper";
import { clickButton, loadTodoFile } from "./helpers/navigationHelpers";

test.describe("Category Visibility Toggle Feature", () => {
  test.beforeEach(() => {
    initTestDir();
  });

  test.afterEach(() => {
    cleanupTestDir();
  });

  test("should exclude todos from grid when category is hidden and restore them", async ({
    page,
  }) => {
    const todoFile = createTodoFile(
      "test.txt",
      "Buy milk @home\nCall boss @office\nRead book",
    );
    await loadTodoFile(page, todoFile);

    const todoRows = page.locator("[data-testid='datagrid-row']");
    await expect(todoRows).toHaveCount(3);

    await clickButton(page, "navigation-button-toggle-drawer");
    const contextToggle = page.locator(
      "[data-testid='drawer-attributes-visibility-toggle-contexts']",
    );
    await contextToggle.click();

    await expect(todoRows).toHaveCount(1);

    await contextToggle.click();
    await expect(todoRows).toHaveCount(3);
  });

  test("should display visibility toggle icons on category headers", async ({
    page,
  }) => {
    const todoFile = createTodoFile(
      "test.txt",
      "Task 1 @home +work due:2026-09-01\nTask 2 @office +personal due:2026-08-15",
    );
    await loadTodoFile(page, todoFile);

    await clickButton(page, "navigation-button-toggle-drawer");

    await expect(
      page
        .locator("[data-testid^='drawer-attributes-visibility-toggle-']")
        .first(),
    ).toBeVisible();
  });

  test("should disable category chips when eye icon is clicked and restore them when clicked again", async ({
    page,
  }) => {
    const todoFile = createTodoFile("test.txt", "Task 1 @home\nTask 2 @office");
    await loadTodoFile(page, todoFile);

    await clickButton(page, "navigation-button-toggle-drawer");

    const contextToggle = page.locator(
      "[data-testid='drawer-attributes-visibility-toggle-contexts']",
    );
    await expect(contextToggle).toBeVisible();
    const disabledChips = page.locator(
      '[data-todotxt-attribute="contexts"] button:disabled',
    );

    await contextToggle.click();
    await expect(disabledChips.first()).toBeVisible();

    await contextToggle.click();
    await expect(disabledChips).toHaveCount(0);
  });

  test("should reset hidden categories when reset button is clicked", async ({
    page,
  }) => {
    const todoFile = createTodoFile("test.txt", "Task 1 @home\nTask 2 @office");
    await loadTodoFile(page, todoFile);

    await clickButton(page, "navigation-button-toggle-drawer");

    const disabledChips = page.locator(
      '[data-todotxt-attribute="contexts"] button:disabled',
    );
    await page
      .locator("[data-testid='drawer-attributes-visibility-toggle-contexts']")
      .click();
    await expect(disabledChips.first()).toBeVisible();

    await page.locator("#drawer .tabs .reset").click();
    await expect(disabledChips).toHaveCount(0);
  });

  test("should keep multiple hidden categories hidden after drawer closes and reopens", async ({
    page,
  }) => {
    const todoFile = createTodoFile(
      "test.txt",
      "Task 1 @home +work\nTask 2 @office +personal\nTask 3 (A)",
    );
    await loadTodoFile(page, todoFile);

    await clickButton(page, "navigation-button-toggle-drawer");

    await page
      .locator("[data-testid='drawer-attributes-visibility-toggle-contexts']")
      .click();
    await page
      .locator("[data-testid='drawer-attributes-visibility-toggle-projects']")
      .click();

    const contextsDisabled = page.locator(
      '[data-todotxt-attribute="contexts"] button:disabled',
    );
    const projectsDisabled = page.locator(
      '[data-todotxt-attribute="projects"] button:disabled',
    );
    await expect(contextsDisabled.first()).toBeVisible();
    await expect(projectsDisabled.first()).toBeVisible();

    await clickButton(page, "navigation-button-toggle-drawer");
    await clickButton(page, "navigation-button-toggle-drawer");

    await expect(contextsDisabled.first()).toBeVisible();
    await expect(projectsDisabled.first()).toBeVisible();
  });
});

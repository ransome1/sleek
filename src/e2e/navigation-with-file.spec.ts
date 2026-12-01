import { test, expect } from "./helpers/appFixture";
import {
  createTodoFile,
  initTestDir,
  cleanupTestDir,
} from "./helpers/fileHelper";
import { clickButton, loadTodoFile } from "./helpers/navigationHelpers";

test.describe("Navigation Component - File Loaded", () => {
  test.beforeEach(() => {
    initTestDir();
  });

  test.afterEach(() => {
    cleanupTestDir();
  });

  test("should have all expected buttons visible when file is loaded", async ({
    page,
  }) => {
    const todoFile = createTodoFile("test.txt", "Task 1\nTask 2");
    await loadTodoFile(page, todoFile);

    for (const buttonId of [
      "navigation-button-add-todo",
      "navigation-button-toggle-drawer",
      "navigation-button-open-file",
      "navigation-button-show-settings",
      "navigation-button-hide-navigation",
    ]) {
      await expect(page.locator(`[data-testid='${buttonId}']`)).toBeVisible();
    }
  });

  test("should NOT show Archive button when no completed todos", async ({
    page,
  }) => {
    const todoFile = createTodoFile("test.txt", "Task 1\nTask 2\nTask 3");
    await loadTodoFile(page, todoFile);

    await expect(
      page.locator("[data-testid='navigation-button-archive-todos']"),
    ).not.toBeVisible();
  });

  test("should show Archive button when todos are completed", async ({
    page,
  }) => {
    const todoFile = createTodoFile(
      "test.txt",
      "x Completed task 1\nTask 2\nx Completed task 3\nTask 4",
    );
    await loadTodoFile(page, todoFile);

    await expect(
      page.locator("[data-testid='navigation-button-archive-todos']"),
    ).toBeVisible();
  });

  test("should open Add Todo dialog when Add Todo button clicked with file loaded", async ({
    page,
  }) => {
    const todoFile = createTodoFile("test.txt", "Task 1");
    await loadTodoFile(page, todoFile);

    await clickButton(page, "navigation-button-add-todo");

    await expect(page.locator("#DialogComponent")).toBeVisible();
  });
});

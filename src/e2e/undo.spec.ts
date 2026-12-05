import { readFileSync } from "fs";
import { test, expect } from "./helpers/appFixture";
import {
  createTodoFile,
  initTestDir,
  cleanupTestDir,
} from "./helpers/fileHelper";
import { loadTodoFile } from "./helpers/navigationHelpers";

test.describe("Undo", () => {
  test.beforeEach(() => {
    initTestDir();
  });

  test.afterEach(() => {
    cleanupTestDir();
  });

  test("should restore the todo file when pressing the undo shortcut after completing a todo", async ({
    page,
  }) => {
    const todoFile: string = createTodoFile("undo.txt", "Task 1\nTask 2");
    await loadTodoFile(page, todoFile);
    await expect(page.locator("[data-testid='datagrid-row']")).toHaveCount(2);

    await page
      .locator("[data-testid='datagrid-checkbox-complete']")
      .first()
      .click();
    await expect.poll(() => readFileSync(todoFile, "utf-8")).toMatch(/^x /m);

    // https://playwright.dev/docs/api/class-keyboard
    await page.keyboard.press("ControlOrMeta+z");

    await expect(
      page.locator("[data-testid='snackbar-success']"),
    ).toBeVisible();
    expect(readFileSync(todoFile, "utf-8")).toBe("Task 1\nTask 2\n");
  });
});

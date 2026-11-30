import { Locator } from "@playwright/test";
import { test, expect } from "./helpers/appFixture";
import {
  createTodoFile,
  initTestDir,
  cleanupTestDir,
} from "./helpers/fileHelper";
import { loadTodoFile } from "./helpers/navigationHelpers";

test.describe("File Operations - Open & Create (Full Workflow)", () => {
  test.beforeEach(() => {
    initTestDir();
  });

  test.afterEach(() => {
    cleanupTestDir();
  });

  test("should load an existing todo file and display todos", async ({
    page,
  }) => {
    const splashScreen: Locator = page.locator("#splashScreen");
    await expect(splashScreen).toBeVisible();

    const todoContent = "Task 1\nTask 2\nTask 3";
    const todoFile: string = createTodoFile("test-todos.txt", todoContent);
    await loadTodoFile(page, todoFile);

    await expect(
      page.locator("[data-testid='splashscreen-button-open-file']"),
    ).not.toBeVisible();
    await expect(page.locator("#grid")).toBeVisible();
    await expect(page.locator("[data-testid='datagrid-row']")).toHaveCount(3);
  });

  test("should load todo data for the file content", async ({ page }) => {
    const uniqueContent = "Unique test task at " + Date.now();
    const todoFile: string = createTodoFile("unique-test.txt", uniqueContent);
    await loadTodoFile(page, todoFile);

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            new Promise<number>((resolve) => {
              const { ipcRenderer } = (window as Window & typeof globalThis)
                .api;
              const unsubscribe = ipcRenderer.on(
                "requestData",
                (data: { todoData: unknown[] }) => {
                  unsubscribe();
                  resolve(data?.todoData?.length ?? 0);
                },
              );
              ipcRenderer.send("requestData", "");
            }),
        ),
      )
      .toBeGreaterThan(0);
  });

  test("should parse one todo per line for mixed content", async ({ page }) => {
    const complexContent = `(A) Important task +work @computer due:2026-12-31
(B) Medium priority +home @personal
x Completed task created:2026-01-15
Task with multiple +projects and @contexts
Task with "quotes" and 'apostrophes'
Task with URLs: https://github.com/ransome1/sleek`;
    const lineCount = complexContent.split("\n").length;

    const todoFile: string = createTodoFile(
      "complex-todos.txt",
      complexContent,
    );
    await loadTodoFile(page, todoFile);

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            new Promise<number>((resolve) => {
              const { ipcRenderer } = (window as Window & typeof globalThis)
                .api;
              const unsubscribe = ipcRenderer.on(
                "requestData",
                (data: { headers: { availableObjects: number } }) => {
                  unsubscribe();
                  resolve(data?.headers?.availableObjects ?? 0);
                },
              );
              ipcRenderer.send("requestData", "");
            }),
        ),
      )
      .toBe(lineCount);
  });

  test("should add two files and keep both paths in the file list", async ({
    page,
  }) => {
    const file1: string = createTodoFile("file1.txt", "File 1 task");
    const file2: string = createTodoFile("file2.txt", "File 2 task");

    await page.evaluate(
      ([firstPath, secondPath]) => {
        const { ipcRenderer } = (window as Window & typeof globalThis).api;
        ipcRenderer.send("addFile", firstPath);
        ipcRenderer.send("addFile", secondPath);
      },
      [file1, file2],
    );

    await expect
      .poll(() =>
        page.evaluate(() =>
          (
            (window as Window & typeof globalThis).api.store.getConfig(
              "files",
            ) as { todoFilePath: string }[] | null
          )?.map((file) => file.todoFilePath),
        ),
      )
      .toEqual(expect.arrayContaining([file1, file2]));
  });
});

/* eslint-disable @typescript-eslint/no-unused-vars */
// eslint-disable @typescript-eslint/no-unused-vars
import { test as base, _electron } from "@playwright/test";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";
import { mkdirSync, rmSync, writeFileSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));

type ElectronApplication = Awaited<ReturnType<typeof _electron.launch>>;
type Page = Awaited<ReturnType<ElectronApplication["firstWindow"]>>;

interface AppFixtures {
  app: ElectronApplication;
  page: Page;
}

interface WorkerFixtures {
  sharedApp: ElectronApplication;
}

interface LaunchedApp {
  app: ElectronApplication;
  testDataDir: string;
}

function buildFreshConfig(welcomeScreenShown: boolean) {
  return {
    sorting: [
      { id: "1", value: "priority", invert: false },
      { id: "2", value: "projects", invert: false },
      { id: "3", value: "contexts", invert: false },
      { id: "4", value: "due", invert: false },
      { id: "5", value: "t", invert: false },
      { id: "6", value: "completed", invert: false },
      { id: "7", value: "created", invert: false },
      { id: "8", value: "rec", invert: false },
      { id: "9", value: "pm", invert: false },
    ],
    accordionOpenState: [
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ],
    files: [], // EMPTY - no files loaded
    appendCreationDate: false,
    showCompleted: true,
    showHidden: false,
    windowMaximized: false,
    fileSorting: false,
    convertRelativeToAbsoluteDates: true,
    thresholdDateInTheFuture: true,
    colorTheme: "system",
    notificationsAllowed: true,
    notificationThreshold: 2,
    showFileTabs: true,
    isNavigationOpen: true,
    bulkTodoCreation: false,
    disableAnimations: false,
    useHumanFriendlyDates: false,
    excludeLinesWithPrefix: null,
    channel: "Test",
    menuBarVisibility: true,
    compact: false,
    sortCompletedLast: false,
    invertTrayColor: false,
    startMinimized: false,
    weekStart: 1,
    matomo: false, // DISABLE MATOMO FOR TESTS
    welcomeScreenShown, // Use the parameter
    chokidarOptions: {
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 100,
      },
    },
    __internal__: {
      migrations: {
        version: "999.0.0",
      },
    },
  };
}

/**
 * Launches sleek with a temp user-data dir. Electron has a single-instance lock,
 * so only one launched app should run per worker at a time.
 * https://playwright.dev/docs/api/class-electron
 */
async function launchElectronApp(
  welcomeScreenShown: boolean,
  seedConfig: boolean,
): Promise<LaunchedApp> {
  // Create unique test data directory
  const testDataDir = resolve(
    tmpdir(),
    `sleek-test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  );
  mkdirSync(testDataDir, { recursive: true });

  console.log(`\n=== TEST FIXTURE DEBUG ===`);
  console.log(`Test data dir: ${testDataDir}`);

  // Get the project root (3 levels up: helpers -> e2e -> src -> root)
  const projectRoot = resolve(__dirname, "../../../");
  const mainEntry = resolve(projectRoot, "out/main/index.js");
  // electron-vite builds to out/, matching package.json "main" field

  const homeDir = resolve(testDataDir, "home");

  // On macOS, Electron looks in ~/Library/Application Support/{app-name}
  // We need to set HOME to redirect it
  // The app name appears to be "sleek" based on the old error path structure

  // Create the macOS-style structure
  const libAppSupportDir = resolve(homeDir, "Library", "Application Support");
  const sleekUserDataDir = resolve(libAppSupportDir, "sleek", "userData");
  mkdirSync(sleekUserDataDir, { recursive: true });

  console.log(`Home dir: ${homeDir}`);
  console.log(`Sleek userData dir: ${sleekUserDataDir}`);

  // Write the fresh config to config.json
  // Always use "userData" since app launches with NODE_ENV="test"
  const folderName = "userData";
  const actualConfigDir = resolve(sleekUserDataDir, folderName);
  mkdirSync(actualConfigDir, { recursive: true });
  const configPath = resolve(actualConfigDir, "config.json");
  if (seedConfig) {
    writeFileSync(
      configPath,
      JSON.stringify(buildFreshConfig(welcomeScreenShown), null, 2),
      "utf-8",
    );
    console.log(`Config written to: ${configPath}`);
  } else {
    console.log(`No config written (fresh profile): ${configPath}`);
  }

  const app = await _electron.launch({
    args: [
      mainEntry,
      `--user-data-dir=${sleekUserDataDir}`, // Force Electron to use test userData path
    ],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      ELECTRON_DISABLE_SANDBOX: "1",
      // Override HOME to redirect all config lookups to test directory
      HOME: homeDir,
      // Also set APPDATA and XDG paths for Windows/Linux
      APPDATA: resolve(testDataDir, "AppData"),
      XDG_CONFIG_HOME: resolve(testDataDir, "XDG_CONFIG"),
      XDG_CACHE_HOME: resolve(testDataDir, "XDG_CACHE"),
      XDG_DATA_HOME: resolve(testDataDir, "XDG_DATA"),
      USERPROFILE: homeDir,
      LANG: "en_US.UTF-8",
    },
  });

  console.log(`App launched with HOME=${homeDir}`);
  console.log(`=== END FIXTURE DEBUG ===\n`);

  return { app, testDataDir };
}

async function closeElectronApp(launched: LaunchedApp): Promise<void> {
  await launched.app.close();

  // Clean up test directory
  try {
    rmSync(launched.testDataDir, { recursive: true, force: true });
  } catch (e) {
    // Ignore cleanup errors
  }
}

/**
 * Returns the app to the same state as a fresh launch with the seeded config.
 * Settings and filters are written through the existing window.api.store IPC,
 * then the window is reloaded so the renderer re-reads them.
 * Config keys that the seeded config does not contain (for example windowPosition
 * or language) cannot be removed through this IPC and keep their last value.
 * https://playwright.dev/docs/api/class-page#page-reload
 */
async function resetAppState(app: ElectronApplication): Promise<void> {
  const page = await app.firstWindow();
  await page.waitForLoadState("domcontentloaded");

  const settings = {
    ...buildFreshConfig(true),
    isDrawerOpen: false,
    isSearchOpen: false,
    drawerWidth: 500,
  };

  await page.evaluate((freshSettings) => {
    const { store } = (window as Window & typeof globalThis).api;
    for (const [key, value] of Object.entries(freshSettings)) {
      if (key === "__internal__") continue;
      store.setConfig(key, value);
    }
    store.setFilters("attributes", {});
    store.setFilters("hiddenCategories", []);
    store.setFilters("search", []);
  }, settings);

  await page.reload({ waitUntil: "domcontentloaded" });
}

/**
 * Default fixture — welcome screen is HIDDEN (welcomeScreenShown: true)
 * Electron is launched once per worker (worker-scoped `sharedApp`) and reset
 * before each test. Used by 95%+ of e2e tests.
 * https://playwright.dev/docs/test-fixtures#worker-scoped-fixtures
 */
export const test = base.extend<AppFixtures, WorkerFixtures>({
  sharedApp: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const launched = await launchElectronApp(true, true);
      await use(launched.app);
      await closeElectronApp(launched);
    },
    { scope: "worker" },
  ],

  app: async ({ sharedApp }, use) => {
    await resetAppState(sharedApp);
    await use(sharedApp);
  },

  page: async ({ app }, use) => {
    // Wait for the first window to open
    const page = await app.firstWindow();

    // Wait for the app to be ready
    await page.waitForLoadState("domcontentloaded");

    await use(page);
  },
});

/**
 * Factory for fixtures that launch Electron for every test (test-scoped `app`).
 * Used where the first-launch state itself is under test.
 * @param welcomeScreenShown - true = hide welcome screen, false = show welcome screen
 * @param seedConfig - false = do not write config.json before launch
 */
function buildPerTestAppFixture(
  welcomeScreenShown: boolean,
  seedConfig: boolean,
) {
  return base.extend<AppFixtures>({
    // eslint-disable-next-line no-empty-pattern
    app: async ({}, use) => {
      const launched = await launchElectronApp(welcomeScreenShown, seedConfig);
      await use(launched.app);
      await closeElectronApp(launched);
    },

    page: async ({ app }, use) => {
      // Wait for the first window to open
      const page = await app.firstWindow();

      // Wait for the app to be ready
      await page.waitForLoadState("domcontentloaded");

      await use(page);
    },
  });
}

/**
 * Welcome-screen fixture — welcome screen is VISIBLE (welcomeScreenShown: false)
 * Used exclusively by welcome-screen.spec.ts. Launches per test.
 */
export const appFixtureWithWelcome = buildPerTestAppFixture(false, true);

/**
 * Fresh-profile fixture — no config.json is written, so the app starts from an
 * empty profile the way a first-time user's machine does.
 * Used exclusively by fresh-profile.spec.ts. Launches per test.
 */
export const appFixtureFreshProfile = buildPerTestAppFixture(false, false);

export { expect } from "@playwright/test";

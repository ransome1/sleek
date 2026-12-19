import { beforeEach, describe, expect, it, vi } from "vitest";

type StoreOptions = {
  name: string;
  defaults?: Record<string, unknown>;
  migrations?: Record<string, (store: FakeStore) => void>;
};

const mocks = vi.hoisted(() => {
  const storeOptions: StoreOptions[] = [];
  return {
    storeOptions,
  };
});

vi.mock("electron", () => ({
  nativeTheme: {
    shouldUseDarkColors: false,
  },
}));

vi.mock("electron-store", () => ({
  default: class {
    constructor(options: StoreOptions) {
      mocks.storeOptions.push(options);
    }
    onDidAnyChange() {}
    onDidChange() {}
    get() {}
    set() {}
  },
}));

vi.mock("./DataRequest/DataRequest", () => ({
  dataRequest: vi.fn(),
  searchString: "",
}));

vi.mock("./Shared", () => ({
  userDataDirectory: "/test",
  HandleError: vi.fn(),
}));

vi.mock("./File/Watcher", () => ({
  createFileWatcher: vi.fn(),
}));

vi.mock("./Tray", () => ({
  CreateTray: vi.fn(),
  DestroyTray: vi.fn(),
  UpdateTrayImage: vi.fn(),
  UpdateTrayMenu: vi.fn(),
}));

vi.mock("./Theme", () => ({
  HandleTheme: vi.fn(),
}));

vi.mock("./index", () => ({
  mainWindow: {
    webContents: {
      send: vi.fn(),
    },
  },
}));

import { FiltersStore } from "./Stores";

type FakeStore = {
  data: Map<string, unknown>;
  get: (key: string) => unknown;
  set: (key: string, value: unknown) => void;
  delete: (key: string) => void;
};

function createFakeStore(): FakeStore {
  const data = new Map<string, unknown>();
  return {
    data,
    get: (key) => data.get(key),
    set: (key, value) => {
      data.set(key, value);
    },
    delete: (key) => {
      data.delete(key);
    },
  };
}

function findStoreOptions(name: string): StoreOptions {
  const options = mocks.storeOptions.find((entry) => entry.name === name);
  if (!options) throw new Error(`No store options found for "${name}"`);
  return options;
}

describe("SettingsStore defaults", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should give the settings store defaults so a fresh profile is not empty", () => {
    const settingsOptions = findStoreOptions("config");
    expect(settingsOptions.defaults).toBeDefined();
    expect(settingsOptions.defaults?.files).toEqual([]);
    expect(Array.isArray(settingsOptions.defaults?.sorting)).toBe(true);
    expect(
      (settingsOptions.defaults?.sorting as unknown[]).length,
    ).toBeGreaterThan(0);
  });

  it("should match the state that running every settings migration in order produces", () => {
    const settingsOptions = findStoreOptions("config");
    const defaults = settingsOptions.defaults ?? {};
    expect(Object.keys(defaults).length).toBeGreaterThan(0);
    const fakeStore = createFakeStore();

    for (const migration of Object.values(settingsOptions.migrations ?? {})) {
      migration(fakeStore);
    }

    const migratedState = Object.fromEntries(fakeStore.data);

    expect(Object.keys(migratedState).sort()).toEqual(
      Object.keys(defaults).sort(),
    );
    for (const key of Object.keys(defaults)) {
      expect(typeof migratedState[key], key).toBe(typeof defaults[key]);
    }

    const randomKeys = ["anonymousUserId"];
    expect(migratedState).toMatchObject(
      Object.fromEntries(
        Object.entries(defaults).filter(([key]) => !randomKeys.includes(key)),
      ),
    );
  });

  it("should set pomodoroDuration to 25:00 in the 2.4.0-rc.1 step only when it is missing", () => {
    const migration = findStoreOptions("config").migrations?.["2.4.0-rc.1"];
    expect(migration).toBeDefined();

    const missingStore = createFakeStore();
    migration?.(missingStore);
    expect(missingStore.get("pomodoroDuration")).toBe("25:00");

    const existingStore = createFakeStore();
    existingStore.set("pomodoroDuration", "50:00");
    migration?.(existingStore);
    expect(existingStore.get("pomodoroDuration")).toBe("50:00");
  });

  it("should not include keys that a later migration deletes", () => {
    const settingsOptions = findStoreOptions("config");
    const defaults = settingsOptions.defaults ?? {};

    for (const removedKey of [
      "multilineTextField",
      "isDrawerOpen",
      "useMultilineForBulkTodoCreation",
      "fileWatcherAtomic",
      "fileWatcherPolling",
      "fileWatcherPollingInterval",
      "language",
      "customStylesPath",
    ]) {
      expect(defaults).not.toHaveProperty(removedKey);
    }
  });
});

describe("FiltersStore defaults", () => {
  it("should give the filters store defaults so a fresh profile is not empty", () => {
    FiltersStore.get("attributes");

    const filtersOptions = findStoreOptions("filters");
    expect(filtersOptions.defaults).toEqual({
      attributes: {},
      hiddenCategories: [],
    });
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import colorsData from "../../resources/colors.json";

const mocks = vi.hoisted(() => {
  const storeOptions: Array<Record<string, unknown>> = [];
  return {
    storeOptions,
    get: vi.fn(),
  };
});

vi.mock("electron", () => ({
  nativeTheme: {
    shouldUseDarkColors: false,
  },
}));

vi.mock("electron-store", () => ({
  default: class {
    constructor(options: Record<string, unknown>) {
      mocks.storeOptions.push(options);
    }
    onDidAnyChange() {}
    onDidChange() {}
    get(key: string) {
      return mocks.get(key);
    }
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

import { ColorsStore } from "./Stores";

describe("ColorsStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should give the bundled colors as defaults so a fresh profile is not empty", () => {
    ColorsStore.get("colors");

    const colorsStoreOptions = mocks.storeOptions.find(
      (options) => options.name === "colors",
    );
    expect(colorsStoreOptions).toBeDefined();
    expect(colorsStoreOptions).toHaveProperty("defaults", {
      colors: colorsData,
    });
  });

  it("should keep the colors migrations alongside the defaults", () => {
    ColorsStore.get("colors");

    const colorsStoreOptions = mocks.storeOptions.find(
      (options) => options.name === "colors",
    );
    expect(Object.keys(colorsStoreOptions?.migrations ?? {})).toEqual([
      "2.0.26-rc.1",
      "2.0.26",
      "2.1.2-rc.1",
    ]);
  });

  it("should return the stored colors from the colors store", () => {
    mocks.get.mockReturnValue(colorsData);

    expect(ColorsStore.get("colors")).toBe(colorsData);
  });
});

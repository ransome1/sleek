import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const anyChangeCallbacks: Array<
    (
      newValue: Record<string, unknown>,
      oldValue: Record<string, unknown>,
    ) => void
  > = [];
  return {
    anyChangeCallbacks,
    dataRequest: vi.fn(),
    handleError: vi.fn(),
    send: vi.fn(),
  };
});

vi.mock("electron", () => ({
  nativeTheme: {
    shouldUseDarkColors: false,
  },
}));

vi.mock("electron-store", () => ({
  default: class {
    onDidAnyChange(
      callback: (
        newValue: Record<string, unknown>,
        oldValue: Record<string, unknown>,
      ) => void,
    ) {
      mocks.anyChangeCallbacks.push(callback);
    }
    onDidChange() {}
    get() {}
    set() {}
  },
}));

vi.mock("./DataRequest/DataRequest", () => ({
  dataRequest: mocks.dataRequest,
  searchString: "active search",
}));

vi.mock("./Shared", () => ({
  userDataDirectory: "/test",
  HandleError: mocks.handleError,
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
      send: mocks.send,
    },
  },
}));

import "./Stores";

const onDidAnyChangeHandler = mocks.anyChangeCallbacks[0];

describe("SettingsStore onDidAnyChange", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should send settingsChanged when dataRequest throws", () => {
    mocks.dataRequest.mockImplementation(() => {
      throw new Error("ENOENT: no such file or directory");
    });
    const oldValue = { files: [], sorting: [] };
    const newValue = {
      files: [{ todoFilePath: "/test/todo.txt" }],
      sorting: [],
    };

    onDidAnyChangeHandler(newValue, oldValue);

    expect(mocks.handleError).toHaveBeenCalledWith(expect.any(Error));
    expect(mocks.send).not.toHaveBeenCalledWith(
      "requestData",
      expect.anything(),
    );
    expect(mocks.send).toHaveBeenCalledWith("settingsChanged", newValue);
  });

  it("should send requestData and settingsChanged when dataRequest succeeds", () => {
    const requestedData = { todoData: [] };
    mocks.dataRequest.mockReturnValue(requestedData);
    const oldValue = { files: [] };
    const newValue = { files: [{ todoFilePath: "/test/todo.txt" }] };

    onDidAnyChangeHandler(newValue, oldValue);

    expect(mocks.send).toHaveBeenCalledWith("requestData", requestedData);
    expect(mocks.send).toHaveBeenCalledWith("settingsChanged", newValue);
    expect(mocks.handleError).not.toHaveBeenCalled();
  });
});

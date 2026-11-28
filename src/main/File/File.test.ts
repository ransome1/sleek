import { expect, describe, it, vi, beforeEach } from "vitest";
import { activateFile, removeFile } from "./File";
import { SettingsStore } from "../Stores";
import { File } from "@sleek-types";

vi.mock("electron", () => ({
  app: {
    startAccessingSecurityScopedResource: vi.fn(),
    getPath: vi.fn(() => "/test"),
  },
}));

vi.mock("../Stores", () => ({
  SettingsStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock("../index", () => ({
  mainWindow: {
    webContents: {
      send: vi.fn(),
    },
  },
}));

function getSavedFiles(): File[] {
  return (vi.mocked(SettingsStore.set).mock.calls[0] as unknown[])[1] as File[];
}

function createFiles(): File[] {
  return [
    {
      active: true,
      todoFileName: "todo.txt",
      todoFilePath: "/test/todo.txt",
      todoFileBookmark: null,
      doneFilePath: null,
      doneFileBookmark: null,
    },
    {
      active: false,
      todoFileName: "work.txt",
      todoFilePath: "/test/work.txt",
      todoFileBookmark: null,
      doneFilePath: null,
      doneFileBookmark: null,
    },
  ];
}

describe("activateFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should not throw when index is out of range", () => {
    vi.mocked(SettingsStore.get).mockReturnValue(createFiles());

    expect(() => activateFile(5)).not.toThrow();
    expect(SettingsStore.set).not.toHaveBeenCalled();
  });

  it("should activate the file at a valid index", () => {
    vi.mocked(SettingsStore.get).mockReturnValue(createFiles());

    activateFile(1);

    const savedFiles = getSavedFiles();
    expect(savedFiles[0].active).toBe(false);
    expect(savedFiles[1].active).toBe(true);
  });
});

describe("removeFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should not modify files when index is out of range", () => {
    const files = createFiles();
    vi.mocked(SettingsStore.get).mockReturnValue(files);

    removeFile(2);
    removeFile(-1);

    expect(files).toHaveLength(2);
    expect(files[0].active).toBe(true);
    expect(files[1].active).toBe(false);
    expect(SettingsStore.set).not.toHaveBeenCalled();
  });

  it("should remove the file at a valid index", () => {
    vi.mocked(SettingsStore.get).mockReturnValue(createFiles());

    removeFile(0);

    const savedFiles = getSavedFiles();
    expect(savedFiles).toHaveLength(1);
    expect(savedFiles[0].todoFileName).toBe("work.txt");
    expect(savedFiles[0].active).toBe(true);
  });
});

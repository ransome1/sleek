import { expect, describe, it, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import {
  activateFile,
  readFileContent,
  registerTodoFile,
  removeFile,
} from "./File";
import { startAccess } from "./FolderAccess";
import { SettingsStore } from "../Stores";
import { File } from "@sleek-types";

vi.mock("electron", () => ({
  app: {
    startAccessingSecurityScopedResource: vi.fn(),
    getPath: vi.fn(() => "/test"),
  },
}));

vi.mock("fs", () => ({
  default: {
    readFileSync: vi.fn(),
  },
}));

vi.mock("./FolderAccess", () => ({
  startAccess: vi.fn(),
  startAccessForPath: vi.fn(),
}));

function setMas(value: boolean): void {
  Object.defineProperty(process, "mas", {
    value,
    configurable: true,
    writable: true,
  });
}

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

describe("folder bookmarks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should store the folder grant with a new todo file", () => {
    vi.mocked(SettingsStore.get).mockReturnValue([]);

    registerTodoFile("/test/new.txt", null, {
      path: "/test",
      bookmark: "folderBookmark",
    });

    const saved = getSavedFiles()[0];
    expect(saved.todoFolderPath).toBe("/test");
    expect(saved.todoFolderBookmark).toBe("folderBookmark");
  });

  it("should not store folder fields without a folder grant (non-MAS)", () => {
    vi.mocked(SettingsStore.get).mockReturnValue([]);

    registerTodoFile("/test/new.txt", null);

    const saved = getSavedFiles()[0];
    expect(saved).not.toHaveProperty("todoFolderBookmark");
    expect(saved).not.toHaveProperty("todoFolderPath");
  });
});

describe("readFileContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    setMas(false);
  });

  it("should start access and read on MAS", () => {
    setMas(true);
    vi.mocked(fs.readFileSync).mockReturnValue("content");

    expect(readFileContent("/test/todo.txt", "bookmark")).toBe("content");
    expect(startAccess).toHaveBeenCalledWith("bookmark");
  });

  it("should throw and not start access on non-MAS builds", () => {
    setMas(false);
    vi.mocked(fs.readFileSync).mockImplementation(() => {
      throw new Error("EPERM");
    });

    expect(() => readFileContent("/test/todo.txt", "bookmark")).toThrow();
    expect(startAccess).not.toHaveBeenCalled();
  });
});

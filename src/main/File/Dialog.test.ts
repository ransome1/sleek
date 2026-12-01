import { expect, describe, it, vi, beforeEach } from "vitest";
import fs from "fs";
import { dialog } from "electron";
import { openFile } from "./Dialog";
import { linkDoneFile, registerTodoFile } from "./File";
import { mainWindow } from "../index";

vi.mock("electron", () => ({
  app: {
    getPath: vi.fn(() => "/test"),
  },
  dialog: {
    showOpenDialog: vi.fn(),
    showSaveDialog: vi.fn(),
  },
}));

vi.mock("fs", () => ({
  default: {
    statSync: vi.fn(),
  },
}));

vi.mock("./File", () => ({
  registerTodoFile: vi.fn(),
  linkDoneFile: vi.fn(),
}));

vi.mock("./Write", () => ({
  writeToFile: vi.fn(),
}));

vi.mock("../i18n", () => ({
  default: {
    t: vi.fn((key: string) => key),
  },
}));

vi.mock("../index", () => ({
  mainWindow: {
    webContents: {
      send: vi.fn(),
    },
  },
}));

function mockDialogResult(filePath: string): void {
  vi.mocked(dialog.showOpenDialog).mockResolvedValue({
    canceled: false,
    filePaths: [filePath],
    bookmarks: [],
  });
}

function mockStat(isFile: boolean): void {
  vi.mocked(fs.statSync).mockReturnValue({
    isFile: () => isFile,
  } as fs.Stats);
}

describe("openFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should register the todo file when a regular file is picked", async () => {
    mockDialogResult("/test/todo.txt");
    mockStat(true);

    await openFile(false);

    expect(mainWindow!.webContents.send).not.toHaveBeenCalled();
    expect(registerTodoFile).toHaveBeenCalledWith("/test/todo.txt", null);
    expect(linkDoneFile).not.toHaveBeenCalled();
  });

  it("should link the done file when a regular file is picked", async () => {
    mockDialogResult("/test/done.txt");
    mockStat(true);

    await openFile(true, 4);

    expect(linkDoneFile).toHaveBeenCalledWith("/test/done.txt", null, 4);
    expect(registerTodoFile).not.toHaveBeenCalled();
    expect(mainWindow!.webContents.send).not.toHaveBeenCalled();
  });

  it("should reject a directory and not register or link anything", async () => {
    mockDialogResult("/test/folder");
    mockStat(false);

    await openFile(false);

    expect(mainWindow!.webContents.send).toHaveBeenCalledWith(
      "responseFromMainProcess",
      new Error("fileDialog.error.notAFile"),
    );
    expect(registerTodoFile).not.toHaveBeenCalled();
    expect(linkDoneFile).not.toHaveBeenCalled();
  });

  it("should reject a path that does not exist", async () => {
    mockDialogResult("/test/missing.txt");
    vi.mocked(fs.statSync).mockImplementation(() => {
      throw new Error("ENOENT");
    });

    await openFile(true);

    expect(mainWindow!.webContents.send).toHaveBeenCalledWith(
      "responseFromMainProcess",
      new Error("fileDialog.error.notAFile"),
    );
    expect(registerTodoFile).not.toHaveBeenCalled();
    expect(linkDoneFile).not.toHaveBeenCalled();
  });

  it("should do nothing when the dialog is canceled", async () => {
    vi.mocked(dialog.showOpenDialog).mockResolvedValue({
      canceled: true,
      filePaths: [],
    });

    await openFile(false);

    expect(fs.statSync).not.toHaveBeenCalled();
    expect(registerTodoFile).not.toHaveBeenCalled();
    expect(linkDoneFile).not.toHaveBeenCalled();
    expect(mainWindow!.webContents.send).not.toHaveBeenCalled();
  });
});

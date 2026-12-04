import { expect, describe, it, vi, beforeEach, afterEach } from "vitest";
import { app, dialog } from "electron";
import { ensureFolderGrant, startAccess } from "./FolderAccess";
import { SettingsStore } from "../Stores";
import { File } from "@sleek-types";

vi.mock("electron", () => ({
  app: {
    startAccessingSecurityScopedResource: vi.fn(),
  },
  dialog: {
    showMessageBox: vi.fn(),
    showOpenDialog: vi.fn(),
  },
}));

vi.mock("../Stores", () => ({
  SettingsStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock("../i18n", () => ({
  default: {
    t: vi.fn((key: string) => key),
  },
}));

function setMas(value: boolean): void {
  Object.defineProperty(process, "mas", {
    value,
    configurable: true,
    writable: true,
  });
}

function createFile(overrides: Partial<File> = {}): File {
  return {
    active: true,
    todoFileName: "todo.txt",
    todoFilePath: "/docs/todo.txt",
    todoFileBookmark: "todoBookmark",
    doneFilePath: null,
    doneFileBookmark: null,
    ...overrides,
  };
}

describe("FolderAccess", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(SettingsStore.get).mockReturnValue([]);
    setMas(true);
  });

  afterEach(() => {
    setMas(false);
  });

  describe("ensureFolderGrant", () => {
    it("should show the prompt and the folder picker on MAS and return the grant", async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 0,
        checkboxChecked: false,
      });
      vi.mocked(dialog.showOpenDialog).mockResolvedValue({
        canceled: false,
        filePaths: ["/docs"],
        bookmarks: ["folderBookmark"],
      });

      const grant = await ensureFolderGrant("/docs/todo.txt");

      expect(dialog.showMessageBox).toHaveBeenCalledTimes(1);
      expect(dialog.showOpenDialog).toHaveBeenCalledWith(
        expect.objectContaining({
          defaultPath: "/docs",
          properties: ["openDirectory"],
          securityScopedBookmarks: true,
        }),
      );
      expect(grant).toEqual({ path: "/docs", bookmark: "folderBookmark" });
    });

    it("should return null and not open the picker on 'Not now'", async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1,
        checkboxChecked: false,
      });

      const grant = await ensureFolderGrant("/docs/todo.txt");

      expect(grant).toBeNull();
      expect(dialog.showOpenDialog).not.toHaveBeenCalled();
    });

    it("should return null when the folder picker is canceled", async () => {
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 0,
        checkboxChecked: false,
      });
      vi.mocked(dialog.showOpenDialog).mockResolvedValue({
        canceled: true,
        filePaths: [],
      });

      expect(await ensureFolderGrant("/docs/todo.txt")).toBeNull();
    });

    it("should reuse a grant for the same folder without prompting", async () => {
      vi.mocked(SettingsStore.get).mockReturnValue([
        createFile({ todoFolderPath: "/docs", todoFolderBookmark: "folderB" }),
      ]);

      const grant = await ensureFolderGrant("/docs/other.txt");

      expect(grant).toEqual({ path: "/docs", bookmark: "folderB" });
      expect(dialog.showMessageBox).not.toHaveBeenCalled();
    });

    it("should reuse a grant for a subfolder without prompting", async () => {
      vi.mocked(SettingsStore.get).mockReturnValue([
        createFile({ todoFolderPath: "/docs", todoFolderBookmark: "folderB" }),
      ]);

      const grant = await ensureFolderGrant("/docs/sub/deep/done.txt");

      expect(grant?.bookmark).toBe("folderB");
      expect(dialog.showMessageBox).not.toHaveBeenCalled();
    });

    it("should prompt for a different folder", async () => {
      vi.mocked(SettingsStore.get).mockReturnValue([
        createFile({ todoFolderPath: "/docs", todoFolderBookmark: "folderB" }),
      ]);
      vi.mocked(dialog.showMessageBox).mockResolvedValue({
        response: 1,
        checkboxChecked: false,
      });

      await ensureFolderGrant("/docs-other/todo.txt");

      expect(dialog.showMessageBox).toHaveBeenCalledTimes(1);
    });

    it("should do nothing on non-MAS builds", async () => {
      setMas(false);

      const grant = await ensureFolderGrant("/docs/todo.txt");

      expect(grant).toBeNull();
      expect(dialog.showMessageBox).not.toHaveBeenCalled();
      expect(dialog.showOpenDialog).not.toHaveBeenCalled();
      expect(SettingsStore.set).not.toHaveBeenCalled();
    });
  });

  describe("startAccess", () => {
    it("should start access only once per bookmark", () => {
      startAccess("a");
      startAccess("a");

      expect(app.startAccessingSecurityScopedResource).toHaveBeenCalledTimes(1);
    });

    it("should not start access on non-MAS builds", () => {
      setMas(false);

      startAccess("b");

      expect(app.startAccessingSecurityScopedResource).not.toHaveBeenCalled();
    });
  });
});

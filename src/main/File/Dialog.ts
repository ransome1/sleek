import {
  app,
  dialog,
  OpenDialogReturnValue,
  SaveDialogReturnValue,
} from "electron";
import fs from "fs";
import path from "path";
import { registerTodoFile, linkDoneFile } from "./File";
import { ensureFolderGrant } from "./FolderAccess";
import { writeToFile } from "./Write";
import i18n from "../i18n";
import { mainWindow } from "../index";

function isRegularFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

const dialogFilters = () => {
  return [
    {
      name: i18n.t("fileDialog.textFiles"),
      extensions: ["txt"],
    },
    {
      name: i18n.t("fileDialog.allFiles"),
      extensions: ["*"],
    },
  ];
};

async function openFile(
  setDoneFile: boolean,
  lineNumber?: number,
): Promise<void> {
  const result: OpenDialogReturnValue = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: dialogFilters(),
    securityScopedBookmarks: true,
  });
  if (!result.canceled && result.filePaths.length > 0) {
    const filePath: string = result.filePaths[0];
    const bookmark: string | null = result.bookmarks?.[0] || null;

    if (!isRegularFile(filePath)) {
      mainWindow!.webContents.send(
        "responseFromMainProcess",
        new Error(i18n.t("fileDialog.error.notAFile")),
      );
      return;
    }

    await registerOrLink(filePath, bookmark, setDoneFile, lineNumber);
  }
}

async function registerOrLink(
  filePath: string,
  bookmark: string | null,
  setDoneFile: boolean,
  lineNumber?: number,
): Promise<void> {
  if (setDoneFile) {
    linkDoneFile(filePath, bookmark, lineNumber);
  } else {
    registerTodoFile(filePath, bookmark, await ensureFolderGrant(filePath));
  }
}

async function createFile(
  setDoneFile: boolean,
  lineNumber?: number,
): Promise<void> {
  const defaultFileName = setDoneFile ? "done.txt" : "todo.txt";
  const result: SaveDialogReturnValue = await dialog.showSaveDialog({
    defaultPath: path.join(app.getPath("documents"), defaultFileName),
    filters: dialogFilters(),
    securityScopedBookmarks: true,
  });

  if (!result.canceled && result.filePath) {
    const filePath: string = result.filePath;
    const bookmark: string | null = result.bookmark || null;

    writeToFile("", filePath);

    await registerOrLink(filePath, bookmark, setDoneFile, lineNumber);
  }
}

export { createFile, openFile };

import fs from "fs";
import { SettingsStore } from "../Stores";
import path from "path";
import { mainWindow } from "../index";
import { File, FolderGrant } from "@sleek-types";
import { startAccess, startAccessForPath } from "./FolderAccess";

function readFileContent(
  filePath: string,
  bookmark: string | null = null,
): string {
  try {
    if (process.mas) {
      startAccess(bookmark);
      startAccessForPath(filePath);
    }
    const fileContent = fs.readFileSync(filePath, "utf8");
    return fileContent;
  } catch (error) {
    throw new Error(
      `Failed to read file ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function registerTodoFile(
  filePath: string,
  bookmark: string | null,
  folderGrant: FolderGrant | null = null,
) {
  if (process.mas && !bookmark) {
    mainWindow!.webContents.send(
      "responseFromMainProcess",
      "The Mac App Store release requires you to open files from within the app",
    );
    throw new Error(
      "The Mac App Store release requires you to open files from within the app",
    );
  }

  const files = SettingsStore.get("files");
  const existingFileIndex = files.findIndex(
    (file) => file.todoFilePath === filePath,
  );

  files.forEach((file) => (file.active = false));

  if (existingFileIndex === -1) {
    files.push({
      active: true,
      todoFileName: path.basename(filePath),
      todoFilePath: filePath,
      todoFileBookmark: bookmark,
      doneFilePath: null,
      doneFileBookmark: null,
      ...(folderGrant && {
        todoFolderPath: folderGrant.path,
        todoFolderBookmark: folderGrant.bookmark,
      }),
    });
  } else {
    const existingFile = files[existingFileIndex];
    existingFile.active = true;
    if (folderGrant) {
      existingFile.todoFolderPath = folderGrant.path;
      existingFile.todoFolderBookmark = folderGrant.bookmark;
    }
  }

  SettingsStore.set("files", files);
}

function linkDoneFile(
  filePath: string,
  bookmark: string | null,
  lineNumber?: number,
) {
  const files: File[] = SettingsStore.get("files");
  const activeIndex: number = files.findIndex((file) => file.active);

  if (activeIndex === -1) return;

  files[activeIndex].doneFilePath = filePath;
  files[activeIndex].doneFileBookmark = bookmark;

  SettingsStore.set("files", files);

  mainWindow!.webContents.send("triggerArchiving", true, lineNumber);
}

function removeFile(index: number) {
  let files = SettingsStore.get("files");

  if (index < 0 || index >= files.length) {
    return { type: "fileTabs.removeFileSuccess" };
  }

  files.splice(index, 1);
  const activeIndex: number = files.findIndex((file) => file.active);

  if (files.length > 0 && activeIndex === -1) {
    files[0].active = true;
  } else if (activeIndex !== -1) {
    files[activeIndex].active = true;
  } else {
    files = [];
  }

  SettingsStore.set("files", files);
  return { type: "fileTabs.removeFileSuccess" };
}

function activateFile(index: number) {
  const files: File[] = SettingsStore.get("files");

  if (!files[index]) return;

  files.forEach((file) => {
    file.active = false;
  });

  files[index].active = true;

  SettingsStore.set("files", files);
}

export {
  activateFile,
  removeFile,
  registerTodoFile,
  linkDoneFile,
  readFileContent,
};

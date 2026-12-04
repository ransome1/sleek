import { app, dialog } from "electron";
import path from "path";
import { SettingsStore } from "../Stores";
import i18n from "../i18n";
import { File, FolderGrant } from "@sleek-types";

// Bookmarks already started. Starting the same bookmark twice does nothing.
const startedBookmarks = new Set<string>();

function startAccess(bookmark: string | null | undefined): void {
  if (!process.mas || !bookmark || startedBookmarks.has(bookmark)) return;
  try {
    app.startAccessingSecurityScopedResource(bookmark);
    startedBookmarks.add(bookmark);
  } catch (error) {
    console.warn("Could not start accessing security scoped resource", error);
  }
}

function startAccessForFile(file: File): void {
  [
    file.todoFileBookmark,
    file.doneFileBookmark,
    file.todoFolderBookmark,
  ].forEach(startAccess);
}

function startAccessForPath(filePath: string): void {
  const files: File[] = SettingsStore.get("files") ?? [];
  files
    .filter(
      (file) =>
        file.todoFilePath === filePath || file.doneFilePath === filePath,
    )
    .forEach(startAccessForFile);
}

function isInsideFolder(folderPath: string, filePath: string): boolean {
  const relativePath = path.relative(folderPath, filePath);
  return (
    relativePath !== "" &&
    !relativePath.startsWith("..") &&
    !path.isAbsolute(relativePath)
  );
}

function findCoveringGrant(filePath: string): FolderGrant | null {
  const files: File[] = SettingsStore.get("files") ?? [];
  for (const file of files) {
    if (
      file.todoFolderPath &&
      file.todoFolderBookmark &&
      isInsideFolder(file.todoFolderPath, filePath)
    ) {
      return { path: file.todoFolderPath, bookmark: file.todoFolderBookmark };
    }
  }
  return null;
}

async function requestFolderGrant(
  filePath: string,
): Promise<FolderGrant | null> {
  const folderPath = path.dirname(filePath);
  const folderName = path.basename(folderPath);
  const fileName = path.basename(filePath);

  const messageBox = await dialog.showMessageBox({
    type: "info",
    message: i18n.t("folderAccess.prompt.title"),
    detail: i18n.t("folderAccess.prompt.message", { folderName, fileName }),
    buttons: [
      i18n.t("folderAccess.allowFolder"),
      i18n.t("folderAccess.prompt.notNow"),
    ],
    defaultId: 0,
    cancelId: 1,
  });
  if (messageBox.response !== 0) return null;

  const result = await dialog.showOpenDialog({
    title: i18n.t("folderAccess.allowFolder"),
    message: i18n.t("folderAccess.picker.message", { folderName }),
    buttonLabel: i18n.t("folderAccess.allowFolder"),
    defaultPath: folderPath,
    properties: ["openDirectory"],
    securityScopedBookmarks: true,
  });
  const chosenPath = result.filePaths?.[0];
  const bookmark = result.bookmarks?.[0];
  if (result.canceled || !chosenPath || !bookmark) return null;
  if (!isInsideFolder(chosenPath, filePath)) return null;

  return { path: chosenPath, bookmark };
}

// Returns the grant to store with the file: an existing grant that covers the
// file, or a newly requested one. Returns null on non-MAS builds or when declined.
async function ensureFolderGrant(
  filePath: string,
): Promise<FolderGrant | null> {
  if (!process.mas) return null;
  const coveringGrant = findCoveringGrant(filePath);
  if (coveringGrant) return coveringGrant;
  return requestFolderGrant(filePath);
}

export {
  startAccess,
  startAccessForFile,
  startAccessForPath,
  findCoveringGrant,
  ensureFolderGrant,
};

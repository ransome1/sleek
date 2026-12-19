import { app, ipcMain, IpcMainEvent, shell, clipboard } from "electron";
import { changeCompleteState } from "./DataRequest/ChangeCompleteState";
import {
  SettingsStore,
  FiltersStore,
  NotificationsStore,
  ColorsStore,
} from "./Stores";
import { dataRequest, searchString } from "./DataRequest/DataRequest";
import { createTodoObject, linesInFile } from "./DataRequest/CreateTodoObjects";
import {
  writeSingleTodoToFile,
  removeLineFromFile,
  writeToFile,
} from "./File/Write";
import { takeUndo, takeRedo, runAsOneUndoStep } from "./File/UndoHistory";
import { getActiveFile } from "./File/Active";
import {
  archiveSingleTodo,
  archiveTodos,
  moveTodoToFile,
  checkArchiveReadiness,
} from "./File/Archive";
import {
  activateFile,
  removeFile,
  registerTodoFile,
  readFileContent,
} from "./File/File";
import { openFile, createFile } from "./File/Dialog";
import { HandleError } from "./Shared";
import { handleRenameFilterValue, handleDeleteFilterValue } from "./IpcMain";
import { ShowNotification } from "./Notifications";
import i18n from "./i18n";
import path from "path";

interface IpcHandlerEntry {
  channel: string;
  handler: Parameters<typeof ipcMain.on>[1];
}

// ─── Store handlers ──────────────────────────────────────────────────────────

function handleStoreGetConfig(event: IpcMainEvent, key?: string): void {
  try {
    if (key) {
      event.returnValue = SettingsStore.get(key);
    } else {
      event.returnValue = SettingsStore.store;
    }
  } catch (error) {
    if (error instanceof Error) HandleError(error);
    event.returnValue = null;
  }
}

function handleStoreSetConfig(
  _: IpcMainEvent,
  key: string,
  value: unknown,
): void {
  try {
    SettingsStore.set(key, value);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
}

function handleStoreSetFilters(
  _: IpcMainEvent,
  key: string,
  value: unknown,
): void {
  try {
    FiltersStore.set(key, value);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
}

function handleStoreGetFilters(event: IpcMainEvent, key: string): void {
  try {
    event.returnValue = FiltersStore.get(key);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
    event.returnValue = null;
  }
}

function handleStoreGetColors(event: IpcMainEvent, key: string): void {
  try {
    event.returnValue = ColorsStore.get(key);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
    event.returnValue = null;
  }
}

function handleStoreSetNotifiedTodoObjects(
  _: IpcMainEvent,
  value: unknown,
): void {
  try {
    NotificationsStore.set("notificationHashes", value);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
}

// ─── File handlers ──────────────────────────────────────────────────────────

function handleSetFile(event: IpcMainEvent, index: number): void {
  try {
    activateFile(index);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleRemoveFile(event: IpcMainEvent, index: number): void {
  try {
    const result = removeFile(index);
    event.reply("responseFromMainProcess", result);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

async function handleOpenFile(
  event: IpcMainEvent,
  setDoneFile: boolean,
  lineNumber?: number,
): Promise<void> {
  try {
    await openFile(setDoneFile || false, lineNumber);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

async function handleCreateFile(
  event: IpcMainEvent,
  setDoneFile: boolean,
  lineNumber?: number,
): Promise<void> {
  try {
    await createFile(setDoneFile || false, lineNumber);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleAddFile(
  event: IpcMainEvent,
  filePath: string,
  bookmark: string | null,
): void {
  try {
    const result = registerTodoFile(filePath, bookmark || null);
    event.reply("responseFromMainProcess", result);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

// ─── Data handlers ──────────────────────────────────────────────────────────

function handleUpdateAttributeFields(
  event: IpcMainEvent,
  lineNumber: number,
  string: string,
): void {
  try {
    const todoObject = createTodoObject(lineNumber, string);
    event.reply("updateAttributeFields", todoObject);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleDataRequest(event: IpcMainEvent, searchString: string): void {
  try {
    const requestedData = dataRequest(searchString);
    event.reply("requestData", requestedData);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function refreshRequestedData(event: IpcMainEvent): void {
  const requestedData = dataRequest(searchString);
  event.reply("requestData", requestedData);
}

function handleWriteTodoToFile(
  event: IpcMainEvent,
  lineNumber: number,
  content: string,
  isEditMode: boolean,
): void {
  try {
    writeSingleTodoToFile(lineNumber, content, isEditMode);
    refreshRequestedData(event);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleRemoveLineFromFile(
  event: IpcMainEvent,
  lineNumber: number,
): void {
  try {
    removeLineFromFile(lineNumber);
    refreshRequestedData(event);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleUpdateTodoObject(
  event: IpcMainEvent,
  lineNumber: number,
  string: string,
  attributeType: string,
  attributeValue: string,
  shouldWrite: boolean = true,
): void {
  try {
    const todoObject = createTodoObject(
      lineNumber,
      string,
      attributeType,
      attributeValue,
    );
    if (lineNumber >= 0 && shouldWrite) {
      writeSingleTodoToFile(lineNumber, todoObject.string, true);
      refreshRequestedData(event);
    }
    event.reply("updateTodoObject", todoObject);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

// ─── Archive handlers ─────────────────────────────────────────────────────

function handleArchiveTodos(event: IpcMainEvent): void {
  try {
    archiveTodos();
    refreshRequestedData(event);
    event.reply("responseFromMainProcess", {
      type: "archive",
      translationKey: "archive.success",
    });
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleArchiveSingleTodo(
  event: IpcMainEvent,
  lineNumber: number,
): void {
  try {
    archiveSingleTodo(lineNumber);
    refreshRequestedData(event);
    event.reply("responseFromMainProcess", {
      type: "archive",
      translationKey: "archive.success",
    });
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleMoveTodoToFile(
  event: IpcMainEvent,
  lineNumber: number,
  targetIndex: number,
): void {
  try {
    const targetFileName = moveTodoToFile(lineNumber, targetIndex);
    refreshRequestedData(event);
    event.reply("responseFromMainProcess", {
      type: "move",
      translationKey: "move.success",
      translationParams: { value: targetFileName },
    });
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleRequestArchive(event: IpcMainEvent, lineNumber?: number): void {
  try {
    checkArchiveReadiness(lineNumber);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

// ─── System handlers ─────────────────────────────────────────────────────

async function handleOpenInBrowser(
  event: IpcMainEvent,
  url: string,
): Promise<void> {
  try {
    await shell.openExternal(url);
  } catch (error) {
    if (error instanceof Error) {
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleSaveToClipboard(event: IpcMainEvent, content: string): void {
  try {
    clipboard.writeText(content);
    event.reply("responseFromMainProcess", {
      type: "clipboard",
      translationKey: "clipboard.copied",
      translationParams: { value: content },
    });
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleRevealInFileManager(_: IpcMainEvent, filePath: string): void {
  try {
    shell.showItemInFolder(path.normalize(filePath));
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
}

function handleAppGetVersion(event: IpcMainEvent): void {
  event.returnValue = app.getVersion();
}

function handlePomodoroFinished(
  event: IpcMainEvent,
  lineNumber: number,
  string: string,
): void {
  try {
    // Write only if the line is still the one the timer started from
    const current = linesInFile?.[lineNumber];
    if (current === undefined) return;
    if (
      createTodoObject(lineNumber, current).string !==
      createTodoObject(lineNumber, string).string
    )
      return;

    const finished = (createTodoObject(lineNumber, current).pm ?? 0) + 1;
    const updated = createTodoObject(
      lineNumber,
      current,
      "pm",
      String(finished),
    );
    writeSingleTodoToFile(lineNumber, updated.string, true);
    refreshRequestedData(event);

    // Shown once per finished pomodoro run; no hash de-duplication, each finish is a new event
    if (SettingsStore.get("notificationsAllowed")) {
      ShowNotification(
        i18n.t("pomodoro.endPrompt.headline"),
        i18n.t("pomodoro.overlay.running", { spent: finished }),
      );
    }
    event.reply("pomodoroFinished", updated);
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
}

// ─── Undo / redo handlers ────────────────────────────────────────────────

function restoreFromHistory(
  event: IpcMainEvent,
  direction: "undo" | "redo",
): void {
  try {
    const activeFile = getActiveFile();
    if (!activeFile) throw new Error("No active file found");

    // Throws if the file is gone, before anything is written
    const currentText = readFileContent(
      activeFile.todoFilePath,
      activeFile.todoFileBookmark,
    );

    const take = direction === "undo" ? takeUndo : takeRedo;
    const restoredText = take(activeFile.todoFilePath, currentText);

    if (restoredText === null) return;

    writeToFile(restoredText, activeFile.todoFilePath);
    refreshRequestedData(event);
    event.reply("responseFromMainProcess", {
      type: "undo",
      translationKey: direction === "undo" ? "undo.success" : "redo.success",
    });
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

function handleUndo(event: IpcMainEvent): void {
  restoreFromHistory(event, "undo");
}

function handleRedo(event: IpcMainEvent): void {
  restoreFromHistory(event, "redo");
}

// ─── Handler registry ────────────────────────────────────────────────────

function handleToggleTodoComplete(
  event: IpcMainEvent,
  lineNumber: number,
  todoString: string,
  completeState: boolean,
): void {
  try {
    // Completing a recurring todo writes twice; undo should revert both at once.
    runAsOneUndoStep(() => {
      const updatedString = changeCompleteState(todoString, completeState);
      writeSingleTodoToFile(lineNumber, updatedString, false);
    });
    refreshRequestedData(event);
  } catch (error) {
    if (error instanceof Error) {
      HandleError(error);
      event.reply("responseFromMainProcess", error);
    }
  }
}

export const ipcHandlers: IpcHandlerEntry[] = [
  {
    channel: "undo",
    handler: handleUndo,
  },
  {
    channel: "redo",
    handler: handleRedo,
  },
  {
    channel: "toggleTodoComplete",
    handler: handleToggleTodoComplete,
  },
  {
    channel: "appGetVersion",
    handler: handleAppGetVersion,
  },
  {
    channel: "storeGetConfig",
    handler: handleStoreGetConfig,
  },
  {
    channel: "storeSetConfig",
    handler: handleStoreSetConfig,
  },
  {
    channel: "storeSetFilters",
    handler: handleStoreSetFilters,
  },
  {
    channel: "storeGetFilters",
    handler: handleStoreGetFilters,
  },
  {
    channel: "storeGetColors",
    handler: handleStoreGetColors,
  },
  {
    channel: "storeSetNotifiedTodoObjects",
    handler: handleStoreSetNotifiedTodoObjects,
  },
  {
    channel: "setFile",
    handler: handleSetFile,
  },
  {
    channel: "removeFile",
    handler: handleRemoveFile,
  },
  {
    channel: "openFile",
    handler: handleOpenFile,
  },
  {
    channel: "createFile",
    handler: handleCreateFile,
  },
  {
    channel: "updateAttributeFields",
    handler: handleUpdateAttributeFields,
  },
  {
    channel: "openInBrowser",
    handler: handleOpenInBrowser,
  },
  {
    channel: "requestData",
    handler: handleDataRequest,
  },
  {
    channel: "writeSingleTodoToFile",
    handler: handleWriteTodoToFile,
  },
  {
    channel: "archiveTodos",
    handler: handleArchiveTodos,
  },
  {
    channel: "archiveSingleTodo",
    handler: handleArchiveSingleTodo,
  },
  {
    channel: "requestArchive",
    handler: handleRequestArchive,
  },
  {
    channel: "addFile",
    handler: handleAddFile,
  },
  {
    channel: "saveToClipboard",
    handler: handleSaveToClipboard,
  },
  {
    channel: "revealInFileManager",
    handler: handleRevealInFileManager,
  },
  {
    channel: "moveTodoToFile",
    handler: handleMoveTodoToFile,
  },
  {
    channel: "removeLineFromFile",
    handler: handleRemoveLineFromFile,
  },
  {
    channel: "updateTodoObject",
    handler: handleUpdateTodoObject,
  },
  {
    channel: "pomodoroFinished",
    handler: handlePomodoroFinished,
  },
  {
    channel: "renameFilterValue",
    handler: handleRenameFilterValue,
  },
  {
    channel: "deleteFilterValue",
    handler: handleDeleteFilterValue,
  },
];

export function registerAllHandlers(): void {
  for (const { channel, handler } of ipcHandlers) {
    ipcMain.on(channel, handler);
  }
}

export function unregisterAllHandlers(): void {
  for (const { channel, handler } of ipcHandlers) {
    ipcMain.removeListener(channel, handler);
  }
}

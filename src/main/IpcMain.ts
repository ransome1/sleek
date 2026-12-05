import { IpcMainEvent } from "electron";
import { getActiveFile } from "./File/Active.js";
import {
  renameAttributeValue,
  deleteAttributeValue,
} from "./DataRequest/AttributeModifier.js";
import { linesInFile } from "./DataRequest/CreateTodoObjects.js";
import { writeActiveTodoFile } from "./File/Write.js";
import { HandleError } from "./Shared.js";

export function handleRenameFilterValue(
  event: IpcMainEvent,
  attrType: string,
  oldValue: string,
  newValue: string,
): void {
  try {
    const activeFile = getActiveFile();
    if (!activeFile) throw new Error("No active file");

    const previousText = linesInFile.join("\n");
    const { count } = renameAttributeValue(
      linesInFile,
      attrType,
      oldValue,
      newValue,
    );

    if (count === 0) {
      event.reply("responseFromMainProcess", {
        type: "notFound",
        value: oldValue,
      });
      return;
    }

    writeActiveTodoFile(
      activeFile.todoFilePath,
      previousText,
      linesInFile.join("\n"),
    );
    event.reply("responseFromMainProcess", {
      type: "rename",
      attrType,
      oldValue,
      newValue,
      count,
    });
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
}

export function handleDeleteFilterValue(
  event: IpcMainEvent,
  attrType: string,
  valueToDelete: string,
): void {
  try {
    const activeFile = getActiveFile();
    if (!activeFile) throw new Error("No active file");

    const previousText = linesInFile.join("\n");
    const { count } = deleteAttributeValue(
      linesInFile,
      attrType,
      valueToDelete,
    );

    if (count === 0) {
      event.reply("responseFromMainProcess", {
        type: "notFound",
        value: valueToDelete,
      });
      return;
    }

    writeActiveTodoFile(
      activeFile.todoFilePath,
      previousText,
      linesInFile.join("\n"),
    );
    event.reply("responseFromMainProcess", {
      type: "delete",
      attrType,
      value: valueToDelete,
      count,
    });
  } catch (error) {
    if (error instanceof Error) HandleError(error);
  }
}

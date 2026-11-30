import { getActiveFile } from "./Active";
import { readFileContent } from "./File";
import { writeToFile } from "./Write";
import { mainWindow } from "../index";
import i18n from "../i18n";
import { SettingsStore } from "../Stores";
import { File } from "@sleek-types";

const COMPLETION_MARKER = "x ";

function checkArchiveReadiness(lineNumber?: number): void {
  const activeFile: File | null = getActiveFile();
  if (!activeFile) {
    throw new Error(i18n.t("archive.error.todoFileNotDefined"));
  }
  mainWindow!.webContents.send(
    "triggerArchiving",
    Boolean(activeFile?.doneFilePath),
    lineNumber,
  );
}

function isCompleted(line: string): boolean {
  return line.startsWith(COMPLETION_MARKER);
}

function filterByCompletion(content: string, complete: boolean): string {
  return content
    .split("\n")
    .filter((line) => (complete ? isCompleted(line) : !isCompleted(line)))
    .join("\n");
}

function archiveTodos(): string {
  const activeFile = getActiveFile();
  validateArchivingPrerequisites(activeFile);

  // Read todo file only once
  const todoContent: string = readFileContent(
    activeFile.todoFilePath,
    activeFile.todoFileBookmark,
  );

  // Split into completed and uncompleted in memory
  const completedTodos = filterByCompletion(todoContent, true);
  const uncompletedTodos = filterByCompletion(todoContent, false);

  if (!completedTodos.trim()) {
    throw new Error(i18n.t("archive.error.noCompletedTodosFound"));
  }

  const todosFromDoneFile: string = readFileContent(
    activeFile.doneFilePath,
    activeFile.doneFileBookmark,
  );

  // Only write a new line when file is not empty and does not already end with a new line
  const trim = todosFromDoneFile.trim();
  const separator = trim ? "\n" : "";
  const contentForDoneFile = trim
    ? `${trim}${separator}${completedTodos}`
    : completedTodos;

  // Use safe write with atomic operations and backup
  writeToFile(contentForDoneFile, activeFile.doneFilePath);
  writeToFile(uncompletedTodos, activeFile.todoFilePath);

  return i18n.t("archive.success");
}

function moveLineToFile(
  lineNumber: number,
  activeFile: File,
  targetFilePath: string,
  targetFileBookmark: string | null,
): void {
  // Read todo file
  const todoContent: string = readFileContent(
    activeFile.todoFilePath,
    activeFile.todoFileBookmark,
  );
  const todoLines = todoContent
    .split(/[\r\n]+/)
    .filter((line) => line.trim() !== "");

  // Read target file
  const todosFromTargetFile: string = readFileContent(
    targetFilePath,
    targetFileBookmark,
  );

  const lineToMove = todoLines[lineNumber];
  if (lineToMove === undefined) {
    throw new Error(`Todo line ${lineNumber} not found`);
  }

  // Only write a new line when file is not empty and does not already end with a new line
  const trim = todosFromTargetFile.trim();
  const separator = trim ? "\n" : "";
  const contentForTargetFile = trim
    ? `${trim}${separator}${lineToMove}`
    : lineToMove;
  writeToFile(contentForTargetFile, targetFilePath);

  todoLines.splice(lineNumber, 1);
  writeToFile(todoLines.join("\n"), activeFile.todoFilePath);
}

function archiveSingleTodo(lineNumber: number): string {
  const activeFile = getActiveFile();
  validateArchivingPrerequisites(activeFile);

  moveLineToFile(
    lineNumber,
    activeFile,
    activeFile.doneFilePath,
    activeFile.doneFileBookmark,
  );

  return i18n.t("archive.success");
}

function moveTodoToFile(lineNumber: number, targetIndex: number): string {
  const activeFile = getActiveFile();
  if (!activeFile) {
    throw new Error(i18n.t("archive.error.todoFileNotDefined"));
  }

  const files = SettingsStore.get("files") as File[];
  const targetFile = files?.[targetIndex];
  if (!targetFile || targetFile.active) {
    throw new Error(`Invalid target file index ${targetIndex}`);
  }

  moveLineToFile(
    lineNumber,
    activeFile,
    targetFile.todoFilePath,
    targetFile.todoFileBookmark,
  );

  return targetFile.todoFileName;
}

function validateArchivingPrerequisites(
  activeFile: File | null,
): asserts activeFile is File & { doneFilePath: string } {
  if (!activeFile) {
    throw new Error(i18n.t("archive.error.todoFileNotDefined"));
  }

  if (!activeFile.doneFilePath) {
    throw new Error(i18n.t("archive.error.archivingFileNotDefined"));
  }
}

export {
  archiveTodos,
  archiveSingleTodo,
  moveTodoToFile,
  checkArchiveReadiness,
};

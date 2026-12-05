import { SettingsStore } from "../Stores";

/**
 * In-memory undo/redo history for the active todo file.
 *
 * Each entry is the complete text of the file at one point in time. sleek
 * remembers the text it wrote last (`lastWrittenText`). If the file on disk
 * differs from that text, something else changed it, and the history is
 * dropped so an undo can never wipe out outside changes.
 */

let historyFilePath: string | null = null;
let lastWrittenText: string | null = null;
let undoList: string[] = [];
let redoList: string[] = [];

let isGroupingWrites = false;
let hasRecordedInGroup = false;

// Matches how the todo file is read (see createTodoObjects): line endings
// and blank lines do not count as a difference.
const normalizeText = (text: string): string =>
  text
    .split(/[\r\n]+/)
    .filter((line) => line.trim() !== "")
    .join("\n");

const getLimit = (): number => SettingsStore.get("undoHistoryLimit");

const trimToLimit = (list: string[]): void => {
  const excess = list.length - getLimit();
  if (excess > 0) list.splice(0, excess);
};

const clearUndoHistory = (): void => {
  historyFilePath = null;
  lastWrittenText = null;
  undoList = [];
  redoList = [];
};

/**
 * Runs several writes so that they count as one undo step.
 */
const runAsOneUndoStep = <T>(action: () => T): T => {
  isGroupingWrites = true;
  hasRecordedInGroup = false;
  try {
    return action();
  } finally {
    isGroupingWrites = false;
    hasRecordedInGroup = false;
  }
};

const recordWrite = (
  filePath: string,
  previousText: string,
  writtenText: string,
): void => {
  if (getLimit() <= 0) {
    clearUndoHistory();
    return;
  }

  if (isGroupingWrites && hasRecordedInGroup) {
    lastWrittenText = normalizeText(writtenText);
    return;
  }

  const previous = normalizeText(previousText);
  if (filePath !== historyFilePath || previous !== lastWrittenText) {
    clearUndoHistory();
    historyFilePath = filePath;
  }

  undoList.push(previous);
  redoList = [];
  lastWrittenText = normalizeText(writtenText);
  trimToLimit(undoList);
  hasRecordedInGroup = true;
};

const takeFromList = (
  source: "undo" | "redo",
  filePath: string,
  currentDiskText: string,
): string | null => {
  const isUndo = source === "undo";
  const sourceList = isUndo ? undoList : redoList;
  const targetList = isUndo ? redoList : undoList;

  if (
    filePath !== historyFilePath ||
    lastWrittenText === null ||
    normalizeText(currentDiskText) !== lastWrittenText
  ) {
    clearUndoHistory();
    return null;
  }

  const restoredText = sourceList.pop();
  if (restoredText === undefined) return null;

  targetList.push(lastWrittenText);
  trimToLimit(targetList);
  lastWrittenText = restoredText;
  return restoredText;
};

const takeUndo = (filePath: string, currentDiskText: string): string | null =>
  takeFromList("undo", filePath, currentDiskText);

const takeRedo = (filePath: string, currentDiskText: string): string | null =>
  takeFromList("redo", filePath, currentDiskText);

export { recordWrite, takeUndo, takeRedo, clearUndoHistory, runAsOneUndoStep };

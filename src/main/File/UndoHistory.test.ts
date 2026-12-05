import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearUndoHistory,
  recordWrite,
  runAsOneUndoStep,
  takeRedo,
  takeUndo,
} from "./UndoHistory";

const mocks = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("../Stores", () => ({
  SettingsStore: { get: mocks.get },
}));

const filePath = "/todos/todo.txt";

describe("UndoHistory", () => {
  beforeEach(() => {
    clearUndoHistory();
    mocks.get.mockReturnValue(10);
  });

  it("should return the previous text on undo", () => {
    recordWrite(filePath, "a", "a\nb");
    expect(takeUndo(filePath, "a\nb\n")).toBe("a");
  });

  it("should return null when there is nothing to undo or redo", () => {
    expect(takeUndo(filePath, "a")).toBeNull();
    expect(takeRedo(filePath, "a")).toBeNull();
  });

  it("should keep at most the limit of undo steps", () => {
    mocks.get.mockReturnValue(2);
    recordWrite(filePath, "1", "2");
    recordWrite(filePath, "2", "3");
    recordWrite(filePath, "3", "4");
    expect(takeUndo(filePath, "4")).toBe("3");
    expect(takeUndo(filePath, "3")).toBe("2");
    expect(takeUndo(filePath, "2")).toBeNull();
  });

  it("should record nothing when the limit is 0", () => {
    mocks.get.mockReturnValue(0);
    recordWrite(filePath, "a", "b");
    expect(takeUndo(filePath, "b")).toBeNull();
  });

  it("should clear the history when the file changes", () => {
    recordWrite(filePath, "a", "b");
    recordWrite("/other.txt", "x", "y");
    expect(takeUndo(filePath, "b")).toBeNull();
    expect(takeUndo("/other.txt", "y")).toBeNull();
  });

  it("should clear the history when the file changed outside sleek between two writes", () => {
    recordWrite(filePath, "a", "b");
    recordWrite(filePath, "b + outside edit", "c");
    expect(takeUndo(filePath, "c")).toBe("b + outside edit");
    expect(takeUndo(filePath, "b + outside edit")).toBeNull();
  });

  it("should clear the history when the file changed outside sleek before undo", () => {
    recordWrite(filePath, "a", "b");
    expect(takeUndo(filePath, "edited elsewhere")).toBeNull();
    expect(takeUndo(filePath, "b")).toBeNull();
  });

  it("should clear the redo list on a new write", () => {
    recordWrite(filePath, "a", "b");
    takeUndo(filePath, "b");
    recordWrite(filePath, "a", "c");
    expect(takeRedo(filePath, "c")).toBeNull();
  });

  it("should return the exact text on redo", () => {
    recordWrite(filePath, "a", "a\nb");
    takeUndo(filePath, "a\nb");
    expect(takeRedo(filePath, "a")).toBe("a\nb");
  });

  it("should treat several writes in one group as one step", () => {
    recordWrite(filePath, "0", "1");
    runAsOneUndoStep(() => {
      recordWrite(filePath, "1", "2");
      recordWrite(filePath, "2", "3");
    });
    expect(takeUndo(filePath, "3")).toBe("1");
    expect(takeUndo(filePath, "1")).toBe("0");
  });
});

import { expect, describe, it, vi, beforeEach } from "vitest";
import { getActiveFile } from "./Active";
import { SettingsStore } from "../Stores";
import { File } from "@sleek-types";

vi.mock("../Stores", () => ({
  SettingsStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

function createFiles(): File[] {
  return [
    {
      active: false,
      todoFileName: "todo.txt",
      todoFilePath: "/test/todo.txt",
      todoFileBookmark: null,
      doneFilePath: null,
      doneFileBookmark: null,
    },
    {
      active: true,
      todoFileName: "work.txt",
      todoFilePath: "/test/work.txt",
      todoFileBookmark: null,
      doneFilePath: null,
      doneFileBookmark: null,
    },
  ];
}

describe("getActiveFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return null when files is undefined", () => {
    vi.mocked(SettingsStore.get).mockReturnValue(undefined);

    expect(getActiveFile()).toBeNull();
  });

  it("should return null when files is empty", () => {
    vi.mocked(SettingsStore.get).mockReturnValue([]);

    expect(getActiveFile()).toBeNull();
  });

  it("should return the active file", () => {
    const files = createFiles();
    vi.mocked(SettingsStore.get).mockReturnValue(files);

    expect(getActiveFile()).toEqual(files[1]);
  });
});

import { expect, describe, it, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import { writeToFile } from "./Write";
import { SettingsStore } from "../Stores";

vi.mock("fs", () => ({
  default: {
    writeFileSync: vi.fn(),
    existsSync: vi.fn(),
    copyFileSync: vi.fn(),
    renameSync: vi.fn(),
    unlinkSync: vi.fn(),
  },
}));

vi.mock("../Stores", () => ({
  SettingsStore: {
    get: vi.fn(),
  },
}));

vi.mock("./FolderAccess", () => ({
  startAccessForPath: vi.fn(),
}));

vi.mock("./Active", () => ({
  getActiveFile: vi.fn(),
}));

vi.mock("../DataRequest/CreateTodoObjects", () => ({
  linesInFile: [],
}));

vi.mock("../Date", () => ({
  replaceSpeakingDatesWithAbsoluteDates: vi.fn(),
}));

vi.mock("../Shared", () => ({
  lineBreakPlaceholder: "{{lineBreak}}",
}));

const testFilePath = "/test/todo.txt";
const testTempFilePath = "/test/todo.txt.tmp";
const testBackupFilePath = "/test/todo.txt.bak";

function setMas(value: boolean): void {
  Object.defineProperty(process, "mas", {
    value,
    configurable: true,
    writable: true,
  });
}

describe("writeToFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setMas(false);
    vi.mocked(fs.existsSync).mockImplementation(
      (path) => path === testFilePath || path === testTempFilePath,
    );
  });

  afterEach(() => {
    delete (process as { mas?: boolean }).mas;
  });

  it("should write to a temporary file and swap it in when safe writes are enabled", () => {
    vi.mocked(SettingsStore.get).mockImplementation((key: string) =>
      key === "enableSafeWrites" ? true : undefined,
    );

    writeToFile("todo1\ntodo2", testFilePath);

    expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      testTempFilePath,
      "todo1\ntodo2\n",
      "utf-8",
    );
    expect(fs.copyFileSync).toHaveBeenCalledWith(
      testFilePath,
      testBackupFilePath,
    );
    expect(fs.renameSync).toHaveBeenCalledWith(testTempFilePath, testFilePath);
    expect(fs.writeFileSync).not.toHaveBeenCalledWith(
      testFilePath,
      expect.anything(),
      expect.anything(),
    );
  });

  it("should write directly to the file when safe writes are disabled", () => {
    vi.mocked(SettingsStore.get).mockImplementation((key: string) =>
      key === "enableSafeWrites" ? false : undefined,
    );

    writeToFile("todo1\ntodo2", testFilePath);

    expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      testFilePath,
      "todo1\ntodo2\n",
      "utf-8",
    );
    expect(fs.renameSync).not.toHaveBeenCalled();
    expect(fs.copyFileSync).not.toHaveBeenCalled();
  });

  it("should write directly to the file when running in the Mac App Store build even if safe writes are enabled", () => {
    setMas(true);
    vi.mocked(SettingsStore.get).mockImplementation((key: string) =>
      key === "enableSafeWrites" ? true : undefined,
    );

    writeToFile("todo1\ntodo2", testFilePath);

    expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      testFilePath,
      "todo1\ntodo2\n",
      "utf-8",
    );
    expect(fs.renameSync).not.toHaveBeenCalled();
    expect(fs.copyFileSync).not.toHaveBeenCalled();
  });
});

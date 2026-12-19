import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IpcMainEvent } from "electron";
import { ipcHandlers } from "./IpcHandlers";

const mocks = vi.hoisted(() => ({
  archiveTodos: vi.fn(),
  changeCompleteState: vi.fn(),
  createTodoObject: vi.fn(),
  dataRequest: vi.fn(),
  handleError: vi.fn(),
  removeLineFromFile: vi.fn(),
  writeSingleTodoToFile: vi.fn(),
  writeToFile: vi.fn(),
  readFileContent: vi.fn(),
  showNotification: vi.fn(),
  notificationsAllowed: true,
  settingsGet: vi.fn(),
  getActiveFile: vi.fn(),
  takeUndo: vi.fn(),
  takeRedo: vi.fn(),
  linesInFile: [] as string[],
}));

vi.mock("electron", () => ({
  clipboard: {
    writeText: vi.fn(),
  },
  ipcMain: {
    on: vi.fn(),
    removeListener: vi.fn(),
  },
  shell: {
    openExternal: vi.fn(),
    showItemInFolder: vi.fn(),
  },
}));

vi.mock("./DataRequest/ChangeCompleteState", () => ({
  changeCompleteState: mocks.changeCompleteState,
}));

vi.mock("./Stores", () => ({
  ColorsStore: {},
  FiltersStore: {},
  NotificationsStore: {},
  SettingsStore: { get: mocks.settingsGet },
}));

vi.mock("./DataRequest/DataRequest", () => ({
  dataRequest: mocks.dataRequest,
  searchString: "active search",
}));

vi.mock("./DataRequest/CreateTodoObjects", () => ({
  createTodoObject: mocks.createTodoObject,
  linesInFile: mocks.linesInFile,
}));

vi.mock("./File/Write", () => ({
  removeLineFromFile: mocks.removeLineFromFile,
  writeSingleTodoToFile: mocks.writeSingleTodoToFile,
  writeToFile: mocks.writeToFile,
}));

vi.mock("./File/UndoHistory", () => ({
  takeUndo: mocks.takeUndo,
  takeRedo: mocks.takeRedo,
  runAsOneUndoStep: (action: () => unknown) => action(),
}));

vi.mock("./File/Active", () => ({
  getActiveFile: mocks.getActiveFile,
}));

vi.mock("./File/Archive", () => ({
  archiveTodos: mocks.archiveTodos,
  checkArchiveReadiness: vi.fn(),
}));

vi.mock("./File/File", () => ({
  activateFile: vi.fn(),
  registerTodoFile: vi.fn(),
  removeFile: vi.fn(),
  readFileContent: mocks.readFileContent,
}));

vi.mock("./File/Dialog", () => ({
  createFile: vi.fn(),
  openFile: vi.fn(),
}));

vi.mock("./Shared", () => ({
  HandleError: mocks.handleError,
}));

vi.mock("./Notifications", () => ({
  ShowNotification: mocks.showNotification,
}));

vi.mock("./i18n", () => ({
  default: {
    t: vi.fn((key: string, options?: { spent: number }) => {
      switch (key) {
        case "pomodoro.endPrompt.headline":
          return "Pomodoro timer";
        case "pomodoro.overlay.running":
          return `Pomodori spent on this task: ${options?.spent}`;
        default:
          return key;
      }
    }),
  },
}));

vi.mock("./IpcMain", () => ({
  handleDeleteFilterValue: vi.fn(),
  handleRenameFilterValue: vi.fn(),
}));

const handlers = Object.fromEntries(
  ipcHandlers.map(({ channel, handler }) => [channel, handler]),
);

function createEvent(): IpcMainEvent {
  return {
    reply: vi.fn(),
  } as unknown as IpcMainEvent;
}

describe("mutation IPC handlers", () => {
  const requestedData = { todoData: [] };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.archiveTodos.mockReturnValue("Archived");
    mocks.changeCompleteState.mockReturnValue("x Todo");
    mocks.createTodoObject.mockReturnValue({
      lineNumber: 2,
      string: "Todo due:2026-08-01",
    });
    mocks.dataRequest.mockReturnValue(requestedData);
  });

  it.each([
    {
      name: "adding a todo",
      channel: "writeSingleTodoToFile",
      args: [-1, "New todo", false],
      mutation: mocks.writeSingleTodoToFile,
    },
    {
      name: "editing a todo",
      channel: "writeSingleTodoToFile",
      args: [2, "Edited todo", true],
      mutation: mocks.writeSingleTodoToFile,
    },
    {
      name: "deleting a todo",
      channel: "removeLineFromFile",
      args: [2],
      mutation: mocks.removeLineFromFile,
    },
    {
      name: "archiving todos",
      channel: "archiveTodos",
      args: [],
      mutation: mocks.archiveTodos,
    },
  ])("refreshes requested data after $name", ({ channel, args, mutation }) => {
    const event = createEvent();

    handlers[channel](event, ...args);

    expect(mutation).toHaveBeenCalled();
    expect(mocks.dataRequest).toHaveBeenCalledWith("active search");
    expect(event.reply).toHaveBeenCalledWith("requestData", requestedData);
    expect(mutation.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.dataRequest.mock.invocationCallOrder[0],
    );
  });

  it("refreshes after persisting a todo object update", () => {
    const event = createEvent();

    handlers.updateTodoObject(event, 2, "Todo", "due", "2026-08-01");

    expect(mocks.writeSingleTodoToFile).toHaveBeenCalledWith(
      2,
      "Todo due:2026-08-01",
      true,
    );
    expect(mocks.dataRequest).toHaveBeenCalledWith("active search");
    expect(event.reply).toHaveBeenCalledWith("requestData", requestedData);
    expect(event.reply).toHaveBeenCalledWith("updateTodoObject", {
      lineNumber: 2,
      string: "Todo due:2026-08-01",
    });
  });

  describe("pomodoroFinished", () => {
    // Minimal stand-in for the parser: the pm:N token and the line text
    const fakeCreateTodoObject = (
      lineNumber: number,
      string: string,
      type?: string,
      value?: string,
    ) => {
      let text = string;
      if (type === "pm") text = `${text.replace(/ pm:\d+/, "")} pm:${value}`;
      const match = text.match(/pm:(\d+)/);
      return {
        lineNumber,
        string: text,
        pm: match ? parseInt(match[1], 10) : null,
      };
    };

    beforeEach(() => {
      mocks.notificationsAllowed = true;
      mocks.settingsGet.mockImplementation((key: string) =>
        key === "notificationsAllowed" ? mocks.notificationsAllowed : undefined,
      );
      mocks.createTodoObject.mockImplementation(fakeCreateTodoObject);
      mocks.linesInFile.length = 0;
      mocks.linesInFile.push("first", "Task pm:2");
    });

    it("writes N+1, refreshes, notifies and replies when the line matches", () => {
      const event = createEvent();
      handlers.pomodoroFinished(event, 1, "Task pm:2");

      expect(mocks.writeSingleTodoToFile).toHaveBeenCalledWith(
        1,
        "Task pm:3",
        true,
      );
      expect(mocks.dataRequest).toHaveBeenCalledWith("active search");
      expect(event.reply).toHaveBeenCalledWith("requestData", requestedData);
      expect(mocks.settingsGet).toHaveBeenCalledWith("notificationsAllowed");
      expect(mocks.showNotification).toHaveBeenCalledTimes(1);
      expect(mocks.showNotification).toHaveBeenCalledWith(
        "Pomodoro timer",
        "Pomodori spent on this task: 3",
      );
      expect(event.reply).toHaveBeenCalledWith("pomodoroFinished", {
        lineNumber: 1,
        string: "Task pm:3",
        pm: 3,
      });
      expect(
        mocks.writeSingleTodoToFile.mock.invocationCallOrder[0],
      ).toBeLessThan(mocks.showNotification.mock.invocationCallOrder[0]);
    });

    it("writes pm:1 when the line has no pm yet", () => {
      mocks.linesInFile[1] = "Task";
      handlers.pomodoroFinished(createEvent(), 1, "Task");

      expect(mocks.writeSingleTodoToFile).toHaveBeenCalledWith(
        1,
        "Task pm:1",
        true,
      );
    });

    it("writes nothing, sends nothing and shows nothing when the text differs", () => {
      const event = createEvent();
      handlers.pomodoroFinished(event, 1, "Other task pm:2");

      expect(mocks.writeSingleTodoToFile).not.toHaveBeenCalled();
      expect(mocks.showNotification).not.toHaveBeenCalled();
      expect(event.reply).not.toHaveBeenCalled();
    });

    it("writes nothing when the line number is out of range", () => {
      const event = createEvent();
      handlers.pomodoroFinished(event, 7, "Task pm:2");

      expect(mocks.writeSingleTodoToFile).not.toHaveBeenCalled();
      expect(mocks.showNotification).not.toHaveBeenCalled();
      expect(event.reply).not.toHaveBeenCalled();
    });

    it("still writes but shows no notification when notificationsAllowed is false", () => {
      mocks.notificationsAllowed = false;
      const event = createEvent();
      handlers.pomodoroFinished(event, 1, "Task pm:2");

      expect(mocks.writeSingleTodoToFile).toHaveBeenCalledWith(
        1,
        "Task pm:3",
        true,
      );
      expect(mocks.showNotification).not.toHaveBeenCalled();
      expect(event.reply).toHaveBeenCalledWith(
        "pomodoroFinished",
        expect.objectContaining({ pm: 3 }),
      );
    });
  });
  it("refreshes after persisting the final completion state", () => {
    const event = createEvent();

    handlers.toggleTodoComplete(event, 2, "Todo rec:1w", true);

    expect(mocks.changeCompleteState).toHaveBeenCalledWith("Todo rec:1w", true);
    expect(mocks.writeSingleTodoToFile).toHaveBeenCalledWith(
      2,
      "x Todo",
      false,
    );
    expect(mocks.dataRequest).toHaveBeenCalledWith("active search");
    expect(event.reply).toHaveBeenCalledWith("requestData", requestedData);
    expect(
      mocks.writeSingleTodoToFile.mock.invocationCallOrder[0],
    ).toBeLessThan(mocks.dataRequest.mock.invocationCallOrder[0]);
  });

  it("reports mutation errors without refreshing requested data", () => {
    const event = createEvent();
    const error = new Error("write failed");
    mocks.removeLineFromFile.mockImplementationOnce(() => {
      throw error;
    });

    handlers.removeLineFromFile(event, 2);

    expect(mocks.handleError).toHaveBeenCalledWith(error);
    expect(event.reply).toHaveBeenCalledWith("responseFromMainProcess", error);
    expect(mocks.dataRequest).not.toHaveBeenCalled();
    expect(event.reply).not.toHaveBeenCalledWith(
      "requestData",
      expect.anything(),
    );
  });

  it("reports refresh errors without emitting stale requested data", () => {
    const event = createEvent();
    const error = new Error("read failed");
    mocks.dataRequest.mockImplementationOnce(() => {
      throw error;
    });

    handlers.writeSingleTodoToFile(event, 2, "Edited todo", true);

    expect(mocks.writeSingleTodoToFile).toHaveBeenCalled();
    expect(mocks.handleError).toHaveBeenCalledWith(error);
    expect(event.reply).toHaveBeenCalledWith("responseFromMainProcess", error);
    expect(event.reply).not.toHaveBeenCalledWith(
      "requestData",
      expect.anything(),
    );
  });
});

describe("undo and redo IPC handlers", () => {
  const activeFile = {
    todoFilePath: "/todos/todo.txt",
    todoFileBookmark: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getActiveFile.mockReturnValue(activeFile);
    mocks.readFileContent.mockReturnValue("current");
    mocks.dataRequest.mockReturnValue({ todoData: [] });
  });

  it("does nothing visible when there is nothing to undo", () => {
    const event = createEvent();
    mocks.takeUndo.mockReturnValue(null);

    handlers.undo(event);

    expect(mocks.takeUndo).toHaveBeenCalledWith("/todos/todo.txt", "current");
    expect(mocks.writeToFile).not.toHaveBeenCalled();
    expect(mocks.dataRequest).not.toHaveBeenCalled();
    expect(event.reply).not.toHaveBeenCalled();
  });

  it("does nothing visible when there is nothing to redo", () => {
    const event = createEvent();
    mocks.takeRedo.mockReturnValue(null);

    handlers.redo(event);

    expect(mocks.takeRedo).toHaveBeenCalledWith("/todos/todo.txt", "current");
    expect(mocks.writeToFile).not.toHaveBeenCalled();
    expect(mocks.dataRequest).not.toHaveBeenCalled();
    expect(event.reply).not.toHaveBeenCalled();
  });

  it("restores the previous text, refreshes data and reports success on undo", () => {
    const event = createEvent();
    mocks.takeUndo.mockReturnValue("previous");

    handlers.undo(event);

    expect(mocks.writeToFile).toHaveBeenCalledWith(
      "previous",
      "/todos/todo.txt",
    );
    expect(mocks.dataRequest).toHaveBeenCalledWith("active search");
    expect(event.reply).toHaveBeenCalledWith("requestData", {
      todoData: [],
    });
    expect(event.reply).toHaveBeenCalledWith("responseFromMainProcess", {
      type: "undo",
      translationKey: "undo.success",
    });
  });

  it("reports success on redo", () => {
    const event = createEvent();
    mocks.takeRedo.mockReturnValue("next");

    handlers.redo(event);

    expect(mocks.writeToFile).toHaveBeenCalledWith("next", "/todos/todo.txt");
    expect(event.reply).toHaveBeenCalledWith("responseFromMainProcess", {
      type: "undo",
      translationKey: "redo.success",
    });
  });

  it("reports an error and never writes when the file is missing", () => {
    const event = createEvent();
    const error = new Error("Failed to read file");
    mocks.readFileContent.mockImplementation(() => {
      throw error;
    });

    handlers.undo(event);

    expect(mocks.handleError).toHaveBeenCalledWith(error);
    expect(mocks.takeUndo).not.toHaveBeenCalled();
    expect(mocks.writeToFile).not.toHaveBeenCalled();
    expect(event.reply).toHaveBeenCalledWith("responseFromMainProcess", error);
  });
});

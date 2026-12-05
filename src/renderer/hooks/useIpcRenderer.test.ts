import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";
import { useIpcRenderer } from "./useIpcRenderer";
import type { UseIpcRendererProps } from "./useIpcRenderer";

const { tMock } = vi.hoisted(() => ({ tMock: vi.fn((key: string) => key) }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: tMock }),
}));

const { ipcRenderer } = window.api;

type Listener = (...args: unknown[]) => void;

const listeners = new Map<string, Listener>();
const unsubscribeMocks: ReturnType<typeof vi.fn>[] = [];

const createProps = (): UseIpcRendererProps => ({
  onTodoData: vi.fn(),
  onTodoDialog: vi.fn(),
  onNotification: vi.fn(),
  setSettings: vi.fn(),
  setIsSettingsOpen: vi.fn(),
});

const emit = (channel: string, ...args: unknown[]): void => {
  const listener = listeners.get(channel);
  if (!listener) throw new Error(`No listener for ${channel}`);
  act(() => {
    listener(...args);
  });
};

const renderIpcHook = (props: UseIpcRendererProps) =>
  renderHook((hookProps: UseIpcRendererProps) => useIpcRenderer(hookProps), {
    initialProps: props,
  });

beforeEach(() => {
  listeners.clear();
  unsubscribeMocks.length = 0;
  tMock.mockClear();
  vi.mocked(ipcRenderer.on).mockReset();
  vi.mocked(ipcRenderer.on).mockImplementation(
    (channel: string, listener: Listener) => {
      listeners.set(channel, listener);
      const unsubscribe = vi.fn();
      unsubscribeMocks.push(unsubscribe);
      return unsubscribe;
    },
  );
});

describe("useIpcRenderer", () => {
  it("should register a listener for each main process channel synchronously on mount", () => {
    renderIpcHook(createProps());

    expect([...listeners.keys()].sort()).toEqual(
      [
        "isSettingsOpen",
        "requestData",
        "responseFromMainProcess",
        "settingsChanged",
        "updateAttributeFields",
        "updateTodoObject",
      ].sort(),
    );
  });

  it("should unsubscribe all six listeners on unmount", () => {
    const { unmount } = renderIpcHook(createProps());
    expect(unsubscribeMocks).toHaveLength(6);

    unmount();

    unsubscribeMocks.forEach((unsubscribe) => {
      expect(unsubscribe).toHaveBeenCalledTimes(1);
    });
  });

  it("should resubscribe listeners when a callback prop changes", () => {
    const props = createProps();
    const { rerender } = renderIpcHook(props);

    rerender({ ...props, onNotification: vi.fn() });

    expect(ipcRenderer.on).toHaveBeenCalledTimes(12);
    unsubscribeMocks.slice(0, 6).forEach((unsubscribe) => {
      expect(unsubscribe).toHaveBeenCalledTimes(1);
    });
  });

  describe("undo", () => {
    it.each(["undo.success", "redo.success"])(
      "should show a success snackbar for %s",
      (translationKey) => {
        const props = createProps();
        renderIpcHook(props);

        emit("responseFromMainProcess", { type: "undo", translationKey });

        expect(props.onNotification).toHaveBeenCalledWith({
          type: "show",
          severity: "success",
          content: translationKey,
        });
      },
    );
  });

  describe("requestData", () => {
    it("should dispatch the received data once", () => {
      const props = createProps();
      renderIpcHook(props);
      const data = {
        headers: { availableObjects: 2 },
        attributes: { contexts: [] },
        filters: { contexts: [] },
        hiddenCategories: ["contexts"],
        todoData: { group: [] },
      };

      emit("requestData", data);

      expect(props.onTodoData).toHaveBeenCalledTimes(1);
      expect(props.onTodoData).toHaveBeenCalledWith({
        type: "received",
        requestedData: data,
      });
    });

    it("should dispatch a null response unchanged", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("requestData", null);

      expect(props.onTodoData).toHaveBeenCalledWith({
        type: "received",
        requestedData: null,
      });
    });
  });

  describe("updateAttributeFields", () => {
    it("should set attribute fields when a todo object is sent", () => {
      const props = createProps();
      renderIpcHook(props);
      const todoObject = { text: "a" };

      emit("updateAttributeFields", todoObject);

      expect(props.onTodoDialog).toHaveBeenCalledWith({
        type: "setAttributeFields",
        attributeFields: todoObject,
      });
    });

    it("should not set attribute fields when the todo object is empty", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("updateAttributeFields", null);

      expect(props.onTodoDialog).not.toHaveBeenCalled();
    });
  });

  it("should set the todo object when updateTodoObject is received", () => {
    const props = createProps();
    renderIpcHook(props);
    const todoObject = { text: "b" };

    emit("updateTodoObject", todoObject);

    expect(props.onTodoDialog).toHaveBeenCalledWith({
      type: "setTodoObject",
      todoObject,
    });
  });

  it("should set settings when settingsChanged is received", () => {
    const props = createProps();
    renderIpcHook(props);
    const settings = { language: "en" };

    emit("settingsChanged", settings);

    expect(props.setSettings).toHaveBeenCalledWith(settings);
  });

  it("should set the settings open state when isSettingsOpen is received", () => {
    const props = createProps();
    renderIpcHook(props);

    emit("isSettingsOpen", true);

    expect(props.setIsSettingsOpen).toHaveBeenCalledWith(true);
  });

  describe("responseFromMainProcess", () => {
    it("should show an error notification and log an Error response", () => {
      const props = createProps();
      const consoleErrorSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      renderIpcHook(props);
      const error = new Error("boom");

      emit("responseFromMainProcess", error);

      expect(props.onNotification).toHaveBeenCalledWith({
        type: "show",
        severity: "error",
        content: "boom",
      });
      expect(consoleErrorSpy).toHaveBeenCalledWith(error);
      consoleErrorSpy.mockRestore();
    });

    it("should show a success notification for a rename response", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("responseFromMainProcess", {
        type: "rename",
        attrType: "contexts",
        oldValue: "@a",
        newValue: "@b",
        count: 3,
      });

      expect(tMock).toHaveBeenCalledWith("success.renameAttribute", {
        oldValue: "@a",
        newValue: "@b",
        count: 3,
      });
      expect(props.onNotification).toHaveBeenCalledWith({
        type: "show",
        severity: "success",
        content: "success.renameAttribute",
      });
    });

    it("should show a success notification for a delete response", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("responseFromMainProcess", {
        type: "delete",
        attrType: "contexts",
        value: "@a",
        count: 2,
      });

      expect(tMock).toHaveBeenCalledWith("success.deleteAttribute", {
        value: "@a",
        count: 2,
      });
      expect(props.onNotification).toHaveBeenCalledWith({
        type: "show",
        severity: "success",
        content: "success.deleteAttribute",
      });
    });

    it("should show an info notification for a notFound response", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("responseFromMainProcess", { type: "notFound", value: "@x" });

      expect(tMock).toHaveBeenCalledWith("success.notFound", { value: "@x" });
      expect(props.onNotification).toHaveBeenCalledWith({
        type: "show",
        severity: "info",
        content: "success.notFound",
      });
    });

    it("should show a success notification for a clipboard response", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("responseFromMainProcess", {
        type: "clipboard",
        translationKey: "success.clipboard",
        translationParams: { count: 1 },
      });

      expect(tMock).toHaveBeenCalledWith("success.clipboard", { count: 1 });
      expect(props.onNotification).toHaveBeenCalledWith({
        type: "show",
        severity: "success",
        content: "success.clipboard",
      });
    });

    it("should show a success notification for an archive response", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("responseFromMainProcess", {
        type: "archive",
        translationKey: "success.archive",
      });

      expect(tMock).toHaveBeenCalledWith("success.archive", {});
      expect(props.onNotification).toHaveBeenCalledWith({
        type: "show",
        severity: "success",
        content: "success.archive",
      });
    });

    it("should show a success notification for a fileTabs.removeFileSuccess response", () => {
      const props = createProps();
      renderIpcHook(props);

      emit("responseFromMainProcess", { type: "fileTabs.removeFileSuccess" });

      expect(tMock).toHaveBeenCalledWith("fileTabs.removeFileSuccess");
      expect(props.onNotification).toHaveBeenCalledWith({
        type: "show",
        severity: "success",
        content: "fileTabs.removeFileSuccess",
      });
    });

    it("should warn and show no notification for an unknown response type", () => {
      const props = createProps();
      const consoleWarnSpy = vi
        .spyOn(console, "warn")
        .mockImplementation(() => {});
      renderIpcHook(props);
      const response = { type: "unknownType" };

      emit("responseFromMainProcess", response);

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        "Unknown response type",
        response,
      );
      expect(props.onNotification).not.toHaveBeenCalled();
      consoleWarnSpy.mockRestore();
    });
  });
});

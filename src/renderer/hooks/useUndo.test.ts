import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useUndo } from "./useUndo";

const { ipcRenderer } = window.api;

const press = (init: KeyboardEventInit): KeyboardEvent => {
  const event = new KeyboardEvent("keydown", {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  document.dispatchEvent(event);
  return event;
};

describe("useUndo", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.mocked(ipcRenderer.send).mockClear();
  });

  it("should send undo for Ctrl+Z and Cmd+Z", () => {
    renderHook(() => useUndo());
    const event = press({ code: "KeyZ", ctrlKey: true });
    press({ code: "KeyZ", metaKey: true });
    expect(ipcRenderer.send).toHaveBeenCalledTimes(2);
    expect(ipcRenderer.send).toHaveBeenCalledWith("undo");
    expect(event.defaultPrevented).toBe(true);
  });

  it("should send undo for the key labeled Z on a QWERTZ layout", () => {
    renderHook(() => useUndo());
    // QWERTZ layout: the Z-labeled key reports code KeyY but key "z"
    press({ code: "KeyY", key: "z", ctrlKey: true });
    expect(ipcRenderer.send).toHaveBeenCalledWith("undo");
  });

  it("should not send undo for the key labeled Y on a QWERTZ layout", () => {
    renderHook(() => useUndo());
    // QWERTZ layout: the Y-labeled key reports code KeyZ but key "y"
    press({ code: "KeyZ", key: "y", ctrlKey: true });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it("should send undo on non-Latin layouts via the physical key", () => {
    renderHook(() => useUndo());
    // Cyrillic layout: the physical KeyZ key reports key "я"
    press({ code: "KeyZ", key: "я", ctrlKey: true });
    expect(ipcRenderer.send).toHaveBeenCalledWith("undo");
  });

  it("should send redo when Shift is held", () => {
    renderHook(() => useUndo());
    press({ code: "KeyZ", ctrlKey: true, shiftKey: true });
    expect(ipcRenderer.send).toHaveBeenCalledWith("redo");
  });

  it("should ignore other keys and Z without a modifier", () => {
    renderHook(() => useUndo());
    press({ code: "KeyY", ctrlKey: true });
    const event = press({ code: "KeyZ" });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it("should ignore repeated key events", () => {
    renderHook(() => useUndo());
    press({ code: "KeyZ", ctrlKey: true, repeat: true });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it.each(["input", "textarea", "select"])(
    "should ignore the shortcut while a %s is focused",
    (tagName) => {
      renderHook(() => useUndo());
      const element = document.createElement(tagName);
      document.body.appendChild(element);
      element.focus();
      const event = press({ code: "KeyZ", ctrlKey: true });
      expect(ipcRenderer.send).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    },
  );

  it("should send undo while a checkbox is focused", () => {
    renderHook(() => useUndo());
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    document.body.appendChild(checkbox);
    checkbox.focus();
    press({ code: "KeyZ", ctrlKey: true });
    expect(ipcRenderer.send).toHaveBeenCalledWith("undo");
  });

  it("should ignore the shortcut while a contenteditable element is focused", () => {
    renderHook(() => useUndo());
    const element = document.createElement("div");
    element.setAttribute("contenteditable", "true");
    document.body.appendChild(element);
    element.focus();
    press({ code: "KeyZ", ctrlKey: true });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it("should ignore the shortcut while a popper is open", () => {
    renderHook(() => useUndo());
    const popper = document.createElement("div");
    popper.className = "MuiPopper-root";
    document.body.appendChild(popper);
    press({ code: "KeyZ", ctrlKey: true });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it("should send undo while only a tooltip popper is shown", () => {
    renderHook(() => useUndo());
    const tooltip = document.createElement("div");
    tooltip.className = "MuiPopper-root MuiTooltip-popper";
    document.body.appendChild(tooltip);
    press({ code: "KeyZ", ctrlKey: true });
    expect(ipcRenderer.send).toHaveBeenCalledWith("undo");
  });

  it("should ignore the shortcut while a modal is open", () => {
    renderHook(() => useUndo());
    const modal = document.createElement("div");
    modal.className = "MuiModal-root MuiDialog-root";
    document.body.appendChild(modal);
    press({ code: "KeyZ", ctrlKey: true });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it("should stop listening after unmount", () => {
    const { unmount } = renderHook(() => useUndo());
    unmount();
    press({ code: "KeyZ", ctrlKey: true });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });
});

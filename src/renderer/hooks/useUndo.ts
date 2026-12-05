import { useEffect } from "react";

const { ipcRenderer } = window.api;

// Every MUI Dialog, Menu and Popover is rendered inside a Modal root. The
// inline date pickers use a Popper; tooltips are Poppers too, but harmless.
const openModalSelector =
  ".MuiModal-root:not(.MuiModal-hidden), .MuiPopper-root:not(.MuiTooltip-popper)";

// Only fields you can type into; checkboxes and radios keep focus after a click
const typingFieldSelector =
  'textarea, select, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"])';

const isTextFieldFocused = (): boolean =>
  !!document.activeElement?.matches(typingFieldSelector);

// event.key is layout-aware and matches the labeled key on every Latin
// layout (US, QWERTZ, AZERTY, Dvorak, ...). On non-Latin layouts
// (Cyrillic, Greek, ...) key is not a Latin letter, so fall back to the
// physical key position, but only then, otherwise on QWERTZ the
// Y-labeled key (physical KeyZ) would trigger undo as well.
const isUndoKey = (event: KeyboardEvent): boolean => {
  if (event.key.toLowerCase() === "z") return true;
  return event.code === "KeyZ" && !/^[a-z]$/i.test(event.key);
};

export function useUndo(): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (!isUndoKey(event)) return;
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      if (event.repeat) return;
      if (isTextFieldFocused()) return;
      if (document.querySelector(openModalSelector)) return;

      event.preventDefault();
      ipcRenderer.send(event.shiftKey ? "redo" : "undo");
    };

    document.addEventListener("keydown", handleKeyDown);
    return (): void => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}

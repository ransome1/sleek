---
type: Reference
title: Main Process
description: Startup, windows, stores, the file watcher, and the write path in sleek's Electron main process. Covers app startup in index.ts, window state, the stores, the atomic write in Write.ts, and the undo record after a write.
tags: [main-process, electron, startup, stores, write, atomic-write, undo]
sources:
  - id: openwiki-source-6ecaf03d4c095cb8040e578a
    resource: repo://src/main/File/Write.ts
  - id: openwiki-source-59702756f24db1bc92667643
    resource: repo://src/main/index.ts
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Main Process

The main process is the Node.js side of the Electron app. Its entry point is `src/main/index.ts`.

## Startup

When the app is ready (`app.whenReady()`), `src/main/index.ts` does the following in order:

1. Sets up translations with `setupI18n()`.
2. Registers the IPC handlers with `registerAllHandlers()`. See [IPC and Preload Bridge](./ipc-and-preload.md).
3. If the `tray` setting is on, creates the tray icon. If `tray` and `startMinimized` are both on, hides the dock icon and does not create a window. Otherwise it creates the main window.

Only one instance runs at a time, except in Mac App Store builds, where the single-instance lock is skipped.

## Main window

`createMainWindow()` creates a 1280 by 1000 window that starts hidden. It loads the renderer from the dev server URL in development, or from `renderer/index.html` in packaged builds. The preload script is `preload/index.mjs`.

On `ready-to-show`, the window is shown. Then the file watcher is created with `createFileWatcher(files)` and the menu is built with `CreateMenu(files)`. See [File Management](./file-management.md).

Window size, position, and maximized state are saved to the stores on resize, move, maximize, and unmaximize. Each save waits 500 ms after the last event. On startup, `handleWindowSizeAndPosition()` restores them.

Closing the window keeps the app running when the tray is on. Otherwise the app quits on Windows and Linux. On macOS the window is hidden.

## Stores

`src/main/Stores.ts` defines the persistent stores:

- `SettingsStore` holds the settings, including the `files` list.
- `ColorsStore` holds the colors.
- `FiltersStore` holds the filter values and hidden categories.

Changing `files` recreates the file watcher. See [Settings](./settings.md).

## Write path

`writeToFile(string, filePath)` in `src/main/File/Write.ts` writes a file. It has two modes:

- **Direct write.** Used when the `enableSafeWrites` setting is off, and always in Mac App Store builds. The file is written in one step.
- **Atomic write.** Used otherwise. The content is written to a `.tmp` file, a `.bak` copy of the original is made, the temporary file is renamed over the original, and the backup is removed. On error the temporary file is removed and the original is left in place.

The active todo file is written with `writeActiveTodoFile(filePath, previousText, newText)`. It calls `writeToFile` and then `recordWrite` so the change can be undone. A failed write is not recorded.

`removeLineFromFile` and `writeSingleTodoToFile` both use `writeActiveTodoFile`. Archiving and creating files use `writeToFile` directly and are not undoable.

## Related pages

- [File Management](./file-management.md) for opening, registering, and watching files.
- [Todo Data Pipeline](./data-pipeline.md) for what happens after a file is read.
- [Architecture Gotchas](./gotchas.md) for the watcher recreation and the line-break placeholder.

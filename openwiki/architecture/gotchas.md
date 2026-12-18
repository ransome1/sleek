---
type: Reference
title: Architecture Gotchas
description: Verified quirks in sleek's main and renderer code that are easy to break by accident. Covers the two-pass attribute update, the file watcher recreation, the module-level search string, the line-break placeholder, keepIfEqual reference reuse, silent settings keys, and sync and async IPC.
tags: [gotchas, quirks, attributes, watcher, ipc, settings, search, electron]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-18T18:25:01.055Z
sources:
  - id: openwiki-source-6183bc4225fcb9fbe854d62a
    resource: repo://src/main/DataRequest/CreateTodoObjects.ts
  - id: openwiki-source-b6b0f0dbbe650b4acee1ec12
    resource: repo://src/main/DataRequest/DataRequest.ts
  - id: openwiki-source-d67f5fc016a0c174507c3cad
    resource: repo://src/main/Shared.ts
  - id: openwiki-source-95437f1d8524e314036b5d82
    resource: repo://src/main/Stores.ts
  - id: openwiki-source-718e16ec8e991de88a1f25e7
    resource: repo://src/renderer/hooks/useTodoData.ts
  - id: openwiki-source-65be5378c7284dd980f5265e
    resource: repo://src/renderer/Shared.tsx
generated: { by: "unknown", at: "2026-12-18T18:25:01.055Z" }
---

# Architecture Gotchas

Each entry below was checked against the source. Line numbers may drift, so check the source before relying on an exact line.

## Two-pass attribute update

`dataRequest()` in `src/main/DataRequest/DataRequest.ts` calls `updateAttributes()` twice:

1. Before filtering (`reset = true`). This rebuilds every attribute value from the full todo list, so the sidebar shows all values.
2. After filtering and search (`reset = false`). This updates only the counts for the visible subset.

Running only one pass, or reversing the order, shows either stale values or counts that do not match the visible todos.

## The file watcher is recreated when `files` changes

`createFileWatcher(files)` in `src/main/File/Watcher.ts` closes the existing `chokidar` watcher first, then creates a new one. `src/main/Stores.ts` calls it from `SettingsStore.onDidChange("files", ...)`. Changing the file list therefore creates a new watcher, and listeners on the old one are dropped.

## `searchString` is module-level state

`src/main/DataRequest/DataRequest.ts` keeps `let searchString` at module level. Every call to `dataRequest(passedSearchString)` overwrites it. The watcher's `change` handler and the settings rerender in `Stores.ts` both call `dataRequest(searchString)` with the live value.

A call with an empty string replaces the active search, so a later refresh (a file change or a settings change) shows unfiltered results.

## The line-break placeholder

Multi-line todos are stored on one line of the file with a placeholder character. `lineBreakPlaceholder` is `String.fromCharCode(16)` (`src/main/Shared.ts`), the control character `\\x10`.

- `createTodoObject` in `src/main/DataRequest/CreateTodoObjects.ts` replaces `\\x10`, `\\r`, and `\\n` with the text ` [LB] ` (with spaces) before parsing. It then converts ` [LB] ` back to the placeholder. When it builds `body`, it replaces ` [LB] ` with a single space.
- `writeSingleTodoToFile` in `src/main/File/Write.ts` converts `\\n` to the placeholder when writing.

Do not remove or rename the placeholder without updating both files and the tests that use it.

## `keepIfEqual` keeps the old reference

`keepIfEqual` in `src/renderer/Shared.tsx` returns the previous value when the next value has the same content. `todoDataReducer` in `src/renderer/hooks/useTodoData.ts` applies it to each field. The reducer returns the old state object when every field keeps its reference.

Components that compare these values by reference see no change when the data is the same.

## `silentSettingKeys` suppresses the `settingsChanged` message

`silentSettingKeys` in `src/main/Stores.ts` lists `windowDimensions`, `windowPosition`, `windowMaximized`, and `drawerWidth`. When every changed key is in this list, the change is treated as silent and `settingsChanged` is not sent to the renderer. The values are still written to the store.

## Sync and async IPC

The preload bridge in `src/preload/index.ts` has two styles:

- Reads use `ipcRenderer.sendSync`: `appGetVersion`, `storeGetConfig`, `storeGetFilters`, and `storeGetColors`.
- Writes use `ipcRenderer.send`: `storeSetConfig`, `storeSetFilters`, and `storeSetNotifiedTodoObjects`.

Treat reads as blocking calls and writes as fire-and-forget. Results of writes come back through the `requestData` broadcast.

## macOS security-scoped access in store builds

In Mac App Store builds (`process.mas`), file access must be started with the stored bookmark before a file is read or watched. `readFileContent` in `src/main/File/File.ts` and `createFileWatcher` in `src/main/File/Watcher.ts` both do this. See [File Management](./file-management.md).

## The `filters.json` watcher refreshes the UI

`createFileWatcher` adds the `filters.json` file in the user data directory to the watch list. A change to that file runs the same `change` handler as a todo file, which calls `dataRequest(searchString)` and sends `requestData`.

## Related pages

- [Main Process](./main-process.md) for startup, stores, and the write path.
- [Todo Data Pipeline](./data-pipeline.md) for what `dataRequest()` does.
- [Settings](./settings.md) for the rerender and silent keys.

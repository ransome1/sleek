---
type: Reference
title: IPC and Preload Bridge
description: How the renderer calls the Electron main process. Covers the ipcHandlers registry in IpcHandlers.ts, the handler count, the sync and async styles, the preload bridge in preload/index.ts, and the moveTodoToFile channel.
tags: [ipc, preload, contextBridge, handlers, channels, electron]
sources:
  - id: openwiki-source-8e1fa367018b22e6ac23ff24
    resource: repo://src/main/IpcHandlers.ts
  - id: openwiki-source-6be24f8041737febc9c977ca
    resource: repo://src/preload/index.ts
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# IPC and Preload Bridge

The renderer talks to the main process through IPC channels. The preload script in `src/preload/index.ts` exposes a bridge on `window.api` with `contextBridge`. The main process registers the handlers for those channels in `src/main/IpcHandlers.ts`.

## Handler registry

`ipcHandlers` in `src/main/IpcHandlers.ts` is an array of 29 entries. Each entry has a `channel` name and a `handler`. `registerAllHandlers()` calls `ipcMain.on(channel, handler)` for each entry, and `unregisterAllHandlers()` removes them.

The channels in the registry include `undo`, `redo`, `toggleTodoComplete`, `requestData`, `writeSingleTodoToFile`, `archiveTodos`, `archiveSingleTodo`, `requestArchive`, `setFile`, `removeFile`, `openFile`, `createFile`, `addFile`, `moveTodoToFile`, `removeLineFromFile`, `updateTodoObject`, `renameFilterValue`, and `deleteFilterValue`, along with the store and app channels.

## `moveTodoToFile`

The `moveTodoToFile` channel maps to `handleMoveTodoToFile`. The handler takes a line number and a target index, calls `moveTodoToFile(lineNumber, targetIndex)` from the file module, and returns the target file name. It then calls `refreshRequestedData` so the renderer gets new data, and replies on `responseFromMainProcess` with a `move.success` message. On error it calls `HandleError` and sends the error back.

## Sync and async calls

The preload bridge uses two styles:

- Reads use `ipcRenderer.sendSync`: `appVersion` (`appGetVersion`), `store.getConfig` (`storeGetConfig`), `store.getFilters` (`storeGetFilters`), and `store.getColors` (`storeGetColors`). The main process answers by setting `event.returnValue`.
- Writes use `ipcRenderer.send`: `store.setConfig`, `store.setFilters`, `store.notifiedTodoObjects`, `deleteFilterValue`, and `renameFilterValue`. The main process does not return a value to these calls.

Results of writes reach the renderer through the `requestData` broadcast.

## The listener bridge

`window.api.ipcRenderer.on(channel, func)` subscribes to a channel from the main process and returns a function that removes the listener. `window.api.ipcRenderer.send(channel, ...args)` sends a message. In the renderer, keep the function returned by `on()` and call it in the effect cleanup. See `src/renderer/hooks/useIpcRenderer.ts`.

## Related pages

- [Main Process](./main-process.md) for startup and the stores.
- [Architecture Gotchas](./gotchas.md) for the sync and async call rules.

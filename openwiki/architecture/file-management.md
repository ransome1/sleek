---
type: Guide
title: File Management
description: How a todo file is opened, created, registered, linked as a done file, read, and watched. Covers the open and create dialogs, the files setting, active file handling, the chokidar watcher, and the macOS App Store folder grants in FolderAccess.ts.
tags: [files, dialog, watcher, chokidar, bookmarks, folder-access, done-file, active-file]
sources:
  - id: openwiki-source-34a32f32598468d7b9a01f79
    resource: repo://src/main/File/Dialog.ts
  - id: openwiki-source-4b4f23ae5c7787d0b07d1271
    resource: repo://src/main/File/File.ts
  - id: openwiki-source-8c2a221cf1010f8cab85ee88
    resource: repo://src/main/File/FolderAccess.ts
  - id: openwiki-source-b7b091ff27fd8bead6aec423
    resource: repo://src/main/File/Watcher.ts
  - id: openwiki-source-8e1fa367018b22e6ac23ff24
    resource: repo://src/main/IpcHandlers.ts
generated: { by: "opencode", at: "2026-12-06T09:07:12.847Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T09:07:12.847Z
---

# File Management

sleek keeps a list of todo files in the `files` setting. One entry is active at a time. The active entry is the file that `dataRequest()` reads.

## Opening a file

`openFile(setDoneFile, lineNumber?)` in `src/main/File/Dialog.ts` shows the system open dialog with the `.txt` and all-files filters. Security-scoped bookmarks are requested. If the chosen path is not a regular file, the main process sends an error message to the renderer and stops.

The result goes to `registerOrLink`:

- When `setDoneFile` is true, `linkDoneFile` sets `doneFilePath` and `doneFileBookmark` on the active entry, and sends `triggerArchiving` to the renderer.
- Otherwise `registerTodoFile` adds or updates the entry. It is called with the folder grant from `ensureFolderGrant` (see below).

## Creating a file

`createFile(setDoneFile, lineNumber?)` shows the save dialog. The default name is `todo.txt`, or `done.txt` for the done file. The new file is written empty with `writeToFile`, then it goes through `registerOrLink` the same way as an opened file.

## Registering a todo file

`registerTodoFile` in `src/main/File/File.ts` does the following:

- In Mac App Store builds (`process.mas`), it refuses a file without a bookmark, sends an error to the renderer, and throws.
- Sets every entry's `active` to false.
- If the path is new, adds an entry with the file name, path, bookmark, and no done file. If a folder grant is given, the entry also stores `todoFolderPath` and `todoFolderBookmark`. If the path already exists, it sets that entry to active and updates the folder grant when one is given.
- Saves the list with `SettingsStore.set("files", files)`.

`handleAddFile` in `src/main/IpcHandlers.ts` also calls `registerTodoFile`, but it passes only the path and bookmark. It does not pass a folder grant.

Other helpers in the same file:

- `readFileContent` reads a file as UTF-8. In store builds it first calls `startAccess` with the bookmark, then `startAccessForPath` with the path.
- `removeFile(index)` removes an entry and makes another entry active. When no entries are left, the list is cleared.
- `activateFile(index)` makes one entry active.

## Folder access in Mac App Store builds

`src/main/File/FolderAccess.ts` handles security-scoped access for the folder that holds a todo file. Every function in it that starts access checks `process.mas` first, so other builds do nothing.

- `startAccess(bookmark)` starts access to a bookmark with `app.startAccessingSecurityScopedResource`. It skips a bookmark that was already started. Errors are logged with `console.warn`.
- `startAccessForFile(file)` calls `startAccess` for the todo file bookmark, the done file bookmark, and the todo folder bookmark of one entry.
- `startAccessForPath(filePath)` finds the entries whose `todoFilePath` or `doneFilePath` equals the path, and calls `startAccessForFile` on each. It is called from `readFileContent` in `File.ts` and from `writeToFile` in `src/main/File/Write.ts`.
- `findCoveringGrant(filePath)` returns the first stored folder grant whose `todoFolderPath` contains the file. A grant is only used when it has both a path and a bookmark.
- `requestFolderGrant(filePath)` shows an info dialog that asks to allow the file's folder. If the user agrees, it opens a folder picker that starts in the file's folder and asks for a security-scoped bookmark. The chosen folder must contain the file, or the result is null.
- `ensureFolderGrant(filePath)` returns null when `process.mas` is false. Otherwise it returns a covering grant if one exists, and asks the user for a new grant if not. `openFile` and `createFile` call it through `registerOrLink` for todo files, before `registerTodoFile`.

The grant is stored on the `files` setting entry as `todoFolderPath` and `todoFolderBookmark`. Only `registerTodoFile` writes those fields.

## Watching

`createFileWatcher(files)` in `src/main/File/Watcher.ts`:

- Closes the previous `chokidar` watcher, if one exists.
- Makes the first entry active when no entry is active.
- In store builds, calls `startAccessForFile` for each file.
- Watches every `todoFilePath` and the `filters.json` file in the user data directory.
- Rebuilds the application menu with `CreateMenu(files)`.
- On `change`, calls `dataRequest(searchString)` and sends `requestData` to the renderer. Errors go to `HandleError`.

`Stores.ts` recreates the watcher when the `files` setting changes. See [Architecture Gotchas](./gotchas.md).

## Related pages

- [Main Process](./main-process.md) for startup and the write path.
- [Todo Data Pipeline](./data-pipeline.md) for what happens after a file is read.
- [Architecture Gotchas](./gotchas.md) for the watcher recreation and the filters file refresh.

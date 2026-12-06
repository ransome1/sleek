---
type: Reference
title: Settings
description: How sleek's settings are defined in the main process, which settings rerender the todo list, which changes are silent, the migration list, and the steps to add a setting.
tags: [settings, stores, rerender, migrations, electron-store]
sources:
  - id: openwiki-source-95437f1d8524e314036b5d82
    resource: repo://src/main/Stores.ts
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Settings

sleek's settings live in an `electron-store` store, `SettingsStore`, defined in `src/main/Stores.ts`. Settings are stored in the user data directory.

## Defaults and migrations

Defaults are set by the `2.0.0` entry in the `migrations` object. Each later version key (for example `2.0.12` or `2.3.0`) runs once when the stored version is older, and can add, rename, or delete keys. A new setting usually needs a new migration entry that sets its default.

`ColorsStore` has its own migration list, for example `2.1.2`, which repairs a color value.

## Rerender list

`rerenderDefinition` in `src/main/Stores.ts` lists the settings whose change re-runs `dataRequest` and sends the new `requestData` to the renderer. Current entries are `sorting`, `files`, `showCompleted`, `showHidden`, `fileSorting`, `thresholdDateInTheFuture`, `dueDateInTheFuture`, `sortCompletedLast`, `notificationThreshold`, and `showAttributesFromHiddenTodosInDrawer`.

When a changed key is in this list, `findChanges` sends the new data and stops the normal `settingsChanged` path.

## Silent keys

`silentSettingKeys` lists `windowDimensions`, `windowPosition`, `windowMaximized`, and `drawerWidth`. When every changed key is silent, the change is not sent to the renderer. The values are still saved. See [Architecture Gotchas](./gotchas.md).

## The `files` setting

Changing `files` recreates the file watcher and updates the tray menu. See [File Management](./file-management.md).

## Adding a setting

1. Add a migration entry in `migrations` that sets the default.
2. Add the key to `rerenderDefinition` only if the todo list must refresh when it changes.
3. Add the key to `silentSettingKeys` only if the renderer never reads it from its settings state.
4. Add the UI in `src/renderer/Settings/Settings.tsx`.

## Related pages

- [Architecture Gotchas](./gotchas.md) for the silent-keys rule.
- [Main Process](./main-process.md) for the stores.

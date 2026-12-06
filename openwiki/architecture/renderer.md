---
type: Reference
title: Renderer
description: The React renderer for sleek. Covers the root mount in index.tsx, the App component and the state it owns, the IPC listener hook and its required order, the initial data request, and the main layout components.
tags: [renderer, react, app, hooks, ipc, layout]
sources:
  - id: openwiki-source-8d7e2fca460658878135429d
    resource: repo://src/renderer/App.tsx
  - id: openwiki-source-9fcbf853e8b317ea82e671c9
    resource: repo://src/renderer/hooks/useIpcRenderer.ts
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Renderer

The renderer is the React app that runs in the browser window. `src/renderer/index.tsx` mounts `<App />` into the `root` element.

## App root

`App` in `src/renderer/App.tsx` owns the app-wide state:

- `settings`, read once with `store.getConfig()` and kept in sync by the `settingsChanged` message.
- `snackbar`, from `snackbarReducer`.
- `todoDialogState`, from `useTodoDialog`. See [Renderer State Hooks and Reducers](./renderer-state.md).
- `todoState`, from `useTodoData`, which holds the data the grid and drawer show.
- Local state for the search string, the settings window, the context menu, the prompt, and the welcome screen.

`App` also calls `useAppearance`, `useLanguage`, `useClearTodoWithoutFiles`, and `useUndo`.

## IPC listeners

`useIpcRenderer` in `src/renderer/hooks/useIpcRenderer.ts` subscribes to channels from the main process. It handles `requestData`, `updateAttributeFields`, `updateTodoObject`, `responseFromMainProcess`, `settingsChanged`, and `isSettingsOpen`. Each subscription returns an unsubscribe function, and the effect cleanup calls all of them.

`useIpcRenderer` is called before the effect that sends `requestData`. The listeners must exist before the first reply can arrive.

## Initial data

On mount, `App` sends `requestData` to the main process. The reply arrives through the `requestData` listener and goes to the `received` action of `todoDataReducer`.

## Layout

The layout, from `App.tsx`, is:

- `NavigationComponent` (the navigation bar), with the headers as counts.
- `DrawerComponent`, shown when at least one file is set.
- `FileTabs`, when the `showFileTabs` setting is on.
- `SearchComponent` and `HeaderComponent`, when there are todos.
- `GridComponent`, when there is todo data and at least one todo.
- `SplashScreen`, when headers are loaded.
- `DialogComponent`, when the todo dialog is open.
- `Settings`, `ContextMenu`, `Snackbar`, `Archive`, and `Prompt`, each shown under its own condition.

## Related pages

- [Renderer State Hooks and Reducers](./renderer-state.md) for the reducers.
- [IPC and Preload Bridge](./ipc-and-preload.md) for the channels.
- [Todo Text Rendering](./todo-text-rendering.md) for how the grid draws a todo.

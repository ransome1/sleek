---
type: guide
title: sleek Quickstart
description: Entry point for the sleek repository. Describes what sleek is, its Electron, React, and TypeScript stack, the main entrypoints, the everyday npm commands, and where to find deeper architecture and development pages.
tags: [quickstart, overview, electron, react, typescript, todo-txt]
sources:
  - id: openwiki-source-f317ee207e1653d2033c81a4
    resource: repo://CONTRIBUTING.md
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
generated: { by: "opencode", at: "2026-12-18T08:24:40.231Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-18T08:24:40.231Z
---

# sleek Quickstart

sleek is a todo manager for [todo.txt](https://github.com/todotxt/todo.txt) files, built with Electron, React, and TypeScript. It runs on Windows, macOS, and Linux. The product name is always lowercase: `sleek`.

## Stack

- **Electron** runs the app. The main process is Node.js and the renderer is a React app in a browser window.
- **React 19** with **MUI** for the renderer UI.
- **TypeScript**, bundled with **electron-vite**.
- **vitest** with jsdom for unit tests, and **Playwright** for end-to-end tests against the built app.
- **Peggy** generates the search-filter parser from `src/main/Filters/FilterLang.pegjs`.

## Entrypoints

| Area | File |
| --- | --- |
| Main process | `src/main/index.ts` |
| Preload bridge | `src/preload/index.ts` |
| Renderer root | `src/renderer/index.tsx`, which mounts `src/renderer/App.tsx` |
| Todo pipeline | `src/main/DataRequest/DataRequest.ts` |

## Everyday commands

These come from `package.json` scripts:

```bash
npm install            # install dependencies (runs a postinstall step)
npm run dev            # development build with watch
npm run build          # regenerate the parser, then build out/
npx vitest run         # run unit tests once (see below)
npm run test:e2e       # build, then Playwright
npm run typecheck      # typecheck the node and web projects
npm run lint           # eslint ./src
npm run format         # prettier --check
```

`npm test` runs `vitest` with no `run` argument, which starts watch mode and does not exit. Use `npx vitest run` for a single run. Use `npx vitest run <path>` to run one test file.

Run the checks in the order given in `CONTRIBUTING.md`: typecheck and lint, then format, then tests (`npx vitest run`).

## Where to read next

- [Main Process](./architecture/main-process.md): startup, windows, stores, the file watcher, and the write path.
- [IPC and Preload Bridge](./architecture/ipc-and-preload.md): how the renderer calls the main process.
- [Renderer](./architecture/renderer.md): the React app root, the state hooks, the IPC listener hook, and the layout.
- [Todo Data Pipeline](./architecture/data-pipeline.md): how a todo file becomes the data the UI shows.
- [Filter Language and Search](./architecture/filter-language.md): the search query syntax, the Peggy grammar, and the substring fallback.
- [Notifications and Badges](./architecture/notifications.md): due-date notifications and the badge count.
- [Settings](./architecture/settings.md): how settings are defined, which ones rerender the list, and how to add one.
- [Architecture Gotchas](./architecture/gotchas.md): verified quirks that are easy to break.
- [File Management](./architecture/file-management.md): how a file is opened, created, registered, and watched.
- [Renderer State Hooks and Reducers](./architecture/renderer-state.md): the renderer hooks, the reducers, and the todo dialog's open forms.
- [Todo Text Rendering](./architecture/todo-text-rendering.md): how a todo's body is drawn in the grid.
- [Build, Typecheck, Lint, and Format](./development/build-and-tooling.md): build and tooling details.
- [Testing](./development/testing.md): unit and end-to-end test setup.
- [Dependencies](./development/dependencies.md): what each main library is used for.

## Where to look

Find the task in the first column, then open the files in the second column. Paths are relative to the repository root.

| Task | Start with |
| --- | --- |
| Change how todos are parsed, filtered, sorted, or counted | `src/main/DataRequest/DataRequest.ts`, `src/main/Attributes.ts`, `src/main/Filters/Filters.ts` |
| Change the search query language | `src/main/Filters/FilterLang.pegjs`, then run `npm run peggy` |
| Add or change an IPC channel | `src/main/IpcHandlers.ts` (registry), `src/preload/index.ts` (bridge), `src/renderer/hooks/useIpcRenderer.ts` (listeners) |
| Open, create, register, or remove a todo file | `src/main/File/Dialog.ts`, `src/main/File/File.ts`, `src/main/File/Watcher.ts` |
| Write to a todo file | `src/main/File/Write.ts` |
| Archive completed todos | `src/main/File/Archive.ts` |
| Add or change a setting | `src/main/Stores.ts` (defaults, migrations, rerender and silent keys), `src/renderer/Settings/Settings.tsx` (UI) |
| Change the todo dialog or its open behavior | `src/renderer/hooks/useTodoDialog.ts`, `src/renderer/Dialog/Dialog.tsx` |
| Change app-wide state (data, dialog, snackbar) | `src/renderer/App.tsx`, `src/renderer/hooks/` |
| Change how a todo's text is drawn in the grid | `src/renderer/Grid/Renderer.tsx`, `src/renderer/Grid/DatePickerInline.tsx`, `src/renderer/Grid/RecurrenceInline.tsx` |
| Show user text in an HTML prompt | `src/renderer/Shared/escapeHtml.ts` (use it before building the HTML string) |
| Change the sidebar (drawer) | `src/renderer/Drawer/Drawer.tsx`, `src/renderer/Drawer/Attributes.tsx`, `src/main/Attributes.ts` |
| Change due-date notifications | `src/main/Notifications.ts`, `src/main/DataRequest/CreateTodoObjects.ts` |
| Change analytics (Matomo) | `src/renderer/Matomo.tsx` |
| Add a unit test | Next to the source file, as `*.test.ts` or `*.test.tsx` (run `npx vitest run <path>`) |
| Add an end-to-end test | `src/e2e/*.spec.ts`, with helpers in `src/e2e/helpers/` (see [Testing](./development/testing.md)) |
| Change CI | `.github/workflows/tests.yml` (do not change without approval; see AGENTS.md) |

OpenWiki is the source of truth for how sleek works. The pages above are generated from the code and must not be hand-edited. To change an architecture page, change the source code and let OpenWiki regenerate it.

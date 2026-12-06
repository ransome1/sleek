---
type: Reference
title: Renderer State Hooks and Reducers
description: The renderer's state hooks and reducers in sleek. Covers the todo data reducer with keepIfEqual, the todo dialog reducer and its open forms, and why unchanged data keeps its reference.
tags: [renderer, state, reducer, hooks, todo-dialog, keepIfEqual]
sources:
  - id: openwiki-source-701fefd9f8f93c1a7ec11984
    resource: repo://src/renderer/hooks/useTodoDialog.ts
  - id: openwiki-source-65be5378c7284dd980f5265e
    resource: repo://src/renderer/Shared.tsx
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Renderer State Hooks and Reducers

The renderer keeps its state in React reducers. Each reducer is a plain function that returns new state, and each has a hook that wraps it with `useReducer`.

## Todo data

`useTodoData()` in `src/renderer/hooks/useTodoData.ts` wraps `todoDataReducer`. The state holds `headers`, `attributes`, `filters`, `hiddenCategories`, and `todoData`.

The `received` action takes a `RequestedData` object from the main process. For each field, the reducer applies `keepIfEqual` (from `src/renderer/Shared.tsx`). That function returns the previous value when its JSON matches the new value, so unchanged fields keep their reference. If every field is unchanged, the reducer returns the old state object.

The `clearTodoData` action sets `todoData` to `null`.

## Todo dialog

`useTodoDialog()` in `src/renderer/hooks/useTodoDialog.ts` wraps `todoDialogReducer`. The state holds `dialogOpen`, `todoObject`, and `attributeFields`.

The `open` action has this behavior:

- With no `todoObject` key, it keeps the current todo and opens the dialog.
- With `todoObject: null`, it clears the todo and opens the dialog.
- With a todo object, it opens the dialog on that todo.

The `close` action resets all three fields. `setTodoObject` and `setAttributeFields` change one field each.

## Why reference reuse matters

Components that compare values by reference skip re-rendering when the data is unchanged. This is why `keepIfEqual` is applied per field. See [Architecture Gotchas](./gotchas.md).

## Related pages

- [Renderer](./renderer.md) for how these hooks are used by the app root.
- [IPC and Preload Bridge](./ipc-and-preload.md) for the messages that feed these reducers.

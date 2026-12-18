---
type: Reference
title: Todo Data Pipeline
description: How a todo file becomes the data the UI shows. Covers the steps in dataRequest(), how each line becomes a TodoObject, the attribute passes, filtering, search, visibility, and grouping.
tags: [data-pipeline, todo-object, dataRequest, attributes, filters, search, grouping]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-18T18:25:01.055Z
sources:
  - id: openwiki-source-b6b0f0dbbe650b4acee1ec12
    resource: repo://src/main/DataRequest/DataRequest.ts
  - id: openwiki-source-aae978cfa2fa61f2e875136f
    resource: repo://src/main/Filters/Search.ts
generated: { by: "unknown", at: "2026-12-18T18:25:01.055Z" }
---

# Todo Data Pipeline

`dataRequest(passedSearchString)` in `src/main/DataRequest/DataRequest.ts` builds the `RequestedData` object that the renderer shows. It reads the active todo file, turns each line into a `TodoObject`, applies filters and search, and groups the result.

## Steps in `dataRequest()`

1. **Store the search string.** The module-level `searchString` is overwritten with the argument (see [Architecture Gotchas](./gotchas.md)).
2. **No active file.** If `getActiveFile()` returns nothing, the function returns empty headers, empty attributes and filters, and empty `todoData`.
3. **Read the file.** `readFileContent` reads the active todo file, using the stored bookmark when one is set.
4. **Parse lines.** `createTodoObjects(fileContent)` builds one `TodoObject` per non-empty line that does not start with an `excludeLinesWithPrefix` value. `headers.availableObjects` is set to the number of objects.
5. **Dates and completion.** `handleTodoObjectsDates` runs, then `headers.completedObjects` is counted, then `handleCompletedTodoObjects` runs.
6. **First attribute pass.** `updateAttributes(..., reset = true, ...)` rebuilds the sidebar values from all todos.
7. **Filters and search.** `applyHiddenCategories`, then `applyAttributes` with the saved filters (when set), then `applySearchString` (when the search string is not empty).
8. **Second attribute pass.** `updateAttributes(..., reset = false, ...)` updates only the counts for the visible subset.
9. **Visibility.** `headers.visibleObjects` is set. When `showHidden` is off, todos with `hidden` set are removed from the list.
10. **Grouping.** When the `fileSorting` setting is on, all todos go into one group with no title. Otherwise the todos are sorted with `sortTodoObjects` and grouped with `groupTodoObjects` by the first sorting value. When `sortCompletedLast` is on, completed todos move to the end of each group.
11. **Return.** The result includes `todoData`, `attributes`, `headers`, `filters`, and `hiddenCategories`.

## Line to `TodoObject`

`createTodoObject` in `src/main/DataRequest/CreateTodoObjects.ts` does the following:

- Replaces line-break characters (`\\x10`, `\\r`, `\\n`) with the text ` [LB] ` before parsing, so a multi-line todo stays on one line. Before the object is returned, ` [LB] ` is changed back to the placeholder character.
- For `due` and `t` attribute changes, replaces speaking dates with absolute dates first.
- Applies an optional attribute change (priority, or a `key:value` extension) with `jstodotxt`. A missing value removes the extension.
- Reads the body, speaking dates (`due:`, `t:`), `h`, `pm`, `rec`, `pri`, the created and completed dates, projects, contexts, and priority.
- Returns a `TodoObject` with `lineNumber`, `body`, `string`, `complete`, and the parsed fields.

`createTodoObjects` also calls `HandleNotification` for each incomplete todo that has a due date, when `notificationsAllowed` is on. It sets the app badge count to the count it collected. See [Notifications and Badges](./notifications.md).

## Related pages

- [Main Process](./main-process.md) for when `dataRequest` runs.
- [Filter Language and Search](./filter-language.md) for the search syntax.
- [Architecture Gotchas](./gotchas.md) for the two-pass attribute rule and the module-level search string.

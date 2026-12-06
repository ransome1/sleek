---
type: Reference
title: Dependencies
description: What each main library in sleek's package.json is used for. Covers the runtime dependencies (Electron-side and renderer-side) and the main development tools.
tags: [dependencies, packages, electron, react, mui, chokidar, luxon, jstodotxt]
sources:
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Dependencies

The versions below are from `package.json`. Check that file for the current versions.

## Runtime dependencies

- **chokidar** watches the todo files and `filters.json` for changes. See [File Management](../architecture/file-management.md).
- **electron-store** stores settings, colors, filters, and notification hashes. See [Settings](../architecture/settings.md).
- **jstodotxt** parses and changes todo.txt lines. See [Todo Data Pipeline](../architecture/data-pipeline.md).
- **luxon** handles dates for due dates, thresholds, and notifications.
- **react** and **react-dom** render the renderer UI.
- **@mui/material**, **@mui/system**, **@mui/icons-material**, **@mui/x-date-pickers**, and **@emotion/react** / **@emotion/styled** provide the UI components and styling.
- **react-markdown** and **remark-gfm** render todo bodies as Markdown. See [Todo Text Rendering](../architecture/todo-text-rendering.md).
- **react-autosuggest** provides the suggestion inputs.
- **i18next** and **react-i18next** provide translations.
- **sugar** is a general utility library.

## Development dependencies

- **electron** and **electron-vite** run and bundle the app. **electron-builder** packages it.
- **peggy** generates the filter parser. See [Filter Language and Search](../architecture/filter-language.md).
- **vitest**, **jsdom**, **@testing-library/** packages, and **@vitest/coverage-v8** run unit tests. See [Testing](./testing.md).
- **@playwright/test** runs end-to-end tests.
- **typescript** and **typescript-eslint**, **eslint** and **eslint-plugin-react-hooks**, and **prettier** provide typechecking, lint, and format. See [Build, Typecheck, Lint, and Format](./build-and-tooling.md).
- **sass** compiles the stylesheets.

## Related pages

- [Build, Typecheck, Lint, and Format](./build-and-tooling.md) for the scripts that use these tools.

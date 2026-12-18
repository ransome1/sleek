---
type: Reference
title: Build, Typecheck, Lint, and Format
description: The npm scripts that build, typecheck, lint, format, and package sleek, with what each one runs. Covers the parser generation step, the two typecheck projects, and the packaging scripts.
tags: [build, typecheck, lint, format, scripts, peggy, electron-vite]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-18T18:25:01.055Z
sources:
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
generated: { by: "unknown", at: "2026-12-18T18:25:01.055Z" }
---

# Build, Typecheck, Lint, and Format

All commands are npm scripts in `package.json`. Run them from the repository root.

## Build

- `npm run build` runs `npm run peggy` and then `electron-vite build`. Output goes to `out/`.
- `npm run peggy` regenerates `src/main/Filters/FilterLang.ts` from `FilterLang.pegjs`, then marks the file `@ts-nocheck`. Run it after any grammar change.
- `npm run dev` runs `electron-vite dev --watch`.
- `npm start` runs `electron-vite preview`.

## Typecheck

- `npm run typecheck:node` checks `tsconfig.node.json`.
- `npm run typecheck:web` checks `tsconfig.web.json`.
- `npm run typecheck` runs both.

## Lint and format

- `npm run lint` runs `npx eslint ./src`.
- `npm run format` runs `npx prettier . --check`.
- `npm run format:write` runs `npx prettier . --write`.

## Tests

- `npm test` runs the unit test suite once (`vitest run`).
- `npm run test:watch` runs vitest in watch mode during development.
- `npm run coverage` runs the suite with coverage.

## Packaging

- `npm run build:unpack` builds and runs `electron-builder --dir`.
- `npm run build:mas` builds the Mac App Store package. `npm run build:masdev` builds the development variant.

## Install

`postinstall` runs `install-electron` and `electron-builder install-app-deps`.

## Related pages

- [Testing](./testing.md) for the unit and end-to-end test setup.
- [Dependencies](./dependencies.md) for what the main libraries are used for.

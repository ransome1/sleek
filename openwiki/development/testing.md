---
type: Reference
title: Testing
description: Unit and end-to-end test setup for sleek. Covers vitest for unit tests, the Playwright end-to-end configuration against the built app, and the list of E2E spec files in src/e2e.
tags: [testing, vitest, playwright, e2e, unit-tests]
sources:
  - id: openwiki-source-5e753d9d77984cb67aae1517
    resource: repo://playwright.config.ts
  - id: openwiki-source-489fde5105f7bf7d931c8c9a
    resource: repo://src/e2e/undo.spec.ts
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Testing

sleek has two kinds of tests: unit tests with vitest and end-to-end tests with Playwright.

## Unit tests

Unit tests sit next to their source file as `*.test.ts` or `*.test.tsx`. vitest is configured in `vitest.config.ts`.

- `npx vitest run` runs the suite once.
- `npx vitest run <path>` runs one test file.
- `npm test` runs `vitest` in watch mode, which does not exit. Use `npx vitest run` for a single run.
- `npm run coverage` runs the suite with coverage.

## End-to-end tests

End-to-end tests are Playwright tests in `src/e2e/`, configured by `playwright.config.ts`. They run against the built app.

- `npm run test:e2e` runs `npm run build` and then `playwright test`.
- `npm run test:e2e:ui` and `npm run test:e2e:debug` run the same tests with the Playwright UI and debugger.

The configuration runs tests one at a time, because the Electron app uses a single-instance lock. Each test has a 30-second timeout. Retries are set only on CI. Reports are written to `test-results/`.

The spec files in `src/e2e/` are:

- `category-visibility.spec.ts`
- `file-operations.spec.ts`
- `fresh-profile.spec.ts`
- `navigation.spec.ts`
- `navigation-with-file.spec.ts`
- `splashscreen-no-files.spec.ts`
- `undo.spec.ts`
- `welcome-screen.spec.ts`

Helpers for the tests are in `src/e2e/helpers/`.

## Related pages

- [Build, Typecheck, Lint, and Format](./build-and-tooling.md) for the build step that `test:e2e` runs first.
- [Dependencies](./dependencies.md) for the test libraries.

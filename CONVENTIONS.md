# sleek Conventions

This file is loaded through `opencode.json`. It holds the rules for how code, tests and docs are written in sleek. Agent roles and workflow are in `AGENTS.md`.

## Code Style & Naming Conventions

**sleek maintains consistent naming conventions across ALL code. Adherence is mandatory for all agents.**

### Variable & Constant Names

- Use **camelCase** for all variables, constants, and object properties
- No UPPER_SNAKE_CASE except for truly immutable constants (extremely rare)
- Be descriptive but concise; context should be clear from usage

✅ Correct:

```typescript
const todoObject = { ... };
const navigationButtonTestIds = { addTodo: "...", toggleDrawer: "..." };
const isActive = true;
let filterElement = document.querySelector(...);
```

❌ Incorrect:

```typescript
const TODO_OBJECT = { ... };
const NAVIGATION_BUTTONS = { ADD_TODO: "..." };
const IS_ACTIVE = true;
```

### Function & Method Names

- Use **camelCase** for all function names
- Start with action verb: `handle`, `click`, `get`, `set`, `is`, `wait`, `create`, `load`, etc.
- Omit redundant prefixes when context is clear

✅ Correct:

```typescript
function clickButton(page, testId) {}
function isButtonVisible(page, testId) {}
async function waitForButton(page, testId) {}
function handleConfirmDelete() {}
```

❌ Incorrect:

```typescript
function clickNavigationButton(page, navigationButtonId) {}
function isNavigationButtonVisible(page, navigationButtonId) {}
function handleNavigationButtonConfirmDelete() {}
```

### File Naming

- Use **camelCase** for all filenames
  - Exception: React component files match the component name in **PascalCase** (e.g., `Navigation.tsx`)
  - Exception: documentation files in the repo root use **ALL CAPS** (e.g., `CONVENTIONS.md`, `README.md`)
- **Plural** for files that export multiple utilities/helpers (e.g., `navigationHelpers.ts`)
- **Match component name** for React component files (e.g., `Navigation.tsx`)
- **Descriptive** for utility/helper files (e.g., `fileHelper.ts`, `todoHelper.ts`)

✅ Correct:

```
src/renderer/Navigation.tsx              (component, matches export)
src/renderer/Grid/Row.tsx                (component)
src/e2e/helpers/navigationHelpers.ts     (collection of helpers, plural)
src/e2e/helpers/fileHelper.ts            (single helper/utility)
```

❌ Incorrect:

```
src/renderer/navigation.tsx              (wrong case for component)
src/e2e/helpers/navigationHelper.ts      (singular when it's multiple helpers)
src/e2e/helpers/file-helper.ts           (kebab-case not used for TS files)
```

### Test Descriptions

- Use "should" prefix for Playwright tests (consistent with existing unit tests)
- Be specific about what is being tested
- Use active voice

✅ Correct:

```typescript
test("should display logo", async ({ page }) => {});
test("should toggle drawer state when clicked", async ({ page }) => {});
test("should open dialog when clicking Add Todo button", async ({
  page,
}) => {});
```

❌ Incorrect:

```typescript
test("displays logo", async ({ page }) => {});
test("drawer toggle", async ({ page }) => {});
test("AddTodo button opens dialog", async ({ page }) => {});
```

### Test IDs (data-testid attribute)

- Use **kebab-case** (hyphenated) for semantic clarity and accessibility
- Format: `<scope>-<component>-<action>` or `<scope>-<component>-<property>`
- Be specific and hierarchical

✅ Correct:

```typescript
data-testid="navigation-button-add-todo"
data-testid="navigation-button-toggle-drawer"
data-testid="grid-row-0"
data-testid="grid-cell-0-body"
data-testid="drawer-filter-priority-A"
data-testid="dialog-date-picker"
```

❌ Incorrect:

```typescript
data-testid="navigationButtonAddTodo"        (should be kebab-case)
data-testid="add_todo"                       (should be kebab-case, not snake)
data-testid="button"                         (too vague, not scoped)
data-testid="nav-btn-add"                    (abbreviations; use full words)
```

### Interface & Type Names

- Use **PascalCase** for interface names (descriptive nouns)
- Use **PascalCase** for type aliases (including unions)
- Use **PascalCase** for component props interfaces

✅ Correct:

```typescript
interface TodoObject {}
interface NavigationProps {}
type TodoData = TodoGroup[];
type AlertSeverity = "success" | "error" | "warning";
```

❌ Incorrect:

```typescript
interface todo_object {}
interface navigationProps {}
type todoData = TodoGroup[];
```

### Imports & Exports

- Use **named exports** when exporting multiple items
- Use **default export** only for single component or default helper
- Group imports: React → external → internal → types

✅ Correct:

```typescript
import { Page } from "@playwright/test";
import { render, screen } from "@testing-library/react";
import { clickButton, isButtonVisible } from "./helpers/navigationHelpers";
import type { TodoObject } from "@sleek-types";
```

## Enforcement & Review

- **Code reviews verify naming convention compliance** — all PRs checked against these rules
- **Inconsistency blocks merge** — naming must be corrected before merging
- **If unclear, ask owner** — don't guess about naming patterns
- **Document exceptions** — if deviating is necessary, document why in comments

## Product Name

- Product name: **`sleek`** (always lowercase, never capitalized)
- When referring to the application: "sleek is...", "sleek provides...", etc.
- In documentation: "sleek's atomic write..." (possessive uses lowercase)
- Never: "Sleek" or "SLEEK"

## E2E Testing Rules

- **ALL E2E testing must follow official Playwright documentation** — https://playwright.dev/docs/intro
- **If anything is unclear**, point it out to owner rather than guessing
- **Never invent patterns or APIs** — only use what's documented in Playwright's official docs
- **Reference the docs in code comments** when using non-obvious features (e.g., fixtures, locators, waits)
- **Verify against actual Playwright API** — test locally before committing
- When adding new test patterns:
  1. Confirm it's in official Playwright docs
  2. Link or cite the doc section in code comments
  3. If uncertain, ask owner before implementing
- **No shortcuts or "best guesses"** — Playwright has rigorous documentation; use it as the source of truth

## Coding Rules

Each rule below exists because of a past bug or a known quirk. Do not undo one without checking its reason.

### IPC Listener Cleanup

- `window.api.ipcRenderer` has **no `off()`**. Keep the function returned by `on()` and call it in the effect cleanup.
- **Why**: ignoring the return value leaks one listener per effect re-run and triggers `MaxListenersExceededWarning`.

```typescript
useEffect(() => {
  const unsubscribe = ipcRenderer.on("requestData", (data) => {
    setState(data);
  });
  return (): void => {
    unsubscribe();
  };
}, []);
```

- In tests, the `window.api` mock in `src/setupTests.ts` must return a function from `on` (`on: vi.fn(() => vi.fn())`).

### IPC Hook Order

- `useIpcRenderer` must be called in `App.tsx` **before** the `requestData` effect.
- **Why**: listeners must exist before data is requested, otherwise the first reply is lost. `App.test.tsx` checks this order.

### State Immutability and Stable References

- **Never mutate state objects.** Return a new object instead.
- Store each field with `keepIfEqual` (`src/renderer/Shared.tsx`), per field and not for the whole state, so unchanged data keeps its reference.
- Return the same state object when nothing changed.
- Never rely on a new object identity to re-run an effect. Pass what the UI needs in `RequestedData` instead (e.g. `hiddenCategories`).
- **Why**: writes to todo files are answered twice (the IPC reply and the file watcher), and the reference comparison prevents a duplicate render of the Grid and Drawer.

```typescript
// todoDataReducer: keep the old reference when the content is unchanged
todoData: requestedData.todoData
  ? keepIfEqual(requestedData.todoData)(state.todoData)
  : state.todoData,
```

### Dispatch Props

- Prefer dispatch props (`onTodoDialog`, `onTodoData`, `onNotification`) over many setter props.
- **Why**: setter props cause prop explosion and make components hard to follow.
- The `open` action on the todo dialog has three forms:
  - `{ type: "open" }` (no `todoObject` key) keeps the current todo. This is the only way to open the dialog without changing the todo. `SplashScreen.tsx` uses it on purpose.
  - `{ type: "open", todoObject: null }` clears the todo. `Navigation.tsx` uses it for the add button and Ctrl+т.
  - `{ type: "open", todoObject }` opens the dialog on that todo. `Grid/Row.tsx` uses it.

### Filter Writes and `searchString`

- Never call `dataRequest("")` or send `requestData` with `""` from the renderer after a filter write.
- **Why**: it resets the module-level `searchString` in `DataRequest.ts`. Writes to `filters.json` reach the UI through the file watcher (`src/main/File/Watcher.ts`), which keeps the active search.

### Components and Hooks in Todo Text Rendering

- Never define components inside render functions. `ParagraphRenderer` and `LinkRenderer` in `Grid/Renderer.tsx` are module-level, and per-todo values arrive through `RendererContext`.
- **Why**: a component defined inside a render function is a new component type on every render. React remounts it and closes any open picker, such as the recurrence picker.
- Never call hooks inside the `replacements` callbacks in `createReplacements`. If a replacement needs state, make a component instead, like `RecurrenceInline` (`Grid/RecurrenceInline.tsx`).
- **Why**: `react-hooks/rules-of-hooks` is `"error"` in `eslint.config.ts`, and hooks called from callbacks break React's call order rules.

### Escaping User Text for `dangerouslySetInnerHTML`

- Escape user text with `escapeHtml` (`src/renderer/Shared/escapeHtml.ts`) before building the string for `dangerouslySetInnerHTML`. This applies to `Prompt.tsx` and the search option title.
- **Why**: these sinks render any HTML string as-is, so unescaped user text is an HTML injection risk.
- Values sent over IPC stay raw. Escape only where the HTML string is built.

```typescript
text: `${t("prompt.delete.text")}: <code>${escapeHtml(todoObject.string)}</code>`,
```

### Chip Badge Hover

- Chip badge hover is CSS-only. `src/renderer/Buttons.scss` swaps `.badge-count` and `.badge-hide-icon` with `.filter:hover .MuiBadge-badge`.
- Do not reintroduce hover state in React for the chip list.
- **Why**: hover state previously redrew the whole Attributes list.

### `silentSettingKeys`

- Add a key to `silentSettingKeys` (`src/main/Stores.ts`) only if no renderer code reads it from the `settings` prop or state.
- **Why**: keys in this list are not pushed to the renderer through `settingsChanged`, so a renderer read from `settings` would show a stale value.

### Matomo

- `MatomoComponent` has **no unmount opt-out** on purpose.
- **Why**: unmount also happens on app close and hot reload, so an opt-out on unmount is not wanted there.

### Snackbar and Notification

- Keep the **Snackbar** (renderer toast) and the **Notification** (main-process OS popup) separate. They have different locations, purposes and managers.

### E2E Test IDs

- Use the `data-testid` naming convention in "Test IDs (data-testid attribute)" above.
- **Why**: stable, semantic selectors keep E2E tests from breaking on CSS or MUI changes.

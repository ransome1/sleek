# AGENTS.md

## Conventions

Naming, code style, coding rules (past bugs and quirks), E2E test rules and the product-name rule are in `CONVENTIONS.md`. All agents must follow them.

---

## Commands

- `npx vitest run` — unit tests, once. Never `npm test` or bare `vitest` (watch mode, never exits).
- `npm run typecheck` — typecheck node and web projects.
- `npm run lint` — eslint on ./src.
- `npm run format` — prettier check.
- `npm run build` — only when the build verification protocol requires it.
- `npm run test:e2e` — E2E (see E2E (after sign-off)).

Full list and context: `openwiki/quickstart.md`.

---

## Boundaries

Index of the rules agents must not break. Rule text lives in the section named

**Always**
- Tests and commands: see Commands.
- Build Verification Protocol after every task: see Build Verification Protocol.
- Unclear or undocumented: see General Principle.
- Scope: see Laser focus (Implementation Workflow).

**Ask first**
- Changes to protected files: see Protected Files.
- Tasks that need credentials: see Security & Credentials.
- Expanding scope beyond the approved DoD: ask owner (see Laser focus).

---

## General Principle: No Speculation or Invented Information

**When in doubt, ask owner. Do not guess, invent, or speculate:**
- If something is unclear or undocumented, ask owner rather than making assumptions
- Never invent patterns, conventions, behaviors, or API usage
- When documentation is missing, contradictory, or incomplete, raise it as a question
- If a codebase pattern seems unclear, ask for clarification before proceeding
- Better to ask and be corrected than to proceed on false assumptions
- This applies to all aspects: architecture, API behavior, user workflows, feature intent, etc.

**Examples:**
- ❌ "The markdown should probably support X, so I'll implement it"
- ✅ "Does sleek's markdown support X? If so, how should it work?"

---

## Plain Language for owner

When explaining problems, plans or results to owner, use plain, easy language. Avoid jargon, and explain any technical term you must use.

---

## General Rules

- **NEVER create git commits.** The owner alone decides when and how to commit. Leave changes staged or unstaged as appropriate.
- When a new commit is pushed, evaluate if the changes are relevant to sleek's users. If so, integrate the details into CHANGELOG.md under the appropriate category: ### Added, ### Fixed, or ### Enhanced.
- Exclude the `node_modules` folder when looking up files.
- **OpenWiki is the source of truth** for how sleek works: the generated `openwiki/` folder, read through the OpenWiki tools or `openwiki/quickstart.md`.
- `wiki/` holds the user documentation, not architecture.

---

## OpenWiki Context Loading

- `openwiki/quickstart.md` and `openwiki/architecture/gotchas.md` are loaded into every session. Treat them as already read. If they are not in context at session start, read them before planning or editing.
- For any other topic, use `openwiki_search` and `openwiki_read`, or follow the links in `openwiki/quickstart.md`, which lists every page.
- This overrides the "Do not enumerate, preload, or search wikis at task start" line in the OpenWiki block below, for these two pages only. The generated OpenWiki block stays as the tool writes it.

---

## Build Verification Protocol (MANDATORY)

After every task agents MUST execute in this exact order:
1. `npm run typecheck:node && npm run typecheck:web` — always, whole project; fix all type errors
2. `npx eslint <changed files>` — lint only changed `.ts`/`.tsx` files (use `npx eslint ./src` only if the change touched shared config or many files); fix all linting issues
3. `npx prettier --write <changed files>` — format only changed files. Whole-repo formatting (`npm run format:write`, `npx prettier . --write`) runs only when owner asks.
4. `npx vitest run` — run the full unit test suite once; fix failures caused by the change
5. `npm run build` — run only if the change touches any of: `*.pegjs`, `electron.vite.config.ts`, `package.json`, `tsconfig*.json`, or any file under `src/main` or `src/preload`. Skip it for changes limited to `src/renderer`, tests, or docs, and report "build skipped: not needed"

---

## Protected Files (owner Approval Required)

**These files affect build, runtime, dependencies, or critical configuration. NO CHANGES without explicit permission from owner.**

| File | Reason |
|------|--------|
| `package.json` | Controls dependencies, scripts, and build system |
| `package-lock.json` | Dependency lock file — must stay in sync with package.json |
| `playwright.config.ts` | E2E test configuration |
| `electron.vite.config.ts` | Build system configuration |
| `tsconfig.json`, `tsconfig.*.json` | TypeScript compilation configuration |
| `.github/workflows/*.yml` | CI/CD pipelines |
| `AGENTS.md` | Agent instructions and protocols |

**Protocol:**
1. Before ANY edit to a protected file, ask owner: *"May I change `filename`?"*
2. Wait for explicit approval (e.g., "yes", "proceed", "approved")
3. After making approved changes, show owner a summary of what changed
4. If changes break the build, rollback immediately and report to owner

---

## Security & Credentials

Credentials, API keys, secrets, tokens and `.env` contents must NEVER enter prompts, context, code analysis, or responses. This covers AWS keys, GitHub PATs, OAuth tokens, database passwords, private keys and access tokens. Treat `.env` and `.env.test` as off-limits. They are git-ignored.

If a task needs code that uses credentials, ask owner for one of:
- Sanitized versions with placeholder values (e.g., `REDACTED_API_KEY`)
- Local reproduction steps using staging-only credentials
- Generic examples that illustrate the pattern without exposing secrets

When debugging, use only local environments or public test accounts. If unsure whether data is sensitive, ask owner rather than assuming it is safe.

### If You Accidentally Read a Credential

1. **STOP all work immediately.** Do not continue analyzing or processing files.
2. **Report to owner right away:** the type of credential (API key, token, password, etc.), the file and line number, and whether it entered your context window or appeared in any response or analysis.
3. **Describe it without quoting it.** Example: "Found OpenAI API key pattern in file X". Never repeat or echo the secret value.
4. **Wait for owner's decision.** Do not resume work until given explicit clearance. This applies even if the project is internal or the key looks like a test key.

---

<!-- OPENWIKI:START -->

## OpenWiki

This repository has a generated `openwiki/` evidence index. It is optional just-in-time context, not required startup reading.

- Do not enumerate, preload, or search wikis at task start. Use retrieval when the user asks for it, when unfamiliar architecture or dependency behavior materially affects the task, or when source inspection leaves an important uncertainty. Stop once the question is grounded.
- When those conditions apply and OpenWiki retrieval tools are available, use `openwiki_search` for just-in-time context and `openwiki_read` for the relevant complete sections. If search returns `workspace_required`, ask which listed workspace to use and retry with its ID.
- Use `openwiki_list_workspaces` or `openwiki_list_wikis` when workspace membership itself needs to be discovered.
- If the retrieval tools are unavailable, read `openwiki/quickstart.md` and follow its links to the relevant pages.
- Treat source code and tests as authoritative. A brief's unknowns and review items are verification gaps, not automatic requirements.
- Prefer the narrowest quiet validation that proves the changed behavior. Preserve complete failure output.

The scheduled OpenWiki GitHub Actions workflow refreshes the repository wiki. Do not hand-edit generated OpenWiki pages unless explicitly asked; prefer updating source code/docs and letting OpenWiki regenerate.

<!-- OPENWIKI:END -->

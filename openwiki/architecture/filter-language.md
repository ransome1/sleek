---
type: Reference
title: Filter Language and Search
description: The search query syntax, the Peggy grammar in FilterLang.pegjs, how search strings are applied to todos, and the substring fallback when the query does not parse.
tags: [search, filters, peggy, grammar, filter-language]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-18T18:25:01.055Z
sources:
  - id: openwiki-source-6f9da36d77e0ebab387a5e39
    resource: repo://src/main/Filters/FilterLang.pegjs
  - id: openwiki-source-4b29e40c96f5845472fc5214
    resource: repo://src/main/Filters/FilterQuery.ts
  - id: openwiki-source-aae978cfa2fa61f2e875136f
    resource: repo://src/main/Filters/Search.ts
generated: { by: "unknown", at: "2026-12-18T18:25:01.055Z" }
---

# Filter Language and Search

The search box accepts a query in sleek's filter language. `dataRequest()` in `src/main/DataRequest/DataRequest.ts` passes the search string to `applySearchString` in `src/main/Filters/Search.ts` after the attribute filters run.

## How a search is applied

`applySearchString(searchString, todoObjects)`:

1. Parses the search string with `FilterLang.parse`, the Peggy parser generated from `src/main/Filters/FilterLang.pegjs`.
2. If the parse succeeds, keeps each todo for which `runQuery` returns true.
3. If the parse throws, falls back to a case-insensitive substring match on each todo's `string`.

`checkForSearchMatches` in the same file works the same way for one todo string.

## Grammar

The grammar in `FilterLang.pegjs` has these parts:

- **Boolean operators:** `or` or `||`, `and` or `&&`, and `not` or `!`. `and` binds tighter than `or`. Parentheses group expressions.
- **Project and context:** `+name` matches a project, and `@name` matches a context. A bare `+` or `@` matches any.
- **Priority:** `pri`, `priority`, and the other prefixes of the keyword, with a comparison such as `pri = A` or `pri > B`. Also `(A)` as shorthand for priority A.
- **Due and threshold dates:** `due:` and `t:` test for presence. They take a comparison with a date, such as `due:<today`. A date can be `YYYY`, `YYYY-MM`, `YYYY-MM-DD`, `today`, `tomorrow`, or `yesterday`, optionally with an offset such as `+2w` or `-1m`, where the unit is `d`, `b`, `w`, `m`, or `y`. A prefix such as `due:2026-03` matches by string.
- **Complete:** the word `complete` matches completed todos.
- **Strings and regexes:** quoted text matches as a string, and `/.../` matches as a regular expression. A `/.../i` form ignores case.

The parser returns a flat list in postfix order (for example `[\"string\", ...]` items joined with `\"&&\"` or `\"||\"`, and `\"!!\"` for not). The matching code is in `src/main/Filters/FilterQuery.ts`.

Any change to the grammar needs `npm run peggy` to regenerate the parser.

## Related pages

- [Todo Data Pipeline](./data-pipeline.md) for where search runs in the pipeline.
- [Build, Typecheck, Lint, and Format](../development/build-and-tooling.md) for the parser build.

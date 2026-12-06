---
type: Reference
title: Todo Text Rendering
description: How a todo's body is drawn in the grid. Covers the Markdown rendering with react-markdown, the attribute highlighting for due, t, contexts, projects, priority, pm, rec, hidden, and URLs, the link renderer, and the HTML escaping helper.
tags: [rendering, grid, markdown, attributes, escapeHtml, react-markdown]
sources:
  - id: openwiki-source-27798ff83c69dd8ba5157e38
    resource: repo://src/renderer/Grid/Renderer.tsx
  - id: openwiki-source-ae4c6617be684937a87f3058
    resource: repo://src/renderer/Shared/escapeHtml.ts
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Todo Text Rendering

The grid draws each todo's body with `RendererComponent` in `src/renderer/Grid/Renderer.tsx`.

## Markdown

`RendererComponent` passes `todoObject.body` to `ReactMarkdown`, with the `remark-gfm` plugin. Custom components replace the paragraph (`p`) and link (`a`) renderers. Links with custom protocols (such as `joplin://`) are passed through unchanged. Other links use the default URL check.

## Attribute highlighting

`ParagraphRenderer` looks for attribute text inside each paragraph string. It uses these patterns:

- `t:` and `due:` (matched against the parsed `tString` and `dueString`)
- `@` contexts and `+` projects
- `h:1` (hidden)
- `pm:` (pomodoro count)
- `rec:` (recurrence)
- URLs
- any other `key:value` text, labeled `custom-tag`

Matches are sorted by position. A `custom-tag` match is dropped when it overlaps any other match. Each remaining match is wrapped in a `span` with a `data-todotxt-attribute` value and a `filter` or `selected filter` class. The span contents come from a replacement function: date pickers for `due` and `t`, buttons for contexts, projects, and pomodoros, `RecurrenceInline` for `rec`, nothing for `hidden`, and a link for URLs.

The attribute components are defined at module level. Per-todo values come through `RendererContext`, which keeps the open recurrence picker from being remounted on each render.

## Links

`LinkRenderer` uses the `href` from Markdown when present. Otherwise it finds a URL in the link text. Long link text is shortened to 40 characters. Clicks go through `handleLinkClick`.

## Escaping

`escapeHtml` in `src/renderer/Shared/escapeHtml.ts` replaces `&`, `<`, `>`, `"`, and `'`. Use it before building an HTML string for `dangerouslySetInnerHTML`. The rule is in [Architecture Gotchas](./gotchas.md).

## Related pages

- [Renderer](./renderer.md) for how the grid is mounted.
- [Renderer State Hooks and Reducers](./renderer-state.md) for the todo data the grid receives.

---
type: Reference
title: Notifications and Badges
description: Due-date notifications in sleek's main process, including the threshold, duplicate prevention by hash, suppression by search filters, and the app badge count.
tags: [notifications, badge, due-date, threshold, hash, suppress]
sources:
  - id: openwiki-source-de7983fcdf35921e73254d6b
    resource: repo://src/main/Notifications.ts
generated: { by: "opencode", at: "2026-12-06T08:29:09.654Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-06T08:29:09.654Z
---

# Notifications and Badges

sleek shows an OS notification for a todo with a due date that is close. The logic lives in `src/main/Notifications.ts`. It runs from `createTodoObjects` in `src/main/DataRequest/CreateTodoObjects.ts` for each incomplete todo that has a due date, when the `notificationsAllowed` setting is on.

## Threshold

`notificationThreshold` (a number of days) sets the threshold day: today plus that many days. A todo is counted and can notify only if its due date is before the threshold day. Due dates in the past are not notified.

## Notification steps

`HandleNotification(due, body, badge)` does the following:

1. Stops if `due` or `body` is empty.
2. Counts the todo for the badge when it is inside the threshold (`CountBadge`), before any suppression check.
3. Skips it when `SuppressNotification` returns true. That happens when:
   - the todo's hash is already in the stored notified hashes,
   - the due date is before today or on or after the threshold day, or
   - a search filter with `suppress` set matches the todo body.
4. Otherwise shows a notification with a title from `CreateTitle` (due today, due tomorrow, or due in N days) and the todo body.
5. Stores the SHA-256 hash of the body in `notificationHashes`, so the same todo does not notify again.

Because the hash is based on the body text, editing the text of a todo gives it a new hash and it can notify again.

## Badge

`createTodoObjects` sets the app badge count (`app.setBadgeCount`) to the number collected during the parse. The count covers todos inside the threshold, including ones that were suppressed.

## Related pages

- [Todo Data Pipeline](./data-pipeline.md) for where notifications are triggered during parsing.
- [Filter Language and Search](./filter-language.md) for the matching used by suppression filters.

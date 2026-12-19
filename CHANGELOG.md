# Changelog

All notable changes to sleek will be documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Pomodoro timer for todos with a `pm:` value. The format is `pm:N`, where N is the number of finished pomodori, and `pm:0` is valid. A pomodoro chip shows N. Click the red start button to open a full-screen timer with a countdown. When the countdown reaches 00:00, one finished pomodoro is added to the todo and a notification is shown. You can pause, resume, end, and run the timer again. The timer length is set with `pomodoroDuration` in the format MM:SS, default 25:00.
- Sounds play when a pomodoro starts and when it ends.

### Enhanced

- The macOS app icon now fills its full area, like the icons of other apps.

## [2.3.0]

### Added

- Undo and redo for changes to your todo file. Press Ctrl + Z (Cmd + Z on macOS) to undo your last change, for example an accidentally completed todo, and Ctrl + Shift + Z (Cmd + Shift + Z) to redo it. A message confirms each step. Undo covers adding, editing, completing and deleting todos, and renaming or removing attributes. Archiving and moving a todo to another file cannot be undone. The history is kept until sleek is closed and is dropped when the file is changed outside of sleek. The number of steps (default 10) can be changed with `undoHistoryLimit` in the config file, and `0` turns undo off (https://github.com/ransome1/sleek/issues/124).

### Fixed

- AppImage builds don't depend on FUSE 2 any more. This allows sleek to run again on modern Linux systems that don't ship libfuse2 any more (https://github.com/ransome1/sleek/issues/520).
- Issues with dates while renaming and filtering in certain timezones have been fixed.

### Enhanced

- Changed some translations from a formal to an informal tone for consistency with the rest of the translations

## [2.2.1] - 2026-12-05 (only in Mac App Store)

- Fixed the Mac App Store release losing access to a todo file after another app or a sync service replaced it, which showed "EPERM: operation not permitted". After opening or creating a todo file, sleek now asks you once to allow the file's folder, and keeps access to files in that folder.

## [2.2.0] - 2026-12-02

### Added

- A todo can now be moved to another open file. Right-click a todo and choose "Move to" followed by the name of the target file. The todo is removed from the current file and added to the end of the target file (https://github.com/ransome1/sleek/issues/749).

### Fixed

- Fixed a memory leak where IPC event listeners piled up in the renderer, which caused a `MaxListenersExceededWarning` and repeated handler calls after changing filters or settings many times.
- Fixed an issue where an active search was no longer applied to the results after clicking a filter in the drawer or hiding or showing an attribute category.
- Fixed the drawer slowing down while moving the mouse over attributes. Hovering over an attribute no longer redraws the whole drawer.
- Fixed the todo list and drawer being redrawn when moving or resizing the window or dragging the drawer's edge.
- Fixed a crash on startup when analytics was enabled. sleek now reads the app version through the preload bridge instead of an internal settings key that the updated settings library no longer exposes.
- Fixed an issue where removing a file whose todo file had been deleted from disk left a stale tab and caused an error when clicking it.
- Fixed the recurrence picker in the todo list closing by itself whenever the list was redrawn.
- Fixed a link such as `joplin://...` in the middle of a todo being shown twice.
- Fixed todo text and search text containing characters like `<` or `<b>` being shown as formatting instead of as typed in the delete and rename prompts and in the search suggestions.
- Fixed analytics not really being switched off: turning analytics off now sends the opt-out, and the tracking script is never loaded twice.
- Fixed accepting an autosuggest suggestion in front of a line break replacing the line break with a space.
- Fixed a crash on first start on a fresh installation. The settings, filters and colors files now start with default values, and a missing file list no longer causes an error.
- Fixed picking a folder instead of a file when choosing a todo or archive file. sleek now rejects the folder and shows an error message instead of linking it (https://github.com/ransome1/sleek/issues/911).
- Fixed the recurrence picker in the todo list closing right after changing the amount, interval or strict option.
- The "Protect todos from data loss if sleek crashes during a save" setting now takes effect.
- Fixed priorities other than A, B and C (D to Z) showing no background color in the todo list and the drawer. Missing colors in the saved colors file are now filled in from the defaults, and the colors file is reset to the defaults once on this version.

### Enhanced

- Completing a todo or changing a filter now redraws the todo list and drawer once instead of twice.

## [2.1.1] - 2026-10-18

### Fixed

- Fixed a conflict with other installed Electron apps in the RPM package (https://github.com/ransome1/sleek/issues/925).

## [2.1.0] - 2026-10-17

### Added

- A screen for analytics consent is now shown on first start for new users (https://github.com/ransome1/sleek/issues/809).

### Changed

- Suggestions for contexts and projects in the todo dialog are now case insensitive (https://github.com/ransome1/sleek/issues/922).
- Markdown links now only show their label in the drawer and groups when used as a context or project (by @SomSamantray in https://github.com/ransome1/sleek/pull/924, fixes https://github.com/ransome1/sleek/issues/804).

## [2.0.29] - 2026-09-10

### Changed

- Rework release build and publish GitHub workflow

### Fixed

- Fix an issue where the single archiving action would sometimes not remove a todo and add `undefined` to the done file

## [2.0.28] - 2026-09-09

### Added

- Add a single-todo archive option to the context menu by @Lezurex in https://github.com/ransome1/sleek/pull/909
- Creation and completion date attributes can now be renamed
- Add controls to hide attribute categories and their assigned todos
- Introducing Playwright for e2e testing and first test cases

### Enhanced

- Updated app icon to squared one
- In portable mode, store sleek data next to the executable (https://github.com/ransome1/sleek/issues/557)
- Aligned attribute renaming/removal prompts with the snackbar message system (Refactored snackbar (UI toast) state management)
- Added success message snackbar when file is removed
- Updated Electron to v44

### Fixed

- Fixed missing renaming function for dates
- Fixed minor bug in filetabs
- Fixed minor bug: Priority A selected color was not used due to duplicate # character
- Fixed missing translations in archiving popup, when triggered from navigation and the single rows in grid
- Fixed Markdown links and an event listener memory leak
- Fixed badge dot color on due dates in grid rows
- Fixed due: and t: parsing false-positives by @Lezurex in https://github.com/ransome1/sleek/pull/912
- Fixed broken archiving menu item (https://github.com/ransome1/sleek/issues/915)

## [2.0.27] - 2026-08-03

### Added

- Added custom sorting rules for recurring todos
- Added attribute [renaming and deletion functionality](https://github.com/ransome1/sleek/wiki/Renaming-and-removing-attributes) as discussed here: https://github.com/ransome1/sleek/discussions/722
- The recurrence picker is now available directly from the grid by clicking on the rec-attribute value
- Added greyscale highlighting for custom key-value tags (e.g. `client:john`, `status:active`)
- Added a setting to disable [Safe writes](https://github.com/ransome1/sleek/wiki/Safe-writes) introduced in v2.0.26 as this caused issues on some setups

### Enhanced

- Consistent highlighting for search elements
- Updated German translations
- Completed attribute renaming feature implementation
- Updated all dependencies
- Added test cases for CreateTodoObjects.ts

### Fixed

- Fixed an issue where the list would not refresh after a change (by @mvanhorn in https://github.com/ransome1/sleek/pull/903)
- Fixed https://github.com/ransome1/sleek/issues/904
- Fixed bug that incorrectly added attributes
- Fixed issue in Search module
- Fixed proper key prop handling in Search component
- Fixed https://github.com/ransome1/sleek/issues/887
- Removed customStylesPath support in favor of customizable colors

## [2.0.26] - 2026-07-21

### Added

- Added support for custom link protocols (https://github.com/ransome1/sleek/issues/900)
- Added i18n to the main process (by @Lezurex in https://github.com/ransome1/sleek/issues/897)
- [Added support for customizable colors](https://github.com/ransome1/sleek/wiki/Customizable-colors-in-sleek) (https://github.com/ransome1/sleek/issues/695) and removed old custom CSS functionality
- Add proper TypeScript typings (by @Lezurex in https://github.com/ransome1/sleek/issues/875)

### Enhanced

- Refactored archiving function
- Enhanced highlighting of elements and made it consistant
- Increased number of test cases
- Reduced amounts of IPC calls
- Updated all dependencies, including Electron 43 upgrade

### Fixed

- Fixed broken positioning of date picker in todo grid view
- Fixed minor issue in search module
- Fix auto-insertion of creation date on completion (https://github.com/ransome1/sleek/issues/885)
- Preserve due-threshold gap in non-strict recurrence (https://github.com/ransome1/sleek/issues/889)

## [2.0.25] - 2026-04-14

### Added

- The search text field now shows both currently visible and total available todos (https://github.com/ransome1/sleek/issues/766)
- Test cases for Attributes.ts of main process

### Enhanced

- Replaced `dayjs` completely with `Luxon` and removed `dayjs` dependency
- Updated MUI to the next major version and fixed broken functionality
- Refactored Attributes.ts in main and renderer process
- Removed possible bottlenecks during app-startup which should speed up startup-times
- Removed material-ui-popup-state dependency
- Refactored Notifications.ts and enhanced its test cases

### Fixed

- When you set a todo’s status to 'done' and bulk creation is turned on, line breaks will no longer create new todos (https://github.com/ransome1/sleek/issues/822)
- Recurring todos using a bare interval without a number (e.g. `rec:w`, `rec:m`) now correctly receive a new due date when completed. Previously the due date was silently omitted
- Strict recurring todos (e.g. `rec:+1w`) with no existing due date now correctly fall back to the completion date plus the recurrence interval, as documented. Previously an invalid date was written
- Fixed various date issues (https://github.com/ransome1/sleek/issues/735, https://github.com/ransome1/sleek/issues/534, https://github.com/ransome1/sleek/issues/744)
- Fixed issue with hidden tasks still pushing their attributes into drawer (https://github.com/ransome1/sleek/issues/769)
- Fixed theme issue on Windows (https://github.com/ransome1/sleek/issues/743)
- On Windows, sleek no longer leaves behind a `*.tmp.ico` file in `%TEMP%` after each run. The tray icon files are now unpacked from the application archive so Windows can read them directly, avoiding the temporary copy that was never cleaned up (https://github.com/ransome1/sleek/issues/848)
- https://github.com/ransome1/sleek/issues/662
- https://github.com/ransome1/sleek/issues/664
- https://github.com/ransome1/sleek/issues/815

## [2.0.24] - 2026-04-01

### Enhanced

- Updated all dependencies including the latest Electron, which addresses performance issues on macOS (https://github.com/ransome1/sleek/issues/870)

## [2.0.23] - 2026-02-05

### Added

- Added help icon to empty attribute view

### Enhanced

- Updated all dependencies
- Replaced dayjs with luxon in Filters.ts
- Improved tray icon handling (https://github.com/ransome1/sleek/issues/853)
- Allowing capitalisation of filenames in tabs (https://github.com/ransome1/sleek/issues/845)

### Fixed

- https://github.com/ransome1/sleek/issues/824
- https://github.com/ransome1/sleek/issues/842
- https://github.com/ransome1/sleek/issues/827
- https://github.com/ransome1/sleek/issues/849

## [2.0.22] - 2025-11-30

### Added

- `pri` extension is now recognized during typing (https://github.com/ransome1/sleek/issues/831)

### Enhanced

- Update metadata for com.github.ransome1.sleek by @razzeee in https://github.com/ransome1/sleek/pull/841
- Check word boundary in front of attribute keys by @Lezurex in https://github.com/ransome1/sleek/pull/825
- Added new dock icon for macOS builds to meet new Tahoe requirements
- https://github.com/ransome1/sleek/issues/821

### Fixed

- https://github.com/ransome1/sleek/issues/828

## [2.0.21] - 2025-09-07

### Enhanced

- Updated dependencies, which resolve major Electron issue and minor MUI CSS glitches

## [2.0.20] - 2025-08-12

### Added

- Updated all dependencies to its latest versions
- Added Saturday as option for first day of the week (https://github.com/ransome1/sleek/issues/721) contributed by @Lezurex

### Enhanced

- Enhanced Italian translations contributed by @lookup82
- Enhanced archiving function (https://github.com/ransome1/sleek/issues/810) contributed by @Lezurex
- Minor CSS and React component clean up

### Fixed

- Fixed https://github.com/ransome1/sleek/issues/575 contributed by @Lezurex
- Fixed https://github.com/ransome1/sleek/issues/728 contributed by @Lezurex
- Fixed https://github.com/ransome1/sleek/issues/800 contributed by @alihamamah
- Fixed https://github.com/ransome1/sleek/issues/781 contributed by @lookup82
- Fixed visual bug in recurrence picker
- Fixed visual bug in date field

## [2.0.18] - 2025-02-26

### Added

- `vitest` as new testing framework
- Test cases for `Notification` module
- Configured `codecov` for testing during pipeline runs

### Enhanced

- Refactored stores
- Refactored `Notification` module
- Refactored `compact view`

## [2.0.19] - 2025-03-06

### Added

- `Tray` icons which adapt to color theme of operating system (#593)
- Option to invert color of tray icon manually
- Option to let the app start minimized to tray (https://github.com/ransome1/sleek/issues/748)
- DMG background image
- Help button to splashscreen
- Added icons for completion and creation dates (https://github.com/ransome1/sleek/issues/747)
- New line is added to eof to establish wider todo.txt application compatibility (https://github.com/ransome1/sleek/issues/730)

### Enhanced

- Replaced `dayjs` with `Luxon`
- Refactoring `Date`, `Theme`, `Store`, `Menu` module
- Adjusted the red color hue (discussed in https://github.com/ransome1/sleek/issues/784)

### Fixed

- Bug in `notification` feature which did not suppress messages reliably
- Bug regarding missing search term (https://github.com/ransome1/sleek/issues/785)
- Bugs around how the app starts and quits

## [2.0.18] - 2025-02-26

### Added

- `vitest` as new testing framework
- Test cases for `Notification` module
- Configured `codecov` for testing during pipeline runs

### Enhanced

- Refactored stores
- Refactored `Notification` module
- Refactored `compact view`

## [2.0.17] - 2025-02-24

### Added

- Compact view
- Button to remove saved filters
- Translations for Brazilian Portugese by @johnpetersa19 in https://github.com/ransome1/sleek/issues/762
- Option to sort completed task at the end of the list (https://github.com/ransome1/sleek/discussions/771, https://github.com/ransome1/sleek/issues/590)

### Enhanced

- Extended the zoom level to 50% to 150%
- CSS and React component refactoring
- Replaced deprecated Gitlab workflow action
- Enhanced build workflow: Not needed files are now excluded. On the macOS releases this reduces download size by roughly 10 Mb and the App size after installation by roughly 50 Mb
- The way configurations/settings are handled has been refactored, resulting in less unnecessary renderings

### Fixed

- Fixed https://github.com/ransome1/sleek/issues/764
- Fixed https://github.com/ransome1/sleek/issues/763
- Fixed https://github.com/ransome1/sleek/issues/617 (thanks to upstream @jmhobbs, @madeindjs)
- Fixed broken Peggy integration https://github.com/ransome1/sleek/issues/647

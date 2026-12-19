// Attributes tracks, for each attribute category (priority, projects, contexts, etc.),
// how many todos carry each value — and whether any of those todos trigger a notification.
//
// Shape example:
//   {
//     priority: { A: { count: 3, notify: false, hide: false }, B: { count: 1, notify: false, hide: true } },
//     projects: { work: { count: 5, notify: false, hide: false } },
//     due:      { "2024-01-15": { count: 2, notify: true, hide: false } },
//     ...
//   }
//
// DataRequest populates this in two passes:
//   Pass 1 (reset = true)  — rebuild from the complete todo list so the sidebar
//                            always shows every known attribute value.
//   Pass 2 (reset = false) — update counts to reflect only the filtered/searched
//                            subset so the UI can show match counts per attribute.

import { AttributeGroup, Attributes, TodoObject } from "@sleek-types";
import { Sorting } from "../@types/Settings";
import { parseRecurrenceSortKey } from "./DataRequest/Sort";

let attributes: Attributes = {
  customProtocol: {},
  priority: {},
  projects: {},
  contexts: {},
  due: {},
  t: {},
  rec: {},
  pm: {},
  hidden: {},
  created: {},
  completed: {},
};

// Increments (or creates) the count entry for a given attribute value.
// Only records a notification flag for due-date attributes.
// Count is only incremented for visible todos (hidden !== 1).
// hide starts as true and is set to false as soon as one visible todo is seen.
// If showAttributesFromHiddenTodosInDrawer is OFF, h:1-only attributes are hidden.
function incrementCount(
  group: AttributeGroup,
  value: string,
  notify: boolean,
  hidden: boolean,
  showAttributesFromHiddenTodosInDrawer: boolean,
  isHiddenTodo: boolean,
): void {
  const previous = group[value]?.count ?? 0;
  // Once a visible todo has been seen for this value, hide is locked to false.
  // A single visible todo is enough to show the attribute in the sidebar.
  const alreadyVisible = group[value]?.hide === false;

  // hide=false when: a visible todo already exists, OR this todo is not h:1,
  //                 OR the setting allows showing h:1 attributes in the drawer.
  // hide=true only when: all todos so far are h:1 AND the setting is OFF.
  const hide =
    alreadyVisible || !isHiddenTodo || showAttributesFromHiddenTodosInDrawer
      ? false
      : (group[value]?.hide ?? true);

  // notify flag should be OR'd across all todos with this attribute value
  const previousNotify = group[value]?.notify ?? false;

  group[value] = {
    count: hidden ? previous : previous + 1,
    notify: notify || previousNotify,
    hide,
    value: [],
  };
}

// Resets a single attribute group.
// - reset = true:  wipe the group entirely so stale values from deleted todos disappear.
// - reset = false: zero counts only. hide is intentionally preserved from pass 1 —
//                  it reflects h:1 visibility which does not change between passes.
function resetGroup(group: AttributeGroup, reset: boolean): void {
  if (reset) {
    Object.keys(group).forEach((key) => delete group[key]);
  } else {
    Object.keys(group).forEach((key) => {
      group[key].count = 0;
    });
  }
}

// Counts every value of a given attribute across all todos and records it in the group.
function tallyAttribute(
  group: AttributeGroup,
  attributeName: string,
  todoObjects: TodoObject[],
  showHidden: boolean,
  showAttributesFromHiddenTodosInDrawer: boolean,
): void {
  for (const todo of todoObjects) {
    const value = todo[attributeName as keyof TodoObject];

    // due is the only attribute whose notify flag is meaningful
    const notify = attributeName === "due" ? !!todo.notify : false;
    // Truly hidden = has h:1 AND the user has NOT enabled showHidden
    const hidden = todo.hidden === true && !showHidden;
    // Track if this is an h:1 todo (for the hide flag logic)
    const isHiddenTodo = todo.hidden === true;

    if (Array.isArray(value)) {
      // multi-value attributes: projects, contexts
      for (const element of value) {
        if (element !== null) {
          incrementCount(
            group,
            element as string,
            notify,
            hidden,
            showAttributesFromHiddenTodosInDrawer,
            isHiddenTodo,
          );
        }
      }
    } else {
      // single-value attributes: priority, due, t, rec, pm, created, completed
      if (value !== null) {
        incrementCount(
          group,
          value as string,
          notify,
          hidden,
          showAttributesFromHiddenTodosInDrawer,
          isHiddenTodo,
        );
      }
    }
  }
}

// Sorts a group's entries by key so the sidebar renders attribute values
// in a consistent order. For most attributes, this is alphabetical.
// For recurrence (rec), this uses semantic duration ordering (daily < weekly < monthly).
function sortGroupKeys(
  group: AttributeGroup,
  attributeName: string,
): AttributeGroup {
  return Object.fromEntries(
    Object.entries(group).sort(([a], [b]) => {
      // Special handling for recurrence: sort by semantic frequency
      if (attributeName === "rec") {
        const keyA = parseRecurrenceSortKey(a);
        const keyB = parseRecurrenceSortKey(b);
        return keyA - keyB;
      }
      // Default: alphabetical sort
      return a.localeCompare(b);
    }),
  );
}

// Rebuilds the attributes object from todoObjects.
//
// Called twice per data request:
//   1. reset = true  — before filtering, to capture every attribute value in the file.
//   2. reset = false — after filtering, to update counts for the visible subset.
//
// After counting, the top-level keys are reordered to match the user's sort preference
// so the sidebar renders attribute categories in the same order as the todo list columns.
function updateAttributes(
  todoObjects: TodoObject[],
  sorting: Sorting[],
  reset: boolean,
  showHidden: boolean,
  showAttributesFromHiddenTodosInDrawer: boolean,
): void {
  for (const attributeName of Object.keys(attributes)) {
    resetGroup(attributes[attributeName], reset);
    tallyAttribute(
      attributes[attributeName],
      attributeName,
      todoObjects,
      showHidden,
      showAttributesFromHiddenTodosInDrawer,
    );
    attributes[attributeName] = sortGroupKeys(
      attributes[attributeName],
      attributeName,
    );
  }

  // Reorder attribute categories to match the user-defined sort order.
  // Sorting entries without a matching attribute group (that is, we don't
  // know them) are dropped.
  attributes = Object.fromEntries(
    sorting
      .filter((item) => {
        if (attributes[item.value] === undefined) {
          console.warn(
            `Unknown sorting value "${item.value}" in config, ignoring it`,
          );
        }
        return attributes[item.value] !== undefined;
      })
      .map((item) => [item.value, attributes[item.value]]),
  ) as Attributes;
}

export { attributes, updateAttributes };

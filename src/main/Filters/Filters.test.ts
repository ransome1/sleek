import { describe, it, expect, vi } from "vitest";
import type { Filters, TodoObject } from "@sleek-types";
import { applyAttributes } from "./Filters";

vi.mock("../Stores", () => ({
  SettingsStore: { get: vi.fn((): undefined => undefined) },
  FiltersStore: { get: vi.fn((): undefined => undefined) },
}));

function createTodo(overrides: Partial<TodoObject>): TodoObject {
  return {
    body: "",
    lineNumber: 0,
    complete: false,
    created: null,
    completed: null,
    contexts: null,
    projects: null,
    priority: null,
    hidden: false,
    due: null,
    dueString: null,
    t: null,
    tString: null,
    rec: null,
    pm: null,
    string: "",
    notify: false,
    ...overrides,
  };
}

function createFilters(
  key: string,
  value: string,
  exclude: boolean = false,
): Filters {
  return { [key]: [{ value: [value], exclude }] } as unknown as Filters;
}

describe("applyAttributes", () => {
  it("should not match a partial context value and should match the exact one", () => {
    const todos = [createTodo({ contexts: ["home"] })];
    expect(applyAttributes(todos, createFilters("contexts", "hom"))).toEqual(
      [],
    );
    expect(applyAttributes(todos, createFilters("contexts", "home"))).toEqual(
      todos,
    );
  });

  it("should not match a longer context with a shorter filter value", () => {
    const todos = [createTodo({ contexts: ["homework"] })];
    expect(applyAttributes(todos, createFilters("contexts", "home"))).toEqual(
      [],
    );
  });

  it("should match when one item of a list equals the filter value", () => {
    const todos = [createTodo({ projects: ["home", "work"] })];
    expect(applyAttributes(todos, createFilters("projects", "work"))).toEqual(
      todos,
    );
  });

  it("should compare a numeric pm value exactly", () => {
    const todos = [createTodo({ pm: 4 })];
    expect(applyAttributes(todos, createFilters("pm", "4"))).toEqual(todos);
    expect(applyAttributes(todos, createFilters("pm", "14"))).toEqual([]);
    expect(applyAttributes(todos, createFilters("pm", "1"))).toEqual([]);
  });

  it("should exclude only the exact value and not a longer one", () => {
    const home = createTodo({ contexts: ["home"] });
    const homework = createTodo({ contexts: ["homework"] });
    expect(
      applyAttributes(
        [home, homework],
        createFilters("contexts", "home", true),
      ),
    ).toEqual([homework]);
  });

  it("should keep the missing value handling for include and exclude", () => {
    const todos = [createTodo({ contexts: null })];
    expect(applyAttributes(todos, createFilters("contexts", "home"))).toEqual(
      [],
    );
    expect(
      applyAttributes(todos, createFilters("contexts", "home", true)),
    ).toEqual(todos);
  });
});

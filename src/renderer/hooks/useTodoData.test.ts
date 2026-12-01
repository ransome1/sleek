import { act, renderHook } from "@testing-library/react";
import {
  initialTodoDataState,
  todoDataReducer,
  useTodoData,
} from "./useTodoData";
import type { RequestedData, TodoDataState } from "../../@types";

const { store } = window.api;

const createState = (
  overrides: Partial<TodoDataState> = {},
): TodoDataState => ({
  headers: {
    availableObjects: 3,
    completedObjects: 1,
  } as TodoDataState["headers"],
  attributes: { contexts: [] } as unknown as TodoDataState["attributes"],
  filters: { contexts: [] } as unknown as TodoDataState["filters"],
  hiddenCategories: ["contexts"],
  todoData: [{ group: [] }] as unknown as TodoDataState["todoData"],
  ...overrides,
});

describe("todoDataReducer", () => {
  it("should keep the previous reference when a field is deep-equal", () => {
    const state = createState();
    const requestedData = {
      headers: { availableObjects: 3, completedObjects: 1 },
      attributes: { contexts: [] },
      filters: { contexts: [] },
      hiddenCategories: ["contexts"],
      todoData: [{ group: [] }],
    } as unknown as RequestedData;

    const next = todoDataReducer(state, { type: "received", requestedData });

    expect(next).toBe(state);
    expect(next.headers).toBe(state.headers);
    expect(next.attributes).toBe(state.attributes);
    expect(next.filters).toBe(state.filters);
    expect(next.hiddenCategories).toBe(state.hiddenCategories);
    expect(next.todoData).toBe(state.todoData);
  });

  it("should only replace fields present in requestedData", () => {
    const state = createState();
    const headers = {
      availableObjects: 5,
      completedObjects: 0,
    } as TodoDataState["headers"];

    const next = todoDataReducer(state, {
      type: "received",
      requestedData: { headers } as unknown as RequestedData,
    });

    expect(next.headers).toBe(headers);
    expect(next.attributes).toBe(state.attributes);
    expect(next.filters).toBe(state.filters);
    expect(next.hiddenCategories).toBe(state.hiddenCategories);
    expect(next.todoData).toBe(state.todoData);
  });

  it("should use the new reference for each changed field", () => {
    const state = createState();
    const todoData = [{ group: ["a"] }] as unknown as TodoDataState["todoData"];
    const hiddenCategories = ["priority"];

    const next = todoDataReducer(state, {
      type: "received",
      requestedData: { todoData, hiddenCategories } as unknown as RequestedData,
    });

    expect(next.todoData).toBe(todoData);
    expect(next.hiddenCategories).toBe(hiddenCategories);
    expect(next.headers).toBe(state.headers);
  });

  it("should return the same state when requestedData is null", () => {
    const state = createState();

    expect(
      todoDataReducer(state, { type: "received", requestedData: null }),
    ).toBe(state);
  });

  it("should clear todoData on clearTodoData and leave other fields alone", () => {
    const state = createState();

    const next = todoDataReducer(state, { type: "clearTodoData" });

    expect(next.todoData).toBeNull();
    expect(next.headers).toBe(state.headers);
    expect(next.attributes).toBe(state.attributes);
    expect(next.filters).toBe(state.filters);
    expect(next.hiddenCategories).toBe(state.hiddenCategories);
  });

  it("should return the same state on clearTodoData when todoData is already null", () => {
    const state = createState({ todoData: null });

    expect(todoDataReducer(state, { type: "clearTodoData" })).toBe(state);
  });
});

describe("initialTodoDataState", () => {
  beforeEach(() => {
    vi.mocked(store.getFilters).mockReset();
  });

  it("should start with empty data and read hiddenCategories from the store", () => {
    vi.mocked(store.getFilters).mockReturnValue(["contexts"]);

    const state = initialTodoDataState();

    expect(store.getFilters).toHaveBeenCalledWith("hiddenCategories");
    expect(state).toEqual({
      headers: null,
      attributes: null,
      filters: {},
      hiddenCategories: ["contexts"],
      todoData: null,
    });
  });

  it("should default hiddenCategories to an empty array when the store has none", () => {
    vi.mocked(store.getFilters).mockReturnValue(undefined);

    expect(initialTodoDataState().hiddenCategories).toEqual([]);
  });
});

describe("useTodoData", () => {
  it("should update state when received data is dispatched", () => {
    const { result } = renderHook(() => useTodoData());
    const requestedData = {
      headers: { availableObjects: 2, completedObjects: 0 },
    } as unknown as RequestedData;

    act(() => {
      result.current[1]({ type: "received", requestedData });
    });

    expect(result.current[0].headers).toEqual({
      availableObjects: 2,
      completedObjects: 0,
    });
  });
});

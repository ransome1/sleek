import { act, renderHook } from "@testing-library/react";
import {
  initialTodoDialogState,
  todoDialogReducer,
  useTodoDialog,
} from "./useTodoDialog";
import type { TodoDialogState, TodoObject } from "../../@types";

const createTodoObject = (overrides: Partial<TodoObject> = {}): TodoObject =>
  ({
    lineNumber: 3,
    string: "Buy milk",
    ...overrides,
  }) as unknown as TodoObject;

const createState = (
  overrides: Partial<TodoDialogState> = {},
): TodoDialogState => ({
  ...initialTodoDialogState,
  ...overrides,
});

describe("todoDialogReducer", () => {
  it("should start closed with no todo object or attribute fields", () => {
    expect(initialTodoDialogState).toEqual({
      dialogOpen: false,
      todoObject: null,
      attributeFields: null,
    });
  });

  it("should open the dialog and set the todo object on open with a todo", () => {
    const todoObject = createTodoObject();

    const next = todoDialogReducer(createState(), {
      type: "open",
      todoObject,
    });

    expect(next.dialogOpen).toBe(true);
    expect(next.todoObject).toBe(todoObject);
  });

  it("should clear the todo object on open with null", () => {
    const state = createState({ todoObject: createTodoObject() });

    const next = todoDialogReducer(state, { type: "open", todoObject: null });

    expect(next.dialogOpen).toBe(true);
    expect(next.todoObject).toBeNull();
  });

  it("should keep the current todo object when opening without one", () => {
    const todoObject = createTodoObject();
    const state = createState({ todoObject });

    const next = todoDialogReducer(state, { type: "open" });

    expect(next.dialogOpen).toBe(true);
    expect(next.todoObject).toBe(todoObject);
  });

  it("should reset todo object and attribute fields on close", () => {
    const state = createState({
      dialogOpen: true,
      todoObject: createTodoObject(),
      attributeFields: createTodoObject({ lineNumber: 4 }),
    });

    const next = todoDialogReducer(state, { type: "close" });

    expect(next).toEqual({
      dialogOpen: false,
      todoObject: null,
      attributeFields: null,
    });
  });

  it("should set only the todo object on setTodoObject", () => {
    const todoObject = createTodoObject();
    const state = createState({ dialogOpen: true });

    const next = todoDialogReducer(state, {
      type: "setTodoObject",
      todoObject,
    });

    expect(next).toEqual({ ...state, todoObject });
  });

  it("should set only the attribute fields on setAttributeFields", () => {
    const attributeFields = createTodoObject({ lineNumber: 4 });
    const state = createState({ dialogOpen: true });

    const next = todoDialogReducer(state, {
      type: "setAttributeFields",
      attributeFields,
    });

    expect(next).toEqual({ ...state, attributeFields });
  });
});

describe("useTodoDialog", () => {
  it("should return the initial state and dispatch actions through the reducer", () => {
    const { result } = renderHook(() => useTodoDialog());
    const [state, dispatch] = result.current;

    expect(state).toEqual(initialTodoDialogState);

    act(() => {
      dispatch({ type: "open" });
    });

    expect(result.current[0].dialogOpen).toBe(true);
  });
});

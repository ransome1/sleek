import { useReducer } from "react";
import type { Dispatch } from "react";
import type { TodoDataAction, TodoDataState } from "../../@types";
import { keepIfEqual } from "../Shared";

const { store } = window.api;

export const initialTodoDataState = (): TodoDataState => ({
  headers: null,
  attributes: null,
  filters: {} as TodoDataState["filters"],
  hiddenCategories: (store.getFilters("hiddenCategories") as string[]) ?? [],
  todoData: null,
});

export function todoDataReducer(
  state: TodoDataState,
  action: TodoDataAction,
): TodoDataState {
  switch (action.type) {
    case "received": {
      const requestedData = action.requestedData;
      if (!requestedData) return state;

      const next: TodoDataState = {
        headers: requestedData.headers
          ? keepIfEqual(requestedData.headers)(state.headers)
          : state.headers,
        attributes: requestedData.attributes
          ? keepIfEqual(requestedData.attributes)(state.attributes)
          : state.attributes,
        filters: requestedData.filters
          ? keepIfEqual(requestedData.filters)(state.filters)
          : state.filters,
        hiddenCategories: requestedData.hiddenCategories
          ? keepIfEqual(requestedData.hiddenCategories)(state.hiddenCategories)
          : state.hiddenCategories,
        todoData: requestedData.todoData
          ? keepIfEqual(requestedData.todoData)(state.todoData)
          : state.todoData,
      };

      return isSameTodoDataState(state, next) ? state : next;
    }
    case "clearTodoData":
      return state.todoData === null ? state : { ...state, todoData: null };
    default:
      return state;
  }
}

export function useTodoData(): [TodoDataState, Dispatch<TodoDataAction>] {
  return useReducer(todoDataReducer, undefined, initialTodoDataState);
}

function isSameTodoDataState(
  previous: TodoDataState,
  next: TodoDataState,
): boolean {
  return (
    previous.headers === next.headers &&
    previous.attributes === next.attributes &&
    previous.filters === next.filters &&
    previous.hiddenCategories === next.hiddenCategories &&
    previous.todoData === next.todoData
  );
}

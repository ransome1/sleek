import { useReducer } from "react";
import type { Dispatch } from "react";
import type { TodoDialogAction, TodoDialogState } from "../../@types";

export const initialTodoDialogState: TodoDialogState = {
  dialogOpen: false,
  todoObject: null,
  attributeFields: null,
};

export function todoDialogReducer(
  state: TodoDialogState,
  action: TodoDialogAction,
): TodoDialogState {
  switch (action.type) {
    case "open":
      return {
        ...state,
        dialogOpen: true,
        todoObject:
          action.todoObject !== undefined
            ? action.todoObject
            : state.todoObject,
      };
    case "close":
      return {
        dialogOpen: false,
        todoObject: null,
        attributeFields: null,
      };
    case "setTodoObject":
      return { ...state, todoObject: action.todoObject };
    case "setAttributeFields":
      return { ...state, attributeFields: action.attributeFields };
    default:
      return state;
  }
}

export function useTodoDialog(): [TodoDialogState, Dispatch<TodoDialogAction>] {
  return useReducer(todoDialogReducer, initialTodoDialogState);
}

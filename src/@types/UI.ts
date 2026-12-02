import type React from "react";
import type { Filters, HeadersObject, RequestedData } from "./IPC";
import type { Attributes, TodoData, TodoObject } from "./Todo";

export interface PromptItem {
  id?: string;
  headline: string;
  text: string;
  button1: string;
  button1Key?: string;
  onButton1: (inputValue?: string) => void;
  button2?: string;
  button2Key?: string;
  onButton2?: (inputValue?: string) => void;
  input?: {
    label: string;
    defaultValue?: string;
    validate: (val: string) => string | true;
    onValidationError?: (errorMessage: string) => void;
  };
  enterKeyTriggersButton?: 1 | 2;
}

export interface ContextMenuItem {
  id: string;
  label: string;
  labelEmphasis?: string;
  promptItem?: PromptItem;
  function?: () => void;
  dividerBefore?: boolean;
}

export type ContextMenuType =
  "header-file-tab" | "grid-item" | "grid-attribute" | "drawer-attribute";

export interface ContextMenu {
  type: ContextMenuType;
  event: React.MouseEvent;
  items: ContextMenuItem[];
}

export interface Badge {
  count: number;
}

// Snackbar (UI Toast) - for user feedback messages
export type AlertSeverity =
  "success" | "error" | "info" | "warning" | undefined;

export interface SnackbarState {
  open: boolean;
  content: string | null;
  severity: AlertSeverity;
}

export type SnackbarAction =
  | { type: "show"; severity: AlertSeverity; content: string }
  | { type: "close" };

// Data sent from the main process (requestData)
export interface TodoDataState {
  headers: HeadersObject | null;
  attributes: Attributes | null;
  filters: Filters;
  hiddenCategories: string[];
  todoData: TodoData | null;
}

export type TodoDataAction =
  | { type: "received"; requestedData: RequestedData | null }
  | { type: "clearTodoData" };

// Todo dialog: open state, the todo being edited, and the preview fields
export interface TodoDialogState {
  dialogOpen: boolean;
  todoObject: TodoObject | null;
  attributeFields: TodoObject | null;
}

export type TodoDialogAction =
  | { type: "open"; todoObject?: TodoObject | null }
  | { type: "close" }
  | { type: "setTodoObject"; todoObject: TodoObject | null }
  | { type: "setAttributeFields"; attributeFields: TodoObject | null };

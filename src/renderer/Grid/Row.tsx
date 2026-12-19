import React, { memo, useContext } from "react";
import Checkbox from "@mui/material/Checkbox";
import Tooltip from "@mui/material/Tooltip";
import CircleChecked from "@mui/icons-material/CheckCircle";
import CircleUnchecked from "@mui/icons-material/RadioButtonUnchecked";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import EventNoteIcon from "@mui/icons-material/EventNote";
import { useTranslation } from "react-i18next";
import { SnackbarAction, TodoDialogAction } from "@sleek-types";
import { useAttributeContextMenu } from "../Shared/useAttributeContextMenu";
import { useRowContextMenu } from "../Shared/useRowContextMenu";
import { escapeHtml } from "../Shared/escapeHtml";

import RendererComponent from "./Renderer";
import { PomodoroOverlayContext } from "../Pomodoro/usePomodoro";
import { HandleFilterSelect, IsSelected } from "../Shared";
import "./Row.scss";
import {
  ContextMenu,
  Filters,
  SettingStore,
  TodoObject,
  PromptItem,
} from "@sleek-types";

const { ipcRenderer } = window.api;

const trackedClickSelector = [
  "priority",
  "projects",
  "contexts",
  "pm",
  "due",
  "t",
  "rec",
]
  .map((key) => `[data-testid="datagrid-button-${key}"]`)
  .concat([
    '[data-testid="datagrid-picker-date-due"]',
    '[data-testid="datagrid-picker-date-t"]',
    '[data-testid="datagrid-picker-recurrence"]',
  ])
  .join(",");

interface RowProps {
  todoObject: TodoObject;
  filters: Filters | null;
  onTodoDialog: React.Dispatch<TodoDialogAction>;
  setContextMenu: React.Dispatch<React.SetStateAction<ContextMenu | null>>;
  setPromptItem: React.Dispatch<React.SetStateAction<PromptItem | null>>;
  settings: SettingStore;
  onNotification: React.Dispatch<SnackbarAction>;
}

const Row: React.FC<RowProps> = memo(
  ({
    todoObject,
    filters,
    onTodoDialog,
    setContextMenu,
    setPromptItem,
    settings,
    onNotification,
  }) => {
    const { t } = useTranslation();
    const { openRowLineNumber } = useContext(PomodoroOverlayContext);
    const { handleContextMenu: handleAttributeContextMenu } =
      useAttributeContextMenu({
        type: "grid-attribute",
        setContextMenu,

        settings,
        onNotification,
      });
    const { handleRowContextMenu } = useRowContextMenu({
      setContextMenu,
      t,
      ipcRenderer,
      files: settings.files,
    });

    const handleConfirmDelete = (): void => {
      if (todoObject)
        ipcRenderer.send("removeLineFromFile", todoObject.lineNumber);
    };

    const handleSaveToClipboard = (): void => {
      if (todoObject) ipcRenderer.send("saveToClipboard", todoObject.string);
    };

    const handleCheckboxChange = (
      event: React.ChangeEvent<HTMLInputElement>,
    ): void => {
      ipcRenderer.send(
        "toggleTodoComplete",
        todoObject.lineNumber,
        todoObject.string,
        event.target.checked,
      );
    };

    const isCompleteCheckboxInput = (clickedElement: HTMLElement): boolean =>
      clickedElement.tagName.toLowerCase() === "input" &&
      !!clickedElement.closest('[data-testid="datagrid-checkbox-complete"]');

    // Clicks on these let the event bubble up so Matomo Tag Manager sees them
    const isTrackedClick = (clickedElement: HTMLElement): boolean =>
      !!clickedElement.closest(trackedClickSelector);

    const preventDialog = (clickedElement): boolean => {
      let match = false;

      // Check direct element
      if (clickedElement.classList.contains("MuiChip-label")) match = true;
      if (
        clickedElement.getAttribute("data-testid") === "datagrid-picker-date-t"
      )
        match = true;
      if (
        clickedElement.getAttribute("data-testid") ===
        "datagrid-picker-date-due"
      )
        match = true;
      if (clickedElement.tagName.toLowerCase() === "a") match = true;
      if (clickedElement.tagName.toLowerCase() === "input") match = true;
      if (clickedElement.tagName.toLowerCase() === "button") match = true;
      if (clickedElement.tagName.toLowerCase() === "img") match = true;

      // Check if element is inside a .filter container
      if (clickedElement.closest(".filter")) {
        const filterElement = clickedElement.closest(".filter");
        const attribute = filterElement.getAttribute("data-todotxt-attribute");
        if (attribute === "due" || attribute === "t") {
          match = true;
        }
      }

      // The pomodoro start icon must not open the dialog (svg children are the click target)
      if (clickedElement.closest(".pomodoro-start")) match = true;

      // Check if element is inside a DatePicker Popper
      if (clickedElement.closest(".MuiPopper-root")) match = true;
      if (clickedElement.closest(".MuiPickersLayout-root")) match = true;

      // Check if element is inside a RecurrencePicker Popover
      if (clickedElement.closest(".MuiPopover-root")) match = true;

      return match;
    };

    const handleRowClick = (
      event: React.MouseEvent | React.KeyboardEvent,
    ): void => {
      const clickedElement = event.target as HTMLElement;

      if (
        (event.type === "keydown" &&
          (event as React.KeyboardEvent).key === "Enter") ||
        event.type === "click"
      ) {
        if (isCompleteCheckboxInput(clickedElement)) {
          return;
        }
        if (event.type === "click" && isTrackedClick(clickedElement)) {
          return;
        }
        if (preventDialog(clickedElement)) {
          event.stopPropagation();
        } else if (todoObject) {
          event.preventDefault();
          onTodoDialog({ type: "open", todoObject });
        }
      } else if (
        (event.metaKey || event.ctrlKey) &&
        ((event as React.KeyboardEvent).key === "Delete" ||
          (event as React.KeyboardEvent).key === "Backspace")
      ) {
        setPromptItem({
          id: "delete",
          headline: t("prompt.delete.headline"),
          text: `${t("prompt.delete.text")}: <code>${escapeHtml(todoObject.string)}</code>`,
          button1: t("delete"),
          button1Key: "delete",
          onButton1: handleConfirmDelete,
        });
      } else if (
        (event.metaKey || event.ctrlKey) &&
        (event as React.KeyboardEvent).key === "c"
      ) {
        handleSaveToClipboard();
      }
    };

    // The open row stays visible above the dim layer but takes no input (inert blocks Tab)
    const isPomodoroRow = openRowLineNumber === todoObject.lineNumber;

    return (
      <>
        <li
          tabIndex={0}
          key={todoObject.lineNumber}
          className="row"
          data-pomodoro-active={isPomodoroRow || undefined}
          inert={isPomodoroRow}
          data-complete={todoObject.complete}
          data-hidden={todoObject.hidden}
          onClick={(event) => handleRowClick(event)}
          onKeyDown={(event) => handleRowClick(event)}
          onContextMenu={(event) =>
            handleRowContextMenu(
              event,
              todoObject.string,
              todoObject.lineNumber,
            )
          }
          data-testid={`datagrid-row`}
          data-todotxt-attribute="priority"
          data-todotxt-value={todoObject.priority}
        >
          <Checkbox
            icon={<CircleUnchecked />}
            checkedIcon={<CircleChecked />}
            tabIndex={0}
            data-testid="datagrid-checkbox-complete"
            checked={todoObject.complete}
            onChange={handleCheckboxChange}
          />

          {(settings.sorting[0].value != "priority" || settings.fileSorting) &&
            todoObject.priority && (
              <span
                data-todotxt-attribute="priority"
                data-todotxt-value={todoObject.priority}
                className={
                  IsSelected("priority", filters, [todoObject.priority])
                    ? "selected filter"
                    : "filter"
                }
                data-testid={`datagrid-button-priority`}
              >
                <button
                  onClick={() =>
                    HandleFilterSelect(
                      "priority",
                      [todoObject.priority!],
                      filters,
                      false,
                      null,
                    )
                  }
                  onContextMenu={(e) =>
                    handleAttributeContextMenu(
                      e,
                      todoObject.priority || "",
                      "priority",
                    )
                  }
                >
                  {todoObject.priority}
                </button>
              </span>
            )}

          {todoObject.completed && (
            <Tooltip
              title={`${t("shared.attributeMapping.completed")} ${todoObject.completed}`}
              arrow
            >
              <EventAvailableIcon
                data-todotxt-attribute="completed"
                data-testid={`datagrid-button-completed`}
              />
            </Tooltip>
          )}

          {todoObject.created && (
            <Tooltip
              title={`${t("shared.attributeMapping.created")} ${todoObject.created}`}
              arrow
            >
              <EventNoteIcon
                data-todotxt-attribute="created"
                data-testid={`datagrid-button-created`}
              />
            </Tooltip>
          )}

          {todoObject.hidden && (
            <VisibilityOffIcon data-todotxt-attribute="hidden " />
          )}

          <RendererComponent
            todoObject={todoObject}
            filters={filters ? filters : ({} as Filters)}
            settings={settings}
            setContextMenu={setContextMenu}
            onNotification={onNotification}
          />
        </li>
      </>
    );
  },
);

Row.displayName = "Row";

export default Row;

import React from "react";
import { IpcRenderer } from "electron";
import { ContextMenuItem, File, TodoObject } from "@sleek-types";
import { escapeHtml } from "./escapeHtml";

type ContextMenuProps = {
  event: React.MouseEvent;
  items: ContextMenuItem[];
};

type UseRowContextMenuProps = {
  setContextMenu: (menu: ContextMenuProps) => void;
  t: (key: string) => string;
  ipcRenderer: IpcRenderer;
  files: File[];
};

type UseRowContextMenuReturn = {
  handleRowContextMenu: (
    event: React.MouseEvent,
    todoObject: TodoObject,
  ) => void;
  handleToggleInProgress: (todoObject: TodoObject) => void;
};

export const useRowContextMenu = (
  props: UseRowContextMenuProps,
): UseRowContextMenuReturn => {
  const { setContextMenu, t, ipcRenderer, files } = props;

  const handleSaveToClipboard = (todoString: string) => {
    ipcRenderer.send("saveToClipboard", todoString);
  };

  const handleArchive = (lineNumber: number) => {
    ipcRenderer.send("requestArchive", lineNumber);
  };

  const handleConfirmDelete = (lineNumber: number) => {
    ipcRenderer.send("removeLineFromFile", lineNumber);
  };

  const handleToggleInProgress = (todoObject: TodoObject) => {
    ipcRenderer.send(
      "updateTodoObject",
      todoObject.lineNumber,
      todoObject.string,
      "inprogress",
      todoObject.inprogress ? "" : "1",
      true,
    );
  };

  const handleRowContextMenu = (
    event: React.MouseEvent,
    todoObject: TodoObject,
  ): void => {
    const { string: todoString, lineNumber } = todoObject;
    // Check if the right-click target is an attribute button
    const target = event.target as HTMLElement;
    const isAttributeButton = target.closest(
      'button[data-testid^="datagrid-button-"]',
    );

    // If right-clicked on an attribute button, let the button's handler take precedence
    if (isAttributeButton) {
      return;
    }

    const moveItems: ContextMenuItem[] = files.flatMap((file, index) =>
      file.active
        ? []
        : [
            {
              id: `move-${index}`,
              label: t("move.to"),
              labelEmphasis: file.todoFileName,
              function: () =>
                ipcRenderer.send("moveTodoToFile", lineNumber, index),
            },
          ],
    );
    if (moveItems.length > 0) {
      moveItems[0].dividerBefore = true;
    }

    const items: ContextMenuItem[] = [
      ...(todoObject.complete
        ? []
        : [
            {
              id: "inprogress",
              label: todoObject.inprogress
                ? t("removeInProgress")
                : t("markInProgress"),
              hint: t("middleClick"),
              function: () => handleToggleInProgress(todoObject),
            },
          ]),
      {
        id: "copy",
        label: t("copy"),
        function: () => handleSaveToClipboard(todoString),
      },
      {
        id: "archive",
        label: t("archive"),
        function: () => handleArchive(lineNumber),
      },
      ...moveItems,
      {
        id: "delete",
        label: t("delete"),
        ...(moveItems.length > 0 ? { dividerBefore: true } : {}),
        promptItem: {
          id: "delete",
          headline: t("prompt.delete.headline"),
          text: `${t("prompt.delete.text")}: <code>${escapeHtml(todoString)}</code>`,
          button1: t("delete"),
          onButton1: () => handleConfirmDelete(lineNumber),
        },
      },
    ];

    setContextMenu({
      event: event,
      items: items,
    });
  };

  return { handleRowContextMenu, handleToggleInProgress };
};

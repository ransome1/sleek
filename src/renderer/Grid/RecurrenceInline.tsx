import React, { useRef, useState } from "react";
import Chip from "@mui/material/Chip";
import RecurrencePicker from "../Picker/RecurrencePicker";
import { HandleFilterSelect } from "../Shared";
import { Filters, TodoObject } from "@sleek-types";

const { ipcRenderer } = window.api;

interface RecurrenceInlineProps {
  value: string;
  todoObject: TodoObject;
  filters: Filters;
  onContextMenu: (event: React.MouseEvent) => void;
}

const RecurrenceInline: React.FC<RecurrenceInlineProps> = ({
  value,
  todoObject,
  filters,
  onContextMenu,
}) => {
  const [recOpen, setRecOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);

  const handleRecChange = (_: string, newValue: string) => {
    ipcRenderer.send(
      "updateTodoObject",
      todoObject.lineNumber,
      todoObject.string,
      "rec",
      newValue,
      true,
    );
  };

  return (
    <>
      <button
        onClick={(event) => {
          if (
            (event.target as HTMLElement).closest(
              '[data-testid="datagrid-picker-recurrence"]',
            )
          )
            return;
          HandleFilterSelect("rec", [value], filters, false, null);
        }}
        onContextMenu={onContextMenu}
        data-testid="datagrid-button-rec"
      >
        <Chip label="rec:" />
        <div
          ref={triggerRef}
          onClick={() => setRecOpen(true)}
          data-testid="datagrid-picker-recurrence"
        >
          {value}
        </div>
      </button>
      {recOpen && (
        <RecurrencePicker
          recurrence={value}
          handleChange={handleRecChange}
          anchorEl={triggerRef.current}
          onClose={() => setRecOpen(false)}
        />
      )}
    </>
  );
};

export default RecurrenceInline;

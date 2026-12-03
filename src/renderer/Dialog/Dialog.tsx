import React, { useState, useEffect, useRef, memo } from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import { SnackbarAction } from "../../@types";
import { useTranslation } from "react-i18next";
import { DateTime } from "luxon";
import AutoSuggest from "./AutoSuggest";
import PriorityPicker from "./PriorityPicker";
import DatePicker from "./DatePicker";
import PomodoroPicker from "./PomodoroPicker";
import RecurrencePicker from "../Picker/RecurrencePicker";
import "./Dialog.scss";
import {
  Attributes,
  SettingStore,
  TodoDialogAction,
  TodoObject,
} from "../../@types";

const { ipcRenderer } = window.api;

interface DialogComponentProps {
  dialogOpen: boolean;
  onTodoDialog: React.Dispatch<TodoDialogAction>;
  todoObject: TodoObject | null;
  attributes: Attributes | null;
  attributeFields: TodoObject | null;
  onNotification: React.Dispatch<SnackbarAction>;
  settings: SettingStore;
}

const DialogComponent: React.FC<DialogComponentProps> = memo(
  ({
    dialogOpen,
    onTodoDialog,
    todoObject,
    attributes,
    attributeFields,
    onNotification,
    settings,
  }) => {
    const [priority, setPriority] = useState<string>("-");
    const [dueDate, setDueDate] = useState<string | null>(null);
    const [thresholdDate, setThresholdDate] = useState<string | null>(null);
    const [recurrence, setRecurrence] = useState<string | null>(null);
    const [pomodoro, setPomodoro] = useState<number | string>(0);
    const [textFieldValue, setTextFieldValue] = useState<string>("");
    const numRowsWithContent = textFieldValue
      ?.split("\n")
      .filter((line) => line.trim() !== "").length;

    const isUpdate = !!todoObject && todoObject.lineNumber >= 0;

    const { t } = useTranslation();

    const handleAdd = (): void => {
      try {
        if (textFieldValue) {
          const index = todoObject ? todoObject.lineNumber : -1;
          const string = textFieldValue.replaceAll(
            /\n/g,
            String.fromCharCode(16),
          );
          ipcRenderer.send("writeSingleTodoToFile", index, string);
          handleClose();
        } else {
          onNotification({
            type: "show",
            severity: "info",
            content: t("todoDialog.snackbar.emptyInput"),
          });
        }
      } catch (error: unknown) {
        console.error((error as Error).message);
      }
    };

    const handleClose = (): void => {
      onTodoDialog({ type: "close" });
      setTextFieldValue("");
    };

    const handleKeyDown = (
      event: React.KeyboardEvent<HTMLDivElement>,
    ): void => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        handleAdd();
      }
    };

    const updateAttributeFields = (todoObject: TodoObject | null): void => {
      if (todoObject) {
        setPriority(todoObject?.priority || "-");
        setDueDate(todoObject?.due || null);
        setThresholdDate(todoObject?.t || null);
        setRecurrence(todoObject?.rec || null);
        setPomodoro(todoObject?.pm || 0);
      }
    };

    const handleChange = (
      type: string,
      value: string | DateTime | null,
    ): void => {
      try {
        let updatedValue;
        if (type === "due" || type === "t") {
          const dateValue =
            value instanceof DateTime
              ? value
              : value
                ? DateTime.fromISO(value as string)
                : null;
          if (dateValue && dateValue.isValid)
            updatedValue = dateValue.toFormat("yyyy-MM-dd");
          else updatedValue = null;
        } else if (type === "pm") {
          updatedValue = value === "0" ? null : value;
        } else {
          updatedValue = value;
        }
        ipcRenderer.send(
          "updateTodoObject",
          todoObject?.lineNumber,
          textFieldValue,
          type,
          updatedValue,
          false, // Don't write to file in Dialog - only preview
        );
      } catch (error: unknown) {
        console.error(error);
      }
    };

    useEffect(() => {
      if (todoObject) {
        const updatedValue =
          todoObject.string?.replaceAll(String.fromCharCode(16), "\n") || "";
        // Prefill a space when nothing but a prio was selected
        if (/^\([A-Z]\)$/.test(updatedValue)) {
          setTextFieldValue(updatedValue + " ");
        } else {
          setTextFieldValue(updatedValue);
        }
      }
    }, [todoObject]);

    useEffect(() => {
      const handleTextFieldValue = (): void => {
        ipcRenderer.send(
          "updateAttributeFields",
          todoObject?.lineNumber,
          textFieldValue,
        );
      };
      const delayedSearch = setTimeout(handleTextFieldValue, 100);
      return (): void => {
        clearTimeout(delayedSearch);
      };
    }, [textFieldValue, todoObject?.lineNumber]);

    useEffect(() => {
      if (attributeFields) {
        updateAttributeFields(attributeFields);
      }
    }, [attributeFields]);

    const todoStringRef = useRef(todoObject?.string);

    useEffect(() => {
      todoStringRef.current = todoObject?.string;
    }, [todoObject?.string]);

    useEffect(() => {
      if (dialogOpen) {
        setTextFieldValue(todoStringRef.current || "");
      }
    }, [dialogOpen]);

    return (
      <Dialog
        id="DialogComponent"
        open={dialogOpen}
        onClose={handleClose}
        onKeyDown={handleKeyDown}
        autoFocus={true}
      >
        <DialogContent>
          <AutoSuggest
            textFieldValue={textFieldValue}
            setTextFieldValue={setTextFieldValue}
            attributes={attributes}
          />
          <PriorityPicker priority={priority} handleChange={handleChange} />
          <DatePicker
            date={dueDate}
            type="due"
            settings={settings}
            handleChange={(type, value) =>
              handleChange(type, value ? value.toString() : "")
            }
          />
          <DatePicker
            date={thresholdDate}
            type="t"
            settings={settings}
            handleChange={(type, value) =>
              handleChange(type, value ? value.toString() : "")
            }
          />
          <RecurrencePicker
            recurrence={recurrence}
            handleChange={handleChange}
          />
          <PomodoroPicker
            pomodoro={pomodoro}
            handleChange={(key, value) => handleChange(key, value.toString())}
          />
        </DialogContent>
        <DialogActions disableSpacing={true}>
          <button onClick={handleClose} data-testid="dialog-button-cancel">
            {t("cancel")}
          </button>
          <button
            onClick={handleAdd}
            data-testid={
              isUpdate ? "dialog-button-update" : "dialog-button-add"
            }
          >
            {isUpdate
              ? t("todoDialog.footer.update")
              : settings.bulkTodoCreation
                ? `${t("add")} (${numRowsWithContent || 0})`
                : `${t("add")}`}
          </button>
        </DialogActions>
      </Dialog>
    );
  },
);

DialogComponent.displayName = "DialogComponent";

export default DialogComponent;

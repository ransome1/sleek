import React, { useState, useRef, useEffect } from "react";
import FormControl from "@mui/material/FormControl";
import TextField from "@mui/material/TextField";
import Popover from "@mui/material/Popover";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import { useTranslation } from "react-i18next";
import { useRecurrenceFields } from "../hooks/useRecurrenceFields";
import RecurrencePopoverContent from "./RecurrencePopoverContent";
import "./RecurrencePicker.scss";

interface RecurrencePickerComponentProps {
  recurrence: string | null;
  handleChange: (key: string, value: string) => void;
  anchorEl?: HTMLElement | null;
  onClose?: () => void;
}

const RecurrencePickerComponent: React.FC<RecurrencePickerComponentProps> = ({
  recurrence,
  handleChange,
  anchorEl: externalAnchorEl,
  onClose,
}) => {
  const recurrenceFieldRef = useRef<HTMLInputElement | null>(null);
  const [internalAnchorEl, setInternalAnchorEl] = useState<HTMLElement | null>(
    null,
  );
  const { amount, interval, strictRecurrence } =
    useRecurrenceFields(recurrence);

  const { t } = useTranslation();

  useEffect(() => {
    const handleEnterKeyPress = (event: KeyboardEvent): void => {
      if (event.key === "Enter") {
        event.preventDefault();
        if (recurrenceFieldRef.current) {
          recurrenceFieldRef.current.click();
        }
      }
    };

    const fieldElement = recurrenceFieldRef.current;
    if (fieldElement) {
      fieldElement.addEventListener("keydown", handleEnterKeyPress);
    }

    return (): void => {
      if (fieldElement) {
        fieldElement.removeEventListener("keydown", handleEnterKeyPress);
      }
    };
  }, [recurrenceFieldRef]);

  const popoverContent = (
    <RecurrencePopoverContent
      recurrence={recurrence}
      amount={amount}
      interval={interval}
      strictRecurrence={strictRecurrence}
      handleChange={handleChange}
    />
  );

  return (
    <>
      {!externalAnchorEl && (
        <FormControl>
          <TextField
            label={t("todoDialog.recurrencePicker.label")}
            className="recurrencePicker"
            onChange={(event) => handleChange("rec", event.target.value ?? "")}
            value={recurrence || "-"}
            slotProps={{ htmlInput: { ref: recurrenceFieldRef } }}
            data-testid="dialog-picker-recurrence"
            onClick={(event) => {
              if (!externalAnchorEl) {
                setInternalAnchorEl(event.currentTarget);
              }
            }}
          />
        </FormControl>
      )}

      {externalAnchorEl ? (
        <ClickAwayListener
          onClickAway={() => {
            onClose?.();
          }}
        >
          <Popover
            id="recurrencePicker"
            open={Boolean(externalAnchorEl)}
            anchorEl={externalAnchorEl}
            onClose={() => {
              onClose?.();
            }}
            disableAutoFocus={true}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "center",
            }}
            transformOrigin={{
              vertical: "top",
              horizontal: "center",
            }}
          >
            {popoverContent}
          </Popover>
        </ClickAwayListener>
      ) : (
        <Popover
          id="recurrencePicker"
          open={Boolean(internalAnchorEl)}
          anchorEl={internalAnchorEl}
          onClose={() => {
            setInternalAnchorEl(null);
          }}
          disableAutoFocus={true}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "center",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "center",
          }}
        >
          {popoverContent}
        </Popover>
      )}
    </>
  );
};

export default RecurrencePickerComponent;

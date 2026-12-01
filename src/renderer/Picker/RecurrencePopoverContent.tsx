import React from "react";
import FormControl from "@mui/material/FormControl";
import TextField from "@mui/material/TextField";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Checkbox from "@mui/material/Checkbox";
import { useTranslation } from "react-i18next";
import {
  getAmount,
  getInterval,
  getStrictIndicator,
} from "./recurrenceHelpers";

interface RecurrencePopoverContentProps {
  recurrence: string | null;
  amount: string;
  interval: string;
  strictRecurrence: boolean;
  handleChange: (key: string, value: string) => void;
}

const RecurrencePopoverContent: React.FC<RecurrencePopoverContentProps> = ({
  recurrence,
  amount,
  interval,
  strictRecurrence,
  handleChange,
}) => {
  const { t } = useTranslation();

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <FormControl>
        <TextField
          autoFocus={true}
          label={t("todoDialog.recurrencePicker.every")}
          type="number"
          onChange={(event) => {
            const updatedRecurrence = getStrictIndicator(recurrence)
              ? "+" + event.target.value + getInterval(recurrence)
              : event.target.value + getInterval(recurrence);
            handleChange("rec", updatedRecurrence);
          }}
          value={amount}
          className="recurrencePickerPopupInput"
          slotProps={{
            htmlInput: {
              min: 0,
            },

            inputLabel: {
              shrink: true,
            },
          }}
        />
      </FormControl>
      <FormControl>
        <RadioGroup
          aria-labelledby="recurrencePickerRadioGroup"
          value={interval}
          onChange={(event) => {
            const updatedRecurrence = getStrictIndicator(recurrence)
              ? "+" + getAmount(recurrence) + event.target.defaultValue
              : getAmount(recurrence) + event.target.defaultValue;
            handleChange("rec", updatedRecurrence);
          }}
        >
          <FormControlLabel
            value="d"
            control={<Radio />}
            label={t("todoDialog.recurrencePicker.day")}
          />
          <FormControlLabel
            value="b"
            control={<Radio />}
            label={t("todoDialog.recurrencePicker.businessDay")}
          />
          <FormControlLabel
            value="w"
            control={<Radio />}
            label={t("todoDialog.recurrencePicker.week")}
          />
          <FormControlLabel
            value="m"
            control={<Radio />}
            label={t("todoDialog.recurrencePicker.month")}
          />
          <FormControlLabel
            value="y"
            control={<Radio />}
            label={t("todoDialog.recurrencePicker.year")}
          />
        </RadioGroup>
      </FormControl>
      <FormControl>
        <FormControlLabel
          control={
            <Checkbox
              checked={strictRecurrence}
              onChange={(event) => {
                const updatedRecurrence = event.target.checked
                  ? "+" + getAmount(recurrence) + getInterval(recurrence)
                  : getAmount(recurrence) + getInterval(recurrence);
                handleChange("rec", updatedRecurrence);
              }}
              name="strictRecurrenceCheckbox"
            />
          }
          label={t("todoDialog.recurrencePicker.strict")}
        />
      </FormControl>
    </div>
  );
};

export default RecurrencePopoverContent;

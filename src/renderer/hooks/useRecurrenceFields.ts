import { useEffect, useState } from "react";
import {
  getAmount,
  getInterval,
  getStrictIndicator,
} from "../Picker/recurrenceHelpers";

export function useRecurrenceFields(recurrence: string | null) {
  const [strictRecurrence, setStrictRecurrence] = useState<boolean>(false);
  const [interval, setInterval] = useState<string>("d");
  const [amount, setAmount] = useState<string>("1");

  useEffect(() => {
    setStrictRecurrence(getStrictIndicator(recurrence));
    setAmount(getAmount(recurrence));
    setInterval(getInterval(recurrence));
  }, [recurrence]);

  return { amount, interval, strictRecurrence };
}

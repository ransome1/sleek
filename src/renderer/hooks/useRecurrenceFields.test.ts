import { renderHook } from "@testing-library/react";
import { useRecurrenceFields } from "./useRecurrenceFields";

describe("useRecurrenceFields", () => {
  it("should read amount, interval and strict flag from a strict recurrence", () => {
    const { result } = renderHook(() => useRecurrenceFields("+3w"));

    expect(result.current).toEqual({
      amount: "3",
      interval: "w",
      strictRecurrence: true,
    });
  });

  it("should read default fields when the recurrence is null", () => {
    const { result } = renderHook(() => useRecurrenceFields(null));

    expect(result.current).toEqual({
      amount: "1",
      interval: "d",
      strictRecurrence: false,
    });
  });

  it("should update fields when the recurrence changes", () => {
    const { result, rerender } = renderHook(
      ({ recurrence }: { recurrence: string | null }) =>
        useRecurrenceFields(recurrence),
      { initialProps: { recurrence: "1d" as string | null } },
    );

    rerender({ recurrence: "+2m" });

    expect(result.current).toEqual({
      amount: "2",
      interval: "m",
      strictRecurrence: true,
    });
  });
});

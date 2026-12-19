import { describe, expect, it } from "vitest";
import { parsePomodoroDuration } from "./pomodoroDuration";

describe("parsePomodoroDuration", () => {
  it.each([
    ["25:00", 1500],
    ["5:00", 300],
    ["05:00", 300],
    ["00:30", 30],
    ["0:01", 1],
    ["90:59", 5459],
    [" 10:15 ", 615],
  ])("should convert %s to %i seconds", (input, expected) => {
    expect(parsePomodoroDuration(input)).toBe(expected);
  });

  it.each([
    "abc",
    "25",
    "25:60",
    "00:00",
    "0:00",
    "",
    "1:5",
    "100:00",
    "-5:00",
    "5:00:00",
  ])("should use 25:00 for invalid value %s", (input) => {
    expect(parsePomodoroDuration(input)).toBe(1500);
  });

  it("should use 25:00 for non-string values", () => {
    expect(parsePomodoroDuration(undefined)).toBe(1500);
    expect(parsePomodoroDuration(25)).toBe(1500);
  });
});

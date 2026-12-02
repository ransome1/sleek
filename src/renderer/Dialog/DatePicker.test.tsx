import { render, screen } from "@testing-library/react";
import DatePicker from "./DatePicker";
import { SettingStore } from "../../@types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const settings = { weekStart: 1, language: "en" } as unknown as SettingStore;

const getTestIdOf = (element: Element): string | null | undefined => {
  let current: Element | null = element;
  while (current) {
    const holder: Element | null = current.closest("[data-testid]");
    if (!holder) return null;
    const id = holder.getAttribute("data-testid");
    if (id && !id.endsWith("Icon")) return id;
    current = holder.parentElement;
  }
  return null;
};

describe("DatePicker test ids", () => {
  it.each(["due", "t"])(
    "should resolve the %s picker id from the field and the calendar button",
    (type) => {
      const { container } = render(
        <DatePicker
          date="2026-01-02"
          type={type}
          settings={settings}
          handleChange={vi.fn()}
        />,
      );
      const expectedId = `dialog-picker-date-${type}`;
      expect(screen.getAllByTestId(expectedId)).toHaveLength(1);
      const input = container.querySelector(".datePicker input") as Element;
      const button = screen.getByRole("button", { name: /choose date/i });
      expect(getTestIdOf(input)).toBe(expectedId);
      expect(getTestIdOf(button)).toBe(expectedId);
      expect(getTestIdOf(button.querySelector("svg") as Element)).toBe(
        expectedId,
      );
      const holder = screen.getByTestId(expectedId);
      expect(holder.classList.contains("datePicker")).toBe(true);
      expect(holder.contains(input)).toBe(true);
      expect(holder.contains(button)).toBe(true);
    },
  );
});

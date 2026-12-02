import { fireEvent, render, screen, within } from "@testing-library/react";
import PriorityPicker from "./PriorityPicker";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("PriorityPicker test ids", () => {
  it("should give each option an id built from its value", () => {
    render(<PriorityPicker priority="-" handleChange={vi.fn()} />);
    fireEvent.mouseDown(screen.getByRole("combobox"));
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getAllByRole("option")).toHaveLength(27);
    for (const value of ["-", "A", "B", "Z"]) {
      const option = within(listbox).getByTestId(
        `dialog-option-priority-${value}`,
      );
      expect(option.tagName).toBe("LI");
      expect(option.getAttribute("role")).toBe("option");
      expect(option.getAttribute("data-value")).toBe(value);
    }
  });

  it("should keep the existing picker id", () => {
    render(<PriorityPicker priority="A" handleChange={vi.fn()} />);
    expect(screen.getByTestId("dialog-picker-priority")).toBeTruthy();
  });
});

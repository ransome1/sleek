import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import RecurrencePicker from "./RecurrencePicker";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const renderPicker = (recurrence: string | null, handleChange = vi.fn()) =>
  render(
    <RecurrencePicker recurrence={recurrence} handleChange={handleChange} />,
  );

const getField = () => screen.getByTestId("dialog-picker-recurrence");
const getEveryInput = () =>
  screen.getByLabelText("todoDialog.recurrencePicker.every");

describe("RecurrencePicker", () => {
  it("should open the popover when clicking the recurrence field", () => {
    renderPicker("1d");

    fireEvent.click(getField());

    expect(getEveryInput()).toBeInTheDocument();
  });

  it("should open the popover when pressing Enter in the field", () => {
    renderPicker("1d");
    const input = screen.getByDisplayValue("1d");

    fireEvent.keyDown(input, { key: "Enter" });

    expect(getEveryInput()).toBeInTheDocument();
  });

  it("should send amount with the current interval when the amount changes", () => {
    const handleChange = vi.fn();
    renderPicker("1d", handleChange);
    fireEvent.click(getField());

    fireEvent.change(getEveryInput(), { target: { value: "3" } });

    expect(handleChange).toHaveBeenCalledWith("rec", "3d");
  });

  it("should keep the + prefix when the interval changes on a strict recurrence", () => {
    const handleChange = vi.fn();
    renderPicker("+2d", handleChange);
    fireEvent.click(getField());

    fireEvent.click(screen.getByLabelText("todoDialog.recurrencePicker.week"));

    expect(handleChange).toHaveBeenCalledWith("rec", "+2w");
  });

  it("should add + when the strict checkbox is checked", () => {
    const handleChange = vi.fn();
    renderPicker("1d", handleChange);
    fireEvent.click(getField());

    fireEvent.click(
      screen.getByLabelText("todoDialog.recurrencePicker.strict"),
    );

    expect(handleChange).toHaveBeenCalledWith("rec", "+1d");
  });

  it("should close the internal popover on Escape", async () => {
    renderPicker("1d");
    fireEvent.click(getField());
    expect(getEveryInput()).toBeInTheDocument();

    fireEvent.keyDown(getEveryInput(), { key: "Escape" });

    await waitFor(() =>
      expect(
        screen.queryByLabelText("todoDialog.recurrencePicker.every"),
      ).toBeNull(),
    );
  });
});

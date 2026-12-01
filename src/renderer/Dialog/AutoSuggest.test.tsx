import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import AutoSuggest from "./AutoSuggest";
import { Attributes } from "@sleek-types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const placeholderText = "todoDialog.input.placeholder";

const attributes = {
  contexts: { phone: {}, pc: {} },
  projects: { garden: {}, house: {} },
} as unknown as Attributes;

interface HarnessProps {
  initialValue: string;
  setTextFieldValueSpy: (value: string) => void;
}

const Harness = ({ initialValue, setTextFieldValueSpy }: HarnessProps) => {
  const [textFieldValue, setTextFieldValueState] = useState(initialValue);
  const setTextFieldValue = (value: React.SetStateAction<string>) => {
    const nextValue =
      typeof value === "function" ? value(textFieldValue) : value;
    setTextFieldValueSpy(nextValue);
    setTextFieldValueState(nextValue);
  };
  return (
    <AutoSuggest
      textFieldValue={textFieldValue}
      setTextFieldValue={setTextFieldValue}
      attributes={attributes}
    />
  );
};

const renderAutoSuggest = (initialValue = "") => {
  const setTextFieldValueSpy = vi.fn();
  render(
    <Harness
      initialValue={initialValue}
      setTextFieldValueSpy={setTextFieldValueSpy}
    />,
  );
  return { setTextFieldValueSpy };
};

const getTextarea = () =>
  screen.getByPlaceholderText(placeholderText) as HTMLTextAreaElement;

const typeText = (value: string, cursorPosition?: number) => {
  fireEvent.change(getTextarea(), {
    target: {
      value,
      ...(cursorPosition === undefined
        ? {}
        : { selectionStart: cursorPosition, selectionEnd: cursorPosition }),
    },
  });
};

describe("AutoSuggest", () => {
  it("should show the context suggestion when typing an @ token at the cursor end", () => {
    renderAutoSuggest();

    typeText("Call @ph");

    const suggestion = screen.getByTestId("dialog-autosuggest-button-context");
    expect(suggestion).toHaveTextContent("phone");
  });

  it("should show project suggestions when typing a + token", () => {
    renderAutoSuggest();

    typeText("Water +ga");

    expect(
      screen.getByTestId("dialog-autosuggest-button-project"),
    ).toHaveTextContent("garden");
    expect(
      screen.queryByTestId("dialog-autosuggest-button-context"),
    ).not.toBeInTheDocument();
  });

  it("should replace the partial token with the clicked suggestion", () => {
    const { setTextFieldValueSpy } = renderAutoSuggest();
    typeText("Call @ph");

    fireEvent.click(screen.getByText("phone"));

    expect(setTextFieldValueSpy).toHaveBeenLastCalledWith("Call @phone ");
  });

  it("should replace only the token when accepting a suggestion mid-text", () => {
    // CHARACTERIZATION: records current behavior
    // The slice uses matchPosition.end + 1, which skips the character after the token.
    // That character is always a space, line break, or end of text, and the appendix puts it back.
    const { setTextFieldValueSpy } = renderAutoSuggest();
    typeText("Call @ph now", 7);

    fireEvent.click(screen.getByText("phone"));

    expect(setTextFieldValueSpy).toHaveBeenLastCalledWith("Call @phone now");
  });

  it("should keep the char code 16 line break when accepting a suggestion followed by it", () => {
    const { setTextFieldValueSpy } = renderAutoSuggest();
    typeText(`Call @ph${String.fromCharCode(16)}now`, 8);

    fireEvent.click(screen.getByText("phone"));

    expect(setTextFieldValueSpy).toHaveBeenLastCalledWith(
      `Call @phone${String.fromCharCode(16)}now`,
    );
  });

  it("should accept the single suggestion when pressing Tab", () => {
    const { setTextFieldValueSpy } = renderAutoSuggest();
    typeText("Call @ph");

    fireEvent.keyDown(getTextarea(), { key: "Tab" });

    expect(setTextFieldValueSpy).toHaveBeenLastCalledWith("Call @phone ");
    expect(
      screen.queryByTestId("dialog-autosuggest-button-context"),
    ).not.toBeInTheDocument();
  });

  it("should accept the single suggestion when pressing ArrowDown", () => {
    const { setTextFieldValueSpy } = renderAutoSuggest();
    typeText("Call @ph");

    fireEvent.keyDown(getTextarea(), { key: "ArrowDown" });

    expect(setTextFieldValueSpy).toHaveBeenLastCalledWith("Call @phone ");
  });

  it("should not accept a suggestion when pressing Enter with suggestions open", () => {
    const { setTextFieldValueSpy } = renderAutoSuggest();
    typeText("Call @ph");
    setTextFieldValueSpy.mockClear();

    fireEvent.keyDown(getTextarea(), { key: "Enter" });

    expect(setTextFieldValueSpy).not.toHaveBeenCalled();
    expect(
      screen.getByTestId("dialog-autosuggest-button-context"),
    ).toHaveTextContent("phone");
  });

  it("should clear the suggestions when pressing Escape with suggestions open", () => {
    renderAutoSuggest();
    typeText("Call @ph");

    fireEvent.keyDown(getTextarea(), { key: "Escape" });

    expect(
      screen.queryByTestId("dialog-autosuggest-button-context"),
    ).not.toBeInTheDocument();
  });

  it("should keep the newline after an accepted suggestion when a newline follows the token", () => {
    const { setTextFieldValueSpy } = renderAutoSuggest();
    typeText("Call @ph\nnext line", 8);

    fireEvent.click(screen.getByText("phone"));

    expect(setTextFieldValueSpy).toHaveBeenLastCalledWith(
      "Call @phone\nnext line",
    );
  });

  it("should display char code 16 as a newline in the textarea", () => {
    renderAutoSuggest(`first${String.fromCharCode(16)}second`);

    expect(getTextarea().value).toBe("first\nsecond");
  });

  it("should give the textarea the dialog-autosuggest-textfield test id", () => {
    renderAutoSuggest();

    expect(getTextarea()).toHaveAttribute(
      "data-testid",
      "dialog-autosuggest-textfield",
    );
    expect(screen.getByTestId("dialog-autosuggest-textfield")).toBe(
      getTextarea(),
    );
  });

  it("should give the help button the dialog-autosuggest-button-help test id", () => {
    renderAutoSuggest();

    expect(
      screen.getByTestId("dialog-autosuggest-button-help"),
    ).toBeInTheDocument();
  });
});

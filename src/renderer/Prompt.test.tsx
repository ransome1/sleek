import { fireEvent, render, screen } from "@testing-library/react";
import Prompt from "./Prompt";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      changeLanguage: vi.fn(),
    },
  }),
}));

describe("Prompt", () => {
  const handleButton1 = vi.fn();
  const handleButton2 = vi.fn();
  const p = (
    <Prompt
      open
      onClose={() => {}}
      promptItem={{
        headline: "A or B?",
        text: "Please decide.",
        button1: "Option A",
        button1Key: "optionA",
        onButton1: handleButton1,
        button2: "Option B",
        button2Key: "optionB",
        onButton2: handleButton2,
      }}
      setPromptItem={() => {}}
      setContextMenu={() => {}}
    />
  );

  it("should show labels", () => {
    render(p);

    expect(screen.getByText("A or B?")).toBeInTheDocument();
    expect(screen.getByText("Please decide.")).toBeInTheDocument();
    expect(screen.getByText("cancel")).toBeInTheDocument();
    expect(screen.getByText("Option A")).toBeInTheDocument();
    expect(screen.getByText("Option B")).toBeInTheDocument();
  });

  it("should fire click events", () => {
    render(p);

    const btn1 = screen.getByTestId("prompt-button-optionA");
    const btn2 = screen.getByTestId("prompt-button-optionB");

    btn1.click();
    expect(handleButton1).toHaveBeenCalledTimes(1);
    btn2.click();
    expect(handleButton2).toHaveBeenCalledTimes(1);
  });

  it("should not use the label in the button test ids", () => {
    render(p);

    expect(
      screen.queryByTestId("prompt-button-Option A"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("prompt-button-Option B"),
    ).not.toBeInTheDocument();
  });

  it("should fall back to primary and secondary test ids when no keys are given", () => {
    render(
      <Prompt
        open
        onClose={() => {}}
        promptItem={{
          headline: "A or B?",
          text: "Please decide.",
          button1: "Option A",
          onButton1: handleButton1,
          button2: "Option B",
          onButton2: handleButton2,
        }}
        setPromptItem={() => {}}
        setContextMenu={() => {}}
      />,
    );

    expect(screen.getByTestId("prompt-button-primary")).toHaveTextContent(
      "Option A",
    );
    expect(screen.getByTestId("prompt-button-secondary")).toHaveTextContent(
      "Option B",
    );
  });
});

describe("Prompt test id", () => {
  const renderPrompt = (id?: string) =>
    render(
      <Prompt
        open
        onClose={() => {}}
        promptItem={{
          id,
          headline: "Confirm",
          text: "Continue?",
          button1: "Yes",
          onButton1: vi.fn(),
        }}
        setPromptItem={() => {}}
        setContextMenu={() => {}}
      />,
    );

  it("should add a test id based on the id when an id is given", () => {
    renderPrompt("removeFile");

    expect(screen.getByTestId("prompt-removeFile")).toBeInTheDocument();
  });

  it("should not add a prompt test id when no id is given", () => {
    renderPrompt();

    expect(screen.queryByTestId(/^prompt-(?!button-)/)).not.toBeInTheDocument();
  });
});

describe("Prompt characterization", () => {
  const basePromptItem = {
    headline: "Confirm",
    text: "Continue?",
    button1: "Yes",
    button1Key: "yes",
  };

  it("should render HTML in text as DOM elements", () => {
    // CHARACTERIZATION: Prompt intentionally renders caller-provided HTML via
    // dangerouslySetInnerHTML. Callers must escape user data before building text.
    render(
      <Prompt
        open
        onClose={vi.fn()}
        promptItem={{
          ...basePromptItem,
          text: "Delete <b>bold</b> <img src=x> todo",
          onButton1: vi.fn(),
        }}
        setPromptItem={vi.fn()}
        setContextMenu={vi.fn()}
      />,
    );

    expect(document.querySelector("b")).not.toBeNull();
    expect(document.querySelector("b")).toHaveTextContent("bold");
    expect(document.querySelector("img")).not.toBeNull();
  });

  it("should call onButton1 with the input value when pressing Enter by default", () => {
    const onButton1 = vi.fn();
    const setPromptItem = vi.fn();
    render(
      <Prompt
        open
        onClose={vi.fn()}
        promptItem={{
          ...basePromptItem,
          onButton1,
          input: {
            label: "Name",
            defaultValue: "start",
            validate: () => true,
          },
        }}
        setPromptItem={setPromptItem}
        setContextMenu={vi.fn()}
      />,
    );

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Enter" });

    expect(onButton1).toHaveBeenCalledWith("start");
    expect(setPromptItem).toHaveBeenCalledWith(null);
  });

  it("should call onButton2 when Enter is pressed and enterKeyTriggersButton is 2", () => {
    const onButton1 = vi.fn();
    const onButton2 = vi.fn();
    const setPromptItem = vi.fn();
    render(
      <Prompt
        open
        onClose={vi.fn()}
        promptItem={{
          ...basePromptItem,
          button2: "No",
          onButton1,
          onButton2,
          enterKeyTriggersButton: 2,
        }}
        setPromptItem={setPromptItem}
        setContextMenu={vi.fn()}
      />,
    );

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Enter" });

    expect(onButton2).toHaveBeenCalledTimes(1);
    expect(onButton1).not.toHaveBeenCalled();
    expect(setPromptItem).toHaveBeenCalledWith(null);
  });

  it("should do nothing on Enter when enterKeyTriggersButton is 2 but onButton2 is missing", () => {
    // CHARACTERIZATION: records current behavior; the handler is missing, so Enter returns early
    const onButton1 = vi.fn();
    const onClose = vi.fn();
    const setPromptItem = vi.fn();
    render(
      <Prompt
        open
        onClose={onClose}
        promptItem={{
          ...basePromptItem,
          onButton1,
          enterKeyTriggersButton: 2,
        }}
        setPromptItem={setPromptItem}
        setContextMenu={vi.fn()}
      />,
    );

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Enter" });

    expect(onButton1).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(setPromptItem).not.toHaveBeenCalled();
  });

  describe("Enter on a focused button", () => {
    const renderTwoButtons = (
      extra: Partial<React.ComponentProps<typeof Prompt>["promptItem"]> = {},
    ) => {
      const onButton1 = vi.fn();
      const onButton2 = vi.fn();
      const onClose = vi.fn();
      const setPromptItem = vi.fn();
      render(
        <Prompt
          open
          onClose={onClose}
          promptItem={{
            ...basePromptItem,
            button2: "No",
            button2Key: "no",
            onButton1,
            onButton2,
            ...extra,
          }}
          setPromptItem={setPromptItem}
          setContextMenu={vi.fn()}
        />,
      );
      return { onButton1, onButton2, onClose, setPromptItem };
    };

    it("should call onButton2 with the input value when Enter is pressed on the second button", () => {
      const { onButton1, onButton2, setPromptItem } = renderTwoButtons({
        input: { label: "Name", defaultValue: "start", validate: () => true },
      });
      const button2 = screen.getByTestId("prompt-button-no");
      button2.focus();

      fireEvent.keyDown(button2, { key: "Enter" });

      expect(onButton2).toHaveBeenCalledTimes(1);
      expect(onButton2).toHaveBeenCalledWith("start");
      expect(onButton1).not.toHaveBeenCalled();
      expect(setPromptItem).toHaveBeenCalledWith(null);
    });

    it("should run validation when Enter is pressed on a button", () => {
      const onValidationError = vi.fn();
      const { onButton2, setPromptItem } = renderTwoButtons({
        input: {
          label: "Name",
          defaultValue: "",
          validate: (value) => (value ? true : "required"),
          onValidationError,
        },
      });
      const button2 = screen.getByTestId("prompt-button-no");
      button2.focus();

      fireEvent.keyDown(button2, { key: "Enter" });

      expect(onValidationError).toHaveBeenCalledWith("required");
      expect(onButton2).not.toHaveBeenCalled();
      expect(setPromptItem).not.toHaveBeenCalled();
    });

    it("should call onClose when Enter is pressed on the cancel button", () => {
      const { onButton1, onClose } = renderTwoButtons();
      const cancel = screen.getByTestId("prompt-button-cancel");
      cancel.focus();

      fireEvent.keyDown(cancel, { key: "Enter" });

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButton1).not.toHaveBeenCalled();
    });

    it("should call onButton1 when Enter is pressed on the input", () => {
      const { onButton1, onButton2 } = renderTwoButtons({
        input: { label: "Name", defaultValue: "start", validate: () => true },
      });

      fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });

      expect(onButton1).toHaveBeenCalledWith("start");
      expect(onButton2).not.toHaveBeenCalled();
    });

    it("should do nothing on Enter in a timer-style prompt when no button is focused", () => {
      const onButton1 = vi.fn();
      const setPromptItem = vi.fn();
      render(
        <Prompt
          open
          onClose={vi.fn()}
          promptItem={{
            ...basePromptItem,
            button1: "End timer",
            button1Key: "pomodoro-end",
            onButton1,
            enterKeyTriggersButton: 2,
          }}
          setPromptItem={setPromptItem}
          setContextMenu={vi.fn()}
        />,
      );

      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Enter" });

      expect(onButton1).not.toHaveBeenCalled();
      expect(setPromptItem).not.toHaveBeenCalled();
    });

    it("should press End timer on Enter in a timer-style prompt when that button is focused", () => {
      const onButton1 = vi.fn();
      const setPromptItem = vi.fn();
      render(
        <Prompt
          open
          onClose={vi.fn()}
          promptItem={{
            ...basePromptItem,
            button1: "End timer",
            button1Key: "pomodoro-end",
            onButton1,
            enterKeyTriggersButton: 2,
          }}
          setPromptItem={setPromptItem}
          setContextMenu={vi.fn()}
        />,
      );
      const endButton = screen.getByTestId("prompt-button-pomodoro-end");
      endButton.focus();

      fireEvent.keyDown(endButton, { key: "Enter" });

      expect(onButton1).toHaveBeenCalledTimes(1);
      expect(setPromptItem).toHaveBeenCalledWith(null);
    });
  });

  it("should treat the Return key the same as Enter", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // "Return" is not a standard KeyboardEvent.key value, so this branch is suspected dead code.
    const onButton1 = vi.fn();
    const setPromptItem = vi.fn();
    render(
      <Prompt
        open
        onClose={vi.fn()}
        promptItem={{ ...basePromptItem, onButton1 }}
        setPromptItem={setPromptItem}
        setContextMenu={vi.fn()}
      />,
    );

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Return" });

    expect(onButton1).toHaveBeenCalledTimes(1);
    expect(setPromptItem).toHaveBeenCalledWith(null);
  });

  it("should pass typed input to onButton1 when clicking the button", () => {
    const onButton1 = vi.fn();
    const setPromptItem = vi.fn();
    render(
      <Prompt
        open
        onClose={vi.fn()}
        promptItem={{
          ...basePromptItem,
          onButton1,
          input: {
            label: "Name",
            validate: () => true,
          },
        }}
        setPromptItem={setPromptItem}
        setContextMenu={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "typed value" },
    });
    fireEvent.click(screen.getByTestId("prompt-button-yes"));

    expect(onButton1).toHaveBeenCalledWith("typed value");
    expect(setPromptItem).toHaveBeenCalledWith(null);
  });

  it("should call onValidationError and keep the prompt open when validation fails", () => {
    const onButton1 = vi.fn();
    const onValidationError = vi.fn();
    const setPromptItem = vi.fn();
    render(
      <Prompt
        open
        onClose={vi.fn()}
        promptItem={{
          ...basePromptItem,
          onButton1,
          input: {
            label: "Name",
            validate: (value) => (value ? true : "required"),
            onValidationError,
          },
        }}
        setPromptItem={setPromptItem}
        setContextMenu={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId("prompt-button-yes"));

    expect(onValidationError).toHaveBeenCalledWith("required");
    expect(onButton1).not.toHaveBeenCalled();
    expect(setPromptItem).not.toHaveBeenCalled();
  });

  it("should call onClose and not setPromptItem when clicking cancel", () => {
    const onClose = vi.fn();
    const setPromptItem = vi.fn();
    const onButton1 = vi.fn();
    render(
      <Prompt
        open
        onClose={onClose}
        promptItem={{ ...basePromptItem, onButton1 }}
        setPromptItem={setPromptItem}
        setContextMenu={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId("prompt-button-cancel"));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(setPromptItem).not.toHaveBeenCalled();
    expect(onButton1).not.toHaveBeenCalled();
  });
});

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import DialogComponent from "./Dialog";
import { Attributes, SettingStore, TodoObject } from "@sleek-types";

const { ipcRenderer } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const placeholderText = "todoDialog.input.placeholder";

const createTodoObject = (overrides: Partial<TodoObject> = {}): TodoObject =>
  ({
    body: "Buy milk",
    lineNumber: 3,
    complete: false,
    created: null,
    completed: null,
    contexts: null,
    projects: null,
    priority: null,
    hidden: false,
    due: null,
    dueString: null,
    t: null,
    tString: null,
    rec: null,
    pm: null,
    string: "Buy milk",
    notify: false,
    ...overrides,
  }) as TodoObject;

const settings = {
  bulkTodoCreation: false,
  language: "en",
  weekStart: 1,
} as unknown as SettingStore;

const attributes = {
  contexts: {},
  projects: {},
} as unknown as Attributes;

const renderDialog = (
  overrides: Partial<Parameters<typeof DialogComponent>[0]> = {},
) => {
  const props = {
    dialogOpen: true,
    onTodoDialog: vi.fn(),
    todoObject: null,
    attributes,
    attributeFields: null,
    onNotification: vi.fn(),
    settings,
    ...overrides,
  };
  const utils = render(<DialogComponent {...props} />);
  return { ...utils, props };
};

const getTextarea = () =>
  screen.getByPlaceholderText(placeholderText) as HTMLTextAreaElement;

const getPomodoroInput = () =>
  within(screen.getByTestId("dialog-picker-pomodoro")).getByRole(
    "spinbutton",
  ) as HTMLInputElement;

describe("Dialog", () => {
  beforeEach(() => {
    vi.mocked(ipcRenderer.send).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should show the todo string in the text field when mounted with a todo", () => {
    renderDialog({ todoObject: createTodoObject() });

    expect(getTextarea().value).toBe("Buy milk");
  });

  it("should show an empty text field when opened without a todo", () => {
    renderDialog();

    expect(getTextarea().value).toBe("");
  });

  it("should show the update button label when editing an existing todo", () => {
    renderDialog({ todoObject: createTodoObject({ lineNumber: 3 }) });

    expect(screen.getByTestId("dialog-button-update")).toHaveTextContent(
      "todoDialog.footer.update",
    );
  });

  it("should show the add button label when creating a new todo", () => {
    renderDialog();

    expect(screen.getByTestId("dialog-button-add")).toHaveTextContent(/^add$/);
  });

  it("should show the row count on the add button when bulk creation is enabled", () => {
    renderDialog({
      settings: { ...settings, bulkTodoCreation: true } as SettingStore,
    });

    fireEvent.change(getTextarea(), {
      target: { value: "first\n\nsecond\n " },
    });

    expect(screen.getByTestId("dialog-button-add")).toHaveTextContent(
      "add (2)",
    );
  });

  it("should use the add test ID when creating a new todo", () => {
    renderDialog();

    expect(screen.getByTestId("dialog-button-add")).toBeInTheDocument();
    expect(screen.queryByTestId("dialog-button-update")).toBeNull();
    expect(screen.queryByTestId("dialog-button-add-update")).toBeNull();
  });

  it("should use the add test ID when bulk creation is enabled", () => {
    renderDialog({
      settings: { ...settings, bulkTodoCreation: true } as SettingStore,
    });

    expect(screen.getByTestId("dialog-button-add")).toBeInTheDocument();
    expect(screen.queryByTestId("dialog-button-update")).toBeNull();
    expect(screen.queryByTestId("dialog-button-add-update")).toBeNull();
  });

  it("should use the update test ID when editing an existing todo", () => {
    renderDialog({ todoObject: createTodoObject({ lineNumber: 3 }) });

    expect(screen.getByTestId("dialog-button-update")).toBeInTheDocument();
    expect(screen.queryByTestId("dialog-button-add")).toBeNull();
    expect(screen.queryByTestId("dialog-button-add-update")).toBeNull();
  });

  it("should send writeSingleTodoToFile with the line number and text when clicking add", () => {
    const { props } = renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, string: "Buy milk" }),
    });

    fireEvent.click(screen.getByTestId("dialog-button-update"));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "writeSingleTodoToFile",
      3,
      "Buy milk",
    );
    expect(props.onTodoDialog).toHaveBeenCalledWith({ type: "close" });
  });

  it("should send -1 as the line number when adding a new todo", () => {
    renderDialog();

    fireEvent.change(getTextarea(), { target: { value: "New task" } });
    fireEvent.click(screen.getByTestId("dialog-button-add"));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "writeSingleTodoToFile",
      -1,
      "New task",
    );
  });

  it("should encode newlines as char code 16 when saving multi-line text", () => {
    renderDialog();

    fireEvent.change(getTextarea(), {
      target: { value: "line one\nline two" },
    });
    fireEvent.click(screen.getByTestId("dialog-button-add"));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "writeSingleTodoToFile",
      -1,
      `line one${String.fromCharCode(16)}line two`,
    );
  });

  it("should save when pressing Ctrl+Enter inside the dialog", () => {
    const { props } = renderDialog();

    fireEvent.change(getTextarea(), { target: { value: "Quick add" } });
    fireEvent.keyDown(screen.getByRole("dialog"), {
      key: "Enter",
      ctrlKey: true,
    });

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "writeSingleTodoToFile",
      -1,
      "Quick add",
    );
    expect(props.onTodoDialog).toHaveBeenCalledWith({ type: "close" });
  });

  it("should show the empty input notification and not save when adding an empty text", () => {
    const { props } = renderDialog();

    fireEvent.click(screen.getByTestId("dialog-button-add"));

    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "writeSingleTodoToFile",
      expect.anything(),
      expect.anything(),
    );
    expect(props.onNotification).toHaveBeenCalledWith({
      type: "show",
      severity: "info",
      content: "todoDialog.snackbar.emptyInput",
    });
    expect(props.onTodoDialog).not.toHaveBeenCalled();
  });

  it("should reset todo, attribute fields and dialog state when clicking cancel", () => {
    const { props } = renderDialog({
      todoObject: createTodoObject(),
    });

    fireEvent.click(screen.getByTestId("dialog-button-cancel"));

    expect(props.onTodoDialog).toHaveBeenCalledWith({ type: "close" });
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "writeSingleTodoToFile",
      expect.anything(),
      expect.anything(),
    );
  });

  it("should reset todo, attribute fields and dialog state after a successful add", () => {
    const { props } = renderDialog({
      todoObject: createTodoObject({ lineNumber: 3 }),
    });

    fireEvent.click(screen.getByTestId("dialog-button-update"));

    expect(props.onTodoDialog).toHaveBeenCalledWith({ type: "close" });
  });

  it("should send updateAttributeFields 100ms after the text field changes", () => {
    vi.useFakeTimers();
    renderDialog({ todoObject: createTodoObject({ lineNumber: 3 }) });

    act(() => {
      vi.advanceTimersByTime(100);
    });
    vi.mocked(ipcRenderer.send).mockClear();

    fireEvent.change(getTextarea(), { target: { value: "Buy eggs" } });

    act(() => {
      vi.advanceTimersByTime(99);
    });
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "updateAttributeFields",
      expect.anything(),
      expect.anything(),
    );

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(ipcRenderer.send).toHaveBeenCalledTimes(1);
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateAttributeFields",
      3,
      "Buy eggs",
    );
  });

  it("should only send updateAttributeFields once for rapid typing within the debounce window", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // With no todo, the line number sent is undefined rather than -1.
    vi.useFakeTimers();
    renderDialog();
    vi.mocked(ipcRenderer.send).mockClear();

    fireEvent.change(getTextarea(), { target: { value: "a" } });
    act(() => {
      vi.advanceTimersByTime(50);
    });
    fireEvent.change(getTextarea(), { target: { value: "ab" } });
    act(() => {
      vi.advanceTimersByTime(50);
    });
    fireEvent.change(getTextarea(), { target: { value: "abc" } });
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(ipcRenderer.send).toHaveBeenCalledTimes(1);
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateAttributeFields",
      undefined,
      "abc",
    );
  });

  it("should send updateTodoObject with the new priority when changing the priority picker", () => {
    renderDialog({ todoObject: createTodoObject({ lineNumber: 3 }) });

    fireEvent.mouseDown(
      within(screen.getByTestId("dialog-picker-priority")).getByRole(
        "combobox",
      ),
    );
    fireEvent.click(screen.getByRole("option", { name: "B" }));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "priority",
      "B",
      false,
    );
  });

  it("should send updateTodoObject with rec and the typed value when changing the recurrence picker", () => {
    renderDialog({ todoObject: createTodoObject({ lineNumber: 3 }) });

    fireEvent.change(
      within(screen.getByTestId("dialog-picker-recurrence")).getByRole(
        "textbox",
      ),
      { target: { value: "2d" } },
    );

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "rec",
      "2d",
      false,
    );
  });

  it("should send pm as an empty string when the pomodoro field is cleared", () => {
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, pm: 2 }),
      attributeFields: createTodoObject({ pm: 2 }),
    });

    fireEvent.change(
      within(screen.getByTestId("dialog-picker-pomodoro")).getByRole(
        "spinbutton",
      ),
      { target: { value: "" } },
    );

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "pm",
      "",
      false,
    );
  });

  it("should show an empty pomodoro field when attributeFields is null even though the todo has pm 2", () => {
    renderDialog({ todoObject: createTodoObject({ lineNumber: 3, pm: 2 }) });

    expect(getPomodoroInput().value).toBe("");
  });

  it("should show 0 in the pomodoro field when attributeFields has pm 0", () => {
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, pm: 0 }),
      attributeFields: createTodoObject({ pm: 0 }),
    });

    expect(getPomodoroInput().value).toBe("0");
  });

  it("should show the pm value from attributeFields in the pomodoro field", () => {
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, pm: 2 }),
      attributeFields: createTodoObject({ pm: 2 }),
    });

    expect(getPomodoroInput().value).toBe("2");
  });

  it("should send updateTodoObject with the typed pomodoro value as a string", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // The field is driven by attributeFields only, which is null here, so the field
    // stays empty after the change event (the typed value is not kept in the field).
    renderDialog({ todoObject: createTodoObject({ lineNumber: 3, pm: 2 }) });

    fireEvent.change(getPomodoroInput(), { target: { value: "5" } });

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "pm",
      "5",
      false,
    );
    expect(getPomodoroInput().value).toBe("");
  });

  it("should send 0 when the pomodoro field is changed to 0", () => {
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, pm: 2 }),
      attributeFields: createTodoObject({ pm: 2 }),
    });

    fireEvent.change(getPomodoroInput(), { target: { value: "0" } });

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "pm",
      "0",
      false,
    );
  });

  it("should close the dialog when pressing Escape", () => {
    const { props } = renderDialog();

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(props.onTodoDialog).toHaveBeenCalledWith({ type: "close" });
  });
});

describe("Dialog characterization", () => {
  beforeEach(() => {
    vi.mocked(ipcRenderer.send).mockClear();
  });

  it("should show the raw priority string after mount because the later effect wins", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // Two effects set textFieldValue on mount; the todoObject.string effect runs last,
    // so the priority-space prefill is overwritten and "(A)" is shown without the trailing space.
    renderDialog({
      todoObject: createTodoObject({ string: "(A)", priority: "A" }),
    });

    expect(getTextarea().value).toBe("(A)");
  });

  it("should show the char code 16 newline as a line break on mount", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // The mount effect swaps char code 16 for "\n", but the later effect overwrites it with the raw string.
    // AutoSuggest still converts char code 16 to "\n" for display, so the textarea shows a line break.
    renderDialog({
      todoObject: createTodoObject({
        string: `a${String.fromCharCode(16)}b`,
      }),
    });

    expect(getTextarea().value).toBe("a\nb");
  });

  it("should show the priority-prefilled value when the todoObject prop changes after mount", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // Only the todoObject effect runs on prop change, so the "(B) " prefill space is applied.
    const { rerender, props } = renderDialog({
      todoObject: createTodoObject({ string: "Buy milk" }),
    });

    rerender(
      <DialogComponent
        {...props}
        todoObject={createTodoObject({ string: "(B)", priority: "B" })}
      />,
    );

    expect(getTextarea().value).toBe("(B) ");
  });

  it("should keep typed text when re-rendering with the same todoObject while open", () => {
    const todoObject = createTodoObject({ string: "Buy milk" });
    const { rerender, props } = renderDialog({ todoObject });

    fireEvent.change(getTextarea(), { target: { value: "Buy milk today" } });
    rerender(<DialogComponent {...props} todoObject={todoObject} />);

    expect(getTextarea().value).toBe("Buy milk today");
  });

  it("should not run the open effect again when todoObject.string changes while open", () => {
    const { rerender, props } = renderDialog({
      todoObject: createTodoObject({ string: "Buy milk" }),
    });

    rerender(
      <DialogComponent
        {...props}
        todoObject={createTodoObject({ string: "(B)", priority: "B" })}
      />,
    );

    expect(getTextarea().value).toBe("(B) ");
  });
});

describe("Dialog date pickers", () => {
  const getDateInput = (index: number) =>
    document.querySelectorAll(".datePicker input")[index] as HTMLInputElement;

  const getClearButton = (index: number) =>
    screen.getAllByTitle("Clear")[index] as HTMLButtonElement;

  const getUpdateTodoObjectCalls = () =>
    vi
      .mocked(ipcRenderer.send)
      .mock.calls.filter(([channel]) => channel === "updateTodoObject");

  beforeEach(() => {
    vi.mocked(ipcRenderer.send).mockClear();
  });

  it("should send updateTodoObject with the picked due date as yyyy-MM-dd", () => {
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, due: "2026-03-05" }),
    });

    fireEvent.change(getDateInput(0), { target: { value: "2026-04-10" } });

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "due",
      "2026-04-10",
      false,
    );
  });

  it("should send updateTodoObject with the picked threshold date as yyyy-MM-dd", () => {
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, t: "2026-01-02" }),
    });

    fireEvent.change(getDateInput(1), { target: { value: "2026-05-06" } });

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "t",
      "2026-05-06",
      false,
    );
  });

  it("should send updateTodoObject with null when the due date clear button is clicked", () => {
    const todoObject = createTodoObject({ lineNumber: 3, due: "2026-03-05" });
    renderDialog({ todoObject, attributeFields: todoObject });

    fireEvent.click(getClearButton(0));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "due",
      null,
      false,
    );
  });

  it("should send updateTodoObject with null when the threshold date clear button is clicked", () => {
    const todoObject = createTodoObject({
      lineNumber: 3,
      due: "2026-03-05",
      t: "2026-01-02",
    });
    renderDialog({ todoObject, attributeFields: todoObject });

    fireEvent.click(getClearButton(1));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      3,
      "Buy milk",
      "t",
      null,
      false,
    );
  });

  it("should not send updateTodoObject when the hidden due date input receives an empty value", () => {
    // CHARACTERIZATION: hidden-input autofill path only. The real clear path (DatePicker onClear
    // -> handleChange(type, null)) is covered by the clear button tests above.
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, due: "2026-03-05" }),
    });

    fireEvent.change(getDateInput(0), { target: { value: "" } });

    expect(getUpdateTodoObjectCalls()).toHaveLength(0);
  });

  it("should not send updateTodoObject when an invalid ISO date is entered", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // Observed: an invalid ISO string sends no updateTodoObject, so the null branch for
    // invalid dates in handleChange is not reached through this input.
    renderDialog({
      todoObject: createTodoObject({ lineNumber: 3, due: "2026-03-05" }),
    });

    fireEvent.change(getDateInput(0), { target: { value: "not-a-date" } });

    expect(getUpdateTodoObjectCalls()).toHaveLength(0);
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { HandleFilterSelect } from "../Shared";
import RendererComponent from "./Renderer";
import Row from "./Row";
import { SettingStore, TodoObject } from "@sleek-types";

const { ipcRenderer } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../Shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../Shared")>();
  return {
    ...actual,
    HandleFilterSelect: vi.fn(),
    IsSelected: vi.fn(() => false),
  };
});

vi.mock("../Shared/useAttributeContextMenu", () => ({
  useAttributeContextMenu: () => ({ handleContextMenu: vi.fn() }),
}));

const settings = {
  useHumanFriendlyDates: false,
  weekStart: 1,
  language: "en",
} as SettingStore;

const createTodoObject = (overrides: Partial<TodoObject>): TodoObject =>
  ({
    body: "",
    lineNumber: 0,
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
    string: "",
    notify: false,
    ...overrides,
  }) as TodoObject;

const renderBody = (body: string, overrides: Partial<TodoObject> = {}) =>
  render(
    <RendererComponent
      todoObject={createTodoObject({ body, string: body, ...overrides })}
      filters={{}}
      settings={settings}
      setContextMenu={vi.fn()}
    />,
  );

const rerenderBody = (
  rerender: ReturnType<typeof render>["rerender"],
  body: string,
  overrides: Partial<TodoObject> = {},
) =>
  rerender(
    <RendererComponent
      todoObject={createTodoObject({ body, string: body, ...overrides })}
      filters={{}}
      settings={settings}
      setContextMenu={vi.fn()}
    />,
  );

describe("Renderer", () => {
  beforeEach(() => {
    vi.mocked(HandleFilterSelect).mockClear();
    vi.mocked(ipcRenderer.send).mockClear();
  });

  it("should render plain text body as text", () => {
    const { container } = renderBody("Buy milk tomorrow");

    expect(container).toHaveTextContent("Buy milk tomorrow");
    expect(screen.queryByTestId("datagrid-button-contexts")).toBeNull();
    expect(screen.queryByTestId("datagrid-button-projects")).toBeNull();
  });

  it("should render @context as a button without the @ prefix that calls HandleFilterSelect", () => {
    renderBody("Call @phone");

    const button = screen.getByTestId("datagrid-button-contexts");
    expect(button).toHaveTextContent(/^phone$/);

    fireEvent.click(button);
    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "contexts",
      ["phone"],
      {},
      false,
      null,
    );
  });

  it("should render +project as a button without the + prefix that calls HandleFilterSelect", () => {
    renderBody("Write report +Roadmap");

    const button = screen.getByTestId("datagrid-button-projects");
    expect(button).toHaveTextContent(/^Roadmap$/);

    fireEvent.click(button);
    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "projects",
      ["Roadmap"],
      {},
      false,
      null,
    );
  });

  it("should render due: token as a date chip", () => {
    const { container } = renderBody("Pay rent due:2026-12-01", {
      due: "2026-12-01",
      dueString: "2026-12-01",
    });

    expect(
      container.querySelector('[data-todotxt-attribute="due"]'),
    ).not.toBeNull();
    expect(screen.getByTestId("datagrid-button-due")).toHaveTextContent("due:");
    expect(screen.getByTestId("datagrid-picker-date-due")).toHaveTextContent(
      "2026-12-01",
    );
  });

  it("should render pm: token as a pomodoro button", () => {
    renderBody("Study pm:3");

    const button = screen.getByTestId("datagrid-button-pm");
    expect(button).toHaveTextContent("3");
    expect(button).toHaveClass("pomodoro");
    expect(button.querySelector('img[alt="Pomodoro"]')).not.toBeNull();
  });

  it("should show the chip and the start button for pm:0 and filter by 0", () => {
    renderBody("Study pm:0");

    const button = screen.getByTestId("datagrid-button-pm");
    expect(button).toHaveTextContent("0");
    expect(screen.getByTestId("datagrid-button-pm-start")).toBeTruthy();
    fireEvent.click(button);
    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "pm",
      ["0"],
      {},
      false,
      null,
    );
  });

  it("should render the start icon as an always visible part of the pomodoro chip", () => {
    renderBody("Study pm:15");

    expect(screen.getByTestId("datagrid-button-pm")).toHaveTextContent("15");
    const start = screen.getByTestId("datagrid-button-pm-start");
    expect(start).toHaveClass("pomodoro-start");
    expect(start.closest(".pomodoro-chip")).not.toBeNull();
  });

  it.each([
    "Study pm:2/x",
    "Study pm:1/3",
    "Study pm:2.5",
    "Study pm:-1",
    "Study",
  ])("should render no pm chip and no start icon for %s", (body) => {
    renderBody(body);

    expect(screen.queryByTestId("datagrid-button-pm")).toBeNull();
    expect(screen.queryByTestId("datagrid-button-pm-start")).toBeNull();
  });

  it("should render plain https URL as a link without a target attribute", () => {
    // CHARACTERIZATION: records current behavior; the markdown link override drops target and title
    renderBody("See https://example.com/page for details");

    const link = screen.getByRole("link", {
      name: "https://example.com/page",
    });
    expect(link).toHaveAttribute("href", "https://example.com/page");
    expect(link).not.toHaveAttribute("target");
  });

  it("should open a link in the browser instead of navigating when clicked", () => {
    renderBody("See https://example.com/page for details");

    fireEvent.click(screen.getByRole("link"));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "openInBrowser",
      "https://example.com/page",
    );
  });

  it("should render mid-sentence custom protocol URL once as a link", () => {
    const { container } = renderBody("see joplin://x/abc ok");

    expect(container.querySelectorAll("a")).toHaveLength(1);
    expect(container.querySelector("a")).toHaveAttribute(
      "href",
      "joplin://x/abc",
    );
    expect(
      container.querySelectorAll('[data-todotxt-attribute="custom-tag"]'),
    ).toHaveLength(0);
    expect(
      container.querySelectorAll('[data-todotxt-attribute="url"]'),
    ).toHaveLength(1);
    expect(container.textContent).toBe("see joplin://x/abc ok");
  });

  it("should render custom protocol URL at the start of the body once as a link", () => {
    const { container } = renderBody("joplin://x/abc ok");

    expect(container.querySelectorAll("a")).toHaveLength(1);
    expect(container.querySelector("a")).toHaveAttribute(
      "href",
      "joplin://x/abc",
    );
    expect(
      container.querySelectorAll('[data-todotxt-attribute="custom-tag"]'),
    ).toHaveLength(0);
    expect(container.textContent).toBe("joplin://x/abc ok");
  });

  it("should render a custom protocol-like token ending in ] as typed", () => {
    const { container } = renderBody("see x://a] ok");

    expect(container.querySelector("a")).toHaveAttribute("href", "x://a]");
    expect(container.textContent).toBe("see x://a] ok");
  });

  it("should render a key:value custom tag as a custom-tag span", () => {
    const { container } = renderBody("Plan trip location:paris");

    const customTag = container.querySelector(
      '[data-todotxt-attribute="custom-tag"]',
    );
    expect(customTag).not.toBeNull();
    expect(customTag).toHaveTextContent("location:paris");
    expect(container.querySelectorAll("a")).toHaveLength(0);
    expect(container.textContent).toBe("Plan trip location:paris");
  });

  it("should render rec: token as a recurrence button", () => {
    renderBody("Water plants rec:1d", { rec: "1d" });

    const button = screen.getByTestId("datagrid-button-rec");
    expect(button).toHaveTextContent("rec:");
    expect(button).toHaveTextContent("1d");
    expect(screen.queryByText("todoDialog.recurrencePicker.every")).toBeNull();
  });

  it("should open the recurrence picker when clicking the rec: value", () => {
    renderBody("Water plants rec:1d", { rec: "1d" });

    fireEvent.click(screen.getByText("1d"));

    expect(
      screen.getAllByText("todoDialog.recurrencePicker.every").length,
    ).toBeGreaterThan(0);
  });

  it("should render two rec: tokens when the same instance is rerendered", () => {
    const { rerender, container } = renderBody("Water plants rec:1d", {
      rec: "1d",
    });

    rerenderBody(rerender, "Water rec:1d and mow rec:1w");

    expect(
      container.querySelectorAll('[data-todotxt-attribute="rec"]'),
    ).toHaveLength(2);
    expect(container.textContent).toBe("Waterrec:1d and mowrec:1w");
  });

  it("should render a body without rec: after one with rec: on the same instance", () => {
    const { rerender, container } = renderBody("Water plants rec:1d", {
      rec: "1d",
    });

    rerenderBody(rerender, "Water plants");

    expect(
      container.querySelectorAll('[data-todotxt-attribute="rec"]'),
    ).toHaveLength(0);
    expect(container.textContent).toBe("Water plants");
  });

  it("should keep the rec chip DOM node on rerender with an equal but new body", () => {
    const { rerender } = renderBody("Water plants rec:1d", { rec: "1d" });
    const before = screen.getByTestId("datagrid-button-rec");

    rerenderBody(rerender, "Water plants rec:1d", { rec: "1d" });

    expect(screen.getByTestId("datagrid-button-rec")).toBe(before);
  });

  it("should keep the same rec chip DOM node when rerendered with identical prop references", () => {
    // Records current behavior: React.memo bails out on identical prop references, so nothing
    // re-renders and the chip button stays the same DOM node.
    const todoObject = createTodoObject({
      body: "Water plants rec:1d",
      string: "Water plants rec:1d",
      rec: "1d",
    });
    const filters = {};
    const setContextMenu = vi.fn();
    const { rerender } = render(
      <RendererComponent
        todoObject={todoObject}
        filters={filters}
        settings={settings}
        setContextMenu={setContextMenu}
      />,
    );
    const before = screen.getByTestId("datagrid-button-rec");

    rerender(
      <RendererComponent
        todoObject={todoObject}
        filters={filters}
        settings={settings}
        setContextMenu={setContextMenu}
      />,
    );

    expect(screen.getByTestId("datagrid-button-rec")).toBe(before);
  });

  it("should render hidden h:1 token as an empty attribute span", () => {
    const { container } = renderBody("Secret task h:1");

    const hiddenSpan = container.querySelector(
      '[data-todotxt-attribute="hidden"]',
    );
    expect(hiddenSpan).not.toBeNull();
    expect(hiddenSpan).toBeEmptyDOMElement();
    expect(container.textContent).toBe("Secret task");
  });
});

describe("Renderer rec popover characterization", () => {
  beforeEach(() => {
    vi.mocked(HandleFilterSelect).mockClear();
    vi.mocked(ipcRenderer.send).mockClear();
  });

  const openRecPicker = () => fireEvent.click(screen.getByText("1d"));
  const getEveryInput = () =>
    screen.getByLabelText("todoDialog.recurrencePicker.every");

  it("should send updateTodoObject with shouldWrite true when the rec amount changes", () => {
    renderBody("Water plants rec:1d", { rec: "1d" });
    openRecPicker();

    fireEvent.change(getEveryInput(), { target: { value: "2" } });

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      0,
      "Water plants rec:1d",
      "rec",
      "2d",
      true,
    );
  });

  it("should close the recurrence popover when Escape is pressed", () => {
    renderBody("Water plants rec:1d", { rec: "1d" });
    openRecPicker();
    expect(getEveryInput()).toBeInTheDocument();

    fireEvent.keyDown(getEveryInput(), { key: "Escape" });

    expect(
      screen.queryByLabelText("todoDialog.recurrencePicker.every"),
    ).toBeNull();
  });

  it("should close the recurrence popover when clicking the popover backdrop", () => {
    renderBody("Water plants rec:1d", { rec: "1d" });
    openRecPicker();
    const backdrop = document.querySelector(".MuiBackdrop-root");
    expect(backdrop).not.toBeNull();

    fireEvent.click(backdrop!);

    expect(
      screen.queryByLabelText("todoDialog.recurrencePicker.every"),
    ).toBeNull();
  });

  it("should keep the recurrence popover open when clicking document.body", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // The ClickAwayListener wrapper does not close on a plain document.body click in jsdom;
    // only the Popover backdrop closes it. Click-away therefore depends on the backdrop.
    renderBody("Water plants rec:1d", { rec: "1d" });
    openRecPicker();

    fireEvent.click(document.body);

    expect(getEveryInput()).toBeInTheDocument();
  });

  it("should call HandleFilterSelect when clicking the rec: chip", () => {
    renderBody("Water plants rec:1d", { rec: "1d" });

    fireEvent.click(screen.getByText("rec:"));

    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "rec",
      ["1d"],
      {},
      false,
      null,
    );
  });

  it("should keep the recurrence popover open when the parent rerenders with equal but new props", () => {
    const { rerender } = renderBody("Water plants rec:1d", { rec: "1d" });
    openRecPicker();
    expect(getEveryInput()).toBeInTheDocument();

    rerenderBody(rerender, "Water plants rec:1d", { rec: "1d" });

    expect(getEveryInput()).toBeInTheDocument();
  });

  it("should update the rec chip value when the parent rerenders with a changed body", () => {
    const { rerender } = renderBody("Water plants rec:1d", { rec: "1d" });

    rerenderBody(rerender, "Water plants rec:1w", { rec: "1w" });

    expect(screen.getByTestId("datagrid-button-rec")).toHaveTextContent("1w");
  });

  it("should keep the inline recurrence picker open when the recurrence value changes", () => {
    const { rerender } = renderBody("Water plants rec:1d", { rec: "1d" });
    openRecPicker();
    expect(getEveryInput()).toBeInTheDocument();

    rerenderBody(rerender, "Water plants rec:2d", { rec: "2d" });

    expect(getEveryInput()).toBeInTheDocument();
  });
});

describe("Renderer tracked clicks inside a row", () => {
  const renderRow = (body: string, overrides: Partial<TodoObject> = {}) => {
    const onParentClick = vi.fn();
    const onTodoDialog = vi.fn();
    render(
      <ul onClick={onParentClick}>
        <Row
          todoObject={createTodoObject({ body, string: body, ...overrides })}
          filters={{}}
          onTodoDialog={onTodoDialog}
          setContextMenu={vi.fn()}
          setPromptItem={vi.fn()}
          settings={{ ...settings, sorting: [{ value: "due" }] } as never}
          onNotification={vi.fn()}
        />
      </ul>,
    );
    return { onParentClick, onTodoDialog };
  };

  beforeEach(() => {
    vi.mocked(HandleFilterSelect).mockClear();
  });

  it.each([
    ["datagrid-button-projects", "Write +Roadmap", {}, "projects", ["Roadmap"]],
    ["datagrid-button-contexts", "Call @phone", {}, "contexts", ["phone"]],
    ["datagrid-button-pm", "Study pm:3", {}, "pm", ["3"]],
  ])(
    "should let a click on %s reach a parent, not open the dialog and still filter",
    (testId, body, overrides, key, value) => {
      const { onParentClick, onTodoDialog } = renderRow(body, overrides);

      fireEvent.click(screen.getByTestId(testId));

      expect(onParentClick).toHaveBeenCalledTimes(1);
      expect(onTodoDialog).not.toHaveBeenCalled();
      expect(HandleFilterSelect).toHaveBeenCalledWith(
        key,
        value,
        {},
        false,
        null,
      );
    },
  );

  it.each([
    [
      "due",
      "Pay due:2026-12-01",
      { due: "2026-12-01", dueString: "2026-12-01" },
    ],
    ["t", "Pay t:2026-12-01", { t: "2026-12-01", tString: "2026-12-01" }],
  ])(
    "should let a click on the %s date chip reach a parent, not open the dialog and still filter",
    (type, body, overrides) => {
      const { onParentClick, onTodoDialog } = renderRow(body, overrides);

      fireEvent.click(screen.getByTestId(`datagrid-button-${type}`));

      expect(onParentClick).toHaveBeenCalledTimes(1);
      expect(onTodoDialog).not.toHaveBeenCalled();
      expect(HandleFilterSelect).toHaveBeenCalledWith(
        type,
        ["2026-12-01"],
        {},
        false,
        null,
      );
    },
  );

  it.each([
    [
      "due",
      "Pay due:2026-12-01",
      { due: "2026-12-01", dueString: "2026-12-01" },
    ],
    ["t", "Pay t:2026-12-01", { t: "2026-12-01", tString: "2026-12-01" }],
  ])(
    "should let a click on the %s date text reach a parent, not open the dialog, not filter and open the picker",
    (type, body, overrides) => {
      const { onParentClick, onTodoDialog } = renderRow(body, overrides);

      fireEvent.click(screen.getByTestId(`datagrid-picker-date-${type}`));

      expect(onParentClick).toHaveBeenCalledTimes(1);
      expect(onTodoDialog).not.toHaveBeenCalled();
      expect(HandleFilterSelect).not.toHaveBeenCalled();
      expect(document.querySelector(".MuiPickersLayout-root")).not.toBeNull();
    },
  );

  it("should let a click on the rec chip reach a parent, not open the dialog and still filter", () => {
    const { onParentClick, onTodoDialog } = renderRow("Water rec:1d", {
      rec: "1d",
    });

    fireEvent.click(screen.getByText("rec:"));

    expect(onParentClick).toHaveBeenCalledTimes(1);
    expect(onTodoDialog).not.toHaveBeenCalled();
    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "rec",
      ["1d"],
      {},
      false,
      null,
    );
  });

  it("should put the recurrence picker test ID on the value inside the rec button", () => {
    renderRow("Water rec:1d", { rec: "1d" });

    const value = screen.getByTestId("datagrid-picker-recurrence");

    expect(value).toHaveTextContent("1d");
    expect(value.closest('[data-testid="datagrid-button-rec"]')).not.toBeNull();
  });

  it("should let a click on the recurrence value reach a parent, open the picker, not open the dialog and not filter", () => {
    const { onParentClick, onTodoDialog } = renderRow("Water rec:1d", {
      rec: "1d",
    });

    fireEvent.click(screen.getByTestId("datagrid-picker-recurrence"));

    expect(onParentClick).toHaveBeenCalledTimes(1);
    expect(onTodoDialog).not.toHaveBeenCalled();
    expect(HandleFilterSelect).not.toHaveBeenCalled();
    expect(
      screen.getAllByText("todoDialog.recurrencePicker.every").length,
    ).toBeGreaterThan(0);
  });

  it("should still stop a click inside the recurrence popover from reaching a parent", () => {
    const { onParentClick, onTodoDialog } = renderRow("Water rec:1d", {
      rec: "1d",
    });
    fireEvent.click(screen.getByTestId("datagrid-picker-recurrence"));
    onParentClick.mockClear();

    fireEvent.click(screen.getByLabelText("todoDialog.recurrencePicker.every"));

    expect(onParentClick).not.toHaveBeenCalled();
    expect(onTodoDialog).not.toHaveBeenCalled();
  });
});

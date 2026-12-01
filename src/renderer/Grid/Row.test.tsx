import { fireEvent, render, screen } from "@testing-library/react";
import Row from "./Row";
import { ContextMenuItem, SettingStore, TodoObject } from "@sleek-types";

const { ipcRenderer } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("./Renderer", () => ({
  default: () => null,
}));

vi.mock("../Shared/useAttributeContextMenu", () => ({
  useAttributeContextMenu: () => ({ handleContextMenu: vi.fn() }),
}));

const settings = {
  useHumanFriendlyDates: false,
  weekStart: 1,
  language: "en",
  sorting: [{ value: "due" }],
  fileSorting: false,
  files: [],
} as unknown as SettingStore;

const todoObject = {
  body: "Buy <b>milk</b>",
  string: "Buy <b>milk</b>",
  lineNumber: 4,
  complete: false,
  created: null,
  completed: null,
  contexts: null,
  projects: null,
  priority: null,
  hidden: false,
  inprogress: null,
  due: null,
  dueString: null,
  t: null,
  tString: null,
  rec: null,
  pm: null,
  notify: false,
} as unknown as TodoObject;

const renderRow = (
  todo: Partial<TodoObject> = {},
  setContextMenu: () => void = vi.fn(),
) =>
  render(
    <ul>
      <Row
        todoObject={{ ...todoObject, ...todo }}
        filters={null}
        onTodoDialog={vi.fn()}
        setContextMenu={setContextMenu}
        setPromptItem={vi.fn()}
        settings={settings}
        onNotification={vi.fn()}
      />
    </ul>,
  );

const openRowContextMenu = (todo: Partial<TodoObject>): ContextMenuItem[] => {
  const setContextMenu = vi.fn();
  renderRow(todo, setContextMenu);
  fireEvent.contextMenu(screen.getByTestId("datagrid-row"));
  return setContextMenu.mock.calls[0][0].items;
};

describe("Row", () => {
  it("should dispatch open with the todo when the row is clicked", () => {
    const onTodoDialog = vi.fn();
    const { getByTestId } = render(
      <ul>
        <Row
          todoObject={todoObject}
          filters={null}
          onTodoDialog={onTodoDialog}
          setContextMenu={vi.fn()}
          setPromptItem={vi.fn()}
          settings={settings}
          onNotification={vi.fn()}
        />
      </ul>,
    );

    fireEvent.click(getByTestId("datagrid-row"));

    expect(onTodoDialog).toHaveBeenCalledTimes(1);
    expect(onTodoDialog).toHaveBeenCalledWith({
      type: "open",
      todoObject,
    });
  });

  it("should escape the todo string inside the delete prompt text", () => {
    const setPromptItem = vi.fn();
    const { getByTestId } = render(
      <ul>
        <Row
          todoObject={todoObject}
          filters={null}
          onTodoDialog={vi.fn()}
          setContextMenu={vi.fn()}
          setPromptItem={setPromptItem}
          settings={settings}
          onNotification={vi.fn()}
        />
      </ul>,
    );

    fireEvent.keyDown(getByTestId("datagrid-row"), {
      key: "Delete",
      metaKey: true,
    });

    expect(setPromptItem).toHaveBeenCalledTimes(1);
    expect(setPromptItem.mock.calls[0][0].text).toBe(
      "prompt.delete.text: <code>Buy &lt;b&gt;milk&lt;/b&gt;</code>",
    );
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "removeLineFromFile",
      expect.anything(),
    );
  });
});

describe("Row in progress", () => {
  beforeEach(() => {
    vi.mocked(ipcRenderer.send).mockClear();
  });

  it("should send complete toggle on regular checkbox click", () => {
    renderRow();
    fireEvent.click(screen.getByRole("checkbox"));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "toggleTodoComplete",
      4,
      "Buy <b>milk</b>",
      true,
    );
  });

  it("should send inprogress toggle on middle-click", () => {
    renderRow();
    fireEvent.mouseDown(screen.getByRole("checkbox"), { button: 1 });

    expect(ipcRenderer.send).toHaveBeenCalledTimes(1);
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      4,
      "Buy <b>milk</b>",
      "inprogress",
      "1",
      true,
    );
  });

  it("should toggle off inprogress on middle-click when todo is already inprogress", () => {
    renderRow({ inprogress: "1" });
    fireEvent.mouseDown(screen.getByRole("checkbox"), { button: 1 });

    expect(ipcRenderer.send).toHaveBeenCalledTimes(1);
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      4,
      "Buy <b>milk</b>",
      "inprogress",
      "",
      true,
    );
  });

  it("should not toggle inprogress on middle-click when todo is already complete", () => {
    renderRow({ complete: true });
    fireEvent.mouseDown(screen.getByRole("checkbox"), { button: 1 });

    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it("should label the checkbox as in progress when todo is inprogress", () => {
    renderRow({ inprogress: "1" });

    expect(screen.getByRole("checkbox")).toHaveAccessibleName(
      "shared.attributeMapping.inprogress",
    );
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("should offer mark in progress with a middle-click hint in the context menu", () => {
    const item = openRowContextMenu({}).find((i) => i.id === "inprogress");

    expect(item?.label).toBe("markInProgress");
    expect(item?.hint).toBe("middleClick");

    item?.function?.();
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      4,
      "Buy <b>milk</b>",
      "inprogress",
      "1",
      true,
    );
  });

  it("should offer remove in progress in the context menu when todo is inprogress", () => {
    const item = openRowContextMenu({ inprogress: "1" }).find(
      (i) => i.id === "inprogress",
    );

    expect(item?.label).toBe("removeInProgress");

    item?.function?.();
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "updateTodoObject",
      4,
      "Buy <b>milk</b>",
      "inprogress",
      "",
      true,
    );
  });

  it("should not offer in progress in the context menu when todo is complete", () => {
    const items = openRowContextMenu({ complete: true });

    expect(items.some((i) => i.id === "inprogress")).toBe(false);
  });
});

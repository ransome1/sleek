import { fireEvent, render } from "@testing-library/react";
import Row from "./Row";
import { SettingStore, TodoObject } from "@sleek-types";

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
  due: null,
  dueString: null,
  t: null,
  tString: null,
  rec: null,
  pm: null,
  spent: null,
  notify: false,
} as unknown as TodoObject;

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
    expect(setPromptItem.mock.calls[0][0].button1Key).toBe("delete");
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "removeLineFromFile",
      expect.anything(),
    );
  });

  const renderRow = (
    onTodoDialog = vi.fn(),
    onParentClick = vi.fn(),
  ): ReturnType<typeof render> =>
    render(
      <ul onClick={onParentClick}>
        <Row
          todoObject={todoObject}
          filters={null}
          onTodoDialog={onTodoDialog}
          setContextMenu={vi.fn()}
          setPromptItem={vi.fn()}
          settings={{ ...settings, sorting: [{ value: "priority" }] } as never}
          onNotification={vi.fn()}
        />
      </ul>,
    );

  it("should put the checkbox test ID on the MUI root span that wraps the input", () => {
    const { getByTestId } = renderRow();
    const checkbox = getByTestId("datagrid-checkbox-complete");

    expect(checkbox.tagName.toLowerCase()).toBe("span");
    expect(checkbox.querySelector("input")).not.toBeNull();
  });

  it("should send toggleTodoComplete with true when ticking and false when unticking", () => {
    vi.mocked(ipcRenderer.send).mockClear();
    const { getByTestId, rerender } = renderRow();
    fireEvent.click(
      getByTestId("datagrid-checkbox-complete").querySelector("input")!,
    );
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "toggleTodoComplete",
      4,
      "Buy <b>milk</b>",
      true,
    );

    vi.mocked(ipcRenderer.send).mockClear();
    rerender(
      <ul>
        <Row
          todoObject={{ ...todoObject, complete: true }}
          filters={null}
          onTodoDialog={vi.fn()}
          setContextMenu={vi.fn()}
          setPromptItem={vi.fn()}
          settings={settings}
          onNotification={vi.fn()}
        />
      </ul>,
    );
    fireEvent.click(
      getByTestId("datagrid-checkbox-complete").querySelector("input")!,
    );
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "toggleTodoComplete",
      4,
      "Buy <b>milk</b>",
      false,
    );
  });

  it("should not open the todo dialog when the checkbox is clicked", () => {
    const onTodoDialog = vi.fn();
    const { getByTestId } = renderRow(onTodoDialog);
    fireEvent.click(
      getByTestId("datagrid-checkbox-complete").querySelector("input")!,
    );

    expect(onTodoDialog).not.toHaveBeenCalled();
  });

  it("should let a checkbox click reach a parent element", () => {
    const onParentClick = vi.fn();
    const { getByTestId } = renderRow(vi.fn(), onParentClick);
    fireEvent.click(
      getByTestId("datagrid-checkbox-complete").querySelector("input")!,
    );

    expect(onParentClick).toHaveBeenCalledTimes(1);
  });

  it("should still stop a click on another input inside the row from reaching a parent element", () => {
    const onParentClick = vi.fn();
    const onTodoDialog = vi.fn();
    const { getByTestId } = renderRow(onTodoDialog, onParentClick);
    const input = document.createElement("input");
    getByTestId("datagrid-row").appendChild(input);
    fireEvent.click(input);

    expect(onParentClick).not.toHaveBeenCalled();
    expect(onTodoDialog).not.toHaveBeenCalled();
  });

  it("should still stop a click on a button in the row from reaching a parent element", () => {
    const onParentClick = vi.fn();
    const { getByTestId } = renderRow(vi.fn(), onParentClick);
    const button = document.createElement("button");
    getByTestId("datagrid-row").appendChild(button);
    fireEvent.click(button);

    expect(onParentClick).not.toHaveBeenCalled();
  });

  it("should put the priority test ID on the wrapper span and let a click on its button reach a parent element without opening the dialog", () => {
    // Changed from the old test, which clicked the priority button and expected the click to be stopped.
    const onParentClick = vi.fn();
    const onTodoDialog = vi.fn();
    const { getByTestId } = render(
      <ul onClick={onParentClick}>
        <Row
          todoObject={{ ...todoObject, priority: "A" } as TodoObject}
          filters={{} as never}
          onTodoDialog={onTodoDialog}
          setContextMenu={vi.fn()}
          setPromptItem={vi.fn()}
          settings={settings}
          onNotification={vi.fn()}
        />
      </ul>,
    );
    const wrapper = getByTestId("datagrid-button-priority");
    expect(wrapper.tagName.toLowerCase()).toBe("span");
    fireEvent.click(wrapper.querySelector("button")!);

    expect(onParentClick).toHaveBeenCalledTimes(1);
    expect(onTodoDialog).not.toHaveBeenCalled();
  });

  it("should still stop a click on a link and an image in the row from reaching a parent element", () => {
    const onParentClick = vi.fn();
    const onTodoDialog = vi.fn();
    const { getByTestId } = renderRow(onTodoDialog, onParentClick);
    const link = document.createElement("a");
    const image = document.createElement("img");
    getByTestId("datagrid-row").append(link, image);
    fireEvent.click(link);
    fireEvent.click(image);

    expect(onParentClick).not.toHaveBeenCalled();
    expect(onTodoDialog).not.toHaveBeenCalled();
  });

  it("should not open the todo dialog when the pomodoro start button or its icon is clicked", () => {
    const onTodoDialog = vi.fn();
    const { getByTestId } = renderRow(onTodoDialog);
    const start = document.createElement("button");
    start.className = "pomodoro-start";
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    start.appendChild(icon);
    getByTestId("datagrid-row").appendChild(start);
    fireEvent.click(start);
    fireEvent.click(icon);

    expect(onTodoDialog).not.toHaveBeenCalled();
  });
});

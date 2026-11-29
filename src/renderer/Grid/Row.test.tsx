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
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "removeLineFromFile",
      expect.anything(),
    );
  });
});

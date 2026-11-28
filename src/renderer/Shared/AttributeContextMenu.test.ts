import { renderHook } from "@testing-library/react";
import { createAttributeContextMenuItems } from "./AttributeContextMenu";
import { useRowContextMenu } from "./useRowContextMenu";
import { ContextMenuItem, SettingStore } from "@sleek-types";

const t = (key: string) => key;

const settings = {
  useHumanFriendlyDates: false,
} as unknown as SettingStore;

const getItem = (items: ContextMenuItem[], id: string): ContextMenuItem => {
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`No menu item with id ${id}`);
  return item;
};

describe("createAttributeContextMenuItems", () => {
  const originalApi = window.api;
  let renameFilterValue: ReturnType<typeof vi.fn>;
  let deleteFilterValue: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    renameFilterValue = vi.fn();
    deleteFilterValue = vi.fn();
    Object.defineProperty(window, "api", {
      value: { ...originalApi, renameFilterValue, deleteFilterValue },
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "api", {
      value: originalApi,
      writable: true,
    });
  });

  it("should escape the attribute value inside the rename prompt text", () => {
    const items = createAttributeContextMenuItems(
      t,
      "a<b>x</b>",
      "projects",
      settings,
    );

    const renameItem = getItem(items, "rename");
    expect(renameItem.promptItem?.text).toBe(
      "drawer.attributes.rename.description <code>a&lt;b&gt;x&lt;/b&gt;</code>",
    );
  });

  it("should escape the attribute value inside the delete prompt text", () => {
    const items = createAttributeContextMenuItems(
      t,
      "a<b>x</b>",
      "projects",
      settings,
    );

    const deleteItem = getItem(items, "delete");
    expect(deleteItem.promptItem?.text).toBe(
      "drawer.attributes.remove.description <code>a&lt;b&gt;x&lt;/b&gt;</code>",
    );
  });

  it("should send the raw value to renameFilterValue when the value contains markup", () => {
    const items = createAttributeContextMenuItems(
      t,
      "a<b>x</b>",
      "projects",
      settings,
    );

    getItem(items, "rename").promptItem?.onButton1("c<i>y</i>");

    expect(renameFilterValue).toHaveBeenCalledWith({
      attrType: "projects",
      oldValue: "a<b>x</b>",
      newValue: "c<i>y</i>",
    });
  });

  it("should send the raw value to deleteFilterValue when the value contains markup", () => {
    const items = createAttributeContextMenuItems(
      t,
      "a<b>x</b>",
      "projects",
      settings,
    );

    getItem(items, "delete").promptItem?.onButton1();

    expect(deleteFilterValue).toHaveBeenCalledWith({
      attrType: "projects",
      valueToDelete: "a<b>x</b>",
    });
  });

  it("should send the raw value to renameFilterValue when the rename prompt is confirmed", () => {
    const items = createAttributeContextMenuItems(t, "+1d", "rec", settings);

    getItem(items, "rename").promptItem?.onButton1("2d");

    expect(renameFilterValue).toHaveBeenCalledWith({
      attrType: "rec",
      oldValue: "+1d",
      newValue: "2d",
    });
  });

  it("should send the raw value to deleteFilterValue when the delete prompt is confirmed", () => {
    const items = createAttributeContextMenuItems(t, "+1d", "rec", settings);

    getItem(items, "delete").promptItem?.onButton1();

    expect(deleteFilterValue).toHaveBeenCalledWith({
      attrType: "rec",
      valueToDelete: "+1d",
    });
  });
});

describe("useRowContextMenu", () => {
  it("should escape the todo string inside the delete prompt text", () => {
    const setContextMenu = vi.fn();
    const ipcRenderer = { send: vi.fn() } as unknown as Parameters<
      typeof useRowContextMenu
    >[0]["ipcRenderer"];
    const { result } = renderHook(() =>
      useRowContextMenu({
        setContextMenu,
        t,
        ipcRenderer,
      }),
    );

    result.current.handleRowContextMenu(
      { target: document.body } as unknown as React.MouseEvent,
      "Buy <i>milk</i>",
      3,
    );

    const { items } = setContextMenu.mock.calls[0][0];
    const deleteItem = getItem(items, "delete");
    expect(deleteItem.promptItem?.text).toBe(
      "prompt.delete.text: <code>Buy &lt;i&gt;milk&lt;/i&gt;</code>",
    );
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { HandleFilterSelect } from "../Shared";
import DrawerAttributes from "./Attributes";
import { Attributes, SettingStore } from "@sleek-types";

const { store, ipcRenderer } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../Shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../Shared")>();
  return {
    ...actual,
    HandleFilterSelect: vi.fn(),
    IsExcluded: vi.fn(() => false),
    IsSelected: vi.fn(() => false),
  };
});

vi.mock("../Shared/useAttributeContextMenu", () => ({
  useAttributeContextMenu: () => ({ handleContextMenu: vi.fn() }),
}));

describe("DrawerAttributes", () => {
  beforeEach(() => {
    vi.mocked(store.setFilters).mockClear();
    vi.mocked(store.getFilters).mockReset();
    vi.mocked(ipcRenderer.send).mockClear();
  });

  it("shows a context label while keeping its original value for filtering", () => {
    const rawValue = "[Support](https://example.com/support)";
    const settings = {
      showAttributesFromHiddenTodosInDrawer: false,
      useHumanFriendlyDates: false,
      accordionOpenState: [true],
    } as SettingStore;
    const attributes = {
      contexts: {
        [rawValue]: {
          count: 1,
          notify: false,
          hide: false,
          value: [rawValue],
        },
      },
    } as unknown as Attributes;

    render(
      <DrawerAttributes
        settings={settings}
        attributes={attributes}
        filters={{}}
        hiddenCategories={[]}
        setContextMenu={vi.fn()}
        setPromptItem={vi.fn()}
        onNotification={vi.fn()}
      />,
    );

    const button = screen.getByTestId("drawer-button-contexts");
    expect(button).toHaveTextContent("Support");
    expect(button.closest("[data-todotxt-value]")).toHaveAttribute(
      "data-todotxt-value",
      rawValue,
    );

    fireEvent.click(button);
    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "contexts",
      [rawValue],
      {},
      false,
      null,
    );
  });

  it("should store the hidden category without requesting data when the eye toggle is clicked", () => {
    const settings = {
      showAttributesFromHiddenTodosInDrawer: false,
      useHumanFriendlyDates: false,
      accordionOpenState: [true],
    } as SettingStore;
    const rawValue = "@home";
    const attributes = {
      contexts: {
        [rawValue]: {
          count: 1,
          notify: false,
          hide: false,
          value: [rawValue],
        },
      },
    } as unknown as Attributes;

    render(
      <DrawerAttributes
        settings={settings}
        attributes={attributes}
        filters={{}}
        hiddenCategories={[]}
        setContextMenu={vi.fn()}
        setPromptItem={vi.fn()}
        onNotification={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByTestId("drawer-attributes-visibility-toggle-contexts"),
    );

    expect(store.setFilters).toHaveBeenCalledWith("hiddenCategories", [
      "contexts",
    ]);
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "requestData",
      expect.anything(),
    );
  });

  it("should render both the count and the hide icon in a chip badge", () => {
    const settings = {
      showAttributesFromHiddenTodosInDrawer: false,
      useHumanFriendlyDates: false,
      accordionOpenState: [true],
    } as SettingStore;
    const rawValue = "@home";
    const attributes = {
      contexts: {
        [rawValue]: {
          count: 3,
          notify: false,
          hide: false,
          value: [rawValue],
        },
      },
    } as unknown as Attributes;

    const { container } = render(
      <DrawerAttributes
        settings={settings}
        attributes={attributes}
        filters={{}}
        hiddenCategories={[]}
        setContextMenu={vi.fn()}
        setPromptItem={vi.fn()}
        onNotification={vi.fn()}
      />,
    );

    const chip = container.querySelector(".filter");
    const badge = chip?.querySelector(".MuiBadge-badge");
    expect(badge?.querySelector(".badge-count")).toHaveTextContent("3");
    expect(badge?.querySelector(".badge-hide-icon")).toBeInTheDocument();

    fireEvent.mouseEnter(chip!);
    expect(badge?.querySelector(".badge-count")).toHaveTextContent("3");
    expect(badge?.querySelector(".badge-hide-icon")).toBeInTheDocument();
  });
});

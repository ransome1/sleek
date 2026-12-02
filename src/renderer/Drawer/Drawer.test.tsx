import { fireEvent, render, screen } from "@testing-library/react";
import DrawerComponent from "./Drawer";
import { Filters, SettingStore } from "@sleek-types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const settings = {
  isDrawerOpen: false,
  drawerWidth: 500,
  accordionOpenState: [true],
  showAttributesFromHiddenTodosInDrawer: false,
  useHumanFriendlyDates: false,
} as unknown as SettingStore;

describe("Drawer", () => {
  it("should read drawerWidth from the store only once across rerenders", () => {
    vi.mocked(window.api.store.getConfig).mockClear();
    const props = {
      settings,
      attributes: null,
      filters: {} as Filters,
      searchFieldRef: { current: null },
      setContextMenu: vi.fn(),
      onNotification: vi.fn(),
    };

    const { rerender } = render(
      <DrawerComponent {...props} hiddenCategories={[]} />,
    );
    rerender(<DrawerComponent {...props} hiddenCategories={["contexts"]} />);
    rerender(<DrawerComponent {...props} hiddenCategories={[]} />);

    const drawerWidthReads = vi
      .mocked(window.api.store.getConfig)
      .mock.calls.filter(([key]) => key === "drawerWidth");
    expect(drawerWidthReads).toHaveLength(1);
  });

  it("should show the reset icon when hiddenCategories is non-empty even if the filters reference is unchanged", () => {
    const filters = {} as Filters;
    const props = {
      settings,
      attributes: null,
      searchFieldRef: { current: null },
      setContextMenu: vi.fn(),
      onNotification: vi.fn(),
    };

    const { container, rerender } = render(
      <DrawerComponent {...props} filters={filters} hiddenCategories={[]} />,
    );
    expect(container.querySelector(".reset")).toBeNull();

    rerender(
      <DrawerComponent
        {...props}
        filters={filters}
        hiddenCategories={["contexts"]}
      />,
    );
    expect(container.querySelector(".reset")).not.toBeNull();
  });

  it("should put the reset test ID on the icon and clear filters and hidden categories when clicked", () => {
    vi.mocked(window.api.store.setFilters).mockClear();
    const { container } = render(
      <DrawerComponent
        settings={settings}
        attributes={null}
        filters={{} as Filters}
        hiddenCategories={["contexts"]}
        searchFieldRef={{ current: null }}
        setContextMenu={vi.fn()}
        onNotification={vi.fn()}
      />,
    );

    const resetIcon = screen.getByTestId("drawer-button-reset");
    expect(resetIcon).toBe(container.querySelector(".reset"));
    expect(resetIcon.tagName.toLowerCase()).toBe("svg");

    fireEvent.click(resetIcon);

    expect(window.api.store.setFilters).toHaveBeenCalledWith("attributes", {});
    expect(window.api.store.setFilters).toHaveBeenCalledWith(
      "hiddenCategories",
      [],
    );
  });
});

import { render } from "@testing-library/react";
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
  it("should show the reset icon when hiddenCategories is non-empty even if the filters reference is unchanged", () => {
    const filters = {} as Filters;
    const props = {
      settings,
      attributes: null,
      searchFieldRef: { current: null },
      setContextMenu: vi.fn(),
      setPromptItem: vi.fn(),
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
});

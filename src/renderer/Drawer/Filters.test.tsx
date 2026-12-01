import { fireEvent, render, screen, within } from "@testing-library/react";
import DrawerFiltersComponent from "./Filters";
import type { SettingStore } from "@sleek-types";

const { store } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const createSettings = (overrides: Partial<SettingStore> = {}): SettingStore =>
  ({
    showCompleted: false,
    showHidden: false,
    showAttributesFromHiddenTodosInDrawer: false,
    thresholdDateInTheFuture: false,
    dueDateInTheFuture: false,
    ...overrides,
  }) as SettingStore;

describe("DrawerFilters", () => {
  beforeEach(() => {
    vi.mocked(store.setConfig).mockClear();
  });

  it("should render a toggle with test id setting-toggle-showCompleted", () => {
    render(<DrawerFiltersComponent settings={createSettings()} />);

    expect(
      screen.getByTestId("setting-toggle-showCompleted"),
    ).toBeInTheDocument();
  });

  it("should call store.setConfig when toggling showHidden", () => {
    render(<DrawerFiltersComponent settings={createSettings()} />);

    fireEvent.click(
      screen.getByTestId("setting-toggle-showHidden").querySelector("input")!,
    );

    expect(store.setConfig).toHaveBeenCalledWith("showHidden", true);
  });

  it("should render a help link only for showHidden", () => {
    render(<DrawerFiltersComponent settings={createSettings()} />);

    const helpIcons = screen.getAllByTestId("HelpIcon");
    expect(helpIcons).toHaveLength(1);
    expect(
      within(
        screen.getByTestId("setting-toggle-showHidden").closest("label")!,
      ).getByTestId("HelpIcon"),
    ).toBeInTheDocument();
  });
});

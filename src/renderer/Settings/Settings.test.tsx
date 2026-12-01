import { afterEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import SettingsComponent from "./Settings";
import type { SettingStore } from "@sleek-types";

const { store, ipcRenderer } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("./LanguageSelector", () => ({
  default: () => null,
}));

const createSettings = (overrides: Partial<SettingStore> = {}): SettingStore =>
  ({
    language: "en",
    files: [{ name: "todo.txt" }],
    shouldUseDarkColors: false,
    zoom: 100,
    compact: false,
    disableAnimations: false,
    tray: false,
    matomo: false,
    colorTheme: "system",
    ...overrides,
  }) as unknown as SettingStore;

const renderSettings = (
  overrides: { isOpen?: boolean; settings?: SettingStore } = {},
) => {
  const props = {
    isOpen: overrides.isOpen ?? true,
    onClose: vi.fn(),
    settings: overrides.settings ?? createSettings(),
  };
  const utils = render(<SettingsComponent {...props} />);
  return { ...utils, props };
};

describe("Settings", () => {
  beforeEach(() => {
    vi.mocked(store.setConfig).mockClear();
  });

  it("should call store.setConfig with the setting name and checked value when a toggle changes", () => {
    renderSettings({ settings: createSettings({ compact: false }) });

    fireEvent.click(
      screen.getByTestId("setting-toggle-compact").querySelector("input")!,
    );

    expect(store.setConfig).toHaveBeenCalledWith("compact", true);
  });

  it("should call onClose when the close button is clicked", () => {
    const { props } = renderSettings();

    fireEvent.click(screen.getByTestId("dialog-setting-button-close"));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("should hide the invertTrayColor setting when tray is false", () => {
    // CHARACTERIZATION: records current behavior; dependsOn hides a setting when the
    // dependency is FALSY. This is intentional and opposite to Drawer/Sorting.tsx.
    renderSettings({ settings: createSettings({ tray: false }) });

    expect(screen.queryByTestId("setting-toggle-invertTrayColor")).toBeNull();
  });

  it("should show the invertTrayColor setting when tray is true", () => {
    renderSettings({ settings: createSettings({ tray: true }) });

    expect(
      screen.getByTestId("setting-toggle-invertTrayColor"),
    ).toBeInTheDocument();
  });

  it("should call store.setConfig with the slider value when the zoom slider changes", () => {
    renderSettings();

    fireEvent.change(
      screen.getByTestId("setting-slider-zoom").querySelector("input")!,
      { target: { value: "80" } },
    );

    expect(store.setConfig).toHaveBeenCalledWith("zoom", 80);
  });

  it("should call store.setConfig when a select value changes", () => {
    renderSettings();

    fireEvent.mouseDown(
      within(screen.getByTestId("setting-select-colorTheme")).getByRole(
        "combobox",
      ),
    );
    fireEvent.click(screen.getByRole("option", { name: "settings.dark" }));

    expect(store.setConfig).toHaveBeenCalledWith("colorTheme", "dark");
  });

  it("should open the help link when clicking the help icon of useHumanFriendlyDates", () => {
    renderSettings();

    const toggleLabel = screen
      .getByTestId("setting-toggle-useHumanFriendlyDates")
      .closest("label")!;
    fireEvent.click(within(toggleLabel).getByTestId("HelpIcon"));

    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "openInBrowser",
      "https://github.com/ransome1/sleek/wiki/Human-friendly-dates",
    );
  });

  describe("menuBarVisibility", () => {
    const setPlatform = (platform: string) =>
      Object.defineProperty(window.navigator, "platform", {
        value: platform,
        configurable: true,
      });

    afterEach(() => {
      delete (window.navigator as unknown as { platform?: string }).platform;
    });

    it("should hide menuBarVisibility on Mac", () => {
      setPlatform("MacIntel");
      renderSettings();

      expect(
        screen.queryByTestId("setting-toggle-menuBarVisibility"),
      ).toBeNull();
    });

    it("should show menuBarVisibility when not on Mac", () => {
      setPlatform("Win32");
      renderSettings();

      expect(
        screen.getByTestId("setting-toggle-menuBarVisibility"),
      ).toBeInTheDocument();
    });
  });
});

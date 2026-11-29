import { fireEvent, render, screen } from "@testing-library/react";
import SettingsComponent from "./Settings";
import type { SettingStore } from "@sleek-types";

const { store } = window.api;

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
});

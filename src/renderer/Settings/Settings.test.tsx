import { fireEvent, render, screen } from "@testing-library/react";
import SettingsComponent from "./Settings";
import { i18n } from "./LanguageSelector";
import type { Theme } from "@mui/material/styles";
import type React from "react";
import { SettingStore, TodoData } from "@sleek-types";

const { store } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../Themes", () => ({
  dark: { palette: { mode: "dark" } },
  light: { palette: { mode: "light" } },
}));

vi.mock("./LanguageSelector", () => ({
  default: () => null,
  i18n: {
    changeLanguage: vi.fn(() => Promise.resolve()),
  },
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
    setIsSettingsOpen: vi.fn<React.Dispatch<React.SetStateAction<boolean>>>(),
    setTheme: vi.fn<React.Dispatch<React.SetStateAction<Theme>>>(),
    setTodoData: vi.fn<React.Dispatch<React.SetStateAction<TodoData | null>>>(),
  };
  const utils = render(<SettingsComponent {...props} />);
  return { ...utils, props };
};

describe("Settings", () => {
  beforeEach(() => {
    vi.mocked(store.setConfig).mockClear();
    vi.mocked(i18n.changeLanguage).mockClear();
    document.body.className = "";
  });

  afterEach(() => {
    document.body.className = "";
  });

  it("should call setTodoData with null when settings.files is empty", () => {
    const { props } = renderSettings({
      settings: createSettings({ files: [] }),
    });

    expect(props.setTodoData).toHaveBeenCalledWith(null);
  });

  it("should not call setTodoData when settings.files has entries", () => {
    const { props } = renderSettings();

    expect(props.setTodoData).not.toHaveBeenCalled();
  });

  it("should add the dark class to body and call setTheme with a dark palette", () => {
    const { props } = renderSettings({
      settings: createSettings({ shouldUseDarkColors: true }),
    });

    expect(document.body).toHaveClass("dark");
    expect(document.body).not.toHaveClass("light");
    expect(props.setTheme).toHaveBeenCalledTimes(1);
    expect((props.setTheme.mock.calls[0][0] as Theme).palette.mode).toBe(
      "dark",
    );
  });

  it("should add the light class to body and call setTheme with a light palette", () => {
    const { props } = renderSettings();

    expect(document.body).toHaveClass("light");
    expect(document.body).not.toHaveClass("dark");
    expect(props.setTheme).toHaveBeenCalledTimes(1);
    expect((props.setTheme.mock.calls[0][0] as Theme).palette.mode).toBe(
      "light",
    );
  });

  it("should set the typography font size from zoom", () => {
    const { props } = renderSettings({
      settings: createSettings({ zoom: 150 }),
    });

    expect((props.setTheme.mock.calls[0][0] as Theme).typography.fontSize).toBe(
      21,
    );
  });

  it("should add the compact class to body when settings.compact is true", () => {
    renderSettings({ settings: createSettings({ compact: true }) });

    expect(document.body).toHaveClass("compact");
  });

  it("should not add the compact class to body when settings.compact is false", () => {
    renderSettings();

    expect(document.body).not.toHaveClass("compact");
  });

  it("should add the disableAnimations class to body when settings.disableAnimations is true", () => {
    renderSettings({ settings: createSettings({ disableAnimations: true }) });

    expect(document.body).toHaveClass("disableAnimations");
  });

  it("should not add the disableAnimations class to body when settings.disableAnimations is false", () => {
    renderSettings();

    expect(document.body).not.toHaveClass("disableAnimations");
  });

  it("should remove dark, light and compact classes on unmount", () => {
    const { unmount } = renderSettings({
      settings: createSettings({ shouldUseDarkColors: true, compact: true }),
    });
    expect(document.body).toHaveClass("dark");
    expect(document.body).toHaveClass("compact");

    unmount();

    expect(document.body).not.toHaveClass("dark");
    expect(document.body).not.toHaveClass("light");
    expect(document.body).not.toHaveClass("compact");
  });

  it("should keep the disableAnimations class on body after unmount", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // The effect cleanup removes "dark", "light" and "compact" but not "disableAnimations".
    const { unmount } = renderSettings({
      settings: createSettings({ disableAnimations: true }),
    });

    unmount();

    expect(document.body).toHaveClass("disableAnimations");
  });

  it("should call i18n.changeLanguage with settings.language", () => {
    renderSettings({ settings: createSettings({ language: "de" }) });

    expect(i18n.changeLanguage).toHaveBeenCalledWith("de");
  });

  it("should apply theme and body classes while the dialog is closed", () => {
    // Settings is always mounted by App, so these effects are app-wide.
    const { props } = renderSettings({
      isOpen: false,
      settings: createSettings({ shouldUseDarkColors: true, compact: true }),
    });

    expect(screen.queryByText("settings")).toBeNull();
    expect(document.body).toHaveClass("dark");
    expect(document.body).toHaveClass("compact");
    expect(props.setTheme).toHaveBeenCalledTimes(1);
  });

  it("should call store.setConfig with the setting name and checked value when a toggle changes", () => {
    renderSettings({ settings: createSettings({ compact: false }) });

    fireEvent.click(
      screen.getByTestId("setting-toggle-compact").querySelector("input")!,
    );

    expect(store.setConfig).toHaveBeenCalledWith("compact", true);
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

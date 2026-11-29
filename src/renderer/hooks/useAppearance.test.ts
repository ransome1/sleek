import { renderHook } from "@testing-library/react";
import type { Theme } from "@mui/material/styles";
import { useAppearance } from "./useAppearance";
import type { SettingStore } from "../../@types";

vi.mock("../Themes", () => ({
  dark: { palette: { mode: "dark" } },
  light: { palette: { mode: "light" } },
  BORDER_RADIUS: "0.65em",
}));

vi.mock("../Colors", () => ({
  getCssVariables: (themeMode: string) => ({
    "--test-primary": themeMode === "dark" ? "#000001" : "#ffffff",
  }),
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

const renderAppearance = (settings: SettingStore = createSettings()) =>
  renderHook(
    ({ current }: { current: SettingStore }) => useAppearance(current),
    {
      initialProps: { current: settings },
    },
  );

describe("useAppearance", () => {
  beforeEach(() => {
    document.body.className = "";
  });

  afterEach(() => {
    document.body.className = "";
    document.documentElement.removeAttribute("style");
  });

  it("should set the light color variables and radius on the root element", () => {
    renderAppearance();

    const rootStyle = document.documentElement.style;
    expect(rootStyle.getPropertyValue("--test-primary")).toBe("#ffffff");
    expect(rootStyle.getPropertyValue("--radius")).toBe("0.65em");
  });

  it("should set the dark color variables on the root element when dark colors are used", () => {
    renderAppearance(createSettings({ shouldUseDarkColors: true }));

    const rootStyle = document.documentElement.style;
    expect(rootStyle.getPropertyValue("--test-primary")).toBe("#000001");
    expect(rootStyle.getPropertyValue("--radius")).toBe("0.65em");
  });

  it("should add the dark class to body and build a dark theme", () => {
    const { result } = renderAppearance(
      createSettings({ shouldUseDarkColors: true }),
    );

    expect(document.body).toHaveClass("dark");
    expect(document.body).not.toHaveClass("light");
    expect(result.current.palette.mode).toBe("dark");
  });

  it("should add the light class to body and build a light theme", () => {
    const { result } = renderAppearance();

    expect(document.body).toHaveClass("light");
    expect(document.body).not.toHaveClass("dark");
    expect(result.current.palette.mode).toBe("light");
  });

  it("should set the typography font size from zoom", () => {
    const { result } = renderAppearance(createSettings({ zoom: 150 }));

    expect(result.current.typography.fontSize).toBe(21);
  });

  it("should use the Helvetica font family in the theme", () => {
    const { result } = renderAppearance();

    expect(result.current.typography.fontFamily).toBe(
      "Helvetica, Arial, sans-serif",
    );
  });

  it("should not rebuild the theme when only compact changes", () => {
    const { result, rerender } = renderAppearance();
    const initialTheme: Theme = result.current;

    rerender({ current: createSettings({ compact: true }) });

    expect(result.current).toBe(initialTheme);
  });

  it("should add the compact class to body when settings.compact is true", () => {
    renderAppearance(createSettings({ compact: true }));

    expect(document.body).toHaveClass("compact");
  });

  it("should not add the compact class to body when settings.compact is false", () => {
    renderAppearance();

    expect(document.body).not.toHaveClass("compact");
  });

  it("should add the disableAnimations class to body when settings.disableAnimations is true", () => {
    renderAppearance(createSettings({ disableAnimations: true }));

    expect(document.body).toHaveClass("disableAnimations");
  });

  it("should not add the disableAnimations class to body when settings.disableAnimations is false", () => {
    renderAppearance();

    expect(document.body).not.toHaveClass("disableAnimations");
  });

  it("should apply body classes without the Settings dialog being rendered", () => {
    renderAppearance(
      createSettings({ shouldUseDarkColors: true, compact: true }),
    );

    expect(document.body).toHaveClass("dark");
    expect(document.body).toHaveClass("compact");
  });

  it("should remove dark, light and compact classes on unmount", () => {
    const { unmount } = renderAppearance(
      createSettings({ shouldUseDarkColors: true, compact: true }),
    );
    expect(document.body).toHaveClass("dark");
    expect(document.body).toHaveClass("compact");

    unmount();

    expect(document.body).not.toHaveClass("dark");
    expect(document.body).not.toHaveClass("light");
    expect(document.body).not.toHaveClass("compact");
  });

  it("should remove the disableAnimations class on unmount", () => {
    const { unmount } = renderAppearance(
      createSettings({ disableAnimations: true }),
    );
    expect(document.body).toHaveClass("disableAnimations");

    unmount();

    expect(document.body).not.toHaveClass("disableAnimations");
  });
});

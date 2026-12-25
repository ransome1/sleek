import type { Theme } from "@mui/material/styles";
import { beforeAll, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getColors: vi.fn(),
}));

window.api.store.getColors = mocks.getColors;

let darkTheme: Theme;
let lightTheme: Theme;
let expectedTagStyle: { border: string };

beforeAll(async () => {
  mocks.getColors.mockReturnValue(undefined);
  const themes = await import("./Themes");
  const colors = (await import("./Colors")).default;
  darkTheme = themes.dark;
  lightTheme = themes.light;
  expectedTagStyle = {
    border: `1px solid ${colors.semantic.primary}`,
  };
});

describe("active filter tag style", () => {
  it("should add a primary border to filter tags in the light theme", () => {
    expect(lightTheme.components?.MuiAutocomplete?.styleOverrides?.tag).toEqual(
      expectedTagStyle,
    );
  });

  it("should add a primary border to filter tags in the dark theme", () => {
    expect(darkTheme.components?.MuiAutocomplete?.styleOverrides?.tag).toEqual(
      expectedTagStyle,
    );
  });
});

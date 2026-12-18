import { beforeEach, describe, expect, it, vi } from "vitest";
import defaultColors from "../../resources/colors.json";

const mocks = vi.hoisted(() => ({
  getColors: vi.fn(),
}));

window.api.store.getColors = mocks.getColors;

const loadColors = async (storedColors: unknown) => {
  vi.resetModules();
  mocks.getColors.mockReturnValue(storedColors);
  return import("./Colors");
};

const cloneDefaults = () => structuredClone(defaultColors);

describe("getCssVariables", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should define generic attribute variables when the stored colors lack generic.selected", async () => {
    const storedColors = cloneDefaults();
    // @ts-expect-error simulating an older saved store without generic.selected
    delete storedColors.attributes.generic.dark.selected;

    const { getCssVariables } = await loadColors(storedColors);
    const vars = getCssVariables("dark");

    expect(vars["--attribute-generic-selected-bg"]).toBe("#343434");
    expect(vars["--attribute-generic-selected-text"]).toBe("white");
    expect(vars["--attribute-generic-text"]).toBe("#5a5a5a");
    expect(vars["--attribute-generic-bg"]).toBe("#ccc");
  });

  it("should define generic chip and badge variables when the stored colors lack them", async () => {
    const storedColors = cloneDefaults();
    // @ts-expect-error simulating an older saved store without generic.chip/badge
    delete storedColors.attributes.generic.light.chip;
    // @ts-expect-error simulating an older saved store without generic.chip/badge
    delete storedColors.attributes.generic.light.badge;

    const { getCssVariables } = await loadColors(storedColors);
    const vars = getCssVariables("light");

    expect(vars["--chip-bg"]).toBe("#5a5a5a");
    expect(vars["--chip-text"]).toBe("#ffffff");
    expect(vars["--attribute-generic-badge-text"]).toBe("#ccc");
    expect(vars["--attribute-generic-badge-bg"]).toBe("#5a5a5a");
  });

  it("should keep saved values over the bundled defaults", async () => {
    const storedColors = cloneDefaults();
    storedColors.attributes.generic.dark.selected.background = "#123456";

    const { getCssVariables } = await loadColors(storedColors);
    const vars = getCssVariables("dark");

    expect(vars["--attribute-generic-selected-bg"]).toBe("#123456");
  });

  it("should fall back to the bundled defaults when the store returns nothing", async () => {
    const { getCssVariables } = await loadColors(undefined);
    const vars = getCssVariables("light");

    expect(vars["--attribute-generic-selected-bg"]).toBe("#5a5a5a");
    expect(vars["--attribute-generic-bg"]).toBe("#e6e5e5");
  });
});

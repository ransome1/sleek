import { fireEvent, render, screen, within } from "@testing-library/react";
import SettingSelect from "./SettingSelect";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => `translated-${key}` }),
}));

const openSelect = (settingName: string) => {
  fireEvent.mouseDown(
    within(screen.getByTestId(`setting-select-${settingName}`)).getByRole(
      "combobox",
    ),
  );
};

describe("SettingSelect", () => {
  it("should give every colorTheme option an ID built from its value", () => {
    render(
      <SettingSelect
        settingName="colorTheme"
        value="system"
        values={["system", "light", "dark"]}
      />,
    );
    openSelect("colorTheme");

    for (const optionValue of ["system", "light", "dark"]) {
      const option = screen.getByTestId(
        `setting-option-colorTheme-${optionValue}`,
      );
      expect(option).toHaveAttribute("role", "option");
      expect(option.tagName).toBe("LI");
    }
  });

  it("should give every weekStart option an ID built from its numeric value", () => {
    render(
      <SettingSelect settingName="weekStart" value={1} values={[1, 6, 0]} />,
    );
    openSelect("weekStart");

    expect(
      screen.getByTestId("setting-option-weekStart-1"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("setting-option-weekStart-6"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("setting-option-weekStart-0"),
    ).toBeInTheDocument();
  });

  it("should not build option IDs from the translated label", () => {
    render(
      <SettingSelect
        settingName="colorTheme"
        value="system"
        values={["system", "dark"]}
      />,
    );
    openSelect("colorTheme");

    expect(
      screen.queryByTestId(
        "setting-option-colorTheme-translated-settings.dark",
      ),
    ).toBeNull();
    expect(
      screen.getByTestId("setting-option-colorTheme-dark"),
    ).toHaveTextContent("translated-settings.dark");
  });

  it("should keep the setting-select ID on the select", () => {
    render(
      <SettingSelect
        settingName="colorTheme"
        value="system"
        values={["system"]}
      />,
    );

    expect(screen.getByTestId("setting-select-colorTheme")).toBeInTheDocument();
  });
});

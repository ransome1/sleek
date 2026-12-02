import { render, screen } from "@testing-library/react";
import SettingToggle from "./SettingToggle";

describe("SettingToggle", () => {
  it("should use setting-toggle-<settingName> as test ID when no testId is passed", () => {
    render(<SettingToggle settingName="someSetting" label="Some setting" />);

    expect(
      screen.getByTestId("setting-toggle-someSetting"),
    ).toBeInTheDocument();
  });

  it("should use the passed testId instead of the default", () => {
    render(
      <SettingToggle
        settingName="someSetting"
        label="Some setting"
        testId="custom-test-id"
      />,
    );

    expect(screen.getByTestId("custom-test-id")).toBeInTheDocument();
    expect(screen.queryByTestId("setting-toggle-someSetting")).toBeNull();
  });
});

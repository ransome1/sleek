import { render, screen } from "@testing-library/react";
import InputComponent from "./Input";
import { SettingStore } from "@sleek-types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const settings = {
  isSearchOpen: true,
} as unknown as SettingStore;

const renderInput = (searchString: string) => {
  render(
    <InputComponent
      headers={null}
      searchString={searchString}
      setSearchString={vi.fn()}
      searchFilters={[]}
      searchFieldRef={{ current: null }}
      isAutocompleteOpen={false}
      setIsAutocompleteOpen={vi.fn()}
      settings={settings}
    />,
  );
};

describe("Header search Input", () => {
  it("should show the disabled expander with the expand test id when there is no search text", () => {
    renderInput("");

    expect(screen.getByTestId("header-search-button-expand")).toBeDisabled();
  });

  it("should show the help button with the help test id", () => {
    renderInput("");

    expect(screen.getByTestId("header-search-button-help")).toBeInTheDocument();
  });

  it("should show the clear button with the clear test id when there is search text", () => {
    renderInput("phone");

    expect(
      screen.getByTestId("header-search-button-clear"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("header-search-button-expand"),
    ).not.toBeInTheDocument();
  });
});

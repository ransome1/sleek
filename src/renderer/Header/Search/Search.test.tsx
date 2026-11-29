import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import SearchComponent from "./Search";
import { SettingStore } from "@sleek-types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const settings = {
  isSearchOpen: true,
  sorting: [{ value: "due" }],
} as unknown as SettingStore;

const SearchHarness = () => {
  const [searchString, setSearchString] = useState("");
  const searchFieldRef = {
    current: null,
  } as React.RefObject<HTMLInputElement | null>;
  return (
    <SearchComponent
      headers={null}
      settings={settings}
      searchString={searchString}
      setSearchString={setSearchString}
      searchFieldRef={searchFieldRef}
      setPromptItem={vi.fn()}
    />
  );
};

describe("Search", () => {
  it("should read search filters from the store only once across rerenders", () => {
    vi.mocked(window.api.store.getFilters).mockClear();
    const searchFieldRef = {
      current: null,
    } as React.RefObject<HTMLInputElement | null>;
    const props = {
      headers: null,
      settings,
      setSearchString: vi.fn(),
      searchFieldRef,
      setPromptItem: vi.fn(),
    };

    const { rerender } = render(<SearchComponent {...props} searchString="" />);
    rerender(<SearchComponent {...props} searchString="a" />);
    rerender(<SearchComponent {...props} searchString="ab" />);

    const searchFilterReads = vi
      .mocked(window.api.store.getFilters)
      .mock.calls.filter(([key]) => key === "search");
    expect(searchFilterReads).toHaveLength(1);
  });

  it("should show the typed create-option text literally without creating markup", async () => {
    render(<SearchHarness />);

    const input = screen.getByRole("combobox");
    await act(async () => {
      fireEvent.change(input, { target: { value: "a<b>" } });
    });
    fireEvent.keyDown(input, { key: "ArrowDown" });

    const createOption = await screen.findByTestId(
      "header-search-autocomplete-create",
    );
    expect(createOption).toHaveTextContent("search.filters.create: a<b>");
    expect(createOption.querySelector("b")).toBeNull();
  });
});

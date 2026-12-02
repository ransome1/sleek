import type React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import OptionComponent from "./Option";
import { PromptItem, SearchFilter } from "@sleek-types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const createSearchFilter = (
  overrides: Partial<SearchFilter> = {},
): SearchFilter => ({
  label: "urgent",
  suppress: false,
  ...overrides,
});

const renderOption = (
  overrides: {
    option?: string | SearchFilter;
    searchFilters?: SearchFilter[];
  } = {},
) => {
  const props = {
    option: overrides.option ?? createSearchFilter(),
    setPromptItem:
      vi.fn<React.Dispatch<React.SetStateAction<PromptItem | null>>>(),
    searchFilters: overrides.searchFilters ?? [createSearchFilter()],
    setSearchFilters:
      vi.fn<React.Dispatch<React.SetStateAction<SearchFilter[]>>>(),
    isAutocompleteOpen: false,
    setIsAutocompleteOpen:
      vi.fn<React.Dispatch<React.SetStateAction<boolean>>>(),
  };
  const utils = render(
    <ul>
      <OptionComponent {...props} />
    </ul>,
  );
  return { ...utils, props };
};

describe("Option", () => {
  it("should give the create row the header-search-filter-create test id", () => {
    renderOption({
      option: { inputValue: "urgent", title: "Create: <code>urgent</code>" },
    });

    expect(screen.getByTestId("header-search-filter-create").tagName).toBe(
      "LI",
    );
    expect(screen.queryByTestId("header-search-filter-select")).toBeNull();
  });

  it("should not give the plus icon inside the create row a test id", () => {
    renderOption({
      option: { inputValue: "urgent", title: "Create: <code>urgent</code>" },
    });

    const icon = screen
      .getByTestId("header-search-filter-create")
      .querySelector("svg");
    expect(icon).not.toBeNull();
    // MUI adds its own default data-testid to icons; sleek sets none.
    expect(icon).toHaveAttribute("data-testid", "AddCircleIcon");
    expect(screen.queryByTestId("header-search-filter-add")).toBeNull();
  });

  it("should give the select row the header-search-filter-select test id", () => {
    renderOption();

    expect(screen.getByTestId("header-search-filter-select").tagName).toBe(
      "LI",
    );
    expect(screen.queryByTestId("header-search-filter-create")).toBeNull();
  });

  it("should render the title of a create option as real HTML elements", () => {
    // CHARACTERIZATION: Option renders option.title as caller-provided HTML via
    // dangerouslySetInnerHTML. Search.tsx escapes the typed value before building the title.
    renderOption({
      option: {
        inputValue: "a<b>x</b>",
        title: "Create: <code>a<b>x</b></code>",
      },
    });

    expect(document.querySelector("code b")).not.toBeNull();
    expect(document.querySelector("code b")).toHaveTextContent("x");
  });

  it("should create a live img element from an injected img tag in a create option title", () => {
    // CHARACTERIZATION: Option parses any HTML in option.title as elements. Escaping is
    // done by the caller (Search.tsx), not by Option.
    renderOption({
      option: {
        inputValue: "<img src=x>",
        title: "Create: <code><img src=x></code>",
      },
    });

    expect(document.querySelector("li img")).not.toBeNull();
    expect(document.querySelector("li img")).toHaveAttribute("src", "x");
  });

  it("should register one document keyup listener per rendered option", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // Every OptionComponent adds its own document keyup listener in useEffect, so N
    // rendered options register N listeners.
    const addSpy = vi.spyOn(document, "addEventListener");
    try {
      render(
        <ul>
          <OptionComponent
            option={createSearchFilter({ label: "a" })}
            setPromptItem={vi.fn()}
            searchFilters={[]}
            setSearchFilters={vi.fn()}
            isAutocompleteOpen={false}
            setIsAutocompleteOpen={vi.fn()}
          />
          <OptionComponent
            option={createSearchFilter({ label: "b" })}
            setPromptItem={vi.fn()}
            searchFilters={[]}
            setSearchFilters={vi.fn()}
            isAutocompleteOpen={false}
            setIsAutocompleteOpen={vi.fn()}
          />
          <OptionComponent
            option={createSearchFilter({ label: "c" })}
            setPromptItem={vi.fn()}
            searchFilters={[]}
            setSearchFilters={vi.fn()}
            isAutocompleteOpen={false}
            setIsAutocompleteOpen={vi.fn()}
          />
        </ul>,
      );

      const keyupCalls = addSpy.mock.calls.filter(
        ([eventName]) => eventName === "keyup",
      );
      expect(keyupCalls).toHaveLength(3);
    } finally {
      addSpy.mockRestore();
    }
  });

  it("should open a delete prompt with the filter label when clicking the remove icon", () => {
    const { props } = renderOption();

    fireEvent.click(screen.getByTestId("header-search-filter-remove"));

    expect(props.setPromptItem).toHaveBeenCalledTimes(1);
    const promptItem = props.setPromptItem.mock.calls[0][0] as PromptItem;
    expect(promptItem.id).toBe("confirmSearchFilterDelete");
    expect(promptItem.headline).toBe("prompt.searchFilters.delete.headline");
    expect(promptItem.text).toBe(
      "prompt.searchFilters.delete.body <code>urgent</code>",
    );
    expect(promptItem.button1).toBe("delete");
    expect(promptItem.button1Key).toBe("delete");
  });

  it("should escape the filter label inside the delete prompt text", () => {
    const { props } = renderOption({
      option: createSearchFilter({ label: "<b>urgent</b>" }),
      searchFilters: [createSearchFilter({ label: "<b>urgent</b>" })],
    });

    fireEvent.click(screen.getByTestId("header-search-filter-remove"));

    const promptItem = props.setPromptItem.mock.calls[0][0] as PromptItem;
    expect(promptItem.text).toBe(
      "prompt.searchFilters.delete.body <code>&lt;b&gt;urgent&lt;/b&gt;</code>",
    );
  });

  it("should remove the filter when confirming the delete prompt", () => {
    const { props } = renderOption({
      searchFilters: [
        createSearchFilter({ label: "urgent" }),
        createSearchFilter({ label: "later" }),
      ],
    });

    fireEvent.click(screen.getByTestId("header-search-filter-remove"));
    const promptItem = props.setPromptItem.mock.calls[0][0] as PromptItem;
    promptItem.onButton1();

    expect(props.setSearchFilters).toHaveBeenCalledWith([
      { label: "later", suppress: false },
    ]);
  });

  it("should call setSearchFilters with suppress toggled when clicking the enabled notification icon", () => {
    const { props } = renderOption({
      option: createSearchFilter({ label: "urgent", suppress: false }),
      searchFilters: [createSearchFilter({ label: "urgent", suppress: false })],
    });

    fireEvent.click(
      screen.getByTestId("header-search-filter-notification-disable"),
    );

    expect(props.setSearchFilters).toHaveBeenCalledWith([
      { label: "urgent", suppress: true },
    ]);
  });

  it("should call setSearchFilters with suppress toggled when clicking the suppressed notification icon", () => {
    const { props } = renderOption({
      option: createSearchFilter({ label: "urgent", suppress: true }),
      searchFilters: [createSearchFilter({ label: "urgent", suppress: true })],
    });

    fireEvent.click(
      screen.getByTestId("header-search-filter-notification-enable"),
    );

    expect(props.setSearchFilters).toHaveBeenCalledWith([
      { label: "urgent", suppress: false },
    ]);
  });
});

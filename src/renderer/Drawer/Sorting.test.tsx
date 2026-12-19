import { fireEvent, render, screen, within } from "@testing-library/react";
import DrawerSortingComponent from "./Sorting";
import { SettingStore, Sorting } from "@sleek-types";

const { store } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const createSorting = (): Sorting[] => [
  { value: "priority", invert: false },
  { value: "due", invert: false },
  { value: "contexts", invert: true },
];

const createSettings = (overrides: Partial<SettingStore> = {}): SettingStore =>
  ({
    fileSorting: false,
    sortCompletedLast: false,
    sorting: createSorting(),
    ...overrides,
  }) as SettingStore;

const getListItemInvertButton = (value: string) =>
  screen.getByTestId(`drawer-sorting-draggable-list-item-${value}-invert`);

const getListItemValues = () =>
  Array.from(
    document.querySelectorAll(
      "[data-testid$='-invert']",
    ) as NodeListOf<HTMLElement>,
  ).map((element) =>
    element
      .getAttribute("data-testid")!
      .replace("drawer-sorting-draggable-list-item-", "")
      .replace("-invert", ""),
  );

describe("DrawerSorting", () => {
  beforeEach(() => {
    vi.mocked(store.setConfig).mockClear();
  });

  it("should render the sorting list when fileSorting is off", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    expect(getListItemInvertButton("priority")).toBeInTheDocument();
    expect(getListItemInvertButton("due")).toBeInTheDocument();
    expect(getListItemInvertButton("contexts")).toBeInTheDocument();
  });

  it("should not render sorting entries without a known attribute", () => {
    render(
      <DrawerSortingComponent
        settings={createSettings({
          sorting: [
            { value: "priority", invert: false },
            // not a known attribute
            { value: "unknown-sorting" as Sorting["value"], invert: false },
            { value: "due", invert: false },
          ],
        })}
      />,
    );

    expect(getListItemInvertButton("priority")).toBeInTheDocument();
    expect(getListItemInvertButton("due")).toBeInTheDocument();
    expect(getListItemValues()).toEqual(["priority", "due"]);
    // the cleaned list is persisted back, dropping the unknown entry
    expect(store.setConfig).toHaveBeenCalledWith("sorting", [
      { value: "priority", invert: false },
      { value: "due", invert: false },
    ]);
  });

  it("should hide the sorting list when fileSorting is on", () => {
    render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: true })}
      />,
    );

    expect(screen.queryByRole("list")).toBeNull();
    expect(
      screen.queryByTestId(
        "drawer-sorting-draggable-list-item-priority-invert",
      ),
    ).toBeNull();
  });

  it("should render the sortCompletedLast toggle when fileSorting is off", () => {
    render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: false })}
      />,
    );

    expect(
      screen.getByRole("switch", { name: "drawer.sorting.sortCompletedLast" }),
    ).toBeInTheDocument();
  });

  it("should hide the sortCompletedLast toggle when fileSorting is on", () => {
    render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: true })}
      />,
    );

    expect(
      screen.queryByRole("switch", {
        name: "drawer.sorting.sortCompletedLast",
      }),
    ).toBeNull();
  });

  it("should always render the fileSorting toggle", () => {
    const { unmount } = render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: false })}
      />,
    );
    expect(
      screen.getByRole("switch", { name: "drawer.sorting.fileSorting" }),
    ).toBeInTheDocument();
    unmount();

    render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: true })}
      />,
    );
    expect(
      screen.getByRole("switch", { name: "drawer.sorting.fileSorting" }),
    ).toBeInTheDocument();
  });

  it("should give the fileSorting and sortCompletedLast toggles generic test IDs when fileSorting is off", () => {
    render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: false })}
      />,
    );

    expect(
      screen.getByTestId("setting-toggle-fileSorting"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("setting-toggle-sortCompletedLast"),
    ).toBeInTheDocument();
  });

  it("should only show the fileSorting toggle test ID when fileSorting is on", () => {
    render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: true })}
      />,
    );

    expect(
      screen.getByTestId("setting-toggle-fileSorting"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("setting-toggle-sortCompletedLast")).toBeNull();
  });

  it("should call setConfig with the fileSorting key and new value when toggling fileSorting", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    fireEvent.click(
      screen.getByRole("switch", { name: "drawer.sorting.fileSorting" }),
    );

    expect(store.setConfig).toHaveBeenCalledWith("fileSorting", true);
  });

  it("should call setConfig with the sortCompletedLast key and new value when toggling it", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    fireEvent.click(
      screen.getByRole("switch", { name: "drawer.sorting.sortCompletedLast" }),
    );

    expect(store.setConfig).toHaveBeenCalledWith("sortCompletedLast", true);
  });

  it("should show the fileSorting toggle as checked when fileSorting is on", () => {
    render(
      <DrawerSortingComponent
        settings={createSettings({ fileSorting: true })}
      />,
    );

    expect(
      screen.getByRole("switch", { name: "drawer.sorting.fileSorting" }),
    ).toBeChecked();
  });

  it("should move an item down and persist the new order when clicking down", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    fireEvent.click(
      within(
        screen.getByTestId("drawer-sorting-draggable-list-item-priority-invert")
          .parentElement!,
      ).getByRole("button", { name: "down" }),
    );

    expect(getListItemValues()).toEqual(["due", "priority", "contexts"]);
    expect(store.setConfig).toHaveBeenLastCalledWith("sorting", [
      { value: "due", invert: false },
      { value: "priority", invert: false },
      { value: "contexts", invert: true },
    ]);
  });

  it("should move an item up and persist the new order when clicking up", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    fireEvent.click(
      within(
        screen.getByTestId("drawer-sorting-draggable-list-item-contexts-invert")
          .parentElement!,
      ).getByRole("button", { name: "up" }),
    );

    expect(getListItemValues()).toEqual(["priority", "contexts", "due"]);
    expect(store.setConfig).toHaveBeenLastCalledWith("sorting", [
      { value: "priority", invert: false },
      { value: "contexts", invert: true },
      { value: "due", invert: false },
    ]);
  });

  it("should disable the up button for the first item and the down button for the last item", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    const firstItem = getListItemInvertButton("priority").parentElement!;
    const lastItem = getListItemInvertButton("contexts").parentElement!;

    expect(
      within(firstItem).getByRole("button", { name: "up" }),
    ).toBeDisabled();
    expect(
      within(lastItem).getByRole("button", { name: "down" }),
    ).toBeDisabled();
  });

  it("should show the ascending label when invert is false and the descending label when true", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    expect(getListItemInvertButton("priority")).toHaveAttribute(
      "aria-label",
      "sorting.ascending",
    );
    expect(getListItemInvertButton("contexts")).toHaveAttribute(
      "aria-label",
      "sorting.descending",
    );
  });

  it("should flip invert and persist the sorting when clicking the invert button", () => {
    render(<DrawerSortingComponent settings={createSettings()} />);

    fireEvent.click(getListItemInvertButton("priority"));

    expect(getListItemInvertButton("priority")).toHaveAttribute(
      "aria-label",
      "sorting.descending",
    );
    expect(store.setConfig).toHaveBeenLastCalledWith("sorting", [
      { value: "priority", invert: true },
      { value: "due", invert: false },
      { value: "contexts", invert: true },
    ]);
  });
});

describe("DrawerSorting characterization", () => {
  beforeEach(() => {
    vi.mocked(store.setConfig).mockClear();
  });

  it("should persist the sorting to the store on mount without user interaction", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // The persist effect runs on mount, so setConfig("sorting") is written even when nothing changed.
    const settings = createSettings();
    render(<DrawerSortingComponent settings={settings} />);

    expect(store.setConfig).toHaveBeenCalledTimes(1);
    expect(store.setConfig).toHaveBeenCalledWith("sorting", createSorting());
  });

  it("should mutate the original settings.sorting item when toggling invert", () => {
    // CHARACTERIZATION: records current behavior; suspected bug, to be fixed in a later phase
    // toggleInvert copies the array shallowly, so the Sorting object shared with the
    // settings prop is mutated in place.
    const settings = createSettings();
    const originalItem = settings.sorting[0];
    render(<DrawerSortingComponent settings={settings} />);

    fireEvent.click(getListItemInvertButton("priority"));

    expect(originalItem.invert).toBe(true);
    expect(settings.sorting[0]).toBe(originalItem);
  });
});

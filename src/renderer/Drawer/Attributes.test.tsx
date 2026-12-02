import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HandleFilterSelect, IsExcluded } from "../Shared";
import DrawerAttributes from "./Attributes";
import { Attributes, SettingStore } from "@sleek-types";

const { store, ipcRenderer } = window.api;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../Shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../Shared")>();
  return {
    ...actual,
    HandleFilterSelect: vi.fn(),
    IsExcluded: vi.fn(() => false),
    IsSelected: vi.fn(() => false),
  };
});

vi.mock("../Shared/useAttributeContextMenu", () => ({
  useAttributeContextMenu: () => ({ handleContextMenu: vi.fn() }),
}));

describe("DrawerAttributes", () => {
  beforeEach(() => {
    vi.mocked(store.setFilters).mockClear();
    vi.mocked(store.getFilters).mockReset();
    vi.mocked(ipcRenderer.send).mockClear();
  });

  it("should show a context label while keeping its original value for filtering", () => {
    const rawValue = "[Support](https://example.com/support)";
    const settings = {
      showAttributesFromHiddenTodosInDrawer: false,
      useHumanFriendlyDates: false,
      accordionOpenState: [true],
    } as SettingStore;
    const attributes = {
      contexts: {
        [rawValue]: {
          count: 1,
          notify: false,
          hide: false,
          value: [rawValue],
        },
      },
    } as unknown as Attributes;

    render(
      <DrawerAttributes
        settings={settings}
        attributes={attributes}
        filters={{}}
        hiddenCategories={[]}
        setContextMenu={vi.fn()}
        onNotification={vi.fn()}
      />,
    );

    const button = screen.getByTestId("drawer-button-contexts");
    expect(button).toHaveTextContent("Support");
    expect(button.closest("[data-todotxt-value]")).toHaveAttribute(
      "data-todotxt-value",
      rawValue,
    );

    fireEvent.click(button);
    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "contexts",
      [rawValue],
      {},
      false,
      null,
    );
  });

  it("should store the hidden category without requesting data when the eye toggle is clicked", () => {
    const settings = {
      showAttributesFromHiddenTodosInDrawer: false,
      useHumanFriendlyDates: false,
      accordionOpenState: [true],
    } as SettingStore;
    const rawValue = "@home";
    const attributes = {
      contexts: {
        [rawValue]: {
          count: 1,
          notify: false,
          hide: false,
          value: [rawValue],
        },
      },
    } as unknown as Attributes;

    render(
      <DrawerAttributes
        settings={settings}
        attributes={attributes}
        filters={{}}
        hiddenCategories={[]}
        setContextMenu={vi.fn()}
        onNotification={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByTestId("drawer-attributes-visibility-toggle-contexts"),
    );

    expect(store.setFilters).toHaveBeenCalledWith("hiddenCategories", [
      "contexts",
    ]);
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "requestData",
      expect.anything(),
    );
  });

  it("should render both the count and the hide icon in a chip badge", () => {
    const settings = {
      showAttributesFromHiddenTodosInDrawer: false,
      useHumanFriendlyDates: false,
      accordionOpenState: [true],
    } as SettingStore;
    const rawValue = "@home";
    const attributes = {
      contexts: {
        [rawValue]: {
          count: 3,
          notify: false,
          hide: false,
          value: [rawValue],
        },
      },
    } as unknown as Attributes;

    const { container } = render(
      <DrawerAttributes
        settings={settings}
        attributes={attributes}
        filters={{}}
        hiddenCategories={[]}
        setContextMenu={vi.fn()}
        onNotification={vi.fn()}
      />,
    );

    const chip = container.querySelector(".filter");
    const badge = chip?.querySelector(".MuiBadge-badge");
    expect(badge?.querySelector(".badge-count")).toHaveTextContent("3");
    expect(badge?.querySelector(".badge-hide-icon")).toBeInTheDocument();

    fireEvent.mouseEnter(chip!);
    expect(badge?.querySelector(".badge-count")).toHaveTextContent("3");
    expect(badge?.querySelector(".badge-hide-icon")).toBeInTheDocument();
  });

  describe("test IDs and click propagation", () => {
    const settings = {
      showAttributesFromHiddenTodosInDrawer: false,
      useHumanFriendlyDates: false,
      accordionOpenState: [true],
    } as SettingStore;
    const rawValue = "@home";
    const attributes = {
      contexts: {
        [rawValue]: {
          count: 3,
          notify: false,
          hide: false,
          value: [rawValue],
        },
      },
    } as unknown as Attributes;

    const renderInParent = (onParentClick: () => void) =>
      render(
        <div onClick={onParentClick}>
          <DrawerAttributes
            settings={settings}
            attributes={attributes}
            filters={{}}
            hiddenCategories={[]}
            setContextMenu={vi.fn()}
            onNotification={vi.fn()}
          />
        </div>,
      );

    beforeEach(() => {
      vi.mocked(HandleFilterSelect).mockClear();
      vi.mocked(store.setConfig).mockClear();
      vi.mocked(store.setFilters).mockClear();
    });

    it("should toggle the accordion when the whole summary is clicked", () => {
      renderInParent(vi.fn());

      fireEvent.click(screen.getByTestId("drawer-attributes-summary-contexts"));

      expect(store.setConfig).toHaveBeenCalledWith("accordionOpenState", [
        false,
      ]);
    });

    it("should exclude the chip when the count area is clicked", () => {
      renderInParent(vi.fn());

      fireEvent.click(screen.getByTestId("drawer-button-exclude-contexts"));

      expect(HandleFilterSelect).toHaveBeenCalledTimes(1);
      expect(HandleFilterSelect).toHaveBeenCalledWith(
        "contexts",
        [rawValue],
        {},
        true,
        null,
      );
    });

    it("should remove the exclusion when the overlay of an excluded chip is clicked", () => {
      vi.mocked(IsExcluded).mockReturnValue(true);
      try {
        renderInParent(vi.fn());

        fireEvent.click(screen.getByTestId("drawer-button-unexclude-contexts"));

        expect(HandleFilterSelect).toHaveBeenCalledTimes(1);
        expect(HandleFilterSelect).toHaveBeenCalledWith(
          "contexts",
          [rawValue],
          {},
          true,
          null,
        );
      } finally {
        vi.mocked(IsExcluded).mockReturnValue(false);
      }
    });

    it("should let a click on the chip count reach a parent element", () => {
      const onParentClick = vi.fn();
      renderInParent(onParentClick);

      fireEvent.click(screen.getByTestId("drawer-button-exclude-contexts"));

      expect(onParentClick).toHaveBeenCalledTimes(1);
    });

    it("should let a click on the eye icon reach a parent element", () => {
      const onParentClick = vi.fn();
      renderInParent(onParentClick);

      fireEvent.click(
        screen.getByTestId("drawer-attributes-visibility-toggle-contexts"),
      );

      expect(onParentClick).toHaveBeenCalledTimes(1);
    });

    it("should not toggle the accordion when the eye icon is clicked", () => {
      renderInParent(vi.fn());

      fireEvent.click(
        screen.getByTestId("drawer-attributes-visibility-toggle-contexts"),
      );

      expect(store.setConfig).not.toHaveBeenCalledWith(
        "accordionOpenState",
        expect.anything(),
      );
      expect(store.setFilters).toHaveBeenCalledWith("hiddenCategories", [
        "contexts",
      ]);
    });

    it("should not toggle the accordion when the eye icon svg is clicked", () => {
      renderInParent(vi.fn());

      const svg = screen
        .getByTestId("drawer-attributes-visibility-toggle-contexts")
        .querySelector("svg")!;
      fireEvent.click(svg);

      expect(store.setConfig).not.toHaveBeenCalledWith(
        "accordionOpenState",
        expect.anything(),
      );
    });

    it("should toggle the accordion when the title is clicked", () => {
      renderInParent(vi.fn());

      fireEvent.click(
        screen.getByTestId("drawer-attributes-accordion-contexts"),
      );

      expect(store.setConfig).toHaveBeenCalledWith("accordionOpenState", [
        false,
      ]);
    });

    it("should toggle the accordion when Enter is pressed on the summary", async () => {
      renderInParent(vi.fn());

      screen.getByTestId("drawer-attributes-summary-contexts").focus();
      await userEvent.keyboard("{Enter}");

      expect(store.setConfig).toHaveBeenCalledWith("accordionOpenState", [
        false,
      ]);
    });

    it("should toggle the accordion when Space is pressed on the summary", async () => {
      renderInParent(vi.fn());

      screen.getByTestId("drawer-attributes-summary-contexts").focus();
      await userEvent.keyboard(" ");

      expect(store.setConfig).toHaveBeenCalledWith("accordionOpenState", [
        false,
      ]);
    });
  });
});

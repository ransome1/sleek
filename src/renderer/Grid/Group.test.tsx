import { fireEvent, render, screen } from "@testing-library/react";
import { HandleFilterSelect } from "../Shared";
import Group from "./Group";

vi.mock("../Shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../Shared")>();
  return {
    ...actual,
    HandleFilterSelect: vi.fn(),
    IsSelected: vi.fn(() => false),
  };
});

vi.mock("../Shared/useAttributeContextMenu", () => ({
  useAttributeContextMenu: () => ({ handleContextMenu: vi.fn() }),
}));

describe("Group", () => {
  it("should show a project label while keeping its original value for filtering", () => {
    const rawValue = "[Roadmap](https://example.com/roadmap)";
    render(
      <Group
        attributeKey="projects"
        value={rawValue}
        filters={null}
        setContextMenu={vi.fn()}
        settings={null}
      />,
    );

    const button = screen.getByTestId("datagrid-group-button-projects");
    expect(button).toHaveTextContent("Roadmap");
    expect(button.closest("[data-todotxt-value]")).toHaveAttribute(
      "data-todotxt-value",
      rawValue,
    );

    fireEvent.click(button);
    expect(HandleFilterSelect).toHaveBeenCalledWith(
      "projects",
      [rawValue],
      null,
      false,
      null,
    );
  });

  it("should show a heading for the value 0 instead of a divider", () => {
    // The main process sends the number 0 for pm:0
    render(
      <Group
        attributeKey="pm"
        value={0 as unknown as string}
        filters={null}
        setContextMenu={vi.fn()}
        settings={null}
      />,
    );

    expect(screen.getByTestId("datagrid-group-button-pm")).toHaveTextContent(
      "0",
    );
  });

  it("should show a divider when the value is null", () => {
    const { container } = render(
      <Group
        attributeKey="pm"
        value={null}
        filters={null}
        setContextMenu={vi.fn()}
        settings={null}
      />,
    );

    expect(container.querySelector("hr")).not.toBeNull();
  });
});

import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ContextMenuComponent from "./ContextMenu";
import { ContextMenu } from "@sleek-types";

describe("ContextMenuComponent", () => {
  it("should render a divider only above items flagged with dividerBefore", () => {
    const contextMenu = {
      type: "grid-item",
      event: { clientX: 0, clientY: 0 } as unknown as React.MouseEvent,
      items: [
        { id: "first", label: "First" },
        { id: "second", label: "Second", dividerBefore: true },
        { id: "third", label: "Third" },
      ],
    } as ContextMenu;

    render(
      <ContextMenuComponent
        contextMenu={contextMenu}
        setContextMenu={vi.fn()}
        setPromptItem={vi.fn()}
      />,
    );

    expect(screen.getByTestId("contextMenu-item-first")).toBeInTheDocument();
    expect(screen.getByTestId("contextMenu-item-second")).toBeInTheDocument();
    expect(
      screen.getByTestId("contextMenu-divider-second"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("contextMenu-divider-first")).toBeNull();
    expect(screen.queryByTestId("contextMenu-divider-third")).toBeNull();
  });

  it("should render labelEmphasis in a code element only for flagged items", () => {
    const contextMenu = {
      type: "grid-item",
      event: { clientX: 0, clientY: 0 } as unknown as React.MouseEvent,
      items: [
        { id: "plain", label: "Plain" },
        { id: "move", label: "Move to", labelEmphasis: "b.txt" },
      ],
    } as ContextMenu;

    render(
      <ContextMenuComponent
        contextMenu={contextMenu}
        setContextMenu={vi.fn()}
        setPromptItem={vi.fn()}
      />,
    );

    const emphasis = screen.getByTestId("contextMenu-item-emphasis-move");
    expect(emphasis.tagName).toBe("CODE");
    expect(emphasis).toHaveTextContent("b.txt");
    expect(screen.getByTestId("contextMenu-item-move")).toHaveTextContent(
      "Move to b.txt",
    );
    expect(screen.getByTestId("contextMenu-item-move").textContent).toBe(
      "Move to b.txt",
    );
    const wrapper = screen.getByTestId("contextMenu-item-label-move");
    expect(wrapper.tagName).toBe("SPAN");
    expect(wrapper.parentElement).toBe(
      screen.getByTestId("contextMenu-item-move"),
    );
    expect(emphasis.parentElement).toBe(wrapper);
    expect(wrapper.textContent).toBe("Move to b.txt");
    expect(screen.queryByTestId("contextMenu-item-emphasis-plain")).toBeNull();
    expect(screen.getByTestId("contextMenu-item-plain")).toHaveTextContent(
      /^Plain$/,
    );
  });

  it.each([
    "header-file-tab",
    "grid-item",
    "grid-attribute",
    "drawer-attribute",
  ] as const)(
    "should render the contextMenu-%s test ID on the menu root",
    (type) => {
      const contextMenu = {
        type,
        event: { clientX: 0, clientY: 0 } as unknown as React.MouseEvent,
        items: [{ id: "first", label: "First" }],
      } as ContextMenu;

      render(
        <ContextMenuComponent
          contextMenu={contextMenu}
          setContextMenu={vi.fn()}
          setPromptItem={vi.fn()}
        />,
      );

      const menuRoot = screen.getByTestId(`contextMenu-${type}`);
      expect(menuRoot).toBeInTheDocument();
      expect(menuRoot).toContainElement(
        screen.getByTestId("contextMenu-item-first"),
      );
    },
  );
});

import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import PomodoroOverlay from "./PomodoroOverlay";
import { PomodoroOverlayContext } from "./usePomodoro";
import Row from "../Grid/Row";
import { SettingStore, TodoObject } from "@sleek-types";
import { handleLinkClick } from "../Shared";

const { ipcRenderer } = window.api;

const sentOn = (channel: string) =>
  vi.mocked(ipcRenderer.send).mock.calls.filter(([name]) => name === channel);

// Plays the main process: calls the handler registered for the pomodoroFinished reply
const replyPomodoroFinished = (updatedTodo: TodoObject): void => {
  const registration = vi
    .mocked(ipcRenderer.on)
    .mock.calls.filter(([channel]) => channel === "pomodoroFinished")
    .at(-1);
  act(() => {
    registration?.[1](updatedTodo);
  });
};

const pomodoroHelpUrl =
  "https://github.com/ransome1/sleek/wiki/Available-todo.txt-attributes-and-extensions#pomodoro-timer";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { spent?: number }) =>
      options?.spent === undefined ? key : `${key}: ${options.spent}`,
  }),
}));

vi.mock("../Shared/useAttributeContextMenu", () => ({
  useAttributeContextMenu: () => ({ handleContextMenu: vi.fn() }),
}));

vi.mock("../Shared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../Shared")>()),
  handleLinkClick: vi.fn(),
}));

const settings = {
  useHumanFriendlyDates: false,
  weekStart: 1,
  language: "en",
  sorting: [{ value: "due" }],
  fileSorting: false,
} as unknown as SettingStore;

const createTodoObject = (lineNumber: number, pm: number = 0): TodoObject =>
  ({
    body: `Task ${lineNumber} pm:${pm}`,
    string: `Task ${lineNumber} pm:${pm}`,
    lineNumber,
    complete: false,
    created: null,
    completed: null,
    contexts: null,
    projects: null,
    priority: null,
    hidden: false,
    due: null,
    dueString: null,
    t: null,
    tString: null,
    rec: null,
    pm,
    notify: false,
  }) as unknown as TodoObject;

// Same wiring as App.tsx: shared open-row state, overlay beside the rows
const Harness = ({
  initialPm = 0,
  isPromptOpen = false,
}: {
  initialPm?: number;
  isPromptOpen?: boolean;
}) => {
  const [openTodo, setOpenTodo] = useState<TodoObject | null>(null);
  const openRow = openTodo?.lineNumber ?? null;
  return (
    <PomodoroOverlayContext.Provider
      value={{ openRowLineNumber: openRow, openOverlay: setOpenTodo }}
    >
      <ul>
        {[1, 2].map((lineNumber) => (
          <Row
            key={lineNumber}
            todoObject={createTodoObject(lineNumber, initialPm)}
            filters={null}
            onTodoDialog={vi.fn()}
            setContextMenu={vi.fn()}
            setPromptItem={vi.fn()}
            settings={settings}
            onNotification={vi.fn()}
          />
        ))}
      </ul>
      {openTodo !== null && (
        <PomodoroOverlay
          todoObject={openTodo}
          durationSeconds={60}
          isPromptOpen={isPromptOpen}
          onEscape={() => setOpenTodo(null)}
        />
      )}
    </PomodoroOverlayContext.Provider>
  );
};

describe("PomodoroOverlay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should open the overlay for its row when the start button is clicked", () => {
    render(<Harness />);
    expect(screen.queryByTestId("pomodoro-overlay")).toBeNull();

    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[1]);

    expect(screen.getByTestId("pomodoro-overlay")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-overlay-box")).toBeInTheDocument();
    expect(screen.getByTestId("pomodoro-overlay-button-pause")).toBeVisible();
    expect(screen.getByTestId("pomodoro-overlay-button-end")).toBeVisible();
  });

  it("should show the time inside the box, in the same row as the icon", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);

    const box = screen.getByTestId("pomodoro-overlay-box");
    const header = screen.getByTestId("pomodoro-overlay-header");
    const icon = screen.getByTestId("pomodoro-overlay-icon");
    const countdown = screen.getByTestId("pomodoro-countdown");
    expect(box).toContainElement(countdown);
    expect(header).toContainElement(icon);
    expect(header).toContainElement(countdown);
    expect(countdown).toHaveTextContent("01:00");
    // The icon comes first, the time is to its right
    expect(
      icon.compareDocumentPosition(countdown) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("should mark only the clicked row while the overlay is open", () => {
    render(<Harness />);
    const rows = screen.getAllByTestId("datagrid-row");
    expect(rows[0]).not.toHaveAttribute("data-pomodoro-active");
    expect(rows[1]).not.toHaveAttribute("data-pomodoro-active");

    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[1]);
    expect(rows[0]).not.toHaveAttribute("data-pomodoro-active");
    expect(rows[1]).toHaveAttribute("data-pomodoro-active");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(rows[1]).not.toHaveAttribute("data-pomodoro-active");
  });

  it("should make only the open row inert while the overlay is open", () => {
    render(<Harness />);
    const rows = screen.getAllByTestId("datagrid-row");
    expect(rows[1]).not.toHaveAttribute("inert");

    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[1]);
    expect(rows[0]).not.toHaveAttribute("inert");
    expect(rows[1]).toHaveAttribute("inert");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(rows[1]).not.toHaveAttribute("inert");
  });

  it("should call onEscape when Escape is pressed", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);

    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(screen.queryByTestId("pomodoro-overlay")).toBeNull();
  });

  it("should keep the overlay open when other keys are pressed or the overlay is clicked", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);

    fireEvent.keyDown(document.body, { key: "Enter" });
    fireEvent.click(screen.getByTestId("pomodoro-overlay"));

    expect(screen.getByTestId("pomodoro-overlay")).toBeInTheDocument();
  });

  it("should not change the file or any timer when opened and closed", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);
    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it("should not close the overlay when Escape is pressed while a dialog, popover or popup is open", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    const popover = document.createElement("div");
    popover.className = "MuiPopover-root";
    const popper = document.createElement("div");
    popper.className = "MuiPopper-root";
    document.body.append(dialog, popover, popper);

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.getByTestId("pomodoro-overlay")).toBeInTheDocument();
    dialog.remove();
    popover.remove();
    popper.remove();
  });

  it("should call onEscape when Escape is pressed while a tooltip is open", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);
    const tooltip = document.createElement("div");
    tooltip.className = "MuiPopper-root MuiTooltip-popper";
    document.body.appendChild(tooltip);

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByTestId("pomodoro-overlay")).toBeNull();
    tooltip.remove();
  });

  it("should render the control box outside the dim layer and ignore clicks on the dim layer", () => {
    const onEscape = vi.fn();
    render(
      <PomodoroOverlay
        todoObject={createTodoObject(1)}
        durationSeconds={60}
        isPromptOpen={false}
        onEscape={onEscape}
      />,
    );
    const dim = screen.getByTestId("pomodoro-overlay");
    const content = screen.getByTestId("pomodoro-overlay-content");
    expect(content).toHaveClass("pomodoro-overlay-content");
    expect(dim.contains(content)).toBe(false);
    expect(content.contains(screen.getByTestId("pomodoro-overlay-box"))).toBe(
      true,
    );

    fireEvent.click(dim);
    expect(onEscape).not.toHaveBeenCalled();
    expect(screen.getByTestId("pomodoro-overlay")).toBeInTheDocument();
  });

  it("should stop the countdown while the end prompt is open", () => {
    vi.useFakeTimers();
    try {
      render(<Harness isPromptOpen />);
      fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent(
        "01:00",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  describe("box", () => {
    const startTimer = () => {
      render(<Harness />);
      fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);
    };

    it("should render the help icon as a link to the pomodoro wiki page", () => {
      startTimer();
      expect(screen.getByTestId("pomodoro-overlay-icon")).toHaveAttribute(
        "src",
      );
      const help = screen.getByTestId("pomodoro-overlay-help");
      expect(help).toBeInTheDocument();
      expect(help).not.toHaveTextContent(/./);
      const link = help.closest("a");
      expect(link).toHaveAttribute("href", pomodoroHelpUrl);
      // An anchor with an href is in the Tab order
      expect(link?.tagName).toBe("A");
      expect(link).not.toHaveAttribute("tabindex", "-1");
    });

    describe("finished count", () => {
      const startWithPm = (pm: number) => {
        render(<Harness initialPm={pm} />);
        fireEvent.click(screen.getAllByTestId("datagrid-button-pm-start")[0]);
      };
      const boxText = () =>
        screen.getByTestId("pomodoro-overlay-box").textContent;

      it("should show 0 for a todo with pm:0", () => {
        startWithPm(0);
        expect(boxText()).toContain("pomodoro.overlay.running: 0");
      });

      it("should show 15 for a todo with pm:15, with the number in its own element", () => {
        startWithPm(15);
        expect(boxText()).toContain("pomodoro.overlay.running: 15");
        const count = screen
          .getByTestId("pomodoro-overlay-box")
          .querySelector(".pomodoro-overlay-count");
        expect(count).not.toBeNull();
        expect(count).toHaveTextContent(/^15$/);
      });
    });

    it("should call handleLinkClick with the wiki URL when clicking the help icon", () => {
      startTimer();
      fireEvent.click(screen.getByTestId("pomodoro-overlay-help"));
      expect(handleLinkClick).toHaveBeenCalledTimes(1);
      expect(handleLinkClick).toHaveBeenCalledWith(
        expect.anything(),
        pomodoroHelpUrl,
      );
    });

    it("should stop the countdown while paused and restart it on Resume", () => {
      document.body.insertAdjacentHTML(
        "beforeend",
        '<ul id="navigation"><li class="logo"></li></ul>',
      );
      vi.useFakeTimers();
      try {
        startTimer();
        const countdown = () => screen.getByTestId("pomodoro-countdown");
        expect(
          screen.getByTestId("pomodoro-overlay-button-pause"),
        ).toHaveTextContent("pomodoro.overlay.pause");
        act(() => {
          vi.advanceTimersByTime(3000);
        });
        expect(countdown()).toHaveTextContent("00:57");

        fireEvent.click(screen.getByTestId("pomodoro-overlay-button-pause"));
        expect(
          screen.getByTestId("pomodoro-overlay-button-pause"),
        ).toHaveTextContent("pomodoro.overlay.resume");
        act(() => {
          vi.advanceTimersByTime(10000);
        });
        expect(countdown()).toHaveTextContent("00:57");

        fireEvent.click(screen.getByTestId("pomodoro-overlay-button-pause"));
        expect(
          screen.getByTestId("pomodoro-overlay-button-pause"),
        ).toHaveTextContent("pomodoro.overlay.pause");
        act(() => {
          vi.advanceTimersByTime(2000);
        });
        expect(countdown()).toHaveTextContent("00:55");
        expect(ipcRenderer.send).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
        document.getElementById("navigation")?.remove();
      }
    });

    it("should call the same handler as Escape when End timer is clicked", () => {
      const onEscape = vi.fn();
      render(
        <PomodoroOverlay
          todoObject={createTodoObject(1)}
          durationSeconds={60}
          isPromptOpen={false}
          onEscape={onEscape}
        />,
      );
      fireEvent.click(screen.getByTestId("pomodoro-overlay-button-end"));
      expect(onEscape).toHaveBeenCalledTimes(1);
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(onEscape).toHaveBeenCalledTimes(2);
    });

    describe("run again", () => {
      const finishRun = () => {
        act(() => {
          vi.advanceTimersByTime(60000);
        });
      };

      it("should show Run again instead of Pause at 00:00 and keep End timer", () => {
        vi.useFakeTimers();
        try {
          startTimer();
          expect(
            screen.queryByTestId("pomodoro-overlay-button-run-again"),
          ).toBeNull();
          finishRun();
          expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent(
            "00:00",
          );
          expect(
            screen.getByTestId("pomodoro-overlay-button-run-again"),
          ).toHaveTextContent("pomodoro.overlay.runAgain");
          expect(
            screen.getByTestId("pomodoro-overlay-button-run-again"),
          ).toHaveClass("pomodoro-overlay-button-run-again");
          expect(
            screen.queryByTestId("pomodoro-overlay-button-pause"),
          ).toBeNull();
          expect(
            screen.getByTestId("pomodoro-overlay-button-end"),
          ).toBeVisible();
        } finally {
          vi.useRealTimers();
        }
      });

      it("should restart at the full duration and send the saved text on the second run", () => {
        vi.useFakeTimers();
        try {
          startTimer();
          const boxText = () =>
            screen.getByTestId("pomodoro-overlay-box").textContent;
          expect(boxText()).toContain("pomodoro.overlay.running: 0");
          finishRun();
          expect(sentOn("updateTodoObject")).toHaveLength(0);
          expect(sentOn("pomodoroFinished")).toEqual([
            ["pomodoroFinished", 1, "Task 1 pm:0"],
          ]);
          // The count changes only after the main process replied
          expect(boxText()).toContain("pomodoro.overlay.running: 0");
          replyPomodoroFinished(createTodoObject(1, 1));
          expect(boxText()).toContain("pomodoro.overlay.running: 1");

          fireEvent.click(
            screen.getByTestId("pomodoro-overlay-button-run-again"),
          );
          expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent(
            "01:00",
          );
          expect(
            screen.getByTestId("pomodoro-overlay-button-pause"),
          ).toBeInTheDocument();
          expect(
            screen.queryByTestId("pomodoro-overlay-button-run-again"),
          ).toBeNull();

          finishRun();
          expect(sentOn("pomodoroFinished")).toEqual([
            ["pomodoroFinished", 1, "Task 1 pm:0"],
            ["pomodoroFinished", 1, "Task 1 pm:1"],
          ]);
          replyPomodoroFinished(createTodoObject(1, 2));
          expect(boxText()).toContain("pomodoro.overlay.running: 2");
        } finally {
          vi.useRealTimers();
        }
      });
    });
  });
});

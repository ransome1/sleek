import { act, render, screen } from "@testing-library/react";
import PomodoroCountdown from "./PomodoroCountdown";
import { TodoObject } from "@sleek-types";

const { ipcRenderer } = window.api;

const createTodoObject = (pm: number | null) =>
  ({
    string: pm === null ? "Task" : `Task pm:${pm}`,
    lineNumber: 4,
    pm,
  }) as unknown as TodoObject;

// Calls the handler the component registered for the pomodoroFinished reply
const replyPomodoroFinished = (updatedTodo: TodoObject): void => {
  const registration = vi
    .mocked(ipcRenderer.on)
    .mock.calls.filter(([channel]) => channel === "pomodoroFinished")
    .at(-1);
  act(() => {
    registration?.[1](updatedTodo);
  });
};

const getFinishedCalls = () =>
  vi
    .mocked(ipcRenderer.send)
    .mock.calls.filter(([channel]) => channel === "pomodoroFinished");

const playedSources: string[] = [];

describe("PomodoroCountdown", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    playedSources.length = 0;
    vi.stubGlobal(
      "Audio",
      class {
        constructor(private source: string) {}
        play(): Promise<void> {
          playedSources.push(this.source);
          return Promise.resolve();
        }
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("should play the start sound once on mount, not on resume, and the end sound once at 00:00", () => {
    const { rerender } = render(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={3}
        paused={false}
      />,
    );
    expect(playedSources).toHaveLength(1);
    expect(playedSources[0]).toContain("pomodoro_timer_start");
    rerender(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={3}
        paused={true}
      />,
    );
    rerender(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={3}
        paused={false}
      />,
    );
    expect(playedSources).toHaveLength(1);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(playedSources).toHaveLength(2);
    expect(playedSources[1]).toContain("pomodoro_timer_end");
  });

  it("should play the start sound again on a new run", () => {
    const { rerender } = render(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={2}
        paused={false}
        runId={0}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    rerender(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={2}
        paused={false}
        runId={1}
      />,
    );
    expect(
      playedSources.filter((source) => source.includes("pomodoro_timer_start")),
    ).toHaveLength(2);
  });

  it("should show the time and count down every second", () => {
    render(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={1500}
        paused={false}
      />,
    );
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("25:00");
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("24:57");
  });

  it("should not count down while paused", () => {
    render(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={1500}
        paused={true}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("25:00");
  });

  it("should not lose time after a pause and resume", () => {
    const todoObject = createTodoObject(0);
    const { rerender } = render(
      <PomodoroCountdown
        todoObject={todoObject}
        durationSeconds={10}
        paused={false}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("00:08");

    rerender(
      <PomodoroCountdown
        todoObject={todoObject}
        durationSeconds={10}
        paused={true}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(60000);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("00:08");

    rerender(
      <PomodoroCountdown
        todoObject={todoObject}
        durationSeconds={10}
        paused={false}
      />,
    );
    // 7.5 seconds are left; the half second counted before the pause is kept
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("00:07");
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("00:00");
  });

  it("should count by the clock when ticks are late", () => {
    render(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={10}
        paused={false}
      />,
    );
    act(() => {
      vi.setSystemTime(Date.now() + 5000);
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("00:04");
  });

  it("should send the line number and the saved text once at 00:00 and stop", () => {
    render(
      <PomodoroCountdown
        todoObject={createTodoObject(1)}
        durationSeconds={2}
        paused={false}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("00:00");
    expect(ipcRenderer.send).toHaveBeenCalledTimes(1);
    expect(ipcRenderer.send).toHaveBeenCalledWith(
      "pomodoroFinished",
      4,
      "Task pm:1",
    );
  });

  it("should not use updateTodoObject at 00:00", () => {
    render(
      <PomodoroCountdown
        todoObject={createTodoObject(1)}
        durationSeconds={1}
        paused={false}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(ipcRenderer.send).not.toHaveBeenCalledWith(
      "updateTodoObject",
      ...Array(5).fill(expect.anything()),
    );
    expect(getFinishedCalls()).toHaveLength(1);
  });

  it("should send again on a new run with the text saved from the reply", () => {
    const todoObject = createTodoObject(1);
    const { rerender } = render(
      <PomodoroCountdown
        todoObject={todoObject}
        durationSeconds={2}
        paused={false}
        runId={0}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    replyPomodoroFinished(createTodoObject(2));
    rerender(
      <PomodoroCountdown
        todoObject={todoObject}
        durationSeconds={2}
        paused={false}
        runId={1}
      />,
    );
    expect(screen.getByTestId("pomodoro-countdown")).toHaveTextContent("00:02");
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(getFinishedCalls()).toEqual([
      ["pomodoroFinished", 4, "Task pm:1"],
      ["pomodoroFinished", 4, "Task pm:2"],
    ]);
  });

  it("should not write when unmounted before 00:00", () => {
    const { unmount } = render(
      <PomodoroCountdown
        todoObject={createTodoObject(0)}
        durationSeconds={10}
        paused={false}
      />,
    );
    unmount();
    act(() => {
      vi.advanceTimersByTime(20000);
    });
    expect(ipcRenderer.send).not.toHaveBeenCalled();
  });

  it("should report the count on mount and change it only after the reply", () => {
    const onSpentChange = vi.fn();
    render(
      <PomodoroCountdown
        todoObject={createTodoObject(15)}
        durationSeconds={1}
        paused={false}
        onSpentChange={onSpentChange}
      />,
    );
    expect(onSpentChange).toHaveBeenLastCalledWith(15);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onSpentChange).toHaveBeenLastCalledWith(15);
    replyPomodoroFinished(createTodoObject(16));
    expect(onSpentChange).toHaveBeenLastCalledWith(16);
  });

  it("should call the unsubscribe function of the reply listener on unmount", () => {
    const unsubscribe = vi.fn();
    vi.mocked(ipcRenderer.on).mockReturnValueOnce(unsubscribe);
    const { unmount } = render(
      <PomodoroCountdown
        todoObject={createTodoObject(1)}
        durationSeconds={10}
        paused={false}
      />,
    );
    unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("should report 0 when the todo has no pm", () => {
    const onSpentChange = vi.fn();
    render(
      <PomodoroCountdown
        todoObject={createTodoObject(null)}
        durationSeconds={10}
        paused={false}
        onSpentChange={onSpentChange}
      />,
    );
    expect(onSpentChange).toHaveBeenLastCalledWith(0);
  });

  it("should report finished at 00:00 and not finished on a new run", () => {
    const onFinishedChange = vi.fn();
    const todoObject = createTodoObject(0);
    const { rerender } = render(
      <PomodoroCountdown
        todoObject={todoObject}
        durationSeconds={1}
        paused={false}
        runId={0}
        onFinishedChange={onFinishedChange}
      />,
    );
    expect(onFinishedChange).toHaveBeenLastCalledWith(false);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinishedChange).toHaveBeenLastCalledWith(true);
    rerender(
      <PomodoroCountdown
        todoObject={todoObject}
        durationSeconds={1}
        paused={false}
        runId={1}
        onFinishedChange={onFinishedChange}
      />,
    );
    expect(onFinishedChange).toHaveBeenLastCalledWith(false);
  });
});

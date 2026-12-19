import React, { useEffect, useRef, useState } from "react";
import { TodoObject } from "@sleek-types";
import { formatTime } from "./pomodoroDuration";
import startSound from "../../../resources/pomodoro_timer_start.m4a?asset";
import endSound from "../../../resources/pomodoro_timer_end.m4a?asset";

const { ipcRenderer } = window.api;

// A sound that cannot play must never break the timer
const playSound = (source: string): void => {
  try {
    void new Audio(source).play()?.catch(() => undefined);
  } catch {
    // ignore
  }
};

interface PomodoroCountdownProps {
  // The todo as it was when the timer started
  todoObject: TodoObject;
  durationSeconds: number;
  // True while the end prompt is open or the user paused; the countdown waits
  paused: boolean;
  // Raised by the parent to start a new run at the full duration
  runId?: number;
  // Called with true at 00:00 and with false when a new run starts
  onFinishedChange?: (isFinished: boolean) => void;
  // Called with the finished count on mount and with the new count after each successful write
  onSpentChange?: (spent: number) => void;
  // Called with the remaining whole seconds on mount and after each change
  onRemainingChange?: (remaining: number) => void;
}

const PomodoroCountdown: React.FC<PomodoroCountdownProps> = ({
  todoObject,
  durationSeconds,
  paused,
  runId = 0,
  onFinishedChange,
  onSpentChange,
  onRemainingChange,
}) => {
  const [remaining, setRemaining] = useState<number>(durationSeconds);
  const hasWrittenRef = useRef(false);
  const remainingMsRef = useRef<number>(durationSeconds * 1000);
  // The countdown's own copy of the todo; the next finished run sends its line number and text.
  // It is replaced by the todo the main process returns after a successful write.
  const savedTodoRef = useRef<TodoObject>(todoObject);
  const lastRunIdRef = useRef<number>(runId);

  const isFinished = remaining <= 0;

  // The end time is the truth, so a slow or hidden window cannot make the timer run slow.
  // On pause the remaining milliseconds are kept, so no partial second is lost.
  useEffect(() => {
    if (paused || isFinished) return;
    const endTime = Date.now() + remainingMsRef.current;
    const interval = setInterval(() => {
      const remainingMs = Math.max(endTime - Date.now(), 0);
      remainingMsRef.current = remainingMs;
      setRemaining(Math.max(Math.ceil(remainingMs / 1000), 0));
    }, 1000);
    return (): void => {
      remainingMsRef.current = Math.max(endTime - Date.now(), 0);
      clearInterval(interval);
    };
  }, [paused, isFinished]);

  // A new run starts at the full duration and may write once more at 00:00
  useEffect(() => {
    if (lastRunIdRef.current === runId) return;
    lastRunIdRef.current = runId;
    hasWrittenRef.current = false;
    remainingMsRef.current = durationSeconds * 1000;
    setRemaining(durationSeconds);
    playSound(startSound);
  }, [runId, durationSeconds]);

  // The first mount is a new run; Resume does not remount, so it stays silent
  useEffect(() => {
    playSound(startSound);
  }, []);

  useEffect(() => {
    onRemainingChange?.(remaining);
  }, [remaining, onRemainingChange]);

  useEffect(() => {
    onFinishedChange?.(isFinished);
  }, [isFinished, onFinishedChange]);

  // Report the starting count, so the parent shows the same number as the file
  useEffect(() => {
    onSpentChange?.(savedTodoRef.current.pm ?? 0);
  }, [onSpentChange]);

  // The main process answers with the updated todo only after it wrote the new count
  useEffect(() => {
    const unsubscribe = ipcRenderer.on(
      "pomodoroFinished",
      (updatedTodo: TodoObject) => {
        savedTodoRef.current = updatedTodo;
        onSpentChange?.(updatedTodo.pm ?? 0);
      },
    );
    return (): void => {
      unsubscribe();
    };
  }, [onSpentChange]);

  // At 00:00: send the line number and the saved text once per run. The main process
  // writes the new count only if the line still matches.
  useEffect(() => {
    if (remaining !== 0 || hasWrittenRef.current) return;
    hasWrittenRef.current = true;
    playSound(endSound);
    ipcRenderer.send(
      "pomodoroFinished",
      savedTodoRef.current.lineNumber,
      savedTodoRef.current.string,
    );
  }, [remaining]);

  return (
    <span className="pomodoro-countdown" data-testid="pomodoro-countdown">
      {formatTime(remaining)}
    </span>
  );
};

export default PomodoroCountdown;

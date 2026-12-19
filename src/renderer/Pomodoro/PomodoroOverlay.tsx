import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import CircularProgress from "@mui/material/CircularProgress";
import Link from "@mui/material/Link";
import { TodoObject } from "@sleek-types";
import PomodoroIcon from "../../../resources/pomodoro.svg?asset";
import PomodoroCountdown from "./PomodoroCountdown";
import { handleLinkClick } from "../Shared";
import "./PomodoroOverlay.scss";

interface PomodoroOverlayProps {
  // The todo as it was when the timer started
  todoObject: TodoObject;
  durationSeconds: number;
  // True while the end prompt is open; the countdown waits
  isPromptOpen: boolean;
  // Escape asks to end the timer; the parent shows the prompt
  onEscape: () => void;
}

// Open pickers and dialogs handle Escape themselves, so the overlay leaves those alone.
// Tooltips also use .MuiPopper-root but do not handle Escape, so they are excluded.
const popupSelector =
  '[role="dialog"], .MuiPopover-root, .MuiPopper-root:not(.MuiTooltip-popper)';

const countMarker = "@@COUNT@@";

const PomodoroOverlay: React.FC<PomodoroOverlayProps> = ({
  todoObject,
  durationSeconds,
  isPromptOpen,
  onEscape,
}) => {
  const { t } = useTranslation();
  // Set by the Pause/Resume button; separate from the prompt-based pause
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const handleTogglePause = useCallback(
    () => setIsPaused((paused) => !paused),
    [],
  );
  // Raised by Run again; the countdown restarts at the full duration
  const [runId, setRunId] = useState<number>(0);
  const handleRunAgain = useCallback(
    () => setRunId((currentRunId) => currentRunId + 1),
    [],
  );
  const [isFinished, setIsFinished] = useState<boolean>(false);
  // Reported by the countdown, so the box shows the same number as the file
  // Reported by the countdown; the ring shows the share of the run that has passed
  const [remaining, setRemaining] = useState<number>(durationSeconds);
  const progress =
    durationSeconds > 0
      ? Math.min(
          Math.max(((durationSeconds - remaining) / durationSeconds) * 100, 0),
          100,
        )
      : 100;
  const [spent, setSpent] = useState<number>(0);
  // Translate with a marker, then put the number in its own span; the wording stays in one translation key
  const [before, ...rest] = String(
    t("pomodoro.overlay.running", { spent: countMarker }),
  ).split(countMarker);
  const after = rest.join(countMarker);
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      if (document.querySelector(popupSelector)) return;
      // Capture phase plus stopPropagation keeps the drawer's document Escape handler from also running
      event.stopPropagation();
      onEscape();
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return (): void => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [onEscape]);

  // No onClick on the overlay itself on purpose: a click outside the box does nothing.
  return (
    <>
      <div className="pomodoro-overlay" data-testid="pomodoro-overlay" />
      <div
        className="pomodoro-overlay-content"
        data-testid="pomodoro-overlay-content"
      >
        <div
          className="pomodoro-overlay-box"
          data-testid="pomodoro-overlay-box"
        >
          <div
            className="pomodoro-overlay-header"
            data-testid="pomodoro-overlay-header"
          >
            <div
              className="pomodoro-overlay-ring"
              data-testid="pomodoro-overlay-ring"
            >
              <CircularProgress
                variant="determinate"
                value={progress}
                size="4em"
                enableTrackSlot
                aria-label="Pomodoro"
              />
              <img
                src={PomodoroIcon}
                alt="Pomodoro"
                className="pomodoro-overlay-icon"
                data-testid="pomodoro-overlay-icon"
              />
            </div>
            <PomodoroCountdown
              todoObject={todoObject}
              durationSeconds={durationSeconds}
              paused={isPromptOpen || isPaused}
              runId={runId}
              onFinishedChange={setIsFinished}
              onSpentChange={setSpent}
              onRemainingChange={setRemaining}
            />
          </div>
          <div className="pomodoro-overlay-text">
            <Link
              href="https://github.com/ransome1/sleek/wiki/Available-todo.txt-attributes-and-extensions#pomodoro-timer"
              onClick={(event) =>
                handleLinkClick(
                  event,
                  "https://github.com/ransome1/sleek/wiki/Available-todo.txt-attributes-and-extensions#pomodoro-timer",
                )
              }
              data-testid="pomodoro-overlay-help-link"
            >
              <HelpOutlinedIcon
                className="pomodoro-overlay-help"
                data-testid="pomodoro-overlay-help"
                aria-hidden="true"
              />
            </Link>
            <span>
              {before}
              <span
                className="pomodoro-overlay-count"
                data-testid="pomodoro-overlay-count"
              >
                {spent}
              </span>
              {after}
            </span>
          </div>
          <div className="pomodoro-overlay-buttons">
            {isFinished ? (
              <button
                type="button"
                className="pomodoro-overlay-button-run-again"
                data-testid="pomodoro-overlay-button-run-again"
                onClick={handleRunAgain}
              >
                {t("pomodoro.overlay.runAgain")}
              </button>
            ) : (
              <button
                type="button"
                data-testid="pomodoro-overlay-button-pause"
                onClick={handleTogglePause}
              >
                {isPaused
                  ? t("pomodoro.overlay.resume")
                  : t("pomodoro.overlay.pause")}
              </button>
            )}
            <button
              type="button"
              data-testid="pomodoro-overlay-button-end"
              onClick={onEscape}
            >
              {t("pomodoro.overlay.end")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default PomodoroOverlay;

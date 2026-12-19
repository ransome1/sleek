import {
  createContext,
  Dispatch,
  SetStateAction,
  useCallback,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { PromptItem, TodoObject } from "../../@types";

export interface PomodoroOverlayContextValue {
  // lineNumber of the row whose timer overlay is open, or null when closed
  openRowLineNumber: number | null;
  // Receives the todo object as it was at the moment of the click
  openOverlay: (todoObject: TodoObject) => void;
}

// The default value lets rows and buttons render without a provider (for example in tests).
export const PomodoroOverlayContext =
  createContext<PomodoroOverlayContextValue>({
    openRowLineNumber: null,
    openOverlay: () => undefined,
  });

const pomodoroEndPromptId = "pomodoro-end";

interface UsePomodoroOptions {
  promptItem: PromptItem | null;
  setPromptItem: Dispatch<SetStateAction<PromptItem | null>>;
}

interface UsePomodoroResult {
  // The todo as it was when the start button was clicked; null when no timer runs
  pomodoroTodo: TodoObject | null;
  pomodoroOverlayValue: PomodoroOverlayContextValue;
  // While the end prompt is open the countdown waits
  isPomodoroPromptOpen: boolean;
  handlePomodoroEscape: () => void;
}

export const usePomodoro = ({
  promptItem,
  setPromptItem,
}: UsePomodoroOptions): UsePomodoroResult => {
  const { t } = useTranslation();
  const [pomodoroTodo, setPomodoroTodo] = useState<TodoObject | null>(null);
  const pomodoroOpenRow = pomodoroTodo?.lineNumber ?? null;
  const pomodoroOverlayValue = useMemo(
    () => ({
      openRowLineNumber: pomodoroOpenRow,
      openOverlay: setPomodoroTodo,
    }),
    [pomodoroOpenRow],
  );
  const isPomodoroPromptOpen = promptItem?.id === pomodoroEndPromptId;
  const handlePomodoroEscape = useCallback(() => {
    setPromptItem({
      id: pomodoroEndPromptId,
      headline: t("pomodoro.endPrompt.headline"),
      text: t("pomodoro.endPrompt.text"),
      button1: t("pomodoro.overlay.end"),
      button1Key: pomodoroEndPromptId,
      onButton1: () => setPomodoroTodo(null),
      // Enter triggers button 2, which does not exist, so Enter does nothing
      enterKeyTriggersButton: 2,
    });
  }, [setPromptItem, t]);

  return {
    pomodoroTodo,
    pomodoroOverlayValue,
    isPomodoroPromptOpen,
    handlePomodoroEscape,
  };
};

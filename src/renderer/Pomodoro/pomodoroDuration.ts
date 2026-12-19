const defaultPomodoroDuration = "25:00";

const durationPattern = /^(\d{1,2}):([0-5]\d)$/;

const toSeconds = (value: string): number => {
  const match = durationPattern.exec(value.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
};

const defaultPomodoroSeconds = toSeconds(defaultPomodoroDuration);

export function parsePomodoroDuration(value: unknown): number {
  if (typeof value !== "string") return defaultPomodoroSeconds;
  const totalSeconds = toSeconds(value);
  return totalSeconds > 0 ? totalSeconds : defaultPomodoroSeconds;
}

export const formatTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

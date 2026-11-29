export const getInterval = (recurrence: string | null): string => {
  if (!recurrence) return "d";
  const m = recurrence.match(/[a-zA-Z]+/);
  if (!m) return "d";
  return m[0];
};

export const getAmount = (recurrence: string | null): string => {
  if (!recurrence) return "1";
  const m = recurrence.match(/\d+/);
  if (!m) return "";
  return m[0];
};

export const getStrictIndicator = (recurrence: string | null): boolean =>
  !!recurrence?.startsWith("+");

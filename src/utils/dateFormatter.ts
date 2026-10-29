import {
  formatDistanceToNow,
  isYesterday,
  isTomorrow,
  parseISO,
  isToday,
  isValid,
  format,
} from "date-fns";

export type DateDisplayFormat = "shortMonth" | "full" | "numeric" | "relative";

interface DateFormatterOptions {
  displayFormat: DateDisplayFormat;
  locale?: string;
}

/** Returns YYYY-MM-DD string suitable for HTML date inputs (local timezone) */
/** `utc` keeps the UTC calendar day, for dates stored as UTC midnight. */
export const toDateInputString = (
  date?: Date | string | null,
  options: { utc?: boolean } = {}
): string => {
  // A "YYYY-MM-DD" string or a UTC-midnight ISO string is a calendar date, not an
  // instant: `new Date()` reads it as UTC and shifts it a day back west of UTC
  // (picking Oct 31 showed Oct 30 in Toronto). Same rule as formatDate below.
  if (typeof date === "string") {
    const calendarDay = date.match(
      /^(\d{4}-\d{2}-\d{2})(T00:00:00(\.000)?Z)?$/
    );
    if (calendarDay) return calendarDay[1];
  }
  const d = date ? new Date(date) : new Date();
  return options.utc ? d.toISOString().slice(0, 10) : format(d, "yyyy-MM-dd");
};

export const formatDate = (
  date: string | Date | null | undefined,
  options: DateFormatterOptions
): string => {
  const { displayFormat } = options;

  if (!date) return "--";

  let dateObj: Date;
  try {
    // Strip time from midnight-UTC ISO strings (e.g. "2026-04-30T00:00:00.000Z")
    // so parseISO treats them as local dates, avoiding off-by-one timezone shifts.
    const normalized =
      typeof date === "string" ? date.replace(/T00:00:00(\.000)?Z$/, "") : date;
    dateObj =
      typeof normalized === "string" ? parseISO(normalized) : normalized;
    if (!isValid(dateObj)) return "Invalid Date";
  } catch {
    return "Invalid Date";
  }

  switch (displayFormat) {
    case "shortMonth":
      return format(dateObj, "MMM d, yyyy");

    case "full":
      return format(dateObj, "MMMM d, yyyy");

    case "numeric":
      return format(dateObj, "MM/dd/yyyy");

    case "relative":
      if (isToday(dateObj)) return "Today";
      if (isTomorrow(dateObj)) return "Tomorrow";
      if (isYesterday(dateObj)) return "Yesterday";
      return formatDistanceToNow(dateObj, { addSuffix: true });

    default:
      return format(dateObj, "MMM d, yyyy");
  }
};

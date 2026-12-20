"use client";
import React, { useMemo } from "react";
import { isYesterday, isThisWeek, parseISO, isToday, format } from "date-fns";

interface DaySeparatorProps {
  date: Date | string;
}

const DaySeparator = ({ date }: DaySeparatorProps) => {
  const displayText = useMemo(() => {
    // A "yyyy-MM-dd" day key is a local calendar day; new Date() would read it as
    // UTC midnight, which is the previous day west of UTC
    const targetDate = typeof date === "string" ? parseISO(date) : date;

    if (isToday(targetDate)) return "Today";
    if (isYesterday(targetDate)) return "Yesterday";
    // Show the day name (e.g. "Monday") for other days in the current week
    if (isThisWeek(targetDate)) return format(targetDate, "EEEE");

    return format(targetDate, "MMMM dd, yyyy");
  }, [date]);

  return (
    <div className="day-separator">
      <div className="day-separator-text">{displayText}</div>
      <div className="day-separator-line"></div>
    </div>
  );
};

export default DaySeparator;

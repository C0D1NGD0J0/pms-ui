"use client";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements/Button";
import React, { useEffect, useState, useRef } from "react";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

type ViewMode = "day" | "month" | "year";

function buildGrid(year: number, month: number): Date[] {
  const start = new Date(year, month, 1).getDay();
  return Array.from(
    { length: 42 },
    (_, i) => new Date(year, month, i - start + 1)
  );
}

function toYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplay(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface DatePickerProps {
  id: string;
  name: string;
  value?: string | null;
  onChange: (value: string, field?: string) => void;
  className?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  hasError?: boolean;
  position?: "topLeft" | "topRight" | "bottomLeft" | "bottomRight";
  disablePastDates?: boolean;
  minDate?: string | null;
  maxDate?: string | null;
  disabledDays?: (date: Date) => boolean;
}

const PANEL_H = 320;

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  name,
  value,
  onChange,
  className = "",
  placeholder = "Select date",
  required = false,
  disabled = false,
  hasError = false,
  position = "bottomLeft",
  disablePastDates = false,
  minDate,
  maxDate,
  disabledDays,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("day");

  const parsed = value ? new Date(value + "T00:00:00") : null;
  const [viewYear, setViewYear] = useState(
    parsed?.getFullYear() ?? new Date().getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    parsed?.getMonth() ?? new Date().getMonth()
  );

  // Year range: 12-year blocks aligned to multiples of 12
  const yearRangeStart = Math.floor(viewYear / 12) * 12;

  const openPanel = () => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    setOpenUp(
      position.startsWith("top") ||
        (!position.startsWith("top") &&
          rect.bottom + PANEL_H > window.innerHeight)
    );
    setAlignRight(position.endsWith("Right"));
    setViewMode("day");
    // Empty with a future minimum: open on the first selectable month, not on
    // months where every day is greyed out
    if (!parsed && minDate) {
      const min = new Date(minDate + "T00:00:00");
      const now = new Date();
      if (
        min.getFullYear() > now.getFullYear() ||
        (min.getFullYear() === now.getFullYear() &&
          min.getMonth() > now.getMonth())
      ) {
        setViewYear(min.getFullYear());
        setViewMonth(min.getMonth());
      }
    }
    setIsOpen(true);
  };

  // Sync view when value changes externally
  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  }, [value]);

  // Click-outside + Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent | KeyboardEvent) => {
      if ("key" in e) {
        if ((e as KeyboardEvent).key === "Escape") setIsOpen(false);
        return;
      }
      const target = (e as MouseEvent).target as Node;
      if (!wrapperRef.current?.contains(target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", handler);
    };
  }, [isOpen]);

  const isDateDisabled = (date: Date): boolean => {
    if (disablePastDates) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (date < today) return true;
    }
    if (minDate) {
      const min = new Date(minDate + "T00:00:00");
      min.setHours(0, 0, 0, 0);
      if (date < min) return true;
    }
    if (maxDate) {
      const max = new Date(maxDate + "T00:00:00");
      max.setHours(0, 0, 0, 0);
      if (date > max) return true;
    }
    if (disabledDays?.(date)) return true;
    return false;
  };

  const selectDate = (date: Date) => {
    onChange(toYMD(date), name);
    setIsOpen(false);
  };

  const clearValue = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("", name);
  };

  const goToToday = () => {
    const today = new Date();
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setViewMode("day");
    if (!isDateDisabled(today)) {
      onChange(toYMD(today), name);
      setIsOpen(false);
    }
  };

  // Unified prev/next navigation — behaviour depends on active view mode
  const prevNav = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMode === "day") {
      setViewMonth((m) => {
        if (m === 0) {
          setViewYear((y) => y - 1);
          return 11;
        }
        return m - 1;
      });
    } else if (viewMode === "month") {
      setViewYear((y) => y - 1);
    } else {
      setViewYear((y) => y - 12);
    }
  };

  const nextNav = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMode === "day") {
      setViewMonth((m) => {
        if (m === 11) {
          setViewYear((y) => y + 1);
          return 0;
        }
        return m + 1;
      });
    } else if (viewMode === "month") {
      setViewYear((y) => y + 1);
    } else {
      setViewYear((y) => y + 12);
    }
  };

  // Clicking the header label drills into year selection; from year drills back to day
  const handleHeaderClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewMode((m) => (m === "day" ? "year" : m === "month" ? "year" : "day"));
  };

  const selectYear = (year: number) => {
    setViewYear(year);
    setViewMode("month");
  };

  const selectMonth = (month: number) => {
    setViewMonth(month);
    setViewMode("day");
  };

  const headerLabel = () => {
    if (viewMode === "day") return `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    if (viewMode === "month") return `${viewYear}`;
    return `${yearRangeStart} – ${yearRangeStart + 11}`;
  };

  const grid = buildGrid(viewYear, viewMonth);
  const todayYMD = toYMD(new Date());
  const todayDate = new Date();

  const cellClass = (date: Date): string => {
    const ymd = toYMD(date);
    const classes = ["date-picker-cell"];
    if (date.getMonth() !== viewMonth) classes.push("is-other-month");
    if (ymd === todayYMD) classes.push("is-today");
    if (value && ymd === value) classes.push("is-selected");
    return classes.join(" ");
  };

  const triggerClasses = [
    "date-picker__trigger",
    hasError ? "touched-invalid" : "",
    disabled ? "is-disabled" : "",
    isOpen ? "is-open" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const panelClasses = [
    "date-picker-panel",
    openUp ? "date-picker-panel--above" : "",
    alignRight ? "date-picker-panel--right" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={wrapperRef}
      className="date-picker"
      id={id}
      aria-required={required}
    >
      <div
        className={triggerClasses}
        onClick={!disabled ? openPanel : undefined}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            openPanel();
          }
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <span
          className={
            value
              ? "date-picker__value"
              : "date-picker__value date-picker__value--placeholder"
          }
        >
          {value ? formatDisplay(value) : placeholder}
        </span>
        {value && !disabled ? (
          <Button
            variant="plain"
            type="button"
            className="date-picker__clear"
            onClick={clearValue}
            aria-label="Clear date"
            tabIndex={-1}
          >
            <Icon name="bx-x" />
          </Button>
        ) : (
          <Icon name="bx-calendar" className="date-picker__icon" aria-hidden />
        )}
      </div>

      {isOpen && (
        <div
          ref={panelRef}
          className={panelClasses}
          role="dialog"
          aria-label="Date picker"
        >
          {/* Header — prev/label/next; label click drills into year/month selection */}
          <div className="date-picker-panel__header">
            <Button
              variant="plain"
              type="button"
              onClick={prevNav}
              aria-label="Previous"
            >
              <Icon name="bx-chevron-left" />
            </Button>
            <Button
              variant="plain"
              type="button"
              className="date-picker-panel__month-label"
              onClick={handleHeaderClick}
              title={viewMode === "year" ? "Back to day" : "Select year"}
            >
              {headerLabel()}
              <i
                className={`bx bx-chevron-${viewMode === "day" ? "down" : "up"}`}
              />
            </Button>
            <Button
              variant="plain"
              type="button"
              onClick={nextNav}
              aria-label="Next"
            >
              <Icon name="bx-chevron-right" />
            </Button>
          </div>

          {/* Day view */}
          {viewMode === "day" && (
            <>
              <div className="date-picker-panel__weekdays">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="date-picker-panel__grid">
                {grid.map((date, i) => (
                  <Button
                    variant="plain"
                    key={i}
                    type="button"
                    className={cellClass(date)}
                    disabled={isDateDisabled(date)}
                    onClick={() => selectDate(date)}
                    aria-label={date.toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                    aria-pressed={value === toYMD(date)}
                  >
                    {date.getDate()}
                  </Button>
                ))}
              </div>
            </>
          )}

          {/* Month view */}
          {viewMode === "month" && (
            <div className="date-picker-panel__sub-grid">
              {MONTH_SHORT.map((label, i) => {
                const isCurrent =
                  i === todayDate.getMonth() &&
                  viewYear === todayDate.getFullYear();
                const isSelected =
                  parsed &&
                  i === parsed.getMonth() &&
                  viewYear === parsed.getFullYear();
                return (
                  <Button
                    variant="plain"
                    key={i}
                    type="button"
                    className={[
                      "date-picker-sub-cell",
                      isCurrent ? "is-current" : "",
                      isSelected ? "is-selected" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => selectMonth(i)}
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
          )}

          {/* Year view */}
          {viewMode === "year" && (
            <div className="date-picker-panel__sub-grid">
              {Array.from({ length: 12 }, (_, i) => yearRangeStart + i).map(
                (year) => {
                  const isCurrent = year === todayDate.getFullYear();
                  const isSelected = parsed && year === parsed.getFullYear();
                  return (
                    <Button
                      variant="plain"
                      key={year}
                      type="button"
                      className={[
                        "date-picker-sub-cell",
                        isCurrent ? "is-current" : "",
                        isSelected ? "is-selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => selectYear(year)}
                    >
                      {year}
                    </Button>
                  );
                }
              )}
            </div>
          )}

          <div className="date-picker-panel__footer">
            <Button
              variant="plain"
              type="button"
              className="date-picker-panel__today"
              onClick={goToToday}
            >
              Today
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

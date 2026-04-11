"use client";
import React, { useEffect, useState, useRef } from "react";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function buildGrid(year: number, month: number): Date[] {
  const start = new Date(year, month, 1).getDay();
  return Array.from({ length: 42 }, (_, i) => new Date(year, month, i - start + 1));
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
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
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
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [alignRight, setAlignRight] = useState(false);

  const parsed = value ? new Date(value + "T00:00:00") : null;
  const [viewYear, setViewYear] = useState(parsed?.getFullYear() ?? new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.getMonth() ?? new Date().getMonth());

  const openPanel = () => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    setOpenUp(
      position.startsWith("top") ||
      (!position.startsWith("top") && rect.bottom + PANEL_H > window.innerHeight)
    );
    setAlignRight(position.endsWith("Right"));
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
      if (!wrapperRef.current?.contains(target)) {
        setIsOpen(false);
      }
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
    if (!isDateDisabled(today)) {
      onChange(toYMD(today), name);
      setIsOpen(false);
    } else {
      setViewYear(today.getFullYear());
      setViewMonth(today.getMonth());
    }
  };

  const prevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewMonth((m) => {
      if (m === 0) { setViewYear((y) => y - 1); return 11; }
      return m - 1;
    });
  };

  const nextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewMonth((m) => {
      if (m === 11) { setViewYear((y) => y + 1); return 0; }
      return m + 1;
    });
  };

  const grid = buildGrid(viewYear, viewMonth);
  const todayYMD = toYMD(new Date());

  const cellClass = (date: Date): string => {
    const ymd = toYMD(date);
    const classes = ["date-picker-cell"];
    if (date.getMonth() !== viewMonth) classes.push("is-other-month");
    if (ymd === todayYMD) classes.push("is-today");
    if (value && ymd === value) classes.push("is-selected");
    return classes.join(" ");
  };

  const triggerClasses = [
    "form-input",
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
    <div ref={wrapperRef} className="date-picker" id={id} aria-required={required}>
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
        <span className={value ? "date-picker__value" : "date-picker__value date-picker__value--placeholder"}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        {value && !disabled ? (
          <button
            type="button"
            className="date-picker__clear"
            onClick={clearValue}
            aria-label="Clear date"
            tabIndex={-1}
          >
            <i className="bx bx-x" />
          </button>
        ) : (
          <i className="bx bx-calendar date-picker__icon" aria-hidden />
        )}
      </div>

      {isOpen && (
        <div
          ref={panelRef}
          className={panelClasses}
          role="dialog"
          aria-label="Date picker"
        >
          <div className="date-picker-panel__header">
            <button type="button" onClick={prevMonth} aria-label="Previous month">
              <i className="bx bx-chevron-left" />
            </button>
            <span className="date-picker-panel__month-label">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button type="button" onClick={nextMonth} aria-label="Next month">
              <i className="bx bx-chevron-right" />
            </button>
          </div>

          <div className="date-picker-panel__weekdays">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="date-picker-panel__grid">
            {grid.map((date, i) => (
              <button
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
              </button>
            ))}
          </div>

          <div className="date-picker-panel__footer">
            <button
              type="button"
              className="date-picker-panel__today"
              onClick={goToToday}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

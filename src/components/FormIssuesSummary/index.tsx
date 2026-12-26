"use client";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import React, { useEffect, useState, useRef } from "react";

export interface FormIssue {
  /** Tab or section to open, or null when the field isn't in a reachable section */
  sectionId: string | null;
  label: string;
  message: string;
}

interface FormIssuesSummaryProps {
  /** Problems to list; the popover stays hidden while this is empty */
  issues: FormIssue[];
  onGoToSection?: (sectionId: string) => void;
  /** What submitting does, e.g. "create this lease" or "save your changes" */
  action?: string;
  /** The submit button — the popover is anchored above it */
  children?: React.ReactNode;
  /** Render the list in place instead of as a popover (for tight spots like modals) */
  inline?: boolean;
  /** Let the wrapper stretch like the button it wraps (for `btn-grow` buttons) */
  grow?: boolean;
}

const IssueList = ({
  issues,
  onGoToSection,
}: Pick<FormIssuesSummaryProps, "issues" | "onGoToSection">) => (
  <ul className="form-issues__list">
    {issues.map((issue) => (
      <li key={`${issue.sectionId ?? ""}:${issue.label}`}>
        {issue.sectionId && onGoToSection ? (
          <Button
            variant="plain"
            type="button"
            className="form-issues__link"
            onClick={() => onGoToSection(issue.sectionId!)}
          >
            {issue.label}
          </Button>
        ) : (
          <span className="form-issues__label">{issue.label}</span>
        )}
        <span className="form-issues__message">{issue.message}</span>
      </li>
    ))}
  </ul>
);

/**
 * What's still blocking a disabled submit button. Callers decide when to pass issues
 * (e.g. only once every section looks filled in); pair with getFormIssues (@utils/formIssues).
 * As a popover it opens above the button, closes on click-away or Escape, and reopens
 * when the problems change.
 */
export const FormIssuesSummary: React.FC<FormIssuesSummaryProps> = ({
  issues,
  onGoToSection,
  action = "save",
  children,
  inline = false,
  grow = false,
}) => {
  const anchorRef = useRef<HTMLDivElement>(null);
  const issuesKey = issues
    .map((issue) => `${issue.sectionId}:${issue.message}`)
    .join("|");
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const isOpen = issues.length > 0 && dismissedKey !== issuesKey;

  useEffect(() => {
    if (inline || !isOpen) return;
    const dismiss = () => setDismissedKey(issuesKey);
    const onPointerDown = (event: MouseEvent) => {
      if (!anchorRef.current?.contains(event.target as Node)) dismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [inline, isOpen, issuesKey]);

  const title = `Still needed before you can ${action}`;

  if (inline) {
    if (issues.length === 0) return null;
    return (
      <div className="form-issues form-issues--inline" role="status">
        <strong className="form-issues__title">{title}</strong>
        <IssueList issues={issues} onGoToSection={onGoToSection} />
      </div>
    );
  }

  return (
    <div
      className={`form-issues-anchor${grow ? " form-issues-anchor--grow" : ""}`}
      ref={anchorRef}
    >
      {children}
      {isOpen && (
        <div
          className="form-issues form-issues--popover"
          role="dialog"
          aria-label={title}
        >
          <div className="form-issues__header">
            <Icon name="bx-info-circle" className="form-issues__icon" />
            <strong className="form-issues__title">{title}</strong>
            <Button
              variant="plain"
              type="button"
              className="form-issues__close"
              aria-label="Dismiss"
              onClick={() => setDismissedKey(issuesKey)}
            >
              <Icon name="bx-x" />
            </Button>
          </div>
          <IssueList issues={issues} onGoToSection={onGoToSection} />
        </div>
      )}
    </div>
  );
};

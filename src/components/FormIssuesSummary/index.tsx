"use client";
import React from "react";
import { Icon } from "@components/Icon";

export interface FormIssue {
  /** Tab or section to open, or null when the field isn't in a reachable section */
  sectionId: string | null;
  label: string;
  message: string;
}

interface FormIssuesSummaryProps {
  issues: FormIssue[];
  onGoToSection?: (sectionId: string) => void;
  /** What submitting does, e.g. "create this lease" or "save your changes" */
  action?: string;
}

/**
 * Shown next to a submit button that's disabled while the form is invalid: what's
 * still blocking it and where to fix it. Pair with getFormIssues (@utils/formIssues).
 */
export const FormIssuesSummary: React.FC<FormIssuesSummaryProps> = ({
  issues,
  onGoToSection,
  action = "save",
}) => {
  if (issues.length === 0) return null;

  return (
    <div className="form-issues-summary" role="status">
      <Icon name="bx-error-circle" className="form-issues-summary__icon" />
      <div className="form-issues-summary__body">
        <strong className="form-issues-summary__title">
          {issues.length === 1
            ? `1 item needs attention before you can ${action}`
            : `${issues.length} items need attention before you can ${action}`}
        </strong>
        <ul className="form-issues-summary__list">
          {issues.map((issue) => (
            <li key={`${issue.sectionId ?? ""}:${issue.label}`}>
              {issue.sectionId && onGoToSection ? (
                <button
                  type="button"
                  className="form-issues-summary__link"
                  onClick={() => onGoToSection(issue.sectionId!)}
                >
                  {issue.label}
                </button>
              ) : (
                <span className="form-issues-summary__label">
                  {issue.label}
                </span>
              )}{" "}
              — {issue.message}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

import type { FormIssue } from "@components/FormIssuesSummary";

export interface FormIssueSection {
  id: string;
  label: string;
  /** Field paths in this section; nested paths ("fees.rentAmount") match by prefix */
  fields: string[];
}

const belongsTo = (path: string, field: string) =>
  path === field ||
  path.startsWith(`${field}.`) ||
  field.startsWith(`${path}.`) ||
  path.split(".")[0] === field.split(".")[0];

/**
 * Groups a form's validation errors (the field → message object Mantine's `validate`
 * returns, e.g. from zod4Resolver) by section, keeping the first message per section
 * in section order. Errors outside every section are listed under `fallbackLabel`.
 */
export const getFormIssues = (
  errors: Record<string, unknown>,
  sections: FormIssueSection[],
  fallbackLabel = "Other details"
): FormIssue[] => {
  const entries = Object.entries(errors).filter(
    ([, message]) => typeof message === "string" && message
  ) as [string, string][];
  if (entries.length === 0) return [];

  const issues: FormIssue[] = [];
  const claimed = new Set<string>();

  for (const section of sections) {
    const match = entries.find(([path]) =>
      section.fields.some((field) => belongsTo(path, field))
    );
    if (match) {
      issues.push({
        sectionId: section.id,
        label: section.label,
        message: match[1],
      });
    }
    entries
      .filter(([path]) =>
        section.fields.some((field) => belongsTo(path, field))
      )
      .forEach(([path]) => claimed.add(path));
  }

  const unclaimed = entries.find(([path]) => !claimed.has(path));
  if (unclaimed) {
    issues.push({
      sectionId: null,
      label: fallbackLabel,
      message: unclaimed[1],
    });
  }
  return issues;
};

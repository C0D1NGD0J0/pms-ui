import { ImportableCsvField } from "@interfaces/csv.interface";

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[_\-#./]/g, " ")
    .replace(/\s+/g, " ");

/**
 * Pre-fill order for a single file header: exact preset match (platform-specific,
 * matched on the literal header text) → synonym/label/key fuzzy match → unmapped.
 * The result is always just a suggestion — the mapping step lets the user override it.
 */
export function matchHeaderToField(
  header: string,
  fields: ImportableCsvField[],
  presetMapping: Record<string, string> | null
): string {
  if (presetMapping?.[header]) {
    return presetMapping[header];
  }

  const normalizedHeader = normalize(header);
  if (!normalizedHeader) return "";

  for (const field of fields) {
    const candidates = [field.label, field.key, ...field.synonyms];
    if (
      candidates.some((candidate) => normalize(candidate) === normalizedHeader)
    ) {
      return field.key;
    }
  }

  return "";
}

export function buildInitialMapping(
  headers: string[],
  fields: ImportableCsvField[],
  presetMapping: Record<string, string> | null
): Record<string, string> {
  return headers.reduce<Record<string, string>>((mapping, header) => {
    mapping[header] = matchHeaderToField(header, fields, presetMapping);
    return mapping;
  }, {});
}

export function getUnmappedRequiredFields(
  fields: ImportableCsvField[],
  columnMapping: Record<string, string>
): ImportableCsvField[] {
  const mappedKeys = new Set(Object.values(columnMapping).filter(Boolean));
  return fields.filter((field) => field.required && !mappedKeys.has(field.key));
}

import { ImportableCsvField, CsvFileKind } from "@interfaces/csv.interface";

// camelCase is split first so "unitType" and "Unit Type" compare equal
const normalize = (value: string): string =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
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

// Headers that only show up in one kind of import file
const FILE_KIND_SIGNATURES: Record<CsvFileKind, string[]> = {
  properties: [
    "property name",
    "property type",
    "occupancy status",
    "occupancy",
    "max units",
    "max allowed units",
  ],
  units: ["unit number", "unit type", "floor", "unit status"],
  // Not "first name" / "last name": property and unit files carry contact columns too
  invitations: [
    "email",
    "invitee email",
    "role",
    "user role",
    "invite message",
    "employee info department",
    "vendor info company name",
    "tenant info employer company name",
  ],
};

const MIN_SIGNATURE_MATCHES = 2;

/**
 * The kind of file these headers look like when it isn't `expectedKind`, so the
 * mapping step can point the user at the right importer. Null when the file looks
 * like the expected kind, or like nothing in particular.
 */
export function detectOtherFileKind(
  headers: string[],
  expectedKind: CsvFileKind
): CsvFileKind | null {
  const normalizedHeaders = new Set(headers.map(normalize));
  const signatureMatches = (kind: CsvFileKind) =>
    FILE_KIND_SIGNATURES[kind].filter((header) => normalizedHeaders.has(header))
      .length;

  const expectedMatches = signatureMatches(expectedKind);
  let bestKind: CsvFileKind | null = null;
  let bestMatches = Math.max(expectedMatches, MIN_SIGNATURE_MATCHES - 1);

  for (const kind of Object.keys(FILE_KIND_SIGNATURES) as CsvFileKind[]) {
    if (kind === expectedKind) continue;
    const matches = signatureMatches(kind);
    if (matches > bestMatches) {
      bestKind = kind;
      bestMatches = matches;
    }
  }

  return bestKind;
}

export function getUnmappedRequiredFields(
  fields: ImportableCsvField[],
  columnMapping: Record<string, string>
): ImportableCsvField[] {
  const mappedKeys = new Set(Object.values(columnMapping).filter(Boolean));
  return fields.filter((field) => field.required && !mappedKeys.has(field.key));
}

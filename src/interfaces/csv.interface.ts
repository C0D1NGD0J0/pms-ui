/** Outcome counts — carried by a job notification, or returned directly by a synchronous endpoint. */
export interface CsvResultCounts {
  totalRows?: number;
  validCount?: number;
  createdCount?: number;
  errorCount?: number;
  errors?: CsvRowError[];
  /** Property imports: what the new properties still need before they can be leased */
  leasingRequirements?: CsvLeasingRequirements;
}

export interface CsvLeasingRequirements {
  needsVerificationCount: number;
  needsAgreementCount: number;
}

/**
 * Validate/import endpoints either queue a background job and return its id, or run in the
 * request and return the finished counts (`totalRows` set, no `processId`).
 */
export interface CsvJobStartResult {
  success: boolean;
  data?: { processId?: string } & CsvResultCounts;
  message: string;
}

export interface CsvServiceMethods {
  validateCsv: (
    file: File,
    columnMapping?: Record<string, string>
  ) => Promise<CsvJobStartResult>;
  importCsv: (
    file: File,
    columnMapping?: Record<string, string>
  ) => Promise<CsvJobStartResult>;
}

export interface ImportableCsvField {
  key: string;
  label: string;
  group: string;
  required: boolean;
  synonyms: string[];
}

export interface CsvImportFieldsResponse {
  fields: ImportableCsvField[];
  presetMapping: Record<string, string> | null;
}

export interface CsvSourcePlatformOption {
  id: string;
  label: string;
  description?: string;
}

export interface CsvRowError {
  rowNumber: number;
  errors: Array<{ field: string; error: string }>;
}

export interface CsvJobOutcome {
  stage: "completed" | "failed";
  action: "validate" | "import";
}

export type CsvFileKind = "properties" | "units" | "invitations";

export interface CsvUploadConfig {
  /** What this importer expects — a file that looks like another kind gets a hint. */
  fileKind: CsvFileKind;
  title: string;
  description: string;
  templateUrl: string;
  templateName: string;
  serviceMethods: CsvServiceMethods;
  /** Fetches the field list + platform preset mapping for the mapping step. */
  getImportFields: (platform?: string) => Promise<CsvImportFieldsResponse>;
  /**
   * Defaults to a generic PM-platform list when omitted. With a single option
   * the platform step is skipped and that option is used directly.
   */
  sourcePlatforms?: CsvSourcePlatformOption[];
  /** Called once the background job finishes, e.g. to refresh a list. */
  onJobComplete?: (outcome: CsvJobOutcome) => void;
}

export interface CsvValidationResult {
  success: boolean;
  data?: {
    processId: string;
    jobId: string;
    validRecords: number;
    invalidRecords: number;
    validData?: any[];
  };
  message: string;
}

export interface CsvServiceMethods {
  validateCsv: (
    file: File,
    columnMapping?: Record<string, string>
  ) => Promise<CsvValidationResult>;
  importCsv: (
    file: File,
    columnMapping?: Record<string, string>
  ) => Promise<{ success: boolean; message: string }>;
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

export interface CsvUploadConfig {
  title: string;
  description: string;
  templateUrl: string;
  templateName: string;
  columns: Array<{
    name: string;
    description: string;
    required?: boolean;
  }>;
  serviceMethods: CsvServiceMethods;
  /**
   * Opts into the column-mapping wizard (source platform → mapping → results),
   * instead of the plain two-button upload flow. Off by default so existing
   * consumers (invitations) are unaffected.
   */
  enableColumnMapping?: boolean;
  /** Required when enableColumnMapping is true — fetches the field list + platform preset. */
  getImportFields?: (platform?: string) => Promise<CsvImportFieldsResponse>;
  /** Defaults to a generic PM-platform list when omitted. */
  sourcePlatforms?: CsvSourcePlatformOption[];
}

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

interface CsvUploadConfigBase {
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
  /** Defaults to a generic PM-platform list when omitted. */
  sourcePlatforms?: CsvSourcePlatformOption[];
}

/**
 * `enableColumnMapping: true` opts into the column-mapping wizard (source
 * platform → mapping → results) and then *requires* `getImportFields`, so a
 * misconfigured wizard is a compile error rather than a silently stuck step.
 * Off by default so existing consumers (invitations) keep the plain flow.
 */
export type CsvUploadConfig = CsvUploadConfigBase &
  (
    | { enableColumnMapping?: false; getImportFields?: undefined }
    | {
        enableColumnMapping: true;
        /** Fetches the field list + platform preset mapping. */
        getImportFields: (
          platform?: string
        ) => Promise<CsvImportFieldsResponse>;
      }
  );

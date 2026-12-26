import { propertyUnitService } from "@services/propertyUnit";
import { CsvUploadConfig, CsvJobOutcome } from "@interfaces/csv.interface";

/**
 * Unit CSV import for one property — same column-mapping wizard as the property import.
 * The template and the field list both come from the API, so neither can drift from what
 * the importer accepts. Units are imported in the request, so results show without a job.
 *
 * `t` is a translator scoped to `properties.units.csvUpload`.
 */
export function getUnitCsvUploadConfig(
  cuid: string,
  pid: string,
  t: (key: string) => string,
  onJobComplete?: (outcome: CsvJobOutcome) => void
): CsvUploadConfig {
  return {
    fileKind: "units",
    title: t("title"),
    description: t("description"),
    templateUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/properties/${cuid}/${pid}/units/csv/template`,
    templateName: t("templateName"),
    serviceMethods: {
      validateCsv: (file: File, columnMapping?: Record<string, string>) =>
        propertyUnitService.validateUnitsCsv(cuid, pid, file, columnMapping),
      importCsv: (file: File, columnMapping?: Record<string, string>) =>
        propertyUnitService.importUnitsCsv(cuid, pid, file, columnMapping),
    },
    getImportFields: () =>
      propertyUnitService.getUnitCsvImportFields(cuid, pid),
    // Units come from spreadsheets — a single source skips the platform step
    sourcePlatforms: [{ id: "other", label: t("sourceLabel") }],
    onJobComplete,
  };
}

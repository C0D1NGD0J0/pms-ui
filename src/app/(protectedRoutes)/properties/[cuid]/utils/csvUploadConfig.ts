import { propertyService } from "@services/index";
import { CsvJobOutcome } from "@interfaces/csv.interface";
import { CsvUploadConfig } from "@components/CsvUploadModal";

/**
 * templateUrl points at the backend's generated template (GET /:cuid/csv/template)
 * rather than a static file, so the template can't drift from what the importer
 * accepts — see propertyCsvProcessor.getTemplateHeaders().
 *
 * `t` is a translator scoped to `properties.csvUpload` (from the calling hook's
 * useTranslations) — passed in because this is a plain function, not a component.
 */
export function getPropertyCsvUploadConfig(
  cuid: string,
  t: (key: string) => string,
  onJobComplete?: (outcome: CsvJobOutcome) => void
): CsvUploadConfig {
  return {
    fileKind: "properties",
    onJobComplete,
    title: t("title"),
    description: t("description"),
    templateUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/properties/${cuid}/csv/template`,
    templateName: t("templateName"),
    serviceMethods: {
      validateCsv: (file: File, columnMapping?: Record<string, string>) =>
        propertyService.validatePropertiesCSV(cuid, file, columnMapping),
      importCsv: (file: File, columnMapping?: Record<string, string>) =>
        propertyService.addMultipleProperties(cuid, file, columnMapping),
    },
    getImportFields: (platform?: string) =>
      propertyService.getCsvImportFields(cuid, platform),
    sourcePlatforms: [
      { id: "appfolio", label: "AppFolio" },
      { id: "buildium", label: "Buildium" },
      { id: "yardi", label: "Yardi" },
      { id: "rentec", label: "Rentec Direct" },
      { id: "other", label: t("otherPlatform") },
    ],
  };
}

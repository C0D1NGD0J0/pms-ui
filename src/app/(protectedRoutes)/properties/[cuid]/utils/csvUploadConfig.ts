import { propertyService } from "@services/index";
import { CsvUploadConfig } from "@components/CsvUploadModal";

// CSV column keys are the literal spreadsheet headers the importer expects, so
// they stay untranslated — only their human descriptions are localised.
const PROPERTY_CSV_COLUMNS: { name: string; required: boolean }[] = [
  { name: "name", required: true },
  { name: "propertyType", required: true },
  { name: "fullAddress", required: false },
  { name: "address_street", required: false },
  { name: "address_city", required: false },
  { name: "address_state", required: false },
  { name: "address_postCode", required: false },
  { name: "address_country", required: false },
  { name: "address_unitNumber", required: false },
  { name: "status", required: false },
  { name: "occupancyStatus", required: false },
  { name: "maxAllowedUnits", required: false },
  { name: "yearBuilt", required: false },
  { name: "managedBy", required: false },
  { name: "specifications_totalArea", required: false },
  { name: "fees_rentalAmount", required: false },
  { name: "fees_managementFees", required: false },
  { name: "fees_securityDeposit", required: false },
  { name: "fees_currency", required: false },
];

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
  t: (key: string) => string
): CsvUploadConfig {
  return {
    title: t("title"),
    description: t("description"),
    templateUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/properties/${cuid}/csv/template`,
    templateName: t("templateName"),
    columns: PROPERTY_CSV_COLUMNS.map((column) => ({
      name: column.name,
      description: t(`columns.${column.name}`),
      required: column.required,
    })),
    serviceMethods: {
      validateCsv: (file: File, columnMapping?: Record<string, string>) =>
        propertyService.validatePropertiesCSV(cuid, file, columnMapping),
      importCsv: (file: File, columnMapping?: Record<string, string>) =>
        propertyService.addMultipleProperties(cuid, file, columnMapping),
    },
    enableColumnMapping: true,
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

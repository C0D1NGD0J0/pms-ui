import { propertyService } from "@services/index";
import { CsvUploadConfig } from "@components/CsvUploadModal";

/**
 * templateUrl points at the backend's generated template (GET /:cuid/csv/template)
 * rather than a static file, so the template can't drift from what the importer
 * accepts — see propertyCsvProcessor.getTemplateHeaders().
 */
export function getPropertyCsvUploadConfig(cuid: string): CsvUploadConfig {
  return {
    title: "Upload Properties via CSV",
    description:
      "Upload a CSV file containing property information. Use the template below to ensure your columns match — either fullAddress or address_street + address_city is required, along with name and propertyType.",
    templateUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/properties/${cuid}/csv/template`,
    templateName: "Download CSV Template",
    columns: [
      {
        name: "name",
        description: "Property name (3-100 characters)",
        required: true,
      },
      {
        name: "propertyType",
        description: "apartment, house, commercial, etc.",
        required: true,
      },
      {
        name: "fullAddress",
        description:
          "Full address as one string (or use the address_* columns below)",
        required: false,
      },
      {
        name: "address_street",
        description: "Street address",
        required: false,
      },
      { name: "address_city", description: "City", required: false },
      { name: "address_state", description: "State/Province", required: false },
      {
        name: "address_postCode",
        description: "Postal/ZIP code",
        required: false,
      },
      { name: "address_country", description: "Country", required: false },
      {
        name: "address_unitNumber",
        description: "Unit number, if applicable",
        required: false,
      },
      {
        name: "status",
        description: "available, occupied, etc.",
        required: false,
      },
      {
        name: "occupancyStatus",
        description: "vacant, occupied, partially_occupied",
        required: false,
      },
      {
        name: "maxAllowedUnits",
        description: "Number of units this property allows",
        required: false,
      },
      {
        name: "yearBuilt",
        description: "Year the property was built",
        required: false,
      },
      {
        name: "managedBy",
        description: "Manager's email address",
        required: false,
      },
      {
        name: "specifications_totalArea",
        description: "Total area (sq ft)",
        required: false,
      },
      {
        name: "fees_rentalAmount",
        description: "Monthly rent amount",
        required: false,
      },
      {
        name: "fees_managementFees",
        description: "Monthly management fee",
        required: false,
      },
      {
        name: "fees_securityDeposit",
        description: "Security deposit amount",
        required: false,
      },
      { name: "fees_currency", description: "USD, CAD, etc.", required: false },
    ],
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
      { id: "other", label: "Spreadsheet / Other" },
    ],
  };
}

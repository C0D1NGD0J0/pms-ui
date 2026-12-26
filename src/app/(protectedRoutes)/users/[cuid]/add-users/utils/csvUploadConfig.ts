import { invitationService } from "@services/invite";
import { CsvUploadConfig, CsvJobOutcome } from "@interfaces/csv.interface";

/**
 * Bulk-invite CSV import — same column-mapping wizard as the property import.
 * The template and the field list both come from the API, so neither can drift
 * from what the importer accepts.
 *
 * `t` is a translator scoped to `users.csvUpload`, passed in because this is a
 * plain function, not a component.
 */
export function getUserCsvUploadConfig(
  cuid: string,
  t: (key: string) => string,
  onJobComplete?: (outcome: CsvJobOutcome) => void
): CsvUploadConfig {
  return {
    fileKind: "invitations",
    title: t("title"),
    description: t("description"),
    templateUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/invites/${cuid}/csv/template`,
    templateName: t("templateName"),
    serviceMethods: {
      validateCsv: (file: File, columnMapping?: Record<string, string>) =>
        invitationService.validateInvitationCsv(cuid, file, columnMapping),
      importCsv: (file: File, columnMapping?: Record<string, string>) =>
        invitationService.importInvitationsFromCsv(cuid, file, columnMapping),
    },
    getImportFields: () => invitationService.getCsvImportFields(cuid),
    // People come from spreadsheets, not other PM platforms — a single source
    // skips the platform step.
    sourcePlatforms: [{ id: "other", label: t("sourceLabel") }],
    onJobComplete,
  };
}

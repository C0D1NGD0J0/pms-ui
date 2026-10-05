import { invitationService } from "@services/invite";
import { getUserCsvUploadConfig } from "@app/(protectedRoutes)/users/[cuid]/add-users/utils/csvUploadConfig";

jest.mock("@services/invite", () => ({
  invitationService: {
    validateInvitationCsv: jest.fn(),
    importInvitationsFromCsv: jest.fn(),
    getCsvImportFields: jest.fn(),
  },
}));

describe("getUserCsvUploadConfig", () => {
  const t = (key: string) => `t:${key}`;

  it("downloads the template from the API, not a static file", () => {
    const config = getUserCsvUploadConfig("client-1", t);

    expect(config.templateUrl).toMatch(
      /\/api\/v1\/invites\/client-1\/csv\/template$/
    );
  });

  it("uses a single source so the platform step is skipped", () => {
    expect(getUserCsvUploadConfig("client-1", t).sourcePlatforms).toHaveLength(
      1
    );
  });

  it("wires validate, import and field loading to the invitation service with the mapping", async () => {
    const config = getUserCsvUploadConfig("client-1", t);
    const file = new File([""], "users.csv");
    const mapping = { Email: "inviteeEmail" };

    await config.serviceMethods.validateCsv(file, mapping);
    await config.serviceMethods.importCsv(file, mapping);
    await config.getImportFields();

    expect(invitationService.validateInvitationCsv).toHaveBeenCalledWith(
      "client-1",
      file,
      mapping
    );
    expect(invitationService.importInvitationsFromCsv).toHaveBeenCalledWith(
      "client-1",
      file,
      mapping
    );
    expect(invitationService.getCsvImportFields).toHaveBeenCalledWith(
      "client-1"
    );
  });

  it("passes the completion callback through", () => {
    const onJobComplete = jest.fn();
    expect(
      getUserCsvUploadConfig("client-1", t, onJobComplete).onJobComplete
    ).toBe(onJobComplete);
  });
});

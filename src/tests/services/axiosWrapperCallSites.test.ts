import axiosService from "@configs/axios";
import { authService } from "@services/auth";
import { userService } from "@services/users";
import { reportService } from "@services/report";
import { vendorService } from "@services/vendors";
import { expenseService } from "@services/expense";
import { paymentService } from "@services/payment";
import { propertyService } from "@services/property";
import { inspectionService } from "@services/inspection";
import { propertyUnitService } from "@services/propertyUnit";

// The wrapper's get/delete signature is (url, params?, config?): the 2nd argument
// becomes URL query params. These tests run the real wrapper against a stubbed
// axios instance to make sure services never put body/config fields in the URL.

const CUID = "client-123";

type RequestConfig = {
  params?: Record<string, unknown>;
  data?: unknown;
  formId?: string;
  responseType?: string;
};

const getSpy = jest.spyOn(axiosService.axios, "get");
const deleteSpy = jest.spyOn(axiosService.axios, "delete");

const lastConfig = (spy: jest.SpyInstance): RequestConfig =>
  spy.mock.calls[spy.mock.calls.length - 1][1] as RequestConfig;

beforeEach(() => {
  jest.clearAllMocks();
  getSpy.mockResolvedValue({ data: { success: true, data: {} } });
  deleteSpy.mockResolvedValue({ data: { success: true, data: null } });
});

describe("DELETE call sites send config, not query params", () => {
  it("deletePasskey sends credentials in the request body, never in the URL", async () => {
    await authService.deletePasskey(CUID, {
      credentialId: "cred-1",
      password: "test-password-not-a-secret",
    });

    const config = lastConfig(deleteSpy);
    expect(JSON.stringify(config.params ?? {})).not.toContain(
      "test-password-not-a-secret"
    );
    expect(config.data).toEqual({
      credentialId: "cred-1",
      password: "test-password-not-a-secret",
    });
    expect(config.formId).toBe("passkey-delete");
  });

  it.each([
    ["logout", () => authService.logout(CUID), "logout"],
    [
      "removePaymentMethod",
      () => authService.removePaymentMethod(CUID),
      "remove-payment-method",
    ],
    [
      "deactivateTenant",
      () => userService.deactivateTenant(CUID, "u1"),
      "deactivate-tenant-u1",
    ],
    ["removeUser", () => userService.removeUser(CUID, "u1"), "remove-user-u1"],
    ["resetTours", () => userService.resetTours(CUID), "reset-tours"],
    [
      "deleteSchedule",
      () => reportService.deleteSchedule(CUID),
      "delete-report-schedule",
    ],
    [
      "deleteReport",
      () => reportService.deleteReport(CUID, "r1"),
      "delete-report",
    ],
    [
      "deleteInspection",
      () => inspectionService.deleteInspection(CUID, "i1"),
      "delete-inspection-i1",
    ],
    [
      "deleteUnit",
      () => propertyUnitService.deleteUnit(CUID, "p1", "unit1"),
      "delete-unit-unit1",
    ],
    [
      "deleteExpense",
      () => expenseService.deleteExpense(CUID, "e1"),
      "delete-expense-e1",
    ],
  ])("%s passes formId as request config", async (_name, call, formId) => {
    await call();

    const config = lastConfig(deleteSpy);
    expect(config.formId).toBe(formId);
    expect(config.params ?? {}).not.toHaveProperty("formId");
  });
});

describe("GET call sites send flat query params", () => {
  it.each([
    [
      "getOnboardingLink",
      () => paymentService.getOnboardingLink(CUID),
      ["returnUrl", "refreshUrl"],
    ],
    [
      "getAccountUpdateLink",
      () => paymentService.getAccountUpdateLink(CUID),
      ["returnUrl", "refreshUrl"],
    ],
    [
      "getPayoutHistory",
      () => paymentService.getPayoutHistory(CUID, { limit: 5, cursor: "c1" }),
      ["limit", "cursor"],
    ],
    [
      "getPaymentStats",
      () => paymentService.getPaymentStats(CUID, "t1"),
      ["tenantUid"],
    ],
    [
      "getVendorReviews",
      () => vendorService.getVendorReviews(CUID, "v1", { page: 2 }),
      ["page", "limit"],
    ],
    [
      "getPnLSummary",
      () => expenseService.getPnLSummary(CUID, "2026-01-01", "2026-01-31"),
      ["from", "to"],
    ],
    [
      "getPendingVerifications",
      () =>
        propertyService.getPendingVerifications(CUID, { page: 1, limit: 10 }),
      ["page", "limit"],
    ],
  ])(
    "%s does not nest params under ?params[...]",
    async (_name, call, keys) => {
      await call();

      const { params } = lastConfig(getSpy);
      expect(params).not.toHaveProperty("params");
      keys.forEach((key) => expect(params).toHaveProperty(key));
    }
  );

  it("getPaymentStats sends no query when tenantUid is omitted", async () => {
    await paymentService.getPaymentStats(CUID);
    expect(lastConfig(getSpy).params).toBeUndefined();
  });

  it("getCsvImportFields does not leak formId into the query string", async () => {
    await propertyService.getCsvImportFields(CUID, "appfolio");
    expect(lastConfig(getSpy).params ?? {}).not.toHaveProperty("formId");
  });

  it("dsarExport does not put responseType in the query and returns the export payload", async () => {
    const exportPayload = { userId: "u1", account: { email: "a@b.c" } };
    getSpy.mockResolvedValue({ data: exportPayload });

    const result = await userService.dsarExport(CUID, "u1");

    expect(lastConfig(getSpy).params ?? {}).not.toHaveProperty("responseType");
    expect(result).toEqual(exportPayload);
  });
});

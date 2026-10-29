import { getLeaseTabForPath } from "@validations/lease.validations";

describe("getLeaseTabForPath", () => {
  it.each([
    ["duration.endDate", "leaseTerms"],
    ["tenantInfo", "tenant"],
    ["tenantInfo.firstName", "tenant"],
    ["fees.lateFeeAmount", "financial"],
    ["renewalOptions.daysBeforeExpiryToAutoSendSignature", "renewalOptions"],
    ["coTenants.0.email", "cotenants"],
  ])("maps %s to the %s section", (path, tab) => {
    expect(getLeaseTabForPath(path)).toBe(tab);
  });
});

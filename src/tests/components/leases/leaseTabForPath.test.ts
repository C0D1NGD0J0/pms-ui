import { getLeaseTabForPath } from "@validations/lease.validations";

describe("getLeaseTabForPath", () => {
  it.each([
    ["tenantInfo.firstName", "tenant"],
    ["fees.lateFeeAmount", "financial"],
    ["coTenants.0.email", "cotenants"],
  ])("maps %s to the %s section", (path, tab) => {
    expect(getLeaseTabForPath(path)).toBe(tab);
  });
});

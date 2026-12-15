import { facilityWalletHref } from "@utils/helpers";

describe("facilityWalletHref", () => {
  it("opens a lease wallet on the lease's facility tab", () => {
    expect(
      facilityWalletHref("CUID1", "PID1", {
        accountType: "lease",
        luid: "LUID1",
        puid: null,
      })
    ).toBe("/leases/CUID1/LUID1?tab=facility");
  });

  it("opens an owner's wallet on the owned unit's page", () => {
    expect(
      facilityWalletHref("CUID1", "PID1", {
        accountType: "owner",
        luid: null,
        puid: "PUID5",
      })
    ).toBe("/properties/CUID1/PID1/units/PUID5?tab=facility");
  });

  it("returns no link when the row is missing its id", () => {
    expect(
      facilityWalletHref("CUID1", "PID1", {
        accountType: "owner",
        luid: null,
        puid: null,
      })
    ).toBeNull();
  });
});

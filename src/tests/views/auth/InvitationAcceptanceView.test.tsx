import { InvitationAcceptanceView } from "@app/(auth)/invite/[cuid]/view";

describe("InvitationAcceptanceView Component", () => {
  it("should be able to import the component", () => {
    expect(InvitationAcceptanceView).toBeDefined();
    expect(typeof InvitationAcceptanceView).toBe("function");
  });
});

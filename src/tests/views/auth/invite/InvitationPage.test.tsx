import InvitationPage from "@app/(auth)/invite/[cuid]/page";

describe("InvitationPage Component", () => {
  it("should be able to import the component", () => {
    expect(InvitationPage).toBeDefined();
    expect(typeof InvitationPage).toBe("function");
  });
});

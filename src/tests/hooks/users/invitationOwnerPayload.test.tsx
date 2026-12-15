import { ReactNode } from "react";
import { invitationService } from "@services/invite";
import { InvitationFormValues } from "@src/validations";
import { renderHook, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useInvitationForm } from "@app/(protectedRoutes)/users/[cuid]/add-users/hooks/invitationHooks";

jest.mock("@services/invite", () => ({
  invitationService: { sendInvite: jest.fn() },
}));
jest.mock("@src/store", () => ({
  useAuth: () => ({ client: { cuid: "client-1" } }),
}));
jest.mock("@src/hooks", () => ({
  useNotification: () => ({ message: { success: jest.fn() } }),
  useErrorHandler: () => ({ handleValidationError: jest.fn() }),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

const ownerInvite = {
  personalInfo: { firstName: "Ada", lastName: "Okafor", phoneNumber: "" },
  inviteeEmail: "ada@example.com",
  role: "owner",
  status: "pending",
  ownerInfo: {
    propertyId: "PROPERTY0001",
    unitId: "UNIT00000005",
    enableFacilityBilling: true,
  },
} as InvitationFormValues;

describe("useInvitationForm — owner invites", () => {
  beforeEach(() => {
    (invitationService.sendInvite as jest.Mock).mockResolvedValue({
      message: "sent",
    });
  });

  it("sends the unit the owner owns with the invite", async () => {
    const { result } = renderHook(() => useInvitationForm(), { wrapper });

    await act(() => result.current.handleSubmit(ownerInvite));

    expect(invitationService.sendInvite).toHaveBeenCalledWith(
      "client-1",
      expect.objectContaining({
        role: "owner",
        ownerInfo: {
          propertyId: "PROPERTY0001",
          unitId: "UNIT00000005",
          enableFacilityBilling: true,
        },
      })
    );
  });
});

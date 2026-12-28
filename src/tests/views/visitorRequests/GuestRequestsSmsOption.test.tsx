import React from "react";
import { useForm } from "@mantine/form";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaultGuestPassValues } from "@validations/guestPass.validations";
import { GuestRequestsView } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/guest-requests/view";

jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

const mockHasFeature = jest.fn();
jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: () => ({ hasFeature: mockHasFeature }),
}));

const stats = {
  active: 0,
  pending: 0,
  used: 0,
  expired: 0,
  revoked: 0,
  unacknowledged: 0,
  total: 0,
};

const Harness = () => {
  const form = useForm({ initialValues: defaultGuestPassValues });
  return (
    <GuestRequestsView
      {...({
        cuid: "C1",
        uid: "U1",
        stats,
        filteredPasses: [],
        isLoading: false,
        statusFilter: "",
        searchQuery: "",
        hasActiveFilters: false,
        statusOptions: [],
        isCreateModalOpen: true,
        isSuccessModalOpen: false,
        createdPass: null,
        isSubmitting: false,
        form,
        handleStatusFilter: jest.fn(),
        handleSearch: jest.fn(),
        handleClearFilters: jest.fn(),
        handleOpenCreateModal: jest.fn(),
        handleCloseCreateModal: jest.fn(),
        handleSubmitPass: jest.fn(),
        handleCloseSuccessModal: jest.fn(),
        handleRevoke: jest.fn(),
        revokeTarget: null,
        isRevoking: false,
        handleCloseRevoke: jest.fn(),
        handleConfirmRevoke: jest.fn(),
        isPendingDeactivation: false,
      } as unknown as React.ComponentProps<typeof GuestRequestsView>)}
    />
  );
};

const openDeliveryOptions = () =>
  fireEvent.click(document.getElementById("deliveryMethod")!);

describe("GuestRequestsView — SMS delivery option", () => {
  it("offers SMS when the plan includes it", () => {
    mockHasFeature.mockReturnValue(true);
    render(<Harness />);
    openDeliveryOptions();

    expect(
      screen.getByRole("option", { name: "Text message (SMS)" })
    ).toBeInTheDocument();
  });

  it("leaves SMS out for everyone when the plan lacks it", () => {
    mockHasFeature.mockImplementation((key: string) => key !== "smsService");
    render(<Harness />);
    openDeliveryOptions();

    expect(
      screen.queryByRole("option", { name: "Text message (SMS)" })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Email" })).toBeInTheDocument();
  });
});

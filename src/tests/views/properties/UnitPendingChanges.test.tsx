import React from "react";
import { render } from "@tests/utils/test-utils";
import userEvent from "@testing-library/user-event";
import { propertyUnitService } from "@services/propertyUnit";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { waitFor, screen, within, act } from "@testing-library/react";
import UnitDetailPage from "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/page";

// Plan includes every feature, so no tab is hidden here
jest.mock("@hooks/contexts/EntitlementsContext", () => ({
  useEntitlements: () => ({ hasFeature: () => true }),
}));
jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: React.ComponentType) => Component,
}));

jest.mock("@hooks/useUnifiedPermissions");

jest.mock("@services/propertyUnit", () => ({
  propertyUnitService: {
    approveUnitChanges: jest.fn(),
    rejectUnitChanges: jest.fn(),
  },
}));

let mockUnit: Record<string, unknown> | null = null;
jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/hooks/useGetUnit",
  () => ({ useGetUnit: () => ({ unit: mockUnit, isLoading: false }) })
);

// Tab content fetches its own data; only the pending-changes wiring is under test
jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/[pid]/units/[puid]/components",
  () => ({
    UnitInspectionsTab: () => null,
    UnitOverviewTab: () => null,
    UnitPaymentsTab: () => null,
    UnitDetailsTab: () => null,
    UnitLeaseTab: () => null,
  })
);

const mockPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;
const mockApprove = propertyUnitService.approveUnitChanges as jest.Mock;
const mockReject = propertyUnitService.rejectUnitChanges as jest.Mock;

const TEN_MINUTES_AGO = new Date(Date.now() - 10 * 60 * 1000).toISOString();

const unitWithPendingChanges = {
  puid: "PUID-1",
  unitNumber: "204",
  unitType: "residential",
  status: "available",
  floor: 2,
  isActive: true,
  updatedAt: TEN_MINUTES_AGO,
  specifications: { totalArea: 700, bedrooms: 2, bathrooms: 1 },
  fees: { rentAmount: 1500, currency: "USD" },
  approvalStatus: "pending",
  pendingChanges: {
    unitType: "commercial",
    fees: { rentAmount: 1850 },
    updatedBy: "staff-1",
    updatedAt: TEN_MINUTES_AGO,
    displayName: "Sam Staff",
  },
  pendingChangesPreview: {
    changes: { unitType: "commercial", "fees.rentAmount": 1850 },
    updatedFields: ["unitType", "fees.rentAmount"],
    displayName: "Sam Staff",
    updatedAt: TEN_MINUTES_AGO,
    updatedBy: "staff-1",
    summary: "Modified Unit Type and Fees > Rent Amount",
  },
};

const setRole = (isManagerOrAbove: boolean) =>
  mockPermissions.mockReturnValue({
    isManagerOrAbove,
    isStaff: !isManagerOrAbove,
    inDepartment: () => true,
  } as unknown as ReturnType<typeof useUnifiedPermissions>);

const renderPage = async () => {
  const params = Promise.resolve({ cuid: "C1", pid: "P1", puid: "PUID-1" });
  await act(async () => {
    render(<UnitDetailPage params={params} />, {
      withAuth: false,
      withEvents: false,
      withSuspense: true,
    });
  });
};

const openReview = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    await screen.findByRole("button", { name: /view changes/i })
  );
  return screen
    .getByText("Unit Changes Review")
    .closest(".modal") as HTMLElement;
};

describe("Unit detail — pending changes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUnit = unitWithPendingChanges;
    setRole(true);
  });

  it("shows a pending-changes banner with the requester and field count", async () => {
    await renderPage();

    expect(
      await screen.findByText("This unit has pending changes awaiting approval")
    ).toBeInTheDocument();
    expect(screen.getByText("2 fields modified")).toBeInTheDocument();
    expect(screen.getByText("Sam Staff")).toBeInTheDocument();
  });

  it("shows no banner when the unit has no pending changes", async () => {
    mockUnit = {
      ...unitWithPendingChanges,
      approvalStatus: "approved",
      pendingChanges: null,
      pendingChangesPreview: undefined,
    };
    await renderPage();

    expect((await screen.findAllByText("Unit 204")).length).toBeGreaterThan(0);
    expect(
      screen.queryByText(/pending changes awaiting approval/i)
    ).not.toBeInTheDocument();
  });

  it("lets an approver compare and approve the changes", async () => {
    mockApprove.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    await renderPage();

    const modal = await openReview(user);
    // dot-notation preview keys resolve the unit's current values
    expect(within(modal).getByText("Monthly Rent")).toBeInTheDocument();
    expect(within(modal).getByText("1500")).toBeInTheDocument();
    expect(within(modal).getByText("1850")).toBeInTheDocument();

    await user.type(
      within(modal).getByPlaceholderText(/notes about this approval/i),
      "Matches new rates"
    );
    await user.click(
      within(modal).getByRole("button", { name: "Approve Changes" })
    );

    await waitFor(() =>
      expect(mockApprove).toHaveBeenCalledWith(
        "C1",
        "P1",
        "PUID-1",
        "Matches new rates"
      )
    );
  });

  it("lets an approver reject the changes with a reason", async () => {
    mockReject.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    await renderPage();

    const modal = await openReview(user);
    await user.click(
      within(modal).getByRole("button", { name: "Reject Changes" })
    );
    await user.type(
      within(modal).getByPlaceholderText(/reason for rejecting/i),
      "Rent is above market"
    );
    await user.click(
      within(modal).getByRole("button", { name: "Confirm Rejection" })
    );

    await waitFor(() =>
      expect(mockReject).toHaveBeenCalledWith(
        "C1",
        "P1",
        "PUID-1",
        "Rent is above market"
      )
    );
  });

  it("shows staff their pending changes without approve or reject actions", async () => {
    setRole(false);
    const user = userEvent.setup();
    await renderPage();

    const modal = await openReview(user);

    expect(within(modal).getByText("2 fields changed")).toBeInTheDocument();
    expect(
      within(modal).queryByRole("button", { name: "Approve Changes" })
    ).not.toBeInTheDocument();
    expect(
      within(modal).queryByRole("button", { name: "Reject Changes" })
    ).not.toBeInTheDocument();
  });
});

import React from "react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import "@testing-library/jest-dom";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";

// Mock React.use to synchronously resolve Promise params (Next.js 15 async params pattern)
jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return {
    ...actual,
    use: jest.fn((value: unknown) => {
      if (value && typeof (value as Promise<unknown>).then === "function") {
        return { cuid: "cuid-001", mruid: "MR-TEST001" };
      }
      return actual.use(value);
    }),
  };
});

jest.mock("@hooks/permissionHOCs", () => ({
  withClientAccess: (Component: React.ComponentType) => Component,
  withPermissionCheck: (Component: React.ComponentType) => Component,
}));

jest.mock("@app/(protectedRoutes)/service_requests/[cuid]/hooks", () => ({
  useMaintenanceRequest: jest.fn(),
}));

jest.mock("@hooks/useUnifiedPermissions");

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), back: jest.fn() })),
  useSearchParams: jest.fn(() => ({ get: jest.fn(() => null) })),
  usePathname: jest.fn(() => "/"),
  useParams: jest.fn(() => ({})),
}));

// Avoid rendering complex gallery / portal components
jest.mock("@components/ImageGallery", () => ({
  ImageGallery: () => <div data-testid="image-gallery" />,
}));
jest.mock("react-dom", () => ({
  ...jest.requireActual("react-dom"),
  createPortal: (node: React.ReactNode) => node,
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));

// Mock modals that require QueryClient / NotificationProvider context
jest.mock(
  "@app/(protectedRoutes)/service_requests/[cuid]/[mruid]/components/SubmitInvoiceModal",
  () => ({
    SubmitInvoiceModal: () => <div data-testid="submit-invoice-modal" />,
  })
);

// SRWorkOrderPanel uses useWorkOrderForm (React Query) — stub it in unit tests
jest.mock("@components/ServiceRequest/SRWorkOrderPanel", () => ({
  SRWorkOrderPanel: () => <div data-testid="sr-work-order-panel" />,
}));

jest.mock("@components/ServiceRequest/SRWorkOrderTable", () => ({
  SRWorkOrderTable: () => <div data-testid="sr-work-order-table" />,
}));

jest.mock("@components/ServiceRequest/SRWorkOrderReadOnly", () => ({
  SRWorkOrderReadOnly: () => <div data-testid="sr-work-order-readonly" />,
}));

import MRDetailPage from "@app/(protectedRoutes)/service_requests/[cuid]/[mruid]/page";
import { useMaintenanceRequest } from "@app/(protectedRoutes)/service_requests/[cuid]/hooks";

const mockUseMaintenanceRequest = useMaintenanceRequest as jest.MockedFunction<
  typeof useMaintenanceRequest
>;
const mockUseUnifiedPermissions = useUnifiedPermissions as jest.MockedFunction<
  typeof useUnifiedPermissions
>;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const noOpActions = {
  isLoading: false,
  isFetching: false,
  vendors: [],
  hasMoreVendors: false,
  isLoadingMoreVendors: false,
  fetchNextVendors: jest.fn(),
  assignVendor: jest.fn(),
  isAssigningVendor: false,
  acceptAssignment: jest.fn(),
  isAcceptingAssignment: false,
  declineAssignment: jest.fn(),
  isDecliningAssignment: false,
  submitWorkOrder: jest.fn(),
  isSubmittingWorkOrder: false,
  reviewWorkOrder: jest.fn(),
  isReviewingWorkOrder: false,
  markWorkDone: jest.fn(),
  isMarkingWorkDone: false,
  finalizeCompletion: jest.fn(),
  isFinalizingCompletion: false,
  submitInvoice: jest.fn(),
  isSubmittingInvoice: false,
  approveInvoice: jest.fn(),
  isApprovingInvoice: false,
  rejectInvoice: jest.fn(),
  isRejectingInvoice: false,
  cancelRequest: jest.fn(),
  isCancellingRequest: false,
  payVendor: jest.fn(),
  isPayingVendor: false,
  acceptAISuggestion: jest.fn(),
  dismissAISuggestion: jest.fn(),
  isAcceptingAI: false,
  isDismissingAI: false,
};

const pmPermissions = {
  isManagerOrAbove: true,
  isVendor: false,
  isTenant: false,
  isStaffOrAbove: true,
  isAdmin: false,
  isStaff: false,
  isManager: true,
} as ReturnType<typeof useUnifiedPermissions>;

const vendorPermissions = {
  ...pmPermissions,
  isManagerOrAbove: false,
  isVendor: true,
  isStaff: false,
  isManager: false,
  isStaffOrAbove: false,
} as ReturnType<typeof useUnifiedPermissions>;

const tenantPermissions = {
  ...pmPermissions,
  isManagerOrAbove: false,
  isTenant: true,
  isStaff: false,
  isManager: false,
  isStaffOrAbove: false,
} as ReturnType<typeof useUnifiedPermissions>;

const openRequest = {
  _id: "doc-1",
  id: "doc-1",
  mruid: "MR-TEST001",
  cuid: "cuid-001",
  title: "Leaking faucet",
  description: { text: "Water is leaking from the kitchen faucet." },
  category: "plumbing" as const,
  priority: "high" as const,
  status: "open" as const,
  permissionToEnter: true,
  hasPet: false,
  isBillable: true,
  propertyId: "prop-1",
  tenantName: "Marcus Webb",
  propertyAddress: "123 Main St",
  media: [],
  completionNotes: [],
  createdAt: "2026-03-20T09:00:00Z",
  updatedAt: "2026-03-20T09:00:00Z",
  availabilityInfo: {
    preferredDate: "2026-04-10",
    options: ["morning" as const],
  },
};

const assignedRequest = {
  ...openRequest,
  mruid: "MR-TEST002",
  status: "assigned" as const,
  vendorId: "ven-001",
  vendorName: "Joe's Plumbing",
  assignedAt: "2026-03-21T10:00:00Z",
};

const inProgressRequest = {
  ...assignedRequest,
  mruid: "MR-TEST003",
  status: "in_progress" as const,
};

const completedRequest = {
  ...inProgressRequest,
  mruid: "MR-TEST004",
  status: "completed" as const,
  completedAt: "2026-03-25T14:00:00Z",
};

const inProgressWithPendingWO = {
  ...inProgressRequest,
  mruid: "MR-TEST005",
  workOrder: {
    status: "pending_review" as const,
    submittedBy: "ven-001",
    submittedAt: "2026-03-22T10:00:00Z",
    scope: { text: "Replace valve", html: "<p>Replace valve</p>" },
    estimatedCostInCents: 15000,
  },
};

const inProgressWithRejectedWO = {
  ...inProgressRequest,
  mruid: "MR-TEST006",
  workOrder: {
    status: "rejected" as const,
    submittedBy: "ven-001",
    submittedAt: "2026-03-22T10:00:00Z",
    scope: { text: "Replace valve", html: "<p>Replace valve</p>" },
    estimatedCostInCents: 15000,
    rejectionReason: "Scope too vague",
  },
};

const resolvedParams = Promise.resolve({
  cuid: "cuid-001",
  mruid: "MR-TEST001",
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderPage() {
  return render(<MRDetailPage params={resolvedParams} />);
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("ServiceRequestDetail page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseUnifiedPermissions.mockReturnValue(pmPermissions);
  });

  describe("not found state", () => {
    it("shows 'Request not found' when hook returns null request", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: null,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Request not found")).toBeInTheDocument();
      });
    });

    it("shows a back button on the not-found screen", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: null,
      });
      renderPage();
      await waitFor(() => {
        expect(
          screen.getByText("Back to Service Requests")
        ).toBeInTheDocument();
      });
    });
  });

  describe("request rendering", () => {
    it("renders the request title in the page header", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getAllByText("Leaking faucet").length).toBeGreaterThan(0);
      });
    });

    it("renders the mruid reference chip", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getAllByText("MR-TEST001").length).toBeGreaterThan(0);
      });
    });

    it("renders the category label", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Plumbing")).toBeInTheDocument();
      });
    });

    it("renders tenant name in sidebar", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Marcus Webb")).toBeInTheDocument();
      });
    });

    it("renders property address in the page header meta", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText(/123 Main St/)).toBeInTheDocument();
      });
    });

    it("renders the request description in overview tab", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(
          screen.getByText("Water is leaking from the kitchen faucet.")
        ).toBeInTheDocument();
      });
    });

    it("shows assignment card when request has a vendor", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: assignedRequest,
      });
      renderPage();
      await waitFor(() => {
        // vendor name appears in sidebar AND in the closed modal's dropdown options
        expect(screen.getAllByText("Joe's Plumbing").length).toBeGreaterThan(0);
      });
    });

    it("never displays the vendor's internal id when the name is missing", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: {
          ...assignedRequest,
          vendorId: "665f1c2b9a1e4b0012345678",
          vendorName: null,
        },
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Reassign")).toBeInTheDocument();
      });
      expect(
        screen.queryByText("665f1c2b9a1e4b0012345678")
      ).not.toBeInTheDocument();
      expect(screen.getByText("Vendor")).toBeInTheDocument();
    });

    it("preselects the assigned vendor by vuid when reassigning", async () => {
      const assignVendor = jest.fn();
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        assignVendor,
        vendors: [{ value: "VUIDJOE00001", label: "Joe's Plumbing" }],
        request: {
          ...assignedRequest,
          vendorId: "665f1c2b9a1e4b0012345678",
          vendorVuid: "VUIDJOE00001",
        },
      });
      renderPage();

      fireEvent.click(await screen.findByText("Reassign"));
      fireEvent.click(screen.getByRole("button", { name: "Assign" }));

      expect(assignVendor).toHaveBeenCalledWith(
        expect.objectContaining({ vendorId: "VUIDJOE00001" })
      );
    });
  });

  describe("PM action buttons", () => {
    it("shows 'Assign Vendor' when PM views an open request", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      // "Assign Vendor" appears in both the header actions and the unassigned panel prompt
      await waitFor(() => {
        expect(screen.getAllByText("Assign Vendor").length).toBeGreaterThan(0);
      });
    });

    it("shows 'Reassign' when PM views an assigned request", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: assignedRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Reassign")).toBeInTheDocument();
      });
    });

    it("shows 'Cancel' for PM on active requests", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Cancel")).toBeInTheDocument();
      });
    });

    it("does not show action buttons for completed requests", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: completedRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.queryByText("Assign Vendor")).not.toBeInTheDocument();
        expect(screen.queryByText("Reassign")).not.toBeInTheDocument();
        expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
      });
    });
  });

  describe("vendor action buttons", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(vendorPermissions);
    });

    it("shows 'Accept' and 'Decline' when vendor views assigned request", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: assignedRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Accept")).toBeInTheDocument();
        expect(screen.getByText("Decline")).toBeInTheDocument();
      });
    });

    it("shows 'Mark Work Done' and 'Submit Invoice' when vendor views in_progress request", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: inProgressRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Mark Work Done")).toBeInTheDocument();
        expect(screen.getByText("Submit Invoice")).toBeInTheDocument();
      });
    });

    it("does not show vendor buttons on open request (not yet assigned to them)", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.queryByText("Accept")).not.toBeInTheDocument();
      });
    });
  });

  describe("tenant action buttons", () => {
    beforeEach(() => {
      mockUseUnifiedPermissions.mockReturnValue(tenantPermissions);
    });

    it("shows 'Cancel' when tenant views an open request", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Cancel")).toBeInTheDocument();
      });
    });

    it("does not show cancel for tenant when request is assigned (past open/pending)", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: assignedRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
      });
    });
  });

  describe("Work Order tab", () => {
    it("Work Order tab is visible for PM role", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(
          screen.getByRole("tab", { name: /Work Order & Invoice/ })
        ).toBeInTheDocument();
      });
    });

    it("Work Order tab is NOT visible for tenant role", async () => {
      mockUseUnifiedPermissions.mockReturnValue(tenantPermissions);
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: openRequest,
      });
      renderPage();
      await waitFor(() => {
        expect(screen.getByText("Leaking faucet")).toBeInTheDocument();
      });
      expect(
        screen.queryByRole("tab", { name: /Work Order & Invoice/ })
      ).not.toBeInTheDocument();
    });

    it("Work Order tab label shows count when a WO exists", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: inProgressWithPendingWO,
      });
      renderPage();
      await waitFor(() => {
        expect(
          screen.getByRole("tab", { name: /Work Order & Invoice \(1\)/ })
        ).toBeInTheDocument();
      });
    });

    it("clicking Work Order tab shows empty state when no WO exists (PM view)", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: inProgressRequest,
      });
      renderPage();
      await waitFor(() =>
        screen.getByRole("tab", { name: /Work Order & Invoice/ })
      );
      fireEvent.click(
        screen.getByRole("tab", { name: /Work Order & Invoice/ })
      );
      await waitFor(() => {
        expect(screen.getByText("No work order yet")).toBeInTheDocument();
      });
    });

    it("shows SRWorkOrderTable when WO exists and PM clicks Work Order tab", async () => {
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: inProgressWithPendingWO,
      });
      renderPage();
      await waitFor(() =>
        screen.getByRole("tab", { name: /Work Order & Invoice \(1\)/ })
      );
      fireEvent.click(
        screen.getByRole("tab", { name: /Work Order & Invoice \(1\)/ })
      );
      await waitFor(() => {
        expect(screen.getByTestId("sr-work-order-table")).toBeInTheDocument();
      });
    });

    it("shows SRWorkOrderPanel for vendor in_progress with no WO", async () => {
      mockUseUnifiedPermissions.mockReturnValue(vendorPermissions);
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: inProgressRequest,
      });
      renderPage();
      await waitFor(() =>
        screen.getByRole("tab", { name: /Work Order & Invoice/ })
      );
      fireEvent.click(
        screen.getByRole("tab", { name: /Work Order & Invoice/ })
      );
      await waitFor(() => {
        expect(screen.getByTestId("sr-work-order-panel")).toBeInTheDocument();
      });
    });

    it("shows SRWorkOrderPanel for vendor in_progress with rejected WO", async () => {
      mockUseUnifiedPermissions.mockReturnValue(vendorPermissions);
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: inProgressWithRejectedWO,
      });
      renderPage();
      await waitFor(() =>
        screen.getByRole("tab", { name: /Work Order & Invoice \(1\)/ })
      );
      fireEvent.click(
        screen.getByRole("tab", { name: /Work Order & Invoice \(1\)/ })
      );
      await waitFor(() => {
        expect(screen.getByTestId("sr-work-order-panel")).toBeInTheDocument();
      });
    });

    it("shows SRWorkOrderTable (not panel) when WO is pending_review for vendor", async () => {
      mockUseUnifiedPermissions.mockReturnValue(vendorPermissions);
      mockUseMaintenanceRequest.mockReturnValue({
        ...noOpActions,
        request: inProgressWithPendingWO,
      });
      renderPage();
      await waitFor(() =>
        screen.getByRole("tab", { name: /Work Order & Invoice \(1\)/ })
      );
      fireEvent.click(
        screen.getByRole("tab", { name: /Work Order & Invoice \(1\)/ })
      );
      await waitFor(() => {
        expect(screen.getByTestId("sr-work-order-table")).toBeInTheDocument();
        expect(
          screen.queryByTestId("sr-work-order-panel")
        ).not.toBeInTheDocument();
      });
    });
  });
});

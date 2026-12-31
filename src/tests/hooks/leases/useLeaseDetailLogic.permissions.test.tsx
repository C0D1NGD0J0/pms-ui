import React from "react";
import { leaseService } from "@services/lease";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useLeaseDetailLogic } from "@app/(protectedRoutes)/leases/[cuid]/[luid]/hook/useLeaseDetailLogic";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

const mockOpenNotification = jest.fn();
const mockConfirm = jest.fn();
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({
    openNotification: mockOpenNotification,
    confirm: mockConfirm,
  }),
}));

const mockHandleMutationError = jest.fn();
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: mockHandleMutationError }),
}));

let mockPermissions: Record<string, unknown> = {};
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockPermissions,
}));

let mockLeaseResponse: Record<string, unknown> | undefined;
jest.mock("@leases/hooks/index", () => ({
  useGetLeaseByLuid: () => ({
    data: mockLeaseResponse,
    isLoading: false,
    error: null,
  }),
  useLeaseDocumentRows: () => [],
}));

jest.mock("@leases/hooks/useLeasePreview", () => ({
  useGetLeasePreview: () => ({
    previewHtml: "",
    isLoadingPreview: false,
    fetchPreview: jest.fn(),
  }),
}));

jest.mock(
  "@app/(protectedRoutes)/leases/[cuid]/[luid]/hook/useLeaseRequestMutations",
  () => ({
    useManualActivationMutation: () => ({ mutateAsync: jest.fn() }),
    useRenewalDecisionMutation: () => ({ mutate: jest.fn() }),
  })
);

jest.mock("@hooks/useCurrentUser", () => ({ useCurrentUser: jest.fn() }));
jest.mock("@hooks/useTour", () => ({ useTour: jest.fn() }));
jest.mock("@hooks/event/useEvent", () => ({ useEvent: jest.fn() }));
jest.mock("@hooks/useFacilityAccess", () => ({
  useFacilityAccess: () => ({ walletOn: false, canCharge: false }),
}));

jest.mock("@services/payment", () => ({
  paymentService: {
    listPayments: jest.fn().mockResolvedValue({ items: [] }),
  },
}));
jest.mock("@services/lease", () => ({
  leaseService: { deleteLease: jest.fn() },
}));

// A resolved thenable so React.use() reads it without suspending
const resolvedParams = () => {
  const params = Promise.resolve({ cuid: "c1", luid: "l1" }) as Promise<{
    cuid: string;
    luid: string;
  }> & { status?: string; value?: unknown };
  params.status = "fulfilled";
  params.value = { cuid: "c1", luid: "l1" };
  return params;
};

const renderLogic = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return renderHook(() => useLeaseDetailLogic({ params: resolvedParams() }), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
};

const leaseResponse = (permissions: Record<string, boolean>) => ({
  lease: { luid: "l1", status: "draft", fees: {}, property: {} },
  property: {},
  unit: {},
  activity: [],
  documents: [],
  financialSummary: {},
  permissions,
});

const managerPermissions = {
  isManagerOrAbove: true,
  isStaff: false,
  isAdmin: false,
  isSuperAdmin: false,
  inDepartment: () => true,
};

describe("useLeaseDetailLogic — lease permissions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPermissions = managerPermissions;
  });

  it("shows edit and delete only when the API allows them for this lease", () => {
    mockLeaseResponse = leaseResponse({ canEdit: true, canDelete: true });
    expect(renderLogic().result.current).toMatchObject({
      canEditLease: true,
      canDeleteLease: true,
    });

    mockLeaseResponse = leaseResponse({ canEdit: false, canDelete: false });
    expect(renderLogic().result.current).toMatchObject({
      canEditLease: false,
      canDeleteLease: false,
    });
  });

  it("hides the Financial and Payments tabs from staff outside lease finance departments", () => {
    mockLeaseResponse = leaseResponse({});
    mockPermissions = {
      ...managerPermissions,
      isManagerOrAbove: false,
      isStaff: true,
      inDepartment: (departments: string[]) => departments.includes("other"),
    };

    const tabIds = renderLogic().result.current.tabItems.map((tab) => tab.id);

    expect(tabIds).not.toContain("financial");
    expect(tabIds).not.toContain("payments");
    expect(tabIds).toContain("details");
  });

  it("asks for confirmation, deletes and returns to the lease list", async () => {
    mockLeaseResponse = leaseResponse({ canDelete: true });
    jest.mocked(leaseService.deleteLease).mockResolvedValue({} as never);
    const { result } = renderLogic();

    act(() => result.current.handleDeleteLease());
    expect(leaseService.deleteLease).not.toHaveBeenCalled();

    act(() => mockConfirm.mock.calls[0][0].onConfirm());

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/leases/c1"));
    expect(leaseService.deleteLease).toHaveBeenCalledWith("c1", "l1");
  });

  it("lists the open items when the API refuses the delete", async () => {
    mockLeaseResponse = leaseResponse({ canDelete: true });
    jest.mocked(leaseService.deleteLease).mockRejectedValue({
      response: {
        data: {
          errorInfo: { openCases: ["1 unsettled payment(s) or refund(s)"] },
        },
      },
    });
    const { result } = renderLogic();

    act(() => result.current.handleDeleteLease());
    act(() => mockConfirm.mock.calls[0][0].onConfirm());

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "error",
        "This lease can't be deleted yet",
        "Close these first: 1 unsettled payment(s) or refund(s)."
      )
    );
    expect(mockPush).not.toHaveBeenCalled();
  });
});

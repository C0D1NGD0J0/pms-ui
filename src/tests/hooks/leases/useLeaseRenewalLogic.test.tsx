import { useRouter } from "next/navigation";
import { UserRole } from "@utils/permissions";
import { leaseService } from "@services/lease";
import { useNotification } from "@hooks/useNotification";
import { renderHook, act } from "@testing-library/react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import {
  useGetRenewalFormData,
  useGetLeaseByLuid,
  useLeaseRenewal,
} from "@leases/hooks";
import { useLeaseRenewalLogic } from "@app/(protectedRoutes)/leases/[cuid]/[luid]/renew/hook/useLeaseRenewalLogic";

jest.mock("next/navigation");
jest.mock("@services/lease");
jest.mock("@hooks/useNotification");
jest.mock("@hooks/useUnifiedPermissions");
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("@leases/hooks", () => ({
  useGetRenewalFormData: jest.fn(),
  useGetLeaseByLuid: jest.fn(),
  useLeaseRenewal: jest.fn(),
}));

// GET /leases/:cuid/:luid/lease_renewal — the renewal form's initial values
const renewalFormData = {
  property: {
    pid: "PROPERTY0001",
    puid: "UNIT00000001",
    address: "1 Main St",
    managedBy: "MANAGER00001",
  },
  tenantInfo: { uid: "TENANT000001" },
  tenant: { fullname: "Ada Lovelace" },
  duration: {
    startDate: "2027-01-01",
    endDate: "2027-12-31",
    moveInDate: "2027-01-01",
  },
  fees: { rentAmount: 1600, currency: "USD", rentDueDay: 1 },
  type: "fixed_term",
  status: "draft_renewal",
  leaseNumber: "L-2026-001",
};

// GET /leases/:cuid/:luid — the current term and rent, shown beside the renewal
const currentLease = {
  luid: "LEASE0000001",
  duration: { startDate: "2026-01-01", endDate: "2026-12-31" },
  fees: { rentAmount: 1500, currency: "USD" },
};

// React's use() reads an already-settled thenable synchronously
const resolvedParams = (value: { cuid: string; luid: string }) =>
  Object.assign(Promise.resolve(value), { status: "fulfilled", value });

describe("useLeaseRenewalLogic", () => {
  const mutateAsync = jest.fn();
  const routerPush = jest.fn();
  const openNotification = jest.fn();
  let queryClient: QueryClient;

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const renderRenewalLogic = () =>
    renderHook(
      () =>
        useLeaseRenewalLogic({
          params: resolvedParams({
            cuid: "CLIENT000001",
            luid: "LEASE0000001",
          }),
        }),
      { wrapper }
    );

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    (useNotification as jest.Mock).mockReturnValue({ openNotification });
    mutateAsync.mockResolvedValue({ data: { luid: "RENEWAL00001" } });
    (useRouter as jest.Mock).mockReturnValue({ push: routerPush });
    (useUnifiedPermissions as jest.Mock).mockReturnValue({
      currentRole: UserRole.ADMIN,
    });
    (useGetRenewalFormData as jest.Mock).mockReturnValue({
      data: renewalFormData,
      isLoading: false,
      isError: false,
    });
    (useLeaseRenewal as jest.Mock).mockReturnValue({
      mutateAsync,
      isPending: false,
    });
    (useGetLeaseByLuid as jest.Mock).mockReturnValue({
      data: { lease: currentLease },
    });
  });

  it("passes the lease as it is now to the renewal summary", () => {
    const { result } = renderRenewalLogic();

    expect(useGetLeaseByLuid).toHaveBeenCalledWith(
      "CLIENT000001",
      "LEASE0000001",
      false
    );
    expect(result.current.currentLease).toEqual(currentLease);
  });

  it("submits the renewal with the lease's public ids from the prefilled form", async () => {
    const { result } = renderRenewalLogic();

    await act(async () => {
      await result.current.handleCreateRenewal(
        result.current.renewalInitialValues as any
      );
    });

    const [payload] = mutateAsync.mock.calls[0];
    expect(payload.property).toEqual({
      pid: "PROPERTY0001",
      puid: "UNIT00000001",
      managedBy: "MANAGER00001",
    });
    expect(payload.tenantInfo).toEqual({ uid: "TENANT000001" });
    expect(payload.property).not.toHaveProperty("id");
    expect(payload).not.toHaveProperty("tenant");
    expect(routerPush).toHaveBeenCalledWith(
      "/leases/CLIENT000001/RENEWAL00001"
    );
  });

  it("lets an active lease reached from 'Proceed to Renewal' create its renewal", () => {
    (useGetRenewalFormData as jest.Mock).mockReturnValue({
      data: { ...renewalFormData, status: "active" },
      isLoading: false,
      isError: false,
    });

    const { result } = renderRenewalLogic();

    expect(result.current.validationResult.canProceed).toBe(true);
    expect(result.current.isDraftRenewal).toBe(false);
  });

  it("opens an existing draft renewal for review and approves it for signature", async () => {
    (leaseService.approveLease as jest.Mock).mockResolvedValue({
      success: true,
    });
    const { result } = renderRenewalLogic();

    expect(result.current.validationResult.canProceed).toBe(true);
    expect(result.current.isDraftRenewal).toBe(true);

    await act(async () => {
      await result.current.handleApproveRenewal();
    });

    expect(leaseService.approveLease).toHaveBeenCalledWith(
      "CLIENT000001",
      "LEASE0000001"
    );
    expect(mutateAsync).not.toHaveBeenCalled();
    expect(openNotification).toHaveBeenCalledWith(
      "success",
      expect.any(String),
      expect.any(String)
    );
    expect(routerPush).toHaveBeenCalledWith(
      "/leases/CLIENT000001/LEASE0000001"
    );
  });

  it.each([UserRole.SUPER_ADMIN, UserRole.MANAGER])(
    "lets role %s review and approve a draft renewal",
    (role) => {
      (useUnifiedPermissions as jest.Mock).mockReturnValue({
        currentRole: role,
      });
      const { result } = renderRenewalLogic();

      expect(result.current.validationResult.canProceed).toBe(true);
      expect(result.current.isDraftRenewal).toBe(true);
    }
  );

  it("blocks staff from approving a draft renewal", () => {
    (useUnifiedPermissions as jest.Mock).mockReturnValue({
      currentRole: UserRole.STAFF,
    });
    const { result } = renderRenewalLogic();

    expect(result.current.validationResult.canProceed).toBe(false);
  });

  it("stays on the review page when approval fails", async () => {
    (leaseService.approveLease as jest.Mock).mockRejectedValue(
      new Error("boom")
    );
    const { result } = renderRenewalLogic();

    await act(async () => {
      await result.current.handleApproveRenewal();
    });

    expect(routerPush).not.toHaveBeenCalled();
  });

  it("still blocks leases that can't be renewed", () => {
    (useGetRenewalFormData as jest.Mock).mockReturnValue({
      data: { ...renewalFormData, status: "terminated" },
      isLoading: false,
      isError: false,
    });

    const { result } = renderRenewalLogic();

    expect(result.current.validationResult.canProceed).toBe(false);
  });
});

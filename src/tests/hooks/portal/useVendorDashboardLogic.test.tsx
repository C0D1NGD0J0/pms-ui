import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useVendorDashboardLogic } from "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/dashboard/hooks/useVendorDashboardLogic";

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockUseAuth = jest.fn();
jest.mock("@store/auth.store", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseGetVendor = jest.fn();
jest.mock("@app/(protectedRoutes)/users/[cuid]/vendors/hooks", () => ({
  useGetVendor: (...args: unknown[]) => mockUseGetVendor(...args),
}));

const mockInitiateOnboarding = jest.fn();
jest.mock(
  "@app/(protectedRoutes)/(vendorPortal)/vendors/[cuid]/[uid]/dashboard/hooks/useVendorPayoutActions",
  () => ({
    useVendorPayoutActions: jest.fn(() => ({
      initiateOnboarding: mockInitiateOnboarding,
      isInitiating: false,
    })),
  })
);

const mockListRequests = jest.fn();
const mockGetStats = jest.fn();
jest.mock("@services/maintenance", () => ({
  maintenanceService: {
    listRequests: (...args: unknown[]) => mockListRequests(...args),
    getStats: (...args: unknown[]) => mockGetStats(...args),
  },
}));

// ── Fixtures ──────────────────────────────────────────────────────────────────

const CUID = "client-abc";
const UID = "user-xyz";
const VUID = "vendor-vvv";

const mockVendorInfo = {
  companyName: "Acme Plumbing",
  businessType: "LLC",
  yearsInBusiness: 5,
  registrationNumber: "REG-001",
  stats: {
    completedJobs: 42,
    activeJobs: 3,
    responseTime: "2h",
  },
};

const mockVendor = {
  profile: { fullName: "Bob Smith" },
  vendorInfo: mockVendorInfo,
};

// ── Wrapper ───────────────────────────────────────────────────────────────────

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("useVendorDashboardLogic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: {
        uid: UID,
        client: { cuid: CUID, vendorPayoutMode: "express" },
        vendorInfo: {
          vuid: VUID,
          isPrimaryVendor: true,
          payoutAccount: { isSetup: false },
        },
      },
    });
    mockUseGetVendor.mockReturnValue({ vendor: mockVendor, isLoading: false });
  });

  it("calls useGetVendor with cuid and resolved vuid", () => {
    renderHook(() => useVendorDashboardLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });
    expect(mockUseGetVendor).toHaveBeenCalledWith(CUID, VUID);
  });

  it("exposes isLoading from the underlying hook", () => {
    mockUseGetVendor.mockReturnValue({ vendor: null, isLoading: true });
    const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });
    expect(result.current.isLoading).toBe(true);
  });

  // ── showPayoutBanner ───────────────────────────────────────────────────────

  describe("showPayoutBanner", () => {
    it("is true when express mode, primary vendor, and payout not set up", () => {
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.showPayoutBanner).toBe(true);
    });

    it("is false when payoutAccount is already set up", () => {
      mockUseAuth.mockReturnValue({
        user: {
          uid: UID,
          client: { cuid: CUID, vendorPayoutMode: "express" },
          vendorInfo: {
            vuid: VUID,
            isPrimaryVendor: true,
            payoutAccount: { isSetup: true },
          },
        },
      });
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.showPayoutBanner).toBe(false);
    });

    it("is false when vendor is not primary", () => {
      mockUseAuth.mockReturnValue({
        user: {
          uid: UID,
          client: { cuid: CUID, vendorPayoutMode: "express" },
          vendorInfo: {
            vuid: VUID,
            isPrimaryVendor: false,
            payoutAccount: { isSetup: false },
          },
        },
      });
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.showPayoutBanner).toBe(false);
    });

    it("is false when vendorPayoutMode is not express", () => {
      mockUseAuth.mockReturnValue({
        user: {
          uid: UID,
          client: { cuid: CUID, vendorPayoutMode: "manual" },
          vendorInfo: {
            vuid: VUID,
            isPrimaryVendor: true,
            payoutAccount: { isSetup: false },
          },
        },
      });
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.showPayoutBanner).toBe(false);
    });
  });

  // ── companyName ────────────────────────────────────────────────────────────

  describe("companyName", () => {
    it("prefers companyName from vendorInfo", () => {
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.companyName).toBe("Acme Plumbing");
    });

    it("falls back to profile.fullName when companyName is absent", () => {
      mockUseGetVendor.mockReturnValue({
        vendor: {
          profile: { fullName: "Bob Smith" },
          vendorInfo: { ...mockVendorInfo, companyName: undefined },
        },
        isLoading: false,
      });
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.companyName).toBe("Bob Smith");
    });

    it("defaults to 'Vendor' when both are absent", () => {
      mockUseGetVendor.mockReturnValue({ vendor: null, isLoading: false });
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.companyName).toBe("Vendor");
    });
  });

  // ── businessInfoItems ──────────────────────────────────────────────────────

  describe("businessInfoItems", () => {
    it("builds items with correct labels when vendorInfo is present", () => {
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      const labels = result.current.businessInfoItems.map((i) => i.label);
      expect(labels).toEqual(
        expect.arrayContaining([
          "Business Type",
          "Years in Business",
          "Registration #",
          "Completed Jobs",
          "Active Jobs",
          "Response Time",
        ])
      );
    });

    it("returns empty array when vendorInfo is null", () => {
      mockUseGetVendor.mockReturnValue({
        vendor: { profile: {}, vendorInfo: null },
        isLoading: false,
      });
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      expect(result.current.businessInfoItems).toHaveLength(0);
    });

    it("shows N/A for missing stats fields", () => {
      mockUseGetVendor.mockReturnValue({
        vendor: {
          profile: {},
          vendorInfo: { ...mockVendorInfo, stats: undefined },
        },
        isLoading: false,
      });
      const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
        wrapper: makeWrapper(),
      });
      const responseItem = result.current.businessInfoItems.find(
        (i) => i.label === "Response Time"
      );
      expect(responseItem?.value).toBe("N/A");
    });
  });

  // ── modal state ────────────────────────────────────────────────────────────

  it("initialises showSetupModal as false", () => {
    const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });
    expect(result.current.showSetupModal).toBe(false);
  });

  it("exposes setShowSetupModal", () => {
    const { result } = renderHook(() => useVendorDashboardLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });
    expect(typeof result.current.setShowSetupModal).toBe("function");
  });

  // ── Team member scoping ────────────────────────────────────────────────────

  it("scopes a team member's recent jobs by their uid, never their _id", async () => {
    mockListRequests.mockResolvedValue({ success: true, data: { items: [] } });
    mockGetStats.mockResolvedValue({ success: true, data: {} });
    mockUseAuth.mockReturnValue({
      user: {
        uid: UID,
        sub: "507f1f77bcf86cd799439011",
        client: { cuid: CUID },
        vendorInfo: { vuid: VUID, isPrimaryVendor: false },
      },
    });

    renderHook(() => useVendorDashboardLogic(CUID, UID), {
      wrapper: makeWrapper(),
    });

    await waitFor(() =>
      expect(mockListRequests).toHaveBeenCalledWith(CUID, {
        assignedTechnicianUid: UID,
        limit: 5,
      })
    );
    expect(JSON.stringify(mockListRequests.mock.calls)).not.toContain(
      "507f1f77bcf86cd799439011"
    );
  });
});

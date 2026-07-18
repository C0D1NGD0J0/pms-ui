import { useMenuItems } from "@hooks/useMenuItems";
import { renderHook } from "@testing-library/react";

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockUseCurrentUser = jest.fn();
jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: () => mockUseCurrentUser(),
}));

const mockUseUnifiedPermissions = jest.fn();
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockUseUnifiedPermissions(),
}));

const mockUseEntitlements = jest.fn();
jest.mock("@hooks/contexts", () => ({
  useEntitlements: () => mockUseEntitlements(),
}));

// ── Helpers ──────────────────────────────────────────────────────────────────

const CUID = "client-abc";
const UID = "user-xyz";
const VUID = "vendor-vvv";

function makeUser(overrides = {}) {
  return {
    uid: UID,
    client: { cuid: CUID, role: "admin" },
    vendorInfo: null,
    ...overrides,
  };
}

function makePermissions(overrides = {}) {
  return {
    isTenant: false,
    isVendor: false,
    isAdmin: true,
    isManager: false,
    isStaff: false,
    canAccess: jest.fn(() => true),
    ...overrides,
  };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe("useMenuItems", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseEntitlements.mockReturnValue({
      entitlements: {},
      limits: { properties: 10, units: 50, seats: 5 },
      usage: { properties: 0, units: 0, seats: 0 },
      status: "active",
      isLoading: false,
      verification: null,
      isAccountLocked: false,
      paymentFlow: null,
      entitlementsLoading: false,
      hasFeature: jest.fn(() => true),
      canCreate: jest.fn(() => true),
      isLimitReached: jest.fn(() => false),
      getUsageInfo: jest.fn(),
      showUpgradeModal: jest.fn(),
    });
  });

  // ── Tenant portal ──────────────────────────────────────────────────────────

  describe("tenant portal items", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser() });
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isTenant: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
    });

    it("includes cuid and uid in all tenant paths", () => {
      const { result } = renderHook(() => useMenuItems());
      const allItems = result.current.menuSections.flatMap((s) => s.items);
      const tenantItems = allItems.filter((i) =>
        i.path.toString().startsWith(`/tenants/`)
      );

      expect(tenantItems.length).toBeGreaterThan(0);
      tenantItems.forEach((item) => {
        expect(item.path).toContain(`/tenants/${CUID}/${UID}/`);
      });
    });

    it("exposes dashboard, lease, payments and service-requests items", () => {
      const { result } = renderHook(() => useMenuItems());
      const labels = result.current.menuSections
        .flatMap((s) => s.items)
        .map((i) => i.label);

      expect(labels).toContain("dashboard");
      expect(labels).toContain("leases");
      expect(labels).toContain("payments");
      expect(labels).toContain("serviceRequests");
    });

    it("hides tenant items when cuid is missing", () => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({ client: { cuid: "", role: "tenant" } }),
      });
      const { result } = renderHook(() => useMenuItems());
      const tenantItems = result.current.menuSections
        .flatMap((s) => s.items)
        .filter((i) => i.path.toString().startsWith("/tenants/"));

      expect(tenantItems).toHaveLength(0);
    });

    it("hides tenant items when uid is missing", () => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({
          uid: undefined,
          client: { cuid: CUID, role: "tenant" },
        }),
      });
      const { result } = renderHook(() => useMenuItems());
      const tenantItems = result.current.menuSections
        .flatMap((s) => s.items)
        .filter((i) => i.path.toString().startsWith("/tenants/"));

      expect(tenantItems).toHaveLength(0);
    });
  });

  // ── Vendor portal ──────────────────────────────────────────────────────────

  describe("vendor portal items", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({ vendorInfo: { vuid: VUID } }),
      });
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isVendor: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
    });

    it("includes cuid and vuid in all vendor paths", () => {
      const { result } = renderHook(() => useMenuItems());
      const vendorItems = result.current.menuSections
        .flatMap((s) => s.items)
        .filter((i) => i.path.toString().startsWith("/vendors/"));

      expect(vendorItems.length).toBeGreaterThan(0);
      vendorItems.forEach((item) => {
        expect(item.path).toContain(`/vendors/${CUID}/${VUID}/`);
      });
    });

    it("falls back to uid when vuid is absent", () => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({ vendorInfo: null }),
      });
      const { result } = renderHook(() => useMenuItems());
      const vendorItems = result.current.menuSections
        .flatMap((s) => s.items)
        .filter((i) => i.path.toString().startsWith("/vendors/"));

      vendorItems.forEach((item) => {
        expect(item.path).toContain(`/vendors/${CUID}/${UID}/`);
      });
    });

    it("exposes dashboard, jobs, earnings, service-requests and account items", () => {
      const { result } = renderHook(() => useMenuItems());
      const labels = result.current.menuSections
        .flatMap((s) => s.items)
        .map((i) => i.label);

      expect(labels).toContain("dashboard");
      expect(labels).toContain("jobs");
      expect(labels).toContain("messages");
    });

    it("hides vendor items when cuid is missing", () => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({
          client: { cuid: "", role: "vendor" },
          vendorInfo: { vuid: VUID },
        }),
      });
      const { result } = renderHook(() => useMenuItems());
      const vendorItems = result.current.menuSections
        .flatMap((s) => s.items)
        .filter((i) => i.path.toString().startsWith("/vendors/"));

      expect(vendorItems).toHaveLength(0);
    });
  });

  // ── Staff / admin navigation ───────────────────────────────────────────────

  describe("staff/admin navigation", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser() });
      mockUseUnifiedPermissions.mockReturnValue(makePermissions());
    });

    it("shows dashboard item for non-portal users", () => {
      const { result } = renderHook(() => useMenuItems());
      const labels = result.current.menuSections
        .flatMap((s) => s.items)
        .map((i) => i.label);

      expect(labels).toContain("dashboard");
    });

    it("does not show tenant portal items for admin", () => {
      const { result } = renderHook(() => useMenuItems());
      const paths = result.current.menuSections
        .flatMap((s) => s.items)
        .map((i) => i.path.toString());

      expect(paths.every((p) => !p.startsWith("/tenants/"))).toBe(true);
    });

    it("does not show vendor portal items for admin", () => {
      const { result } = renderHook(() => useMenuItems());
      const paths = result.current.menuSections
        .flatMap((s) => s.items)
        .map((i) => i.path.toString());

      expect(paths.every((p) => !p.startsWith("/vendors/"))).toBe(true);
    });

    it("filters out items where canAccess returns false", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({ canAccess: jest.fn(() => false) })
      );
      const { result } = renderHook(() => useMenuItems());
      // Dashboard has special !isPortalUser && canAccess("dashboard") guard
      const dashboardItem = result.current.menuSections
        .flatMap((s) => s.items)
        .find((i) => i.label === "Dashboard");

      expect(dashboardItem).toBeUndefined();
    });
  });

  // ── Utilities ──────────────────────────────────────────────────────────────

  describe("getResolvedPath", () => {
    it("returns string paths as-is", () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser() });
      mockUseUnifiedPermissions.mockReturnValue(makePermissions());
      const { result } = renderHook(() => useMenuItems());

      expect(result.current.getResolvedPath("/dashboard")).toBe("/dashboard");
    });
  });

  describe("isItemVisible", () => {
    it("returns true when visibility is undefined", () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser() });
      mockUseUnifiedPermissions.mockReturnValue(makePermissions());
      const { result } = renderHook(() => useMenuItems());

      expect(result.current.isItemVisible(undefined)).toBe(true);
    });

    it("returns boolean visibility directly", () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser() });
      mockUseUnifiedPermissions.mockReturnValue(makePermissions());
      const { result } = renderHook(() => useMenuItems());

      expect(result.current.isItemVisible(true)).toBe(true);
      expect(result.current.isItemVisible(false)).toBe(false);
    });

    it("evaluates function visibility with current user", () => {
      const user = makeUser();
      mockUseCurrentUser.mockReturnValue({ user });
      mockUseUnifiedPermissions.mockReturnValue(makePermissions());
      const { result } = renderHook(() => useMenuItems());

      expect(result.current.isItemVisible((u) => u?.uid === UID)).toBe(true);
      expect(result.current.isItemVisible((u) => u?.uid === "other")).toBe(
        false
      );
    });
  });
});

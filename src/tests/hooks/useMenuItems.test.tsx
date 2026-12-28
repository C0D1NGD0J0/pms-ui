import { useMenuItems } from "@hooks/useMenuItems";
import { renderHook } from "@testing-library/react";

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockUseSSENotifications = jest.fn();
jest.mock("@store/sseNotification.store", () => ({
  useSSENotifications: () => mockUseSSENotifications(),
}));

const mockUseCurrentUser = jest.fn();
jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: () => mockUseCurrentUser(),
}));

const mockUseUnifiedPermissions = jest.fn();
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockUseUnifiedPermissions(),
}));

// The PM's facility switch lives on the current user's client
jest.mock("@hooks/useFacilityAccess", () => ({
  useFacilityAccess: () => {
    const isSwitchedOff =
      mockUseCurrentUser().user?.client?.facilityWalletEnabled === false;
    return { walletOn: !isSwitchedOff, isSwitchedOff };
  },
}));

jest.mock("@src/hooks/contexts", () => ({
  useEntitlements: jest.fn(() => ({
    hasFeature: jest.fn().mockReturnValue(true),
  })),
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
    mockUseSSENotifications.mockReturnValue({
      notifications: [],
      announcements: [],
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

  // ── Unit owners (tenant portal, no lease) ──────────────────────────────────

  describe("unit owner items", () => {
    const visibleLabels = () => {
      const { result } = renderHook(() => useMenuItems());
      return result.current.menuSections
        .flatMap((s) => s.items)
        .filter((i) => i.path.toString().startsWith("/tenants/"))
        .map((i) => i.label);
    };

    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({ client: { cuid: CUID, role: "owner" } }),
      });
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isUnitOwner: true,
          isTenantPortalUser: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
    });

    it("shows owners their unit, bills, service charge and requests", () => {
      expect(visibleLabels()).toEqual(
        expect.arrayContaining([
          "dashboard",
          "myUnit",
          "serviceRequests",
          "payments",
          "serviceCharge",
        ])
      );
    });

    it("hides the tenant-only pages from owners", () => {
      const labels = visibleLabels();
      expect(labels).not.toContain("leases");
      expect(labels).not.toContain("inspections");
      expect(labels).not.toContain("guestPasses");
    });

    it("hides the service charge when the PM switched the wallet off", () => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({
          client: { cuid: CUID, role: "owner", facilityWalletEnabled: false },
        }),
      });
      expect(visibleLabels()).not.toContain("serviceCharge");
    });

    const serviceRequestsItem = () => {
      const { result } = renderHook(() => useMenuItems());
      return result.current.menuSections
        .flatMap((s) => s.items)
        .find((i) => i.label === "serviceRequests");
    };

    it("keeps service requests under More so the service charge gets a tab", () => {
      expect(serviceRequestsItem()?.inMoreMenu).toBe(true);
    });

    it("keeps service requests as a tab while the wallet is switched off", () => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({
          client: { cuid: CUID, role: "owner", facilityWalletEnabled: false },
        }),
      });
      expect(serviceRequestsItem()?.inMoreMenu).toBe(false);
    });

    it("leaves tenants' service requests as a tab", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isTenant: true,
          isTenantPortalUser: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
      expect(serviceRequestsItem()?.inMoreMenu).toBeFalsy();
    });
  });

  // ── Vendor portal ──────────────────────────────────────────────────────────

  describe("vendor portal items", () => {
    beforeEach(() => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({ vendorInfo: { vuid: VUID, isPrimaryVendor: true } }),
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

    it("shows staff the facility link while the wallet is on", () => {
      const { result } = renderHook(() => useMenuItems());
      const labels = result.current.menuSections
        .flatMap((s) => s.items)
        .map((i) => i.label);

      expect(labels).toContain("facility");
    });

    it("hides the facility link when the PM switched the wallet off", () => {
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({
          client: { cuid: CUID, role: "admin", facilityWalletEnabled: false },
        }),
      });
      const { result } = renderHook(() => useMenuItems());
      const labels = result.current.menuSections
        .flatMap((s) => s.items)
        .map((i) => i.label);

      expect(labels).not.toContain("facility");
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
  });

  // ── Utilities ──────────────────────────────────────────────────────────────

  // ── Plan-gated items ───────────────────────────────────────────────────────

  describe("features missing from the plan", () => {
    const { useEntitlements } = jest.requireMock("@src/hooks/contexts");
    const labelsOf = (
      sections: { items: { label: string; locked?: boolean }[] }[]
    ) => sections.flatMap((s) => s.items);

    beforeEach(() => {
      useEntitlements.mockReturnValue({ hasFeature: () => false });
      mockUseCurrentUser.mockReturnValue({ user: makeUser() });
    });

    afterEach(() => {
      useEntitlements.mockReturnValue({ hasFeature: () => true });
    });

    it("shows admins the gated links locked, so they can upgrade", () => {
      mockUseUnifiedPermissions.mockReturnValue(makePermissions());
      const { result } = renderHook(() => useMenuItems());
      const items = labelsOf(result.current.menuSections);

      const inspections = items.find((i) => i.label === "inspections");
      expect(inspections?.locked).toBe(true);
      expect(items.find((i) => i.label === "facility")?.locked).toBe(true);
      expect(items.find((i) => i.label === "Vendors")?.locked).toBe(true);
    });

    it("hides the gated links from managers and staff", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({ isAdmin: false, isManager: true })
      );
      const { result } = renderHook(() => useMenuItems());
      const items = labelsOf(result.current.menuSections);

      expect(items.some((i) => i.locked)).toBe(false);
      expect(items.find((i) => i.label === "inspections")).toBeUndefined();
      expect(items.find((i) => i.label === "facility")).toBeUndefined();
      // Links that need no plan feature stay
      expect(items.find((i) => i.label === "properties")).toBeDefined();
    });

    it("never shows tenants a locked link", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isTenant: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
      const { result } = renderHook(() => useMenuItems());
      const items = labelsOf(result.current.menuSections);

      expect(items.some((i) => i.locked)).toBe(false);
      expect(items.find((i) => i.label === "guestPasses")).toBeUndefined();
      expect(items.find((i) => i.label === "serviceCharge")).toBeUndefined();
    });

    it("hides tenants' inspections and service requests when the plan lacks them", () => {
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isTenant: true,
          isTenantPortalUser: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
      const { result } = renderHook(() => useMenuItems());
      const labels = labelsOf(result.current.menuSections).map((i) => i.label);

      expect(labels).not.toContain("inspections");
      expect(labels).not.toContain("serviceRequests");
      expect(labels).toContain("payments");
    });

    it("hides owners' service requests when the plan lacks them", () => {
      useEntitlements.mockReturnValue({
        hasFeature: (key: string) => key !== "maintenanceRequestService",
      });
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({ client: { cuid: CUID, role: "owner" } }),
      });
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isUnitOwner: true,
          isTenantPortalUser: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
      const { result } = renderHook(() => useMenuItems());
      const labels = labelsOf(result.current.menuSections).map((i) => i.label);

      expect(labels).not.toContain("serviceRequests");
      expect(labels).toContain("myUnit");
    });

    it("still hides tenants' inspections the PM turned off when the plan has them", () => {
      useEntitlements.mockReturnValue({ hasFeature: () => true });
      mockUseCurrentUser.mockReturnValue({
        user: makeUser({
          client: {
            cuid: CUID,
            role: "tenant",
            tenantFeatures: { inspections: false },
          },
        }),
      });
      mockUseUnifiedPermissions.mockReturnValue(
        makePermissions({
          isTenant: true,
          isTenantPortalUser: true,
          isAdmin: false,
          canAccess: jest.fn(() => false),
        })
      );
      const { result } = renderHook(() => useMenuItems());
      const labels = labelsOf(result.current.menuSections).map((i) => i.label);

      expect(labels).not.toContain("inspections");
      expect(labels).toContain("serviceRequests");
    });
  });

  describe("isItemVisible", () => {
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

  // ── Unread dots ────────────────────────────────────────────────────────────

  describe("labelsWithUnread", () => {
    it("counts unread notifications per nav label and keeps the newest title", () => {
      mockUseCurrentUser.mockReturnValue({ user: makeUser() });
      mockUseUnifiedPermissions.mockReturnValue(makePermissions());
      mockUseSSENotifications.mockReturnValue({
        notifications: [
          {
            nuid: "n1",
            type: "payment",
            title: "Rent Payment Overdue",
            isRead: false,
          },
          {
            nuid: "n2",
            type: "payment",
            title: "Payment received",
            isRead: false,
          },
          { nuid: "n3", type: "payment", title: "Old one", isRead: true },
        ],
        announcements: [
          {
            nuid: "a1",
            type: "system",
            title: "Authorization Expired",
            isRead: false,
            metadata: { category: "property" },
          },
        ],
      });

      const { result } = renderHook(() => useMenuItems());

      expect(result.current.labelsWithUnread.get("payments")).toEqual({
        count: 2,
        latestTitle: "Rent Payment Overdue",
      });
      expect(result.current.labelsWithUnread.get("properties")).toEqual({
        count: 1,
        latestTitle: "Authorization Expired",
      });
      expect(result.current.labelsWithUnread.has("leases")).toBe(false);
    });
  });
});

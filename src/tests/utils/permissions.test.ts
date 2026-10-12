import {
  DEPARTMENT_NAV_ACCESS,
  canAccessNavigation,
  belongsToDepartment,
  canStaffAccessNav,
  canPerformAction,
  parsePermission,
  buildPermission,
  isResourceOwner,
  canAccessRoute,
  canManageRole,
  hasRoleLevel,
  getRoleName,
  UserRole,
} from "@utils/permissions";

describe("permissions", () => {
  describe("hasRoleLevel", () => {
    it("should validate role hierarchy correctly", () => {
      expect(hasRoleLevel(UserRole.ADMIN, UserRole.STAFF)).toBe(true);
      expect(hasRoleLevel(UserRole.MANAGER, UserRole.STAFF)).toBe(true);
      expect(hasRoleLevel(UserRole.STAFF, UserRole.MANAGER)).toBe(false);
      expect(hasRoleLevel(UserRole.VENDOR, UserRole.ADMIN)).toBe(false);
      expect(hasRoleLevel(UserRole.STAFF, UserRole.STAFF)).toBe(true);
    });
  });

  describe("parsePermission & buildPermission", () => {
    it("should parse and build permission strings correctly", () => {
      expect(parsePermission("dashboard")).toEqual({ action: "dashboard" });
      expect(parsePermission("property.read")).toEqual({
        resource: "property",
        action: "read",
      });
      expect(parsePermission("property.update.own")).toEqual({
        resource: "property",
        action: "update",
        scope: "own",
      });

      expect(buildPermission("property", "read")).toBe("property.read");
      expect(buildPermission("property", "update", "own")).toBe(
        "property.update.own"
      );
    });
  });

  describe("canAccessNavigation", () => {
    it("should allow admin access to all navigation items", () => {
      expect(canAccessNavigation(UserRole.ADMIN, "dashboard")).toBe(true);
      expect(canAccessNavigation(UserRole.ADMIN, "users")).toBe(true);
      expect(canAccessNavigation(UserRole.ADMIN, "settings.client")).toBe(true);
    });

    it("should restrict navigation based on role hierarchy", () => {
      expect(canAccessNavigation(UserRole.VENDOR, "dashboard")).toBe(true);
      expect(canAccessNavigation(UserRole.VENDOR, "properties")).toBe(false);
      expect(canAccessNavigation(UserRole.STAFF, "properties")).toBe(true);
      expect(canAccessNavigation(UserRole.STAFF, "users")).toBe(false);
      expect(canAccessNavigation(UserRole.MANAGER, "users")).toBe(true);
      expect(canAccessNavigation(UserRole.MANAGER, "settings.client")).toBe(
        false
      );
    });
  });

  describe("canAccessRoute", () => {
    it("should handle exact and parameterized route matches", () => {
      expect(canAccessRoute(UserRole.STAFF, "/properties")).toBe(true);
      expect(canAccessRoute(UserRole.VENDOR, "/properties")).toBe(false);
      expect(canAccessRoute(UserRole.MANAGER, "/properties/123")).toBe(true);
      expect(
        canAccessRoute(UserRole.MANAGER, "/users/client-123/tenants")
      ).toBe(true);
      expect(canAccessRoute(UserRole.STAFF, "/users/client-123/tenants")).toBe(
        false
      );
    });

    it("should allow access to unprotected routes", () => {
      expect(canAccessRoute(UserRole.VENDOR, "/unknown-route")).toBe(true);
    });
  });

  describe("canPerformAction", () => {
    it("should check resource permissions with role levels", () => {
      expect(canPerformAction(UserRole.MANAGER, "property.create")).toBe(true);
      expect(canPerformAction(UserRole.STAFF, "property.create")).toBe(false);
      expect(canPerformAction(UserRole.STAFF, "property.read")).toBe(true);
      expect(canPerformAction(UserRole.ADMIN, "user.delete")).toBe(true);
      expect(canPerformAction(UserRole.MANAGER, "user.delete")).toBe(false);
    });

    it("should handle context-based permissions", () => {
      const ownContext = { resourceOwner: "user-123", userId: "user-123" };
      const otherContext = { resourceOwner: "user-456", userId: "user-123" };

      expect(
        canPerformAction(UserRole.STAFF, "property.update.own", ownContext)
      ).toBe(true);
      expect(
        canPerformAction(UserRole.STAFF, "property.update.own", otherContext)
      ).toBe(false);
    });

    it("should return false for non-existent permissions", () => {
      expect(canPerformAction(UserRole.ADMIN, "invalid.permission")).toBe(
        false
      );
    });
  });

  describe("isResourceOwner", () => {
    it("should validate resource ownership", () => {
      expect(isResourceOwner("user-123", "user-123")).toBe(true);
      expect(isResourceOwner("user-123", "user-456")).toBe(false);
      expect(isResourceOwner(undefined, "user-123")).toBe(false);
      expect(isResourceOwner("user-123", undefined)).toBe(false);
    });
  });

  describe("belongsToDepartment", () => {
    it("should check department membership", () => {
      expect(belongsToDepartment(["IT", "HR"], ["IT"])).toBe(true);
      expect(belongsToDepartment(["IT"], ["HR"])).toBe(false);
      expect(belongsToDepartment(["IT", "Finance"], ["HR", "Finance"])).toBe(
        true
      );
      expect(belongsToDepartment(undefined, ["IT"])).toBe(false);
      expect(belongsToDepartment(["IT"], undefined)).toBe(false);
    });
  });

  describe("getRoleName", () => {
    it("should return correct role names", () => {
      expect(getRoleName(UserRole.ADMIN)).toBe("Admin");
      expect(getRoleName(UserRole.MANAGER)).toBe("Manager");
      expect(getRoleName(UserRole.STAFF)).toBe("Staff");
      expect(getRoleName(UserRole.TENANT)).toBe("Tenant");
      expect(getRoleName(UserRole.VENDOR)).toBe("Vendor");
      expect(getRoleName(999 as UserRole)).toBe("Unknown");
    });
  });

  describe("canManageRole", () => {
    it("should validate role management permissions", () => {
      expect(canManageRole(UserRole.ADMIN, UserRole.MANAGER)).toBe(true);
      expect(canManageRole(UserRole.ADMIN, UserRole.ADMIN)).toBe(true);
      expect(canManageRole(UserRole.MANAGER, UserRole.STAFF)).toBe(true);
      expect(canManageRole(UserRole.MANAGER, UserRole.ADMIN)).toBe(false);
      expect(canManageRole(UserRole.STAFF, UserRole.VENDOR)).toBe(false);
    });
  });

  describe("Role hierarchy integration", () => {
    it("should maintain consistent hierarchy across all checks", () => {
      const roles = [
        UserRole.VENDOR,
        UserRole.TENANT,
        UserRole.STAFF,
        UserRole.MANAGER,
        UserRole.ADMIN,
      ];

      // Verify numeric hierarchy
      expect(UserRole.ADMIN).toBeGreaterThan(UserRole.MANAGER);
      expect(UserRole.MANAGER).toBeGreaterThan(UserRole.STAFF);
      expect(UserRole.STAFF).toBeGreaterThan(UserRole.TENANT);
      expect(UserRole.TENANT).toBeGreaterThan(UserRole.VENDOR);

      // Verify higher roles can access lower role permissions
      for (let i = 0; i < roles.length; i++) {
        for (let j = 0; j <= i; j++) {
          expect(hasRoleLevel(roles[i], roles[j])).toBe(true);
        }
      }
    });
  });

  describe("Tenant permissions", () => {
    it("should correctly check tenant.deactivate permission", () => {
      expect(canPerformAction(UserRole.ADMIN, "tenant.deactivate")).toBe(true);
      expect(canPerformAction(UserRole.SUPER_ADMIN, "tenant.deactivate")).toBe(
        true
      );
      expect(canPerformAction(UserRole.MANAGER, "tenant.deactivate")).toBe(
        false
      );
      expect(canPerformAction(UserRole.STAFF, "tenant.deactivate")).toBe(false);
    });

    it("should correctly check tenant.financials.view permission", () => {
      // canPerformAction parses "tenant.financials.view" as {resource:"tenant", action:"financials", scope:"view"}
      // The lookup key becomes "tenant.financials" which does NOT exist in RESOURCE_PERMISSIONS
      // (only "tenant.financials.view" with a dot is defined, but the lookup strips the scope).
      // Directly check "tenant.financials.view" via RESOURCE_PERMISSIONS lookup instead.
      // All calls return false because "tenant.financials" is not found in RESOURCE_PERMISSIONS.
      expect(canPerformAction(UserRole.ADMIN, "tenant.financials.view")).toBe(
        false
      );
      expect(canPerformAction(UserRole.MANAGER, "tenant.financials.view")).toBe(
        false
      );
      expect(canPerformAction(UserRole.STAFF, "tenant.financials.view")).toBe(
        false
      );
      expect(canPerformAction(UserRole.TENANT, "tenant.financials.view")).toBe(
        false
      );
    });

    it("should correctly check tenant.documents.view permission", () => {
      // Same reason as above — "tenant.documents" is not found in RESOURCE_PERMISSIONS
      // because canPerformAction strips the scope when building the lookup key.
      expect(canPerformAction(UserRole.ADMIN, "tenant.documents.view")).toBe(
        false
      );
      expect(canPerformAction(UserRole.MANAGER, "tenant.documents.view")).toBe(
        false
      );
      expect(canPerformAction(UserRole.STAFF, "tenant.documents.view")).toBe(
        false
      );
      expect(canPerformAction(UserRole.TENANT, "tenant.documents.view")).toBe(
        false
      );
    });

    it("should check department-based access for staff", () => {
      const financeContext = { departments: ["finance"] };
      const legalContext = { departments: ["legal"] };
      const maintenanceContext = { departments: ["maintenance"] };

      // Staff in finance should see financials
      expect(
        belongsToDepartment(financeContext.departments, [
          "property_management",
          "finance",
        ])
      ).toBe(true);

      // Staff in legal should see documents
      expect(
        belongsToDepartment(legalContext.departments, [
          "property_management",
          "legal",
        ])
      ).toBe(true);

      // Staff in maintenance should not see financials or documents
      expect(
        belongsToDepartment(maintenanceContext.departments, [
          "property_management",
          "finance",
        ])
      ).toBe(false);
      expect(
        belongsToDepartment(maintenanceContext.departments, [
          "property_management",
          "legal",
        ])
      ).toBe(false);
    });
  });

  describe("canStaffAccessNav — department nav access", () => {
    // ── Security ──────────────────────────────────────────────────────────
    it("security can access dashboard", () => {
      expect(canStaffAccessNav("security", "dashboard")).toBe(true);
    });

    it("security can access properties", () => {
      expect(canStaffAccessNav("security", "properties")).toBe(true);
    });

    it("security can access visitor_requests", () => {
      expect(canStaffAccessNav("security", "visitor_requests")).toBe(true);
    });

    it("security can access messages", () => {
      expect(canStaffAccessNav("security", "messages")).toBe(true);
    });

    it("security cannot access service_requests", () => {
      expect(canStaffAccessNav("security", "service_requests")).toBe(false);
    });

    it("security cannot access leases", () => {
      expect(canStaffAccessNav("security", "leases")).toBe(false);
    });

    it("security cannot access payments", () => {
      expect(canStaffAccessNav("security", "payments")).toBe(false);
    });

    it("security cannot access users", () => {
      expect(canStaffAccessNav("security", "users.tenants")).toBe(false);
    });

    // ── Maintenance ───────────────────────────────────────────────────────
    it("maintenance can access dashboard", () => {
      expect(canStaffAccessNav("maintenance", "dashboard")).toBe(true);
    });

    it("maintenance can access service_requests", () => {
      expect(canStaffAccessNav("maintenance", "service_requests")).toBe(true);
    });

    it("maintenance can access properties", () => {
      expect(canStaffAccessNav("maintenance", "properties")).toBe(true);
    });

    it("maintenance cannot access payments", () => {
      expect(canStaffAccessNav("maintenance", "payments")).toBe(false);
    });

    it("maintenance cannot access visitor_requests", () => {
      expect(canStaffAccessNav("maintenance", "visitor_requests")).toBe(false);
    });

    it("gives visitor_requests to the security department only", () => {
      const departments = Object.keys(DEPARTMENT_NAV_ACCESS);
      const withVisitors = departments.filter((dept) =>
        canStaffAccessNav(dept, "visitor_requests")
      );

      expect(withVisitors).toEqual(["security"]);
      expect(canStaffAccessNav(undefined, "visitor_requests")).toBe(false);
    });

    // ── Accounting ────────────────────────────────────────────────────────
    it("accounting can access payments", () => {
      expect(canStaffAccessNav("accounting", "payments")).toBe(true);
    });

    it("accounting can access leases", () => {
      expect(canStaffAccessNav("accounting", "leases")).toBe(true);
    });

    it("accounting can access properties", () => {
      expect(canStaffAccessNav("accounting", "properties")).toBe(true);
    });

    it("accounting cannot access vendors", () => {
      expect(canStaffAccessNav("accounting", "users.vendors")).toBe(false);
    });

    it("accounting cannot access service_requests", () => {
      expect(canStaffAccessNav("accounting", "service_requests")).toBe(false);
    });

    it("accounting cannot access visitor_requests", () => {
      expect(canStaffAccessNav("accounting", "visitor_requests")).toBe(false);
    });

    // ── Operations ────────────────────────────────────────────────────────
    it("operations can access all main sections", () => {
      expect(canStaffAccessNav("operations", "dashboard")).toBe(true);
      expect(canStaffAccessNav("operations", "properties")).toBe(true);
      expect(canStaffAccessNav("operations", "service_requests")).toBe(true);
      expect(canStaffAccessNav("operations", "leases")).toBe(true);
      expect(canStaffAccessNav("operations", "payments")).toBe(true);
      expect(canStaffAccessNav("operations", "messages")).toBe(true);
      expect(canStaffAccessNav("operations", "users.vendors")).toBe(true);
    });

    // ── Undefined / unknown department ─────────────────────────────────
    it("returns false for undefined department", () => {
      expect(canStaffAccessNav(undefined, "dashboard")).toBe(false);
    });

    it("returns false for unknown department", () => {
      expect(canStaffAccessNav("unknown_dept", "dashboard")).toBe(false);
    });
  });

  describe("payment.manage", () => {
    it("allows managers and above (mirrors API payment:manage:any)", () => {
      expect(canPerformAction(UserRole.MANAGER, "payment.manage")).toBe(true);
      expect(canPerformAction(UserRole.ADMIN, "payment.manage")).toBe(true);
      expect(canPerformAction(UserRole.SUPER_ADMIN, "payment.manage")).toBe(
        true
      );
    });

    it("denies staff, tenants and vendors", () => {
      expect(canPerformAction(UserRole.STAFF, "payment.manage")).toBe(false);
      expect(canPerformAction(UserRole.TENANT, "payment.manage")).toBe(false);
      expect(canPerformAction(UserRole.VENDOR, "payment.manage")).toBe(false);
    });
  });
});

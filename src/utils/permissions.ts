/**
 * Unified Permission System
 * Simple, contextual, and type-safe permission management
 */

export enum UserRole {
  ROOT_ADMIN = 7, // Platform operator (PropertyDesk internal)
  SUPER_ADMIN = 6, // Account owner with billing access
  ADMIN = 5, // Full system access (no billing)
  MANAGER = 4, // Department management
  STAFF = 3, // Regular operations
  TENANT = 2, // Tenant-specific features
  VENDOR = 1, // Service provider access
}

export interface PermissionContext {
  resourceOwner?: string;
  departments?: string[];
  assignedTo?: string[];
  clientId?: string;
  userId?: string;
  [key: string]: unknown;
}

export interface Permission {
  action: string;
  resource?: string;
  scope?: "own" | "assigned" | "department" | "any";
}

export const NAVIGATION_PERMISSIONS = {
  dashboard: UserRole.VENDOR, // Everyone can access
  properties: UserRole.STAFF, // Staff and above
  "properties.create": UserRole.MANAGER, // Manager and above
  "properties.edit": UserRole.STAFF, // Staff edits wait for manager approval
  leases: UserRole.STAFF, // Staff and above
  "leases.create": UserRole.MANAGER, // Manager and above
  maintenance: UserRole.VENDOR, // Vendors and above
  users: UserRole.MANAGER, // Manager and above
  "users.tenants": UserRole.STAFF, // Staff and above
  "users.vendors": UserRole.STAFF, // Staff and above
  "users.employees": UserRole.STAFF, // Staff and above
  "users.add": UserRole.MANAGER, // Manager and above
  reports: UserRole.STAFF, // Staff and above
  "settings.client": UserRole.ADMIN, // Admin only
  "settings.profile": UserRole.VENDOR, // Everyone can access their profile
  wallet: UserRole.TENANT, // Tenants and above
  viewings: UserRole.TENANT, // Tenants and above
  service_requests: UserRole.VENDOR, // Vendors and above
  payments: UserRole.STAFF,
  inspections: UserRole.STAFF, // Staff and above
  facility: UserRole.STAFF, // Accounting, operations, management departments + managers
  visitor_requests: UserRole.STAFF, // Security department staff + above
  messages: UserRole.STAFF, // Messaging — security, operations, management departments
} as const;

export const RESOURCE_PERMISSIONS = {
  // Property permissions
  "property.create": UserRole.MANAGER,
  "property.read": UserRole.STAFF,
  "property.update": UserRole.STAFF,
  "property.delete": UserRole.MANAGER,

  // User management permissions
  "user.create": UserRole.MANAGER,
  "user.read": UserRole.STAFF,
  "user.update": UserRole.MANAGER,
  "user.delete": UserRole.ADMIN,
  "user.invite": UserRole.MANAGER,

  // Lease permissions
  "lease.create": UserRole.MANAGER,
  "lease.read": UserRole.STAFF,
  // Staff edits are limited to leases under their control; the API sends canEdit per lease
  "lease.update": UserRole.MANAGER,
  "lease.delete": UserRole.MANAGER,

  // Maintenance permissions
  "maintenance.create": UserRole.VENDOR,
  "maintenance.read": UserRole.VENDOR,
  "maintenance.update": UserRole.VENDOR,
  "maintenance.delete": UserRole.MANAGER,

  // Report permissions
  "report.create": UserRole.STAFF,
  "report.read": UserRole.STAFF,
  "report.update": UserRole.STAFF,
  "report.delete": UserRole.MANAGER,

  // Expense permissions
  "expense.create": UserRole.MANAGER,
  "expense.read": UserRole.STAFF,
  "expense.update": UserRole.MANAGER,
  "expense.delete": UserRole.MANAGER,
  "expense.list": UserRole.STAFF,

  // Client settings
  "client.read": UserRole.STAFF,
  // Mirrors the API: client:update is super-admin only (legal entity, currency, payouts)
  "client.update": UserRole.SUPER_ADMIN,
  "client.settings": UserRole.ADMIN,

  // Payment permissions
  "payment.create": UserRole.MANAGER,
  "payment.read": UserRole.MANAGER,
  "payment.update": UserRole.MANAGER,
  // Release deposit refunds, review staff entries, void manual payments
  "payment.manage": UserRole.MANAGER,
  "payment.delete": UserRole.ADMIN,
  "payment.export": UserRole.ADMIN,
  "payment.payout": UserRole.SUPER_ADMIN,

  // Tenant-specific permissions
  "tenant.deactivate": UserRole.ADMIN,
  "tenant.financials.view": UserRole.MANAGER,
  "tenant.documents.view": UserRole.MANAGER,
} as const;

// Department lists for restricted access
export const FINANCIAL_DEPARTMENTS = [
  "property_management",
  "finance",
] as const;
export const DOCUMENT_DEPARTMENTS = ["property_management", "legal"] as const;

// Route protection mapping
export const PROTECTED_ROUTES = {
  "/dashboard": UserRole.VENDOR,
  "/properties": UserRole.STAFF,
  "/properties/new": UserRole.MANAGER,
  "/properties/[pid]": UserRole.STAFF,
  "/properties/[pid]/edit": UserRole.STAFF,
  "/users": UserRole.MANAGER,
  "/users/[cuid]/tenants": UserRole.MANAGER,
  "/users/[cuid]/vendors": UserRole.MANAGER,
  "/users/[cuid]/staff": UserRole.MANAGER,
  "/users/[cuid]/add-users": UserRole.MANAGER,
  "/leases": UserRole.STAFF,
  "/leases/[lid]": UserRole.STAFF,
  "/leases/[lid]/edit": UserRole.STAFF,
  "/maintenance": UserRole.VENDOR,
  "/service-requests": UserRole.VENDOR,
  "/reports": UserRole.STAFF,
  "/client/[cuid]/account_settings": UserRole.ADMIN,
  "/wallet/[cuid]": UserRole.TENANT,
  "/viewings": UserRole.TENANT,
  "/payments/[cuid]": UserRole.MANAGER,
} as const;

/**
 * Check if user role meets minimum requirement
 */
export const hasRoleLevel = (
  userRole: UserRole,
  requiredRole: UserRole
): boolean => {
  return userRole >= requiredRole;
};

/**
 * Parse permission string into components
 */
export const parsePermission = (permission: string): Permission => {
  const parts = permission.split(".");

  if (parts.length === 1) {
    return { action: parts[0] };
  }

  if (parts.length === 2) {
    return {
      resource: parts[0],
      action: parts[1],
    };
  }

  if (parts.length === 3) {
    return {
      resource: parts[0],
      action: parts[1],
      scope: parts[2] as Permission["scope"],
    };
  }

  return { action: permission };
};

/**
 * Build permission string from components
 */
export const buildPermission = (
  resource: string,
  action: string,
  scope?: Permission["scope"]
): string => {
  let permission = `${resource}.${action}`;
  if (scope) {
    permission += `.${scope}`;
  }
  return permission;
};

/**
 * Check if user can access navigation item
 */
export const canAccessNavigation = (
  userRole: UserRole,
  navigationKey: keyof typeof NAVIGATION_PERMISSIONS
): boolean => {
  const requiredRole = NAVIGATION_PERMISSIONS[navigationKey];
  return hasRoleLevel(userRole, requiredRole);
};

/**
 * Check if user can access route
 */
export const canAccessRoute = (userRole: UserRole, route: string): boolean => {
  // Try exact match first
  let requiredRole = PROTECTED_ROUTES[route as keyof typeof PROTECTED_ROUTES];

  // If no exact match, try pattern matching
  if (!requiredRole) {
    const routePatterns = Object.keys(PROTECTED_ROUTES);
    const matchingPattern = routePatterns.find((pattern) => {
      // Convert pattern to regex (replace [param] with actual values)
      const regex = new RegExp(
        "^" + pattern.replace(/\[.*?\]/g, "[^/]+") + "$"
      );
      return regex.test(route);
    });

    if (matchingPattern) {
      requiredRole =
        PROTECTED_ROUTES[matchingPattern as keyof typeof PROTECTED_ROUTES];
    }
  }

  // If route not protected, allow access
  if (!requiredRole) return true;

  return hasRoleLevel(userRole, requiredRole);
};

/**
 * Check resource permission with context
 */
export const canPerformAction = (
  userRole: UserRole,
  permission: string,
  context?: PermissionContext
): boolean => {
  const parsed = parsePermission(permission);
  const permissionKey = parsed.resource
    ? `${parsed.resource}.${parsed.action}`
    : parsed.action;

  // Check if permission exists in resource permissions
  const requiredRole =
    RESOURCE_PERMISSIONS[permissionKey as keyof typeof RESOURCE_PERMISSIONS];
  if (!requiredRole) return false;

  // Basic role check
  if (!hasRoleLevel(userRole, requiredRole)) return false;

  // If no context or scope, basic role check is sufficient
  if (!context || !parsed.scope) return true;

  // Apply scope-based context checks
  switch (parsed.scope) {
    case "own":
      // both are user uids (useUnifiedPermissions fills userId with the current user's uid)
      return isResourceOwner(context.resourceOwner, context.userId);

    case "assigned":
      return Boolean(context.assignedTo?.includes(context.userId || ""));

    case "department":
      return (context.departments && context.departments.length > 0) || false;

    case "any":
    default:
      return true;
  }
};

/**
 * Check ownership of resource
 */
export const isResourceOwner = (
  resourceOwnerId?: string,
  currentUserId?: string
): boolean => {
  return (
    !!resourceOwnerId && !!currentUserId && resourceOwnerId === currentUserId
  );
};

/**
 * Check if user belongs to any of the specified departments
 */
export const belongsToDepartment = (
  userDepartments?: string[],
  requiredDepartments?: string[]
): boolean => {
  if (!userDepartments || !requiredDepartments) return false;
  return requiredDepartments.some((dept) => userDepartments.includes(dept));
};

/**
 * Get all accessible navigation items for role
 */
export const getAccessibleNavigation = (userRole: UserRole): string[] => {
  return Object.entries(NAVIGATION_PERMISSIONS)
    .filter(([, requiredRole]) => hasRoleLevel(userRole, requiredRole))
    .map(([navKey]) => navKey);
};

/**
 * Get role name as string
 */
export const getRoleName = (role: UserRole): string => {
  const roleNames = {
    [UserRole.ROOT_ADMIN]: "Root Admin",
    [UserRole.SUPER_ADMIN]: "Super Admin",
    [UserRole.ADMIN]: "Admin",
    [UserRole.MANAGER]: "Manager",
    [UserRole.STAFF]: "Staff",
    [UserRole.TENANT]: "Tenant",
    [UserRole.VENDOR]: "Vendor",
  };
  return roleNames[role] || "Unknown";
};

/**
 * Check if role can manage other role
 */
export const canManageRole = (
  managerRole: UserRole,
  targetRole: UserRole
): boolean => {
  // Root admins and super admins can manage everyone
  if (
    managerRole === UserRole.ROOT_ADMIN ||
    managerRole === UserRole.SUPER_ADMIN
  )
    return true;

  // Admins can manage everyone except super admins
  if (managerRole === UserRole.ADMIN) {
    return targetRole !== UserRole.SUPER_ADMIN;
  }

  // Managers can manage staff, tenants, and vendors
  if (managerRole === UserRole.MANAGER) {
    return [UserRole.STAFF, UserRole.TENANT, UserRole.VENDOR].includes(
      targetRole
    );
  }

  // Staff can't manage anyone
  return false;
};

// Type helpers for better IDE support
export type NavigationKey = keyof typeof NAVIGATION_PERMISSIONS;
export type ResourcePermissionKey = keyof typeof RESOURCE_PERMISSIONS;
export type ProtectedRoute = keyof typeof PROTECTED_ROUTES;

/**
 * Department → allowed navigation keys mapping.
 * Derived from backend permissions.json (roles.staff.departments). A department's grants
 * REPLACE the base staff grants, so a section is listed only when the department itself
 * holds read/list on it (e.g. maintenance holds vendor read for the vendor picker, but not
 * user:list, which the vendors page needs).
 * Non-staff roles bypass this map entirely and use role-level checks.
 */
/**
 * Staff departments that can edit properties (and add units, which happens on the edit page).
 * Matches the API: management edits any property, operations the ones they're assigned to.
 * Staff edits to anything beyond descriptive fields wait for a manager's approval.
 */
export const PROPERTY_EDIT_DEPARTMENTS = ["management", "operations"];

/**
 * Matches the API facility grants. Charging units, entering meter readings and sending
 * top-up reminders follows the facility tab (TAB_DEPARTMENT_ACCESS.facility); changing a
 * property's facility list and correcting or removing a charge round is accounting and
 * management only. Adjusting a wallet or settling stays with managers and above.
 */
export const FACILITY_SETTINGS_DEPARTMENTS = ["accounting", "management"];

export const DEPARTMENT_NAV_ACCESS: Partial<Record<string, NavigationKey[]>> = {
  security: ["dashboard", "properties", "visitor_requests", "messages"],
  maintenance: ["dashboard", "service_requests", "properties"],
  accounting: [
    "dashboard",
    "properties",
    "payments",
    "leases",
    "reports",
    "facility",
    "users.tenants",
  ],
  operations: [
    "dashboard",
    "properties",
    "properties.edit",
    "service_requests",
    "leases",
    "payments",
    "reports",
    "facility",
    "users.tenants",
    "users.vendors",
    "messages",
  ],
  management: [
    "dashboard",
    "properties",
    "properties.edit",
    "service_requests",
    "leases",
    "leases.create",
    "payments",
    "reports",
    "users.tenants",
    "users.vendors",
    "users.employees",
    "users.add",
    "messages",
    "facility",
  ],
  other: ["dashboard", "properties"],
};

/**
 * Check if a staff user's department allows access to a navigation key.
 * Returns false when department is undefined (no access by default).
 */
export const canStaffAccessNav = (
  department: string | undefined,
  key: NavigationKey
): boolean => {
  if (!department) return false;
  return DEPARTMENT_NAV_ACCESS[department]?.includes(key) ?? false;
};

/**
 * Tab → departments that can view it.
 * Used by property detail, unit detail, and other pages with tab-based RBAC.
 * Components pass these to `permission.inDepartment()` instead of hardcoding.
 *
 * Tabs not listed here are visible to all staff (e.g., "overview", "details", "tenant").
 */
export const TAB_DEPARTMENT_ACCESS: Record<string, string[]> = {
  tenants: ["accounting", "operations", "management"],
  leases: ["accounting", "operations", "management"],
  lease: ["accounting", "operations", "management"],
  maintenance: ["maintenance", "operations", "management"],
  inspections: ["maintenance", "operations", "management"],
  payments: ["accounting", "operations", "management"],
  financials: ["accounting", "operations", "management"],
  financial: ["accounting", "operations", "management"],
  documents: ["operations", "management"],
  facility: ["accounting", "operations", "management"],
};

/**
 * Tab → plan feature it needs. Tabs for a feature the account's plan doesn't include are
 * left out (same tab ids as TAB_DEPARTMENT_ACCESS). Add a line here for a new gated tab.
 */
export const TAB_PLAN_FEATURES: Record<string, string> = {
  maintenance: "maintenanceRequestService",
  projects: "maintenanceRequestService",
  inspections: "inspectionService",
  facility: "facilityWallet",
};

/** Removes the tabs whose plan feature the account doesn't have. */
export const filterTabsByPlan = <T extends { id: string }>(
  tabs: T[],
  hasFeature: (feature: string) => boolean
): T[] =>
  tabs.filter((tab) => {
    const feature = TAB_PLAN_FEATURES[tab.id];
    return !feature || hasFeature(feature);
  });

/** Tabs visible to all staff regardless of department */
const UNRESTRICTED_TABS = ["overview", "details", "tenant"];

/**
 * Check if a tab requires department-gating for staff users.
 * Returns the department list to pass to `inDepartment()`, or null if the tab
 * is unrestricted (visible to all staff).
 */
export const getTabDepartments = (tabId: string): string[] | null => {
  if (UNRESTRICTED_TABS.includes(tabId)) return null;
  return TAB_DEPARTMENT_ACCESS[tabId] ?? null;
};

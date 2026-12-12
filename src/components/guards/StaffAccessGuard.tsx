"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ForbiddenPage } from "@components/ForbiddenPage";
import { NavigationKey, UserRole } from "@utils/permissions";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

/**
 * Maps URL path patterns to navigation keys so department access can be verified.
 * Unmapped paths (profile, notifications, etc.) pass through without restriction.
 */
const PATH_TO_NAV_KEY: Array<{ pattern: RegExp; key: NavigationKey }> = [
  { pattern: /^\/dashboard/, key: "dashboard" },
  { pattern: /^\/properties\//, key: "properties" },
  { pattern: /^\/leases\//, key: "leases" },
  { pattern: /^\/service_requests\//, key: "service_requests" },
  { pattern: /^\/visitor_requests\//, key: "visitor_requests" },
  { pattern: /^\/payments\//, key: "payments" },
  { pattern: /^\/reports\//, key: "reports" },
  { pattern: /^\/facility\//, key: "facility" },
  { pattern: /^\/users\/[^/]+\/tenants/, key: "users.tenants" },
  { pattern: /^\/users\/[^/]+\/vendors/, key: "users.vendors" },
  { pattern: /^\/users\/[^/]+\/staff/, key: "users.employees" },
  { pattern: /^\/users\/[^/]+\/add-users/, key: "users.add" },
  { pattern: /^\/client\//, key: "settings.client" },
];

interface StaffAccessGuardProps {
  children: React.ReactNode;
}

export const StaffAccessGuard: React.FC<StaffAccessGuardProps> = ({
  children,
}) => {
  const pathname = usePathname();
  const { currentRole, canAccess } = useUnifiedPermissions();

  // Only gate staff users — other roles use existing role-level guards
  if (currentRole !== UserRole.STAFF) {
    return <>{children}</>;
  }

  const matched = PATH_TO_NAV_KEY.find(({ pattern }) => pattern.test(pathname));

  // Unmapped paths (profile, notifications, onboarding) pass through
  if (!matched) {
    return <>{children}</>;
  }

  if (!canAccess(matched.key)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
};

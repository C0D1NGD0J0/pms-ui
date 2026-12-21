/**
 * Page guards: client isolation and plan features (withClientAccess), permission checks,
 * onboarding and subscription checks, and the tenant and vendor portal guards.
 */

import { Icon } from "@components/Icon";
import { Link } from "@components/Link";
import { Banner } from "@components/Banner";
import { useAuth } from "@store/auth.store";
import { Skeleton } from "@components/Skeleton";
import { EmptyState } from "@components/EmptyState";
import { FeatureGate } from "@src/hocs/withFeature";
import { ForbiddenPage } from "@components/ForbiddenPage";
import React, { ComponentType, useEffect, use } from "react";
import { usePathname, useRouter, redirect } from "next/navigation";
import { SUBSCRIPTION_STATUS, SUBSCRIPTION_UI } from "@utils/constants";
import { canStaffAccessNav, NavigationKey, UserRole } from "@utils/permissions";

import { useCuidSync } from "./useCuidSync";
import { useCurrentUser } from "./useCurrentUser";
import { useNotification } from "./useNotification";
import { useUnifiedPermissions } from "./useUnifiedPermissions";
import { useEntitlements } from "./contexts/EntitlementsContext";

// ============================================================================
// HOC 1: withPermissionCheck - Unified Permission Checking
// ============================================================================

export interface PermissionCheckOptions {
  // Role-based checks
  roles?: string[];
  minRole?: UserRole;

  // Permission-based checks
  permission?: string;
  permissions?: {
    can?: string[];
    canAll?: string[];
    canAny?: string[];
  };

  // Field-level checks
  field?: string;
  resource?: string;

  // Action-level checks
  action?: string;

  // Display options
  fallback?: ComponentType;
  hideIfUnauthorized?: boolean;
  disableIfUnauthorized?: boolean;
}

/**
 * Unified HOC for all permission checking needs
 *
 * @example Role-based
 * const AdminButton = withPermissionCheck(Button, { roles: ['admin'] })
 *
 * @example Permission-based
 * const EditButton = withPermissionCheck(Button, { permission: 'property.update' })
 *
 * @example Field-level
 * const EmailField = withPermissionCheck(Input, { field: 'email', resource: 'user' })
 *
 * @example Action-level
 * const DeleteButton = withPermissionCheck(Button, { action: 'delete', resource: 'property' })
 */
export const withPermissionCheck = <P extends object>(
  Component: ComponentType<P>,
  options: PermissionCheckOptions
) => {
  const WrappedComponent = (props: P) => {
    const permissions = useUnifiedPermissions();

    // Check role-based permissions
    if (options.roles && options.roles.length > 0) {
      const hasRole = options.roles.some(
        (role) => permissions.getRoleTitle() === role
      );
      if (!hasRole) {
        if (options.fallback) {
          const Fallback = options.fallback;
          return <Fallback />;
        }
        if (options.hideIfUnauthorized) return null;
        if (options.disableIfUnauthorized) {
          return <Component {...props} disabled={true} />;
        }
        return null;
      }
    }

    // Check minimum role level
    if (options.minRole !== undefined) {
      if (!permissions.hasRoleLevel(options.minRole)) {
        if (options.fallback) {
          const Fallback = options.fallback;
          return <Fallback />;
        }
        if (options.hideIfUnauthorized) return null;
        if (options.disableIfUnauthorized) {
          return <Component {...props} disabled={true} />;
        }
        return null;
      }
    }

    // Check single permission
    if (options.permission) {
      if (!permissions.can(options.permission)) {
        if (options.fallback) {
          const Fallback = options.fallback;
          return <Fallback />;
        }
        if (options.hideIfUnauthorized) return null;
        if (options.disableIfUnauthorized) {
          return <Component {...props} disabled={true} />;
        }
        return null;
      }
    }

    if (options.permissions) {
      const { can, canAll, canAny } = options.permissions;

      if (can && !permissions.canAll(can)) {
        if (options.fallback) {
          const Fallback = options.fallback;
          return <Fallback />;
        }
        if (options.hideIfUnauthorized) return null;
        if (options.disableIfUnauthorized) {
          return <Component {...props} disabled={true} />;
        }
        return null;
      }

      if (canAll && !permissions.canAll(canAll)) {
        if (options.fallback) {
          const Fallback = options.fallback;
          return <Fallback />;
        }
        if (options.hideIfUnauthorized) return null;
        if (options.disableIfUnauthorized) {
          return <Component {...props} disabled={true} />;
        }
        return null;
      }

      if (canAny && !permissions.canAny(canAny)) {
        if (options.fallback) {
          const Fallback = options.fallback;
          return <Fallback />;
        }
        if (options.hideIfUnauthorized) return null;
        if (options.disableIfUnauthorized) {
          return <Component {...props} disabled={true} />;
        }
        return null;
      }
    }

    if (options.field) {
      const isDisabled = permissions.isFieldDisabled(
        options.field,
        options.resource ?? ""
      );
      if (isDisabled && options.hideIfUnauthorized) return null;
      if (isDisabled) {
        return <Component {...props} disabled={true} />;
      }
    }

    if (options.action) {
      const canPerformAction = permissions.canPerformAction(
        options.action,
        options.resource
      );
      if (!canPerformAction) {
        if (options.fallback) {
          const Fallback = options.fallback;
          return <Fallback />;
        }
        if (options.hideIfUnauthorized) return null;
        if (options.disableIfUnauthorized) {
          return <Component {...props} disabled={true} />;
        }
        return null;
      }
    }

    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withPermissionCheck(${
    Component.displayName || Component.name
  })`;
  return WrappedComponent;
};

// ============================================================================
// HOC 2: withClientAccess - Client Isolation
// ============================================================================

// ============================================================================
// HOC 3: withOnboardingCheck - Consent/Onboarding Gate
// ============================================================================

/**
 * HOC that redirects bulk-imported users to the onboarding page until they
 * complete consent acceptance and initial setup.
 *
 * Must be composed after withClientAccess when both are used:
 * export default withClientAccess(withOnboardingCheck(PageComponent))
 *
 * The onboarding page itself should NOT use this HOC.
 */
export const withOnboardingCheck = <
  P extends { params: Promise<{ cuid: string }> },
>(
  Component: ComponentType<P>
) => {
  const WrappedComponent = (props: P) => {
    const { cuid } = use(props.params);
    const { user } = useAuth();

    if (user?.client?.requiresOnboarding) {
      redirect(`/onboarding/${cuid}`);
    }

    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withOnboardingCheck(${
    Component.displayName || Component.name
  })`;
  return WrappedComponent;
};

// ============================================================================
// HOC 4: withActiveSubscription - Subscription Gate
// ============================================================================

/**
 * HOC that blocks access to create/edit pages when the subscription is
 * inactive or pending_payment.  Renders an EmptyState with a link to
 * manage billing instead of the wrapped component.
 *
 * Must be composed inside withClientAccess:
 * export default withClientAccess(withActiveSubscription(PageComponent))
 */
export const withActiveSubscription = <P extends object>(
  Component: ComponentType<P>
) => {
  const WrappedComponent = (props: P) => {
    const { status } = useEntitlements();
    const { client } = useAuth();

    if (
      status === SUBSCRIPTION_STATUS.INACTIVE ||
      status === SUBSCRIPTION_STATUS.PENDING_PAYMENT ||
      status === SUBSCRIPTION_STATUS.EXPIRED
    ) {
      return (
        <EmptyState
          type="info"
          icon={{ name: "bx-error", variant: "boxicon" }}
          title={SUBSCRIPTION_UI.REQUIRED_TITLE}
          description={SUBSCRIPTION_UI.REQUIRED_DESCRIPTION}
          action={
            <Link
              href={`/client/${client?.cuid}/account_settings?activeTab=subscription`}
              className="btn btn-primary btn-sm"
            >
              <Icon name="bx-credit-card" />
              {SUBSCRIPTION_UI.MANAGE_BILLING_LABEL}
            </Link>
          }
        />
      );
    }

    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withActiveSubscription(${
    Component.displayName || Component.name
  })`;
  return WrappedComponent;
};

// ============================================================================
// Component: OnboardingGuard - Layout-level onboarding redirect
// ============================================================================

/**
 * Render-prop style guard for use inside the protected-routes layout.
 * Redirects to /onboarding/{cuid} when the current user has requiresOnboarding=true.
 * Skips the check when already on the onboarding route to prevent redirect loops.
 */
export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isFetchingUser } = useCurrentUser();

  const onOnboardingRoute = pathname.startsWith("/onboarding/");
  const needsOnboarding = !!user?.client?.requiresOnboarding;

  useEffect(() => {
    if (!isFetchingUser && !onOnboardingRoute && needsOnboarding) {
      router.replace(`/onboarding/${user!.client.cuid}`);
    }
  }, [isFetchingUser, needsOnboarding, onOnboardingRoute, router, user]);

  // Only show skeleton on cold load (no cached user data) — after login
  // the cache is pre-seeded so this should resolve instantly
  if (isFetchingUser && !user) {
    return <Skeleton type="form" paragraph={{ rows: 6 }} />;
  }
  if (needsOnboarding && !onOnboardingRoute) return null;

  return <>{children}</>;
}

// ============================================================================
// Component: PortalUserRedirect - Block vendors/tenants from PM routes
// ============================================================================

/**
 * Layout-level guard for the shared protected-routes shell.
 * Redirects vendor and tenant users to their own portal home if they land on
 * a PM route (anything that is not /vendors/… or /tenants/…).
 */
export function PortalUserRedirect({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isFetchingUser } = useCurrentUser();
  const { isVendor, isTenantPortalUser } = useUnifiedPermissions();

  const isPortalPath =
    pathname.startsWith("/vendors/") ||
    pathname.startsWith("/tenants/") ||
    pathname.startsWith("/profile/") ||
    pathname.startsWith("/notifications") ||
    pathname.startsWith("/onboarding/");

  useEffect(() => {
    if (isFetchingUser || isPortalPath) return;
    if (isVendor && user) {
      const cuid = user.client?.cuid ?? "";
      const vendorUid = user.vendorInfo?.vuid ?? user.uid;
      router.replace(`/vendors/${cuid}/${vendorUid}/dashboard`);
    } else if (isTenantPortalUser && user) {
      const cuid = user.client?.cuid ?? "";
      router.replace(`/tenants/${cuid}/${user.uid}/dashboard`);
    }
  }, [
    isFetchingUser,
    isPortalPath,
    isVendor,
    isTenantPortalUser,
    user,
    router,
  ]);

  // Suppress PM shell while redirect is in flight
  if (!isFetchingUser && !isPortalPath && (isVendor || isTenantPortalUser))
    return null;

  return <>{children}</>;
}

export interface ClientAccessOptions {
  /**
   * The parameter key to check (default: 'cuid')
   */
  paramKey?: string;

  /**
   * Where to redirect unauthorized users (default: '/not-found')
   */
  redirectTo?: string;

  /**
   * Show error message before redirect (default: false)
   */
  showError?: boolean;

  /**
   * Custom error message
   */
  errorMessage?: string;

  /**
   * Restrict access to specific roles (e.g. staff-only PM pages).
   * When provided, users whose role is not in this list are redirected.
   */
  allowedRoles?: string[];

  /**
   * Plan feature the page needs (e.g. "inspectionService"). Without it, admins see the
   * upgrade page and everyone else a "not available on your plan" message.
   */
  feature?: string;

  /**
   * When set, staff users are checked against DEPARTMENT_NAV_ACCESS.
   * If their department does not include this key, ForbiddenPage is shown.
   * Manager-level and above bypass this check entirely.
   */
  navKey?: NavigationKey;
}

/**
 * HOC to enforce client isolation in multi-tenant routes
 * Prevents user1-cuid1 from accessing user2-cuid3 resources
 *
 * @example
 * const StaffPage = withClientAccess(StaffPageComponent)
 *
 * @example With custom redirect
 * const AccountPage = withClientAccess(AccountPageComponent, {
 *   redirectTo: '/unauthorized',
 *   showError: true
 * })
 */
// ============================================================================
// Component: TenantPortalGuard - Tenant self-service portal access
// ============================================================================

/**
 * Layout-level guard for tenant portal routes (/tenants/[uid]/…), shared by tenants and
 * unit owners. Redirects to /not-found for anyone else, or if the uid in the URL does not
 * match the logged-in user's own uid. Pages owners may not open are blocked by
 * withTenantAccess.
 */
export function TenantPortalGuard({
  cuid,
  uid,
  children,
}: {
  cuid: string;
  uid: string;
  children: React.ReactNode;
}) {
  const { user, isFetchingUser } = useCurrentUser();
  const { client } = useAuth();
  const { isTenantPortalUser, isPendingDeactivation } = useUnifiedPermissions();
  const { isMismatch } = useCuidSync(isTenantPortalUser ? cuid : "");

  if (isFetchingUser) return <Skeleton type="form" paragraph={{ rows: 6 }} />;

  if (!isTenantPortalUser || user?.uid !== uid) {
    redirect("/not-found");
  }

  if (isMismatch || client?.cuid !== cuid) {
    redirect("/not-found");
  }

  const portalActive = user?.client?.tenantFeatures?.tenantPortalActive ?? true;

  if (!portalActive) {
    return (
      <EmptyState
        type="error"
        icon={{ name: "bx-lock-alt", variant: "boxicon" }}
        title="Portal Suspended"
        description="Your tenant portal has been temporarily suspended by your property manager. Please contact your property manager for assistance."
      />
    );
  }

  return (
    <>
      {isPendingDeactivation && (
        <Banner
          type="warning"
          icon="bx-lock"
          title="Account Restricted"
          description="Your lease has expired. You can view your account and respond to inspections. All other actions are disabled."
        />
      )}
      {children}
    </>
  );
}

// ============================================================================
// Component: VendorPortalGuard - Vendor self-service portal access
// ============================================================================

/**
 * Layout-level guard for vendor portal routes (/vendors/[uid]/…).
 * Redirects to /not-found if the current user is not a vendor or if the
 * uid in the URL does not match the logged-in user's own uid.
 * Disconnected vendors (isConnected: false) are redirected to the payments
 * page and shown a banner — they retain payout-only access.
 */
export function VendorPortalGuard({
  cuid,
  uid,
  children,
}: {
  cuid: string;
  uid: string;
  children: React.ReactNode;
}) {
  const { user, isFetchingUser } = useCurrentUser();
  const { client } = useAuth();
  const { isVendor } = useUnifiedPermissions();
  const pathname = usePathname();

  if (isFetchingUser) return null;

  const vendorPortalId = user?.vendorInfo?.vuid ?? user?.uid;
  if (!isVendor || vendorPortalId !== uid || client?.cuid !== cuid) {
    redirect("/not-found");
  }

  const activeClientConnection = user?.clients?.find(
    (c) => c.cuid === client?.cuid
  );
  const isDisconnected = activeClientConnection?.isConnected === false;

  const payoutPaths = [
    `/vendors/${cuid}/${uid}/payments`,
    `/vendors/${cuid}/${uid}/payout-setup`,
  ];
  const isOnPayoutPage = payoutPaths.some((p) => pathname?.startsWith(p));

  if (isDisconnected && !isOnPayoutPage) {
    redirect(`/vendors/${cuid}/${uid}/payments`);
  }

  return (
    <>
      {isDisconnected && (
        <div className="banner banner--warning">
          <Icon name="bx-info-circle" />
          <span>
            Your account has been disconnected from{" "}
            <strong>{client?.displayName ?? "this organisation"}</strong>. You
            can still access your payouts.
          </span>
        </div>
      )}
      {children}
    </>
  );
}

// ============================================================================
// Constant: PM_ROLES — roles permitted on staff/PM routes
// ============================================================================

export const PM_ROLES = [
  "root-admin",
  "super-admin",
  "admin",
  "manager",
  "staff",
] as const;

// ============================================================================
// HOC: withTenantAccess - Page-level guard for tenant portal pages
// ============================================================================

/**
 * Defense-in-depth HOC for tenant portal pages.
 * Mirrors TenantPortalGuard (layout-level) at the page level so that
 * each page independently enforces: role === tenant, uid match, cuid match,
 * and portal active. Redirects to /not-found on any mismatch.
 *
 * Tenant-only by default; pages a unit owner may also open pass `allowOwner: true`
 * (dashboard, facility wallet, payments, service requests, profile, my unit).
 *
 * @example
 * function TenantDashboardPage({ params }: Props) { ... }
 * export default withTenantAccess(TenantDashboardPage, { allowOwner: true });
 */
export const withTenantAccess = <
  P extends { params: Promise<{ cuid: string; uid: string }> },
>(
  Component: ComponentType<P>,
  options?: { feature?: string; allowOwner?: boolean }
) => {
  const WrappedComponent = (props: P) => {
    const { cuid: urlCuid, uid: urlUid } = use(props.params);
    const { user } = useAuth();
    const { isTenant, isUnitOwner } = useUnifiedPermissions();
    const { isFetchingUser } = useCurrentUser();

    if (isFetchingUser) return <Skeleton type="form" paragraph={{ rows: 6 }} />;

    const roleAllowed = isTenant || (isUnitOwner && !!options?.allowOwner);
    if (
      !roleAllowed ||
      user?.uid !== urlUid ||
      user?.client?.cuid !== urlCuid
    ) {
      redirect("/not-found");
    }

    const portalActive =
      user?.client?.tenantFeatures?.tenantPortalActive ?? true;
    if (!portalActive) {
      redirect("/not-found");
    }

    if (options?.feature) {
      return (
        <FeatureGate feature={options.feature}>
          <Component {...props} />
        </FeatureGate>
      );
    }
    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withTenantAccess(${
    Component.displayName || Component.name
  })`;
  return WrappedComponent;
};

// ============================================================================
// HOC: withVendorAccess - Page-level guard for vendor portal pages
// ============================================================================

/**
 * Defense-in-depth HOC for vendor portal pages.
 * Mirrors VendorPortalGuard (layout-level) at the page level so that
 * each page independently enforces: role === vendor, uid match, cuid match.
 * Redirects to /not-found on any mismatch.
 *
 * @param blockPrimaryVendor - When true, primary vendors see an access-restricted
 *   screen (page is restricted to team members only).
 *
 * @example
 * // All vendors
 * export default withVendorAccess(VendorDashboardPage);
 *
 * // Team members only — primary vendors see ForbiddenPage
 * export default withVendorAccess(TeamMemberOnlyPage, true);
 */
export const withVendorAccess = <
  P extends { params: Promise<{ cuid: string; uid: string }> },
>(
  Component: ComponentType<P>,
  blockPrimaryVendor = false
) => {
  const WrappedComponent = (props: P) => {
    const { cuid: urlCuid, uid: urlUid } = use(props.params);
    const { user, client } = useAuth();
    const { isVendor } = useUnifiedPermissions();
    const { isFetchingUser } = useCurrentUser();

    if (isFetchingUser) return null;

    const vendorPortalId = user?.vendorInfo?.vuid ?? user?.uid;
    if (!isVendor || vendorPortalId !== urlUid || client?.cuid !== urlCuid) {
      redirect("/not-found");
    }

    if (blockPrimaryVendor && user?.vendorInfo?.isLinkedAccount) {
      return <ForbiddenPage />;
    }

    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withVendorAccess(${
    Component.displayName || Component.name
  })`;
  return WrappedComponent;
};

export const withClientAccess = <
  P extends { params: Promise<{ cuid: string }> },
>(
  Component: ComponentType<P>,
  options?: ClientAccessOptions
) => {
  const WrappedComponent = (props: P) => {
    const { params } = props;
    const { cuid: urlCuid } = use(params);
    const { client } = useAuth();
    const { user } = useCurrentUser();
    const { openNotification } = useNotification();

    const redirectPath = options?.redirectTo || "/not-found";
    const showError = options?.showError || false;
    const errorMessage =
      options?.errorMessage || "You do not have access to this resources.";

    if (!client?.cuid || client.cuid !== urlCuid) {
      if (showError) {
        openNotification("error", "Access Denied", errorMessage);
      }
      redirect(redirectPath);
    }

    if (options?.allowedRoles && options.allowedRoles.length > 0) {
      const userRole = user?.client?.role;
      if (!userRole || !options.allowedRoles.includes(userRole)) {
        redirect(redirectPath);
      }
    }

    if (options?.navKey && user?.client?.role === "staff") {
      const dept = user?.employeeInfo?.department;
      if (!canStaffAccessNav(dept, options.navKey)) {
        return <ForbiddenPage />;
      }
    }

    if (options?.feature) {
      return (
        <FeatureGate feature={options.feature}>
          <Component {...props} />
        </FeatureGate>
      );
    }
    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withClientAccess(${
    Component.displayName || Component.name
  })`;
  return WrappedComponent;
};

"use client";

import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { usePathname } from "next/navigation";
import { Button } from "@components/FormElements";
import { ComponentType, useEffect, useState } from "react";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { IUnifiedPermissions } from "@interfaces/permission.interface";

export interface PageAccessOptions {
  route?: string;
  fallback?: ComponentType | (() => React.ReactElement | null);
  redirectTo?: string;
  loadingMessage?: string;
  showLoadingLogo?: boolean;
  customLoader?: ComponentType;
  bypassPermissionCheck?: boolean;
  requiredPermission?: (permissions: IUnifiedPermissions) => boolean;
}

const DefaultUnauthorized = () => (
  <div
    className="unauthorized-container"
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "100%",
      textAlign: "center",
      padding: "2rem",
    }}
  >
    <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🚫</div>
    <h2 style={{ marginBottom: "1rem", color: "#dc3545" }}>Access Denied</h2>
    <p style={{ color: "#6c757d", marginBottom: "2rem" }}>
      You do not have permission to access this page.
    </p>
    <Button
      label="Go Back"
      className="btn-primary"
      onClick={() => window.history.back()}
    />
  </div>
);

// ── Core hook — single source of truth for access checks ────────────
export const usePageAccess = (
  options: {
    route?: string;
    bypassPermissionCheck?: boolean;
    requiredPermission?: (permissions: IUnifiedPermissions) => boolean;
  } = {}
) => {
  const pathname = usePathname();
  const permissions = useUnifiedPermissions();
  const { canAccessPage, isAuthenticated, currentRole } = permissions;
  const { route, bypassPermissionCheck, requiredPermission } = options;

  const [isLoading, setIsLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    // Microtask ensures the loading state renders before resolving,
    // matching real-world paint behavior.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;

      if (bypassPermissionCheck) {
        setHasAccess(true);
        setIsLoading(false);
        return;
      }

      if (!isAuthenticated()) {
        setHasAccess(false);
        setIsLoading(false);
        return;
      }

      if (requiredPermission) {
        setHasAccess(requiredPermission(permissions));
      } else {
        setHasAccess(canAccessPage(route || pathname));
      }

      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [
    pathname,
    route,
    canAccessPage,
    isAuthenticated,
    bypassPermissionCheck,
    currentRole,
    requiredPermission,
    permissions,
  ]);

  return { hasAccess, isLoading, routeChecked: route || pathname };
};

// ── HOC — delegates to usePageAccess ────────────────────────────────
export const withPageAccess = <P extends object>(
  Component: ComponentType<P>,
  options: PageAccessOptions = {}
) => {
  const WrappedComponent = (props: P) => {
    const router = useRouter();
    const { hasAccess, isLoading } = usePageAccess({
      route: options.route,
      bypassPermissionCheck: options.bypassPermissionCheck,
      requiredPermission: options.requiredPermission,
    });

    const {
      fallback: Fallback = DefaultUnauthorized,
      redirectTo,
      loadingMessage = "Checking permissions...",
      showLoadingLogo = false,
      customLoader: CustomLoader,
    } = options;

    useEffect(() => {
      if (!isLoading && !hasAccess && redirectTo) {
        router.push(redirectTo);
      }
    }, [isLoading, hasAccess, redirectTo, router]);

    if (isLoading) {
      if (CustomLoader) return <CustomLoader />;
      return (
        <Loading
          description={loadingMessage}
          size="fullscreen"
          showLogo={showLoadingLogo}
        />
      );
    }

    if (!hasAccess) {
      if (redirectTo) {
        return (
          <Loading
            description="Redirecting..."
            size="fullscreen"
            showLogo={showLoadingLogo}
          />
        );
      }
      return <Fallback />;
    }

    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withPageAccess(${
    Component.displayName || Component.name
  })`;

  return WrappedComponent;
};

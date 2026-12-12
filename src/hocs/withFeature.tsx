import React from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { Skeleton } from "@components/Skeleton";
import { EmptyState } from "@components/EmptyState";
import { useEntitlements } from "@src/hooks/contexts";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { UpgradeRequired } from "@components/UpgradeRequired/UpgradeRequired";

/**
 * Blocks a page whose plan feature the account doesn't have. Admins can upgrade, so they
 * get the upgrade page; staff, tenants and vendors get a plain message with no upsell.
 */
export const FeatureGate = ({
  feature,
  children,
}: {
  feature: string;
  children: React.ReactNode;
}) => {
  const t = useTranslations("common.upgrade");
  const { hasFeature, isLoading } = useEntitlements();
  const { isAdmin } = useUnifiedPermissions();

  if (isLoading) return <Skeleton type="form" paragraph={{ rows: 6 }} />;
  if (hasFeature(feature)) return <>{children}</>;

  const featureName = t(`features.${feature}`);
  if (isAdmin) {
    return (
      <UpgradeRequired
        feature={featureName}
        title={t("title", { feature: featureName })}
        message={t("message", { feature: featureName })}
      />
    );
  }
  return (
    <EmptyState
      icon={{ name: "bx-lock-alt", variant: "boxicon" }}
      title={t("notAvailableTitle")}
      description={t("notAvailableMessage", { feature: featureName })}
    />
  );
};

interface WithFeatureOptions {
  feature: string;
  fallback?: React.ReactNode;
  redirectTo?: string;
}

/**
 * Higher-Order Component for feature-gating entire pages
 *
 * @example
 * ```typescript
 * const APIKeysPage = () => <div>API Keys</div>;
 *
 * export default withFeature(APIKeysPage, {
 *   feature: 'api.access',
 *   fallback: <UpgradeRequired feature="API Access" />
 * });
 * ```
 */
export function withFeature<P extends object>(
  Component: React.ComponentType<P>,
  options: WithFeatureOptions
) {
  const FeatureGatedComponent = (props: P) => {
    const { hasFeature, isLoading } = useEntitlements();
    const router = useRouter();

    // Show loading while checking entitlements
    if (isLoading) {
      return <Loading description="Checking access..." />;
    }

    // Check if user has the required feature
    const allowed = hasFeature(options.feature);

    if (!allowed) {
      // If redirect URL is provided, redirect (only allow internal paths)
      if (options.redirectTo && options.redirectTo.startsWith("/")) {
        router.push(options.redirectTo);
        return null;
      }

      // Otherwise, show fallback component
      if (options.fallback) {
        return <>{options.fallback}</>;
      }

      // Default: upgrade page for admins, a plain message for everyone else
      return (
        <FeatureGate feature={options.feature}>
          <Component {...props} />
        </FeatureGate>
      );
    }

    // User has access, render the component
    return <Component {...props} />;
  };

  // Set display name for debugging
  FeatureGatedComponent.displayName = `withFeature(${Component.displayName || Component.name || "Component"})`;

  return FeatureGatedComponent;
}

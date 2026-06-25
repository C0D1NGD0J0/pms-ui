"use client";

import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useRouter } from "next/navigation";
import { Modal } from "@components/FormElements";
import { Button } from "@components/FormElements";
import { useEntitlementsUsage } from "@hooks/useEntitlementsUsage";
import { useEntitlementsQuery } from "@hooks/useEntitlementsQuery";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import React, {
  createContext,
  useContext,
  ReactNode,
  useEffect,
  useState,
  useMemo,
} from "react";

interface UsageInfo {
  current: number;
  limit: number;
  remaining: number;
  percentage: number;
  isNearLimit: boolean;
}

interface VerificationInfo {
  isVerified: boolean;
  requiresVerification: boolean;
  gracePeriodExpired: boolean;
  daysRemaining: number | null;
  accountCreatedAt: Date;
}

interface PaymentFlowInfo {
  requiresPayment: boolean;
  reason: string | null;
  gracePeriodEndsAt: string | null;
  daysUntilDowngrade: number | null;
}

interface EntitlementsContextValue {
  entitlements: Record<string, boolean>;
  limits: { properties: number; units: number; seats: number };
  usage: { properties: number; units: number; seats: number };
  status: string;
  isLoading: boolean;
  verification: VerificationInfo | null;
  isAccountLocked: boolean;
  paymentFlow: PaymentFlowInfo | null;
  entitlementsLoading: boolean;

  // Helpers
  hasFeature: (feature: string) => boolean;
  canCreate: (resource: "property" | "unit" | "user") => boolean;
  isLimitReached: (resource: "property" | "unit" | "user") => boolean;
  getUsageInfo: (resource: "property" | "unit" | "user") => UsageInfo;
  showUpgradeModal: (reason: string) => void;
}

// ============================================================================
// DEFAULTS
// ============================================================================

const DEFAULT_LIMITS = {
  properties: 1,
  units: 1,
  seats: 1,
};

const DEFAULT_USAGE = {
  properties: 0,
  units: 0,
  seats: 0,
};

// ============================================================================
// CONTEXT
// ============================================================================

const EntitlementsContext = createContext<EntitlementsContextValue | null>(
  null
);

interface EntitlementsProviderProps {
  children: ReactNode;
}

export function EntitlementsProvider({ children }: EntitlementsProviderProps) {
  const { user, client } = useAuth();
  const router = useRouter();
  const permissions = useUnifiedPermissions();
  const [showModal, setShowModal] = useState(false);
  const [modalReason, setModalReason] = useState("");
  const {
    data: usageData,
    isLoading,
    error,
  } = useEntitlementsUsage(client?.cuid);
  const { data: entitlementsResp, isLoading: entitlementsLoading } =
    useEntitlementsQuery();

  useEffect(() => {
    if (!error) return;
    const message =
      (error as any)?.response?.data?.message ||
      (error as Error)?.message ||
      "";
    if (message.includes("Subscription not found")) {
      router.push("/subscription/onboarding");
    }
  }, [error, router]);

  const value: EntitlementsContextValue = useMemo(() => {
    // Entitlements sourced from dedicated endpoint (React Query)
    const entitlements = (entitlementsResp?.clientEntitlements || {}) as Record<
      string,
      boolean
    >;
    const paymentFlow = entitlementsResp?.subscription?.paymentFlow || null;

    const limits = usageData?.limits || DEFAULT_LIMITS;
    const usage = usageData?.usage || DEFAULT_USAGE;
    // plan status stays on currentUser (identity-adjacent)
    const status = user?.subscription?.plan?.status || "inactive";
    const verification = usageData?.verification || null;
    const isAccountLocked =
      (verification?.gracePeriodExpired && !verification?.isVerified) || false;

    // Helper: Check if user has a specific feature
    const hasFeature = (feature: string): boolean => {
      return (entitlements as Record<string, any>)[feature] === true;
    };

    // Helper: Check if user can create a new resource
    const canCreate = (resource: "property" | "unit" | "user"): boolean => {
      // Block creation if account verification grace period has expired
      if (isAccountLocked) {
        return false;
      }

      if (status === "inactive" || status === "expired") {
        return false;
      }
      // pending_payment: redirect to onboarding handled by template.tsx
      // past_due: grace period active — allow creation, banner shown globally

      const resourceMap: Record<
        "property" | "unit" | "user",
        "properties" | "units" | "seats"
      > = {
        property: "properties",
        unit: "units",
        user: "seats",
      };

      const key = resourceMap[resource];

      // Check if under limit
      return usage[key] < limits[key];
    };

    // Helper: Check if limit is reached
    const isLimitReached = (
      resource: "property" | "unit" | "user"
    ): boolean => {
      const resourceMap: Record<
        "property" | "unit" | "user",
        "properties" | "units" | "seats"
      > = {
        property: "properties",
        unit: "units",
        user: "seats",
      };

      const key = resourceMap[resource];
      return usage[key] >= limits[key];
    };

    // Helper: Get usage information for a resource
    const getUsageInfo = (
      resource: "property" | "unit" | "user"
    ): UsageInfo => {
      const resourceMap: Record<
        "property" | "unit" | "user",
        "properties" | "units" | "seats"
      > = {
        property: "properties",
        unit: "units",
        user: "seats",
      };

      const key = resourceMap[resource];
      const current = usage[key] || 0;
      const limit = limits[key] || 1;
      const remaining = Math.max(0, limit - current);
      const percentage = limit > 0 ? (current / limit) * 100 : 0;
      const isNearLimit = current >= limit * 0.8;

      return {
        current,
        limit,
        remaining,
        percentage,
        isNearLimit,
      };
    };

    // Helper: Show upgrade modal
    const showUpgradeModal = (reason: string) => {
      setModalReason(reason);
      setShowModal(true);
    };

    return {
      entitlements,
      limits,
      usage,
      status,
      isLoading,
      verification,
      isAccountLocked,
      paymentFlow,
      entitlementsLoading,
      hasFeature,
      canCreate,
      isLimitReached,
      getUsageInfo,
      showUpgradeModal,
    };
  }, [
    user,
    usageData,
    isLoading,
    error,
    entitlementsResp,
    entitlementsLoading,
  ]);

  const handleCloseModal = () => {
    setShowModal(false);
    // Clean up modal reason to prevent memory accumulation
    setModalReason("");
  };

  const handleViewPlans = () => {
    handleCloseModal();
    router.push(
      `/client/${client?.cuid}/account_settings?activeTab=subscription`
    );
  };

  const handleContactSales = () => {
    handleCloseModal();
    router.push("/contact-sales");
  };

  const isSuperAdminOrAdmin = permissions.isSuperAdmin || permissions.isAdmin;

  return (
    <EntitlementsContext.Provider value={value}>
      {children}

      <Modal
        isOpen={showModal}
        onClose={handleCloseModal}
        destroyOnHidden={true}
        title={isSuperAdminOrAdmin ? "Upgrade Required" : "Limit Reached"}
      >
        <div style={{ padding: "1.5rem", textAlign: "center" }}>
          <Icon
            name="bx-lock-alt"
            size="4rem"
            color="var(--secondary-color)"
            style={{ marginBottom: "1rem" }}
          />

          <h3 style={{ marginBottom: "1rem" }}>{modalReason}</h3>

          {isSuperAdminOrAdmin ? (
            <>
              <p style={{ marginBottom: "2rem", lineHeight: "1.6" }}>
                Upgrade your plan to unlock this feature and get access to more
                resources, advanced features, and priority support.
              </p>

              <div
                style={{
                  display: "flex",
                  gap: "1rem",
                  justifyContent: "center",
                  flexWrap: "wrap",
                }}
              >
                <Button
                  label="View Plans & Upgrade"
                  onClick={handleViewPlans}
                  className="btn-primary"
                  icon={<Icon name="bx-rocket" />}
                />
                <Button
                  label="Contact Sales"
                  onClick={handleContactSales}
                  className="btn-outline"
                  icon={<Icon name="bx-phone" />}
                />
              </div>

              <p
                style={{
                  marginTop: "1.5rem",
                  fontSize: "0.9rem",
                }}
              >
                Have questions? Our team is here to help you choose the right
                plan.
              </p>
            </>
          ) : (
            <>
              <p style={{ marginBottom: "2rem", lineHeight: "1.6" }}>
                Your organization has reached the limit for this resource.
                Please contact your account administrator to upgrade the plan.
              </p>

              <div
                style={{
                  display: "flex",
                  gap: "1rem",
                  justifyContent: "center",
                  flexWrap: "wrap",
                }}
              >
                <Button
                  label="Close"
                  onClick={handleCloseModal}
                  className="btn-default"
                />
              </div>

              <p
                style={{
                  marginTop: "1.5rem",
                  fontSize: "0.9rem",
                  color: "var(--text-muted)",
                }}
              >
                Contact your super admin or account owner to discuss upgrading
                your plan.
              </p>
            </>
          )}
        </div>
      </Modal>
    </EntitlementsContext.Provider>
  );
}

export function useEntitlements() {
  const context = useContext(EntitlementsContext);

  if (!context) {
    throw new Error(
      "useEntitlements must be used within an EntitlementsProvider"
    );
  }

  return context;
}

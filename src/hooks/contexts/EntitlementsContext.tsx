"use client";

import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { isUnlimited } from "@utils/planLimits";
import { salesEmailHref } from "@utils/helpers";
import { Modal } from "@components/FormElements";
import { Button } from "@components/FormElements";
import { useEntitlementsUsage } from "@hooks/useEntitlementsUsage";
import { useEntitlementsQuery } from "@hooks/useEntitlementsQuery";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import type { IdentitySessionStatus } from "@interfaces/client.interface";
import { UNLIMITED_PLAN_LIMIT, SUBSCRIPTION_STATUS } from "@utils/constants";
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
  remaining: number | null; // null when unlimited
  percentage: number;
  isNearLimit: boolean;
}

interface VerificationInfo {
  isVerified: boolean;
  requiresVerification: boolean;
  gracePeriodExpired: boolean;
  daysRemaining: number | null;
  // "bank_account": Paystack accounts are verified by adding their payout bank account
  method?: "identity" | "bank_account" | null;
  /** Where the identity check is: processing while Stripe reviews the document */
  status?: IdentitySessionStatus | null;
  /** Why the last identity check failed (Stripe's last_error.code) */
  lastError?: string | null;
  /** When adding properties and inviting users is blocked; null once verified */
  deadline?: string | null;
  accountCreatedAt: Date;
}

interface PaymentFlowInfo {
  requiresPayment: boolean;
  reason: string | null;
  gracePeriodEndsAt: string | null;
  daysUntilDowngrade: number | null;
}

interface ReportGenerationUsage {
  countThisPeriod: number;
  quota: number; // -1 = unlimited
  remaining: number | null; // null when unlimited
  percentUsed: number;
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
  reportGenerationUsage: ReportGenerationUsage | null;

  // Helpers
  hasFeature: (feature: string) => boolean;
  canCreate: (resource: "property" | "unit" | "user") => boolean;
  isLimitReached: (resource: "property" | "unit" | "user") => boolean;
  getUsageInfo: (resource: "property" | "unit" | "user") => UsageInfo;
  showUpgradeModal: (reason: string, type?: "upgrade" | "payment") => void;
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

const EntitlementsContext = createContext<EntitlementsContextValue | null>(
  null
);

interface EntitlementsProviderProps {
  children: ReactNode;
}

export function EntitlementsProvider({ children }: EntitlementsProviderProps) {
  const { user, client } = useAuth();
  const router = useRouter();
  const tUpgrade = useTranslations("common.upgrade");
  const permissions = useUnifiedPermissions();
  const [showModal, setShowModal] = useState(false);
  const [modalReason, setModalReason] = useState("");
  const [modalType, setModalType] = useState<"upgrade" | "payment">("upgrade");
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
    const status =
      user?.subscription?.plan?.status || SUBSCRIPTION_STATUS.INACTIVE;
    const verification = usageData?.verification || null;
    const isAccountLocked =
      (verification?.gracePeriodExpired && !verification?.isVerified) || false;
    const reportGenerationUsage = usageData?.reportGenerationUsage || null;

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

      if (
        status === SUBSCRIPTION_STATUS.INACTIVE ||
        status === SUBSCRIPTION_STATUS.EXPIRED
      ) {
        return false;
      }

      if (status === SUBSCRIPTION_STATUS.PENDING_PAYMENT) {
        return false;
      }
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

      return isUnlimited(limits[key]) || usage[key] < limits[key];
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
      if (isUnlimited(limits[key])) return false;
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
      if (isUnlimited(limits[key])) {
        return {
          current,
          limit: UNLIMITED_PLAN_LIMIT,
          remaining: null,
          percentage: 0,
          isNearLimit: false,
        };
      }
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
    const showUpgradeModal = (
      reason: string,
      type: "upgrade" | "payment" = "upgrade"
    ) => {
      setModalReason(reason);
      setModalType(type);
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
      reportGenerationUsage,
      hasFeature,
      canCreate,
      isLimitReached,
      getUsageInfo,
      showUpgradeModal,
    };
  }, [user, usageData, isLoading, entitlementsResp, entitlementsLoading]);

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
    window.location.href = salesEmailHref(tUpgrade("salesEmailSubjectPlan"));
  };

  const handleCompletePayment = () => {
    handleCloseModal();
    router.push("/subscription/onboarding");
  };

  const isSuperAdminOrAdmin = permissions.isSuperAdmin || permissions.isAdmin;

  return (
    <EntitlementsContext.Provider value={value}>
      {children}

      <Modal
        isOpen={showModal}
        onClose={handleCloseModal}
        destroyOnHidden={true}
        title={
          modalType === "payment"
            ? "Payment Required"
            : isSuperAdminOrAdmin
              ? "Upgrade Required"
              : "Limit Reached"
        }
      >
        <div className="entitlements-modal__body">
          <div
            className={`entitlements-modal__icon${modalType === "payment" ? " entitlements-modal__icon--payment" : ""}`}
          >
            <Icon
              name={modalType === "payment" ? "bx-credit-card" : "bx-lock-alt"}
            />
          </div>

          <h3 className="entitlements-modal__title">{modalReason}</h3>

          {modalType === "payment" ? (
            <>
              <p className="entitlements-modal__desc">
                Complete your payment to activate your subscription and start
                using all features included in your plan.
              </p>

              <div className="entitlements-modal__actions">
                <Button
                  label="Complete Payment"
                  onClick={handleCompletePayment}
                  className="btn-primary"
                  icon={<Icon name="bx-credit-card" />}
                />
                <Button
                  label="Close"
                  onClick={handleCloseModal}
                  className="btn-outline"
                />
              </div>
            </>
          ) : isSuperAdminOrAdmin ? (
            <>
              <p className="entitlements-modal__desc">
                Upgrade your plan to unlock this feature and get access to more
                resources, advanced features, and priority support.
              </p>

              <div className="entitlements-modal__actions">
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

              <p className="entitlements-modal__footnote">
                Have questions? Our team is here to help you choose the right
                plan.
              </p>
            </>
          ) : (
            <>
              <p className="entitlements-modal__desc">
                Your organization has reached the limit for this resource.
                Please contact your account administrator to upgrade the plan.
              </p>

              <div className="entitlements-modal__actions">
                <Button
                  label="Close"
                  onClick={handleCloseModal}
                  className="btn-default"
                />
              </div>

              <p className="entitlements-modal__footnote entitlements-modal__footnote--muted">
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

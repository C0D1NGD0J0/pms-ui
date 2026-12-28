"use client";

import { useTranslations } from "next-intl";
import { useEntitlements } from "@src/hooks/contexts";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

/**
 * How a plan feature's entry points (buttons, tabs, toggles, panels) should appear outside
 * the feature's own page:
 * - included → show and use it
 * - locked   → the plan lacks it and the viewer is an admin, who can upgrade: show it with
 *              a lock, and call promptUpgrade instead of the action
 * - neither  → hide it (staff, tenants, owners and vendors can't buy plans)
 *
 * `visible` is included || locked. Pages themselves are gated by FeatureGate.
 *
 * Exception: an add-on inside a feature the user already has (AI inspection analysis,
 * AI receipt scanning) uses `included` only — hidden, never shown locked, so the feature
 * they're using never looks broken. Add-ons are sold on the plans page instead.
 */
export const useFeatureAccess = (feature: string) => {
  const t = useTranslations("common.upgrade");
  const { hasFeature, showUpgradeModal, entitlementsLoading } =
    useEntitlements();
  const { isAdmin } = useUnifiedPermissions();

  const included = hasFeature(feature);
  // Don't flash locks while the plan is still loading
  const locked = !included && !entitlementsLoading && isAdmin;

  return {
    included,
    locked,
    visible: included || locked,
    promptUpgrade: () =>
      showUpgradeModal(
        t("message", { feature: t(`features.${feature}`) }),
        "upgrade"
      ),
  };
};

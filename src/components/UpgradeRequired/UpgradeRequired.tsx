"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { SALES_EMAIL } from "@utils/constants";
import { Button } from "@components/FormElements";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useGetSubscriptionPlans } from "@hooks/useGetSubscriptionPlans";
import type { ISubscriptionPlan } from "@interfaces/subscription.interface";

interface UpgradeRequiredProps {
  // Entitlement key (e.g. "facilityWallet"); lets the page name the plan that unlocks it
  featureKey?: string;
  showContactSales?: boolean;
  feature?: string;
  message?: string;
  title?: string;
}

/**
 * The cheapest plan above the current one that includes the feature, and the lines it
 * adds to the plan below it ("Everything in Growth" is implied, so it's dropped).
 */
export const findUnlockingPlan = (
  plans: ISubscriptionPlan[] | undefined,
  featureKey: string | undefined,
  currentPlanName: string | undefined
): { plan: ISubscriptionPlan; additions: string[] } | null => {
  if (!plans?.length || !featureKey) return null;

  const byOrder = [...plans].sort((a, b) => a.displayOrder - b.displayOrder);
  const currentOrder =
    byOrder.find((plan) => plan.planName === currentPlanName)?.displayOrder ??
    0;
  const plan = byOrder.find(
    (candidate) =>
      candidate.displayOrder > currentOrder &&
      candidate.entitlements?.[featureKey] === true
  );
  if (!plan) return null;

  const additions = plan.featureList.filter(
    (line) => !/^everything in /i.test(line)
  );
  return { plan, additions };
};

export const UpgradeRequired: React.FC<UpgradeRequiredProps> = ({
  featureKey,
  feature,
  title,
  message,
  showContactSales = true,
}) => {
  const t = useTranslations("common.upgrade");
  const router = useRouter();
  const { user } = useCurrentUser();
  const { data: plans } = useGetSubscriptionPlans(undefined, !!featureKey);

  const featureName = feature ?? t("thisFeature");
  const unlocking = findUnlockingPlan(
    plans,
    featureKey,
    user?.subscription?.plan?.name
  );

  const handleUpgrade = () => {
    router.push(
      `/client/${user?.client?.cuid}/account_settings?activeTab=subscription`
    );
  };

  const handleContactSales = () => {
    window.location.href = `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(
      t("salesEmailSubject", { feature: featureName })
    )}`;
  };

  return (
    <div className="upgrade-required">
      <div className="upgrade-required__container">
        <div className="upgrade-required__icon">
          <Icon name="bx-lock-alt" size="6rem" />
        </div>

        <h2 className="upgrade-required__title">
          {title ?? t("title", { feature: featureName })}
        </h2>

        <p className="upgrade-required__message">
          {unlocking
            ? t("includedIn", {
                feature: featureName,
                plan: unlocking.plan.name,
              })
            : (message ?? t("message", { feature: featureName }))}
        </p>

        {unlocking && unlocking.additions.length > 0 && (
          <div className="upgrade-required__features">
            <h3>{t("planAdds", { plan: unlocking.plan.name })}</h3>
            <ul>
              {unlocking.additions.map((line) => (
                <li key={line}>
                  <Icon name="bx-check" /> {line}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="upgrade-required__actions">
          <Button
            label={t("viewPlans")}
            onClick={handleUpgrade}
            className="btn-primary btn-lg"
          />

          {showContactSales && (
            <Button
              label={t("contactSales")}
              onClick={handleContactSales}
              className="btn-outline btn-lg"
            />
          )}
        </div>

        <p className="upgrade-required__note">{t("helpNote")}</p>
      </div>
    </div>
  );
};

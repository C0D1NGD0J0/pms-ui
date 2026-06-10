"use client";
import React from "react";
import { Banner } from "@components/Banner";
import { useEntitlements } from "@src/hooks/contexts";

interface UsageIndicatorProps {
  resource: "property" | "unit" | "user";
  showUpgradePrompt?: boolean;
  warningThreshold?: number; // Show warning when usage exceeds this % (default 80%)
}

export const UsageIndicator: React.FC<UsageIndicatorProps> = ({
  resource,
  showUpgradePrompt = true,
  warningThreshold = 80,
}) => {
  const { getUsageInfo, isLimitReached, showUpgradeModal } = useEntitlements();
  const usageInfo = getUsageInfo(resource);

  const { current, limit, remaining, percentage } = usageInfo;
  const isNearLimit = percentage >= warningThreshold;
  const isAtLimit = isLimitReached(resource);

  if (!isNearLimit && !isAtLimit) return null;

  const resourceLabels = {
    property: "Properties",
    unit: "Units",
    user: "Team Members",
  };

  const handleUpgradeClick = () => {
    const upgradeReasons = {
      property: "You've reached your property limit",
      unit: "You've reached your unit limit",
      user: "You've reached your team member limit",
    };
    showUpgradeModal(upgradeReasons[resource]);
  };

  const label = resourceLabels[resource];
  const actions = showUpgradePrompt
    ? [
        {
          label: isAtLimit ? "Upgrade Required" : "Upgrade Plan",
          onClick: handleUpgradeClick,
          variant: "primary" as const,
        },
      ]
    : [];

  if (isAtLimit) {
    return (
      <Banner
        type="error"
        icon="bx-block"
        title={`${label} limit reached`}
        description={`You've used all ${limit} available slots (${current} / ${limit}). Upgrade your plan to add more.`}
        actions={actions}
      />
    );
  }

  return (
    <Banner
      type="warning"
      icon="bx-error"
      title={`${label} nearing limit — ${remaining} remaining`}
      description={`You've used ${current} of ${limit} available slots. Consider upgrading before reaching the limit.`}
      actions={actions}
    />
  );
};

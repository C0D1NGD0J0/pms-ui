"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useEntitlements } from "@hooks/contexts";
import { CardGrid, Card } from "@components/Cards";
import { IAccountMetric } from "@interfaces/client.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

interface ComponentProps {
  accountStats: {
    totalUsers: number;
    planName?: string;
    planId?: string;
    isVerified: boolean;
    totalProperties: number;
  };
}

export function AccountOverview(props: ComponentProps) {
  const { accountStats } = props;
  const { isSuperAdmin } = useUnifiedPermissions();
  const { status: subStatus, getUsageInfo } = useEntitlements();

  const propUsage = getUsageInfo("property");
  const subColor =
    subStatus === "active"
      ? ("success" as const)
      : subStatus === "inactive" || subStatus === "expired"
        ? ("danger" as const)
        : ("warning" as const);

  const propColor =
    subStatus === "inactive" ||
    subStatus === "expired" ||
    propUsage.remaining === 0
      ? ("danger" as const)
      : propUsage.isNearLimit
        ? ("warning" as const)
        : ("success" as const);

  const accountMetrics: IAccountMetric[] = [
    {
      label: "Account Status",
      value: accountStats.isVerified ? "Verified" : "Unverified",
      description: "Account verification status",
      icon: <Icon name="bx-user-circle" />,
      color: accountStats.isVerified ? "success" : "danger",
    },
    {
      label: "Users",
      value: `${accountStats.totalUsers} User${
        accountStats.totalUsers !== 1 ? "s" : ""
      }`,
      description: "Total number of users",
      icon: <Icon name="bx-group" />,
    },
    ...(isSuperAdmin
      ? [
          {
            label: "Subscription",
            value: accountStats.planName
              ? accountStats.planName.charAt(0).toUpperCase() +
                accountStats.planName.slice(1) +
                " Plan"
              : "N/A Plan",
            description: "Subscription type",
            icon: <Icon name="bx-calendar-check" />,
            color: subColor,
          },
        ]
      : []),
    {
      label: "Properties",
      value: `${accountStats.totalProperties} Propert${
        accountStats.totalProperties !== 1 ? "ies" : "y"
      }`,
      description: "Total number of properties",
      icon: <Icon name="bx-home" />,
      color: propColor,
    },
  ];

  return (
    <CardGrid>
      {accountMetrics.map((metric, index) => (
        <Card
          key={index}
          label={metric.label}
          value={metric.value}
          icon={metric.icon}
          description={metric.description}
          color={metric.color}
        />
      ))}
    </CardGrid>
  );
}

"use client";

import React from "react";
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

  const accountMetrics: IAccountMetric[] = [
    {
      label: "Account Status",
      value: accountStats.isVerified ? "Verified" : "Unverified",
      description: "Account verification status",
      icon: <i className="bx bx-user-circle"></i>,
      color: accountStats.isVerified ? "success" : "danger",
    },
    {
      label: "Users",
      value: `${accountStats.totalUsers} User${
        accountStats.totalUsers !== 1 ? "s" : ""
      }`,
      description: "Total number of users",
      icon: <i className="bx bx-group"></i>,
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
            icon: <i className="bx bx-calendar-check"></i>,
            color: "revenue" as const,
          },
        ]
      : []),
    {
      label: "Properties",
      value: `${accountStats.totalProperties} Propert${
        accountStats.totalProperties !== 1 ? "ies" : "y"
      }`,
      description: "Total number of properties",
      icon: <i className="bx bx-home"></i>,
      color: "success",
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

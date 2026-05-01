"use client";

import React from "react";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface OverviewTabProps {
  tenant: any;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ tenant }) => {
  const formatDate = (dateString: string | Date) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "N/A";
    }
  };

  const activeLeases = tenant.tenantInfo?.activeLeases || [];
  const hasActiveLease = activeLeases.length > 0;
  const activeLease = activeLeases[0];

  const tenantInfoItems = [
    { icon: "bx-user", label: "Full Name", value: tenant.profile.fullName },
    { icon: "bx-envelope", label: "Email", value: tenant.profile.email },
    { icon: "bx-phone", label: "Phone", value: tenant.profile.phoneNumber },
    {
      icon: "bx-calendar",
      label: "Tenant Since",
      value: formatDate(tenant.joinedDate),
    },
  ];

  const leaseItems =
    hasActiveLease && activeLease
      ? [
          {
            icon: "bx-file-blank",
            label: "Lease Number",
            value: activeLease.leaseNumber || activeLease.luid,
          },
          {
            icon: "bx-check-circle",
            label: "Payment Status",
            value: tenant.tenantMetrics?.currentRentStatus,
          },
          {
            icon: "bx-trending-up",
            label: "On-Time Rate",
            value: `${tenant.tenantMetrics?.onTimePaymentRate || 0}%`,
          },
        ]
      : [];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Personal Information" }} />
        <PanelContent>
          <div className="info-list">
            {tenantInfoItems.map((item, i) => (
              <ListItem
                key={i}
                variant="info"
                icon={item.icon}
                title={item.label}
                subtitle={item.value || "N/A"}
              />
            ))}
          </div>
        </PanelContent>
      </Panel>
      {hasActiveLease && activeLease && (
        <Panel>
          <PanelHeader header={{ title: "Active Lease" }} />
          <PanelContent>
            <div className="info-list">
              {leaseItems.map((item, i) => (
                <ListItem
                  key={i}
                  variant="info"
                  icon={item.icon}
                  title={item.label}
                  subtitle={item.value || "N/A"}
                />
              ))}
            </div>
          </PanelContent>
        </Panel>
      )}
    </PanelsWrapper>
  );
};

OverviewTab.displayName = "OverviewTab";

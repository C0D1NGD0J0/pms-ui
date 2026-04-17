"use client";

import { use } from "react";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { useGetClientTenant } from "@users/tenants/hooks";

interface TenantDashboardLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantDashboardLogic({ params }: TenantDashboardLogicParams) {
  const { cuid, uid } = use(params);

  const { tenant, isLoading } = useGetClientTenant(cuid, uid, ["lease"]);

  const activeLeases = tenant?.tenantInfo?.activeLeases || [];
  const activeLease = activeLeases[0];
  const metrics = tenant?.tenantMetrics;

  const leaseInfoItems = activeLease
    ? [
        {
          icon: "bx-home",
          label: "Property",
          value: activeLease.propertyAddress || "N/A",
        },
        {
          icon: "bx-door-open",
          label: "Unit",
          value: activeLease.unitNumber || "N/A",
        },
        {
          icon: "bx-dollar-circle",
          label: "Monthly Rent",
          value: formatCurrency(activeLease.monthlyRent || 0),
        },
        {
          icon: "bx-calendar-check",
          label: "Lease Start",
          value: activeLease.startDate
            ? formatDate(String(activeLease.startDate), {
                displayFormat: "shortMonth",
              })
            : "N/A",
        },
        {
          icon: "bx-calendar-x",
          label: "Lease End",
          value: activeLease.endDate
            ? formatDate(String(activeLease.endDate), {
                displayFormat: "shortMonth",
              })
            : "N/A",
        },
        {
          icon: "bx-file",
          label: "Lease Number",
          value: activeLease.leaseNumber || activeLease.luid || "N/A",
        },
      ]
    : [];

  return {
    tenant,
    isLoading,
    activeLease,
    metrics,
    leaseInfoItems,
    firstName: tenant?.profile?.firstName || "Tenant",
  };
}

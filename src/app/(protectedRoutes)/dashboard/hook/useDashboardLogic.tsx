"use client";

import { useCurrentUser } from "@hooks/useCurrentUser";
import { formatCurrency } from "@utils/currencyMapper";

import { useDashboardStats } from "./useDashboardStats";

export function useDashboardLogic() {
  const { user } = useCurrentUser();
  const cuid = user?.client?.cuid ?? "";

  const { data: stats, isLoading, isError } = useDashboardStats(cuid);

  const today = new Date();
  const hour = today.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(today);

  // ── Row 1: key metrics ────────────────────────────────────────────────────

  const keyMetricCards = [
    {
      id: "properties",
      label: "Properties",
      value: stats?.properties.total ?? 0,
      icon: <i className="bx bx-building-house" />,
      subText: stats
        ? `${stats.properties.occupied} occupied · ${stats.properties.vacant} vacant`
        : undefined,
      href: `/properties/${cuid}`,
    },
    {
      id: "tenants",
      label: "Tenants",
      value: stats?.users.tenants ?? 0,
      icon: <i className="bx bx-group" />,
      subText: stats ? `${stats.users.staff} staff members` : undefined,
      href: `/users/${cuid}/tenants`,
    },
    {
      id: "service-requests",
      label: "Service Requests",
      value: stats?.maintenance.open ?? 0,
      icon: <i className="bx bxs-briefcase-alt" />,
      subText: stats
        ? `${stats.maintenance.inProgress} in progress`
        : undefined,
      href: `/service_requests/${cuid}`,
    },
    {
      id: "monthly-revenue",
      label: "Monthly Revenue",
      value: stats ? formatCurrency(stats.payments.monthRevenue) : "—",
      icon: <i className="bx bx-dollar-circle" />,
      subText: stats ? `${stats.payments.overdueCount} overdue` : undefined,
      href: `/payments/${cuid}`,
    },
  ];

  // ── Row 2: lease health ───────────────────────────────────────────────────

  const leaseHealthCards = [
    {
      id: "active-leases",
      label: "Active Leases",
      value: stats?.leases.leasesByStatus.active ?? 0,
      icon: <i className="bx bx-file-blank" />,
      subText: stats
        ? `${stats.leases.expiringIn30Days} expiring in 30 days`
        : undefined,
      href: `/leases/${cuid}`,
    },
    {
      id: "occupancy-rate",
      label: "Occupancy Rate",
      value: stats ? `${stats.properties.occupancyRate.toFixed(1)}%` : "—",
      icon: <i className="bx bx-home-circle" />,
      subText: stats
        ? `${stats.leases.occupancyRate.toFixed(1)}% lease occupancy`
        : undefined,
      href: `/properties/${cuid}`,
    },
    {
      id: "pending-payments",
      label: "Pending Payments",
      value: stats ? formatCurrency(stats.payments.pendingAmount) : "—",
      icon: <i className="bx bx-time-five" />,
      subText: stats
        ? `On-time rate: ${stats.payments.onTimeRate.toFixed(1)}%`
        : undefined,
      href: `/payments/${cuid}`,
    },
  ];

  // ── Charts ────────────────────────────────────────────────────────────────

  const priorityData = stats
    ? Object.entries(stats.maintenance.byPriority).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }))
    : [];

  const categoryData = stats
    ? Object.entries(stats.maintenance.byCategory).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }))
    : [];

  return {
    user,
    cuid,
    greeting,
    formattedDate,
    isLoading,
    isError,
    keyMetricCards,
    leaseHealthCards,
    priorityData,
    categoryData,
  };
}

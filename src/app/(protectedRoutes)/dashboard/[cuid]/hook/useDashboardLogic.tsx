"use client";

import { useCurrentUser } from "@hooks/useCurrentUser";
import { formatCurrency } from "@utils/currencyMapper";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

import { useDashboardStats } from "./useDashboardStats";

export function useDashboardLogic(cuid: string) {
  const { user } = useCurrentUser();
  const { isSuperAdmin } = useUnifiedPermissions();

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
      value: stats?.properties.propertyCount ?? stats?.properties.total ?? 0,
      icon: <i className="bx bx-building-house" />,
      subText: stats
        ? `${stats.properties.occupied} occupied · ${stats.properties.vacant} vacant`
        : undefined,
      href: `/properties/${cuid}`,
      color: "primary" as const,
    },
    {
      id: "tenants",

      label: "Tenants",
      value: stats?.users.tenants ?? 0,
      icon: <i className="bx bx-group" />,
      subText: stats
        ? `${stats.users.tenants === 1 ? "1 active tenant" : `${stats.users.tenants} active tenants`}`
        : undefined,
      href: `/users/${cuid}/tenants`,
      color: "info" as const,
    },
    {
      id: "staff",
      label: "Staff Members",
      value: stats?.users.staff ?? 0,
      icon: <i className="bx bx-id-card" />,
      subText: stats ? "Employees & managers" : undefined,
      href: `/users/${cuid}/staff`,
      color: "success" as const,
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
      color: "warning" as const,
    },
    {
      id: "monthly-revenue",
      label: "Monthly Revenue",
      value: stats ? formatCurrency(stats.payments.monthRevenue) : "—",
      icon: <i className="bx bx-dollar-circle" />,
      subText: stats ? `${stats.payments.overdueCount} overdue` : undefined,
      href: `/payments/${cuid}`,
      color: "revenue" as const,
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
      color: "info" as const,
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
      color: "primary" as const,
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
      color: "danger" as const,
    },
  ];

  // ── Charts ────────────────────────────────────────────────────────────────

  const staticPriorityData = [
    { name: "Urgent", value: 4 },
    { name: "High", value: 9 },
    { name: "Medium", value: 17 },
    { name: "Low", value: 6 },
  ];

  const staticCategoryData = [
    { name: "Plumbing", value: 12 },
    { name: "Electrical", value: 8 },
    { name: "Hvac", value: 6 },
    { name: "Appliance", value: 5 },
    { name: "General", value: 4 },
    { name: "Structural", value: 1 },
  ];

  const priorityMapped = stats
    ? Object.entries(stats.maintenance.byPriority).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }))
    : [];
  const priorityData =
    priorityMapped.length > 0 ? priorityMapped : staticPriorityData;

  const categoryMapped = stats
    ? Object.entries(stats.maintenance.byCategory).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }))
    : [];
  const categoryData =
    categoryMapped.length > 0 ? categoryMapped : staticCategoryData;

  const subscription = user?.subscription ?? null;
  const paymentProcessor = isSuperAdmin
    ? (user?.paymentProcessor ?? null)
    : null;

  return {
    user,
    cuid,
    greeting,
    formattedDate,
    isLoading,
    isError,
    isSuperAdmin,
    subscription,
    paymentProcessor,
    keyMetricCards,
    leaseHealthCards,
    priorityData,
    categoryData,
  };
}

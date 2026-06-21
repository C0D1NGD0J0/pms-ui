"use client";

import { Icon } from "@components/Icon";
import { useQuery } from "@tanstack/react-query";
import { useEntitlements } from "@hooks/contexts";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { formatCurrency } from "@utils/currencyMapper";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { maintenanceService, rawToListItem } from "@services/maintenance";
import type { MaintenanceListItem } from "@interfaces/maintenanceRequest.interface";

import { useDashboardStats } from "./useDashboardStats";

export function useDashboardLogic(cuid: string) {
  const { user } = useCurrentUser();
  const { isSuperAdmin, isStaff } = useUnifiedPermissions();
  const { getUsageInfo, status: subStatus, hasFeature } = useEntitlements();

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

  const propUsage = getUsageInfo("property");
  const seatUsage = getUsageInfo("user");
  const subInactive = subStatus === "inactive" || subStatus === "expired";

  const keyMetricCards = [
    {
      id: "properties",
      label: "Properties",
      value: stats?.properties.propertyCount ?? stats?.properties.total ?? 0,
      icon: <Icon name="bx-building-house" />,
      subText: stats
        ? `${stats.properties.occupied} occupied · ${stats.properties.vacant} vacant`
        : undefined,
      href: `/properties/${cuid}`,
      color:
        subInactive || propUsage.remaining === 0
          ? ("danger" as const)
          : propUsage.isNearLimit
            ? ("warning" as const)
            : ("primary" as const),
    },
    {
      id: "tenants",
      label: "Tenants",
      value: stats?.users.tenants ?? 0,
      icon: <Icon name="bx-group" />,
      subText: stats
        ? `${stats.users.tenants === 1 ? "1 active tenant" : `${stats.users.tenants} active tenants`}`
        : undefined,
      href: `/users/${cuid}/tenants`,
      color:
        (stats?.users.tenants ?? 0) === 0
          ? ("default" as const)
          : ("info" as const),
    },
    {
      id: "staff",
      label: "Staff Members",
      value: stats?.users.staff ?? 0,
      icon: <Icon name="bx-id-card" />,
      subText: stats ? "Employees & managers" : undefined,
      href: `/users/${cuid}/staff`,
      color:
        seatUsage.remaining === 0
          ? ("danger" as const)
          : seatUsage.isNearLimit
            ? ("warning" as const)
            : ("success" as const),
    },
    {
      id: "service-requests",
      label: "Service Requests",
      value: stats
        ? (stats.maintenance.pending ?? 0) +
          (stats.maintenance.open ?? 0) +
          (stats.maintenance.assigned ?? 0) +
          (stats.maintenance.inProgress ?? 0) +
          (stats.maintenance.awaitingInvoice ?? 0)
        : 0,
      icon: <Icon name="bxs-briefcase-alt" />,
      subText: stats
        ? `${(stats.maintenance.inProgress ?? 0) + (stats.maintenance.awaitingInvoice ?? 0)} active`
        : undefined,
      href: `/service_requests/${cuid}`,
      color: !hasFeature("MaintenanceRequestService")
        ? ("danger" as const)
        : (stats?.maintenance.pending ?? 0) +
              (stats?.maintenance.open ?? 0) +
              (stats?.maintenance.assigned ?? 0) +
              (stats?.maintenance.inProgress ?? 0) +
              (stats?.maintenance.awaitingInvoice ?? 0) ===
            0
          ? ("success" as const)
          : ("warning" as const),
    },
    {
      id: "monthly-revenue",
      label: "Monthly Revenue",
      value: stats ? formatCurrency(stats.payments.monthRevenue) : "—",
      icon: <Icon name="bx-dollar-circle" />,
      subText: stats ? `${stats.payments.overdueCount} overdue` : undefined,
      href: `/payments/${cuid}`,
      color:
        (stats?.payments.overdueCount ?? 0) > 5
          ? ("danger" as const)
          : (stats?.payments.overdueCount ?? 0) > 0
            ? ("warning" as const)
            : ("revenue" as const),
    },
  ];

  // ── Row 2: lease health ───────────────────────────────────────────────────

  const occupancyRate = stats?.properties.occupancyRate ?? 0;
  const overdueCount = stats?.payments.overdueCount ?? 0;
  const pendingAmount = stats?.payments.pendingAmount ?? 0;

  const leaseHealthCards = [
    {
      id: "active-leases",
      label: "Active Leases",
      value: stats?.leases.leasesByStatus.active ?? 0,
      icon: <Icon name="bx-file-blank" />,
      subText: stats
        ? `${stats.leases.expiringIn30Days} expiring in 30 days`
        : undefined,
      href: `/leases/${cuid}`,
      color:
        (stats?.leases.expiringIn30Days ?? 0) > 0
          ? ("warning" as const)
          : (stats?.leases.leasesByStatus.active ?? 0) > 0
            ? ("info" as const)
            : ("default" as const),
    },
    {
      id: "occupancy-rate",
      label: "Occupancy Rate",
      value: stats ? `${occupancyRate.toFixed(1)}%` : "—",
      icon: <Icon name="bx-home-circle" />,
      subText: stats
        ? `${stats.leases.occupancyRate.toFixed(1)}% lease occupancy`
        : undefined,
      href: `/properties/${cuid}`,
      color:
        occupancyRate >= 90
          ? ("success" as const)
          : occupancyRate >= 50
            ? ("warning" as const)
            : occupancyRate > 0
              ? ("danger" as const)
              : ("default" as const),
    },
    {
      id: "pending-payments",
      label: "Pending Payments",
      value: stats ? formatCurrency(pendingAmount) : "—",
      icon: <Icon name="bx-time-five" />,
      subText: stats
        ? `On-time rate: ${stats.payments.onTimeRate.toFixed(1)}%`
        : undefined,
      href: `/payments/${cuid}`,
      color:
        overdueCount > 0
          ? ("danger" as const)
          : pendingAmount > 0
            ? ("warning" as const)
            : ("success" as const),
    },
  ];

  // ── Recent service requests ───────────────────────────────────────────────

  const { data: recentMRsData, isLoading: recentMRsLoading } = useQuery({
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, { limit: 7 }),
    queryFn: () => maintenanceService.listRequests(cuid, { limit: 7 }),
    enabled: !!cuid,
    throwOnError: false,
  });

  const recentMRs: MaintenanceListItem[] = (
    recentMRsData?.data?.items ?? []
  ).map(rawToListItem);

  // ── Static messages (messaging not yet implemented) ───────────────────────

  const staticMessages = [
    {
      id: "1",
      from: "Sarah Johnson",
      subject: "Lease renewal inquiry",
      preview: "Hi, I wanted to ask about renewing my lease...",
      date: "2026-05-06",
      unread: true,
    },
    {
      id: "2",
      from: "Marcus Williams",
      subject: "Maintenance follow-up",
      preview: "Just checking in on the plumbing repair status...",
      date: "2026-05-05",
      unread: true,
    },
    {
      id: "3",
      from: "Priya Patel",
      subject: "Move-out notice",
      preview: "I am writing to give 30 days notice of my intent...",
      date: "2026-05-04",
      unread: false,
    },
    {
      id: "4",
      from: "David Chen",
      subject: "Parking spot request",
      preview: "Would it be possible to reserve an additional...",
      date: "2026-05-03",
      unread: false,
    },
    {
      id: "5",
      from: "Emily Torres",
      subject: "Payment confirmation",
      preview: "Just confirming my rent payment was received...",
      date: "2026-05-02",
      unread: false,
    },
  ];

  const subscription = user?.subscription ?? null;
  const { paymentFlow } = useEntitlements();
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
    isStaff,
    stats,
    subscription,
    paymentFlow,
    paymentProcessor,
    keyMetricCards,
    leaseHealthCards,
    recentMRs,
    recentMRsLoading,
    staticMessages,
  };
}

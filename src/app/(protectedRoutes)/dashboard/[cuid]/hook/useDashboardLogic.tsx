"use client";

import { Icon } from "@components/Icon";
import { leaseService } from "@services/lease";
import { useQuery } from "@tanstack/react-query";
import { useEntitlements } from "@hooks/contexts";
import { useTranslations, useLocale } from "next-intl";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { formatCurrency } from "@utils/currencyMapper";
import { guestPassService } from "@services/guestPass";
import type { Lease } from "@interfaces/lease.interface";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { maintenanceService, rawToListItem } from "@services/maintenance";
import { MAINTENANCE_QUERY_KEYS, LEASE_QUERY_KEYS } from "@utils/constants";
import type { MaintenanceListItem } from "@interfaces/maintenanceRequest.interface";
import type {
  PendingVacateRequest,
  ActiveOffboarding,
} from "@interfaces/offboarding.interface";

import { useDashboardStats } from "./useDashboardStats";

export function useDashboardLogic(cuid: string) {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const { user } = useCurrentUser();
  const { isSuperAdmin, isStaff } = useUnifiedPermissions();
  const { getUsageInfo, status: subStatus, hasFeature } = useEntitlements();

  const { data: stats, isLoading, isError } = useDashboardStats(cuid);

  const today = new Date();
  const hour = today.getHours();
  const greeting =
    hour < 12
      ? t("greetingMorning")
      : hour < 18
        ? t("greetingAfternoon")
        : t("greetingEvening");

  const formattedDate = new Intl.DateTimeFormat(locale, {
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
      label: t("cards.properties"),
      value: stats?.properties.propertyCount ?? stats?.properties.total ?? 0,
      icon: <Icon name="bx-building-house" />,
      subText: stats
        ? `${t("sub.occupied", { count: stats.properties.occupied })} · ${t("sub.vacant", { count: stats.properties.vacant })}`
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
      label: t("cards.tenants"),
      value: stats?.users.tenants ?? 0,
      icon: <Icon name="bx-group" />,
      subText: stats
        ? stats.users.tenants === 1
          ? t("sub.activeTenant")
          : t("sub.activeTenants", { count: stats.users.tenants })
        : undefined,
      href: `/users/${cuid}/tenants`,
      color:
        (stats?.users.tenants ?? 0) === 0
          ? ("default" as const)
          : ("info" as const),
    },
    {
      id: "staff",
      label: t("cards.staffMembers"),
      value: stats?.users.staff ?? 0,
      icon: <Icon name="bx-id-card" />,
      subText: stats ? t("sub.employeesManagers") : undefined,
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
      label: t("cards.serviceRequests"),
      value: stats
        ? (stats.maintenance.pending ?? 0) +
          (stats.maintenance.open ?? 0) +
          (stats.maintenance.assigned ?? 0) +
          (stats.maintenance.inProgress ?? 0) +
          (stats.maintenance.awaitingInvoice ?? 0)
        : 0,
      icon: <Icon name="bxs-briefcase-alt" />,
      subText: stats
        ? t("sub.active", {
            count:
              (stats.maintenance.inProgress ?? 0) +
              (stats.maintenance.awaitingInvoice ?? 0),
          })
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
      id: "inspections",
      label: t("cards.inspections"),
      value: stats?.inspections?.activeCount ?? 0,
      icon: <Icon name="bx-search-alt" />,
      subText: stats?.inspections
        ? `${stats.inspections.scheduled ?? 0} scheduled`
        : undefined,
      href: `/inspections/${cuid}`,
      color:
        (stats?.inspections?.activeCount ?? 0) === 0
          ? ("success" as const)
          : ("info" as const),
    },
    {
      id: "monthly-revenue",
      label: t("cards.monthlyRevenue"),
      value: stats ? formatCurrency(stats.payments.monthRevenue) : "—",
      icon: <Icon name="bx-dollar-circle" />,
      subText: stats
        ? t("sub.overdue", { count: stats.payments.overdueCount })
        : undefined,
      href: `/payments/${cuid}`,
      color:
        (stats?.payments.overdueCount ?? 0) > 5
          ? ("danger" as const)
          : (stats?.payments.overdueCount ?? 0) > 0
            ? ("warning" as const)
            : ("revenue" as const),
    },
    {
      id: "month-expenses",
      label: t("cards.monthExpenses"),
      value: stats ? formatCurrency(stats.expenses?.monthExpenses ?? 0) : "—",
      icon: <Icon name="bx-wallet" />,
      subText: stats
        ? `${stats.expenses?.totalCount ?? 0} total records`
        : undefined,
      href: `/payments/${cuid}`,
      color: "warning" as const,
    },
    {
      id: "net-income",
      label: t("cards.netIncome"),
      value: stats ? formatCurrency(stats.expenses?.netIncome ?? 0) : "—",
      icon: <Icon name="bx-trending-up" />,
      subText: stats ? "Revenue minus expenses" : undefined,
      href: `/payments/${cuid}`,
      color:
        (stats?.expenses?.netIncome ?? 0) < 0
          ? ("danger" as const)
          : ("success" as const),
    },
  ];

  // ── Row 2: lease health ───────────────────────────────────────────────────

  const occupancyRate = stats?.properties.occupancyRate ?? 0;
  const overdueCount = stats?.payments.overdueCount ?? 0;
  const pendingAmount = stats?.payments.pendingAmount ?? 0;

  const leaseHealthCards = [
    {
      id: "active-leases",
      label: t("cards.activeLeases"),
      value: stats?.leases.leasesByStatus.active ?? 0,
      icon: <Icon name="bx-file-blank" />,
      subText: stats
        ? t("sub.expiringInDays", { count: stats.leases.expiringIn30Days })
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
      label: t("cards.occupancyRate"),
      value: stats ? `${occupancyRate.toFixed(1)}%` : "—",
      icon: <Icon name="bx-home-circle" />,
      subText: stats
        ? t("sub.leaseOccupancy", {
            rate: stats.leases.occupancyRate.toFixed(1),
          })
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
      label: t("cards.pendingPayments"),
      value: stats ? formatCurrency(pendingAmount) : "—",
      icon: <Icon name="bx-time-five" />,
      subText: stats
        ? t("sub.onTimeRate", {
            rate: stats.payments.onTimeRate.toFixed(1),
          })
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

  // ── Guest pass stats (for security staff dashboard) ──────────────────────

  const hasGP = hasFeature("guestPassService");
  const { data: gpStatsData } = useQuery({
    queryKey: [`/guest-passes/${cuid}/stats`],
    queryFn: () => guestPassService.getStats(cuid),
    enabled: !!cuid && isStaff && hasGP,
    staleTime: 60_000,
  });

  const gpStats = gpStatsData?.data ?? null;

  // ── Expiring leases (next 30 days) ────────────────────────────────────────

  const { data: expiringLeasesData, isLoading: expiringLeasesLoading } =
    useQuery({
      queryKey: LEASE_QUERY_KEYS.getExpiringLeases(cuid, 30),
      queryFn: () => leaseService.getExpiringLeases(cuid, 30),
      enabled: !!cuid && !isStaff,
      staleTime: 5 * 60 * 1000,
    });

  const expiringLeases: Lease[] =
    (expiringLeasesData as { data?: Lease[] } | undefined)?.data ?? [];

  const { data: pendingVacateData, isLoading: pendingVacateLoading } = useQuery(
    {
      queryKey: LEASE_QUERY_KEYS.getPendingVacateRequests(cuid),
      queryFn: () => leaseService.getPendingVacateRequests(cuid),
      enabled: !!cuid && !isStaff,
      staleTime: 5 * 60 * 1000,
    }
  );
  const pendingVacateRequests: PendingVacateRequest[] =
    (pendingVacateData as { data?: PendingVacateRequest[] } | undefined)
      ?.data ?? [];

  const { data: activeOffboardingsData, isLoading: activeOffboardingsLoading } =
    useQuery({
      queryKey: LEASE_QUERY_KEYS.getActiveOffboardings(cuid),
      queryFn: () => leaseService.getActiveOffboardings(cuid),
      enabled: !!cuid && !isStaff,
      staleTime: 5 * 60 * 1000,
    });
  const activeOffboardings: ActiveOffboarding[] =
    (activeOffboardingsData as { data?: ActiveOffboarding[] } | undefined)
      ?.data ?? [];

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

  const department = user?.employeeInfo?.department || "";

  return {
    user,
    cuid,
    greeting,
    formattedDate,
    isLoading,
    isError,
    isSuperAdmin,
    isStaff,
    department,
    stats,
    subscription,
    paymentFlow,
    paymentProcessor,
    keyMetricCards,
    leaseHealthCards,
    recentMRs,
    recentMRsLoading,
    staticMessages,
    hasGuestPassFeature: hasFeature("guestPassService"),
    gpStats,
    expiringLeases,
    expiringLeasesLoading,
    pendingVacateRequests,
    pendingVacateLoading,
    activeOffboardings,
    activeOffboardingsLoading,
  };
}

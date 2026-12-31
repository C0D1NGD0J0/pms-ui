"use client";

import Link from "next/link";
import { TourId } from "@src/tours";
import { useAuth } from "@src/store";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTour } from "@hooks/useTour";
import { LEASE_STATUS } from "@utils/constants";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { getDaysUntilExpiry } from "@utils/leaseHelpers";
import { renderTruncatedText } from "@src/components/Utils";
import { LeaseListItem } from "@src/interfaces/lease.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";

import { useGetLeaseStats, useGetAllLeases } from "../../hooks";

/** One total per lease currency, each in its own symbol ("—" when there's no rent yet). */
export const formatMonthlyRentTotals = (
  totals: { currency: string; total: number }[] = []
): string =>
  totals
    .filter((entry) => entry.total > 0)
    .map((entry) => formatCurrency(entry.total, entry.currency))
    .join(" + ") || "—";

export function useLeasesListLogic() {
  const { user } = useAuth();
  const permissions = useUnifiedPermissions();
  const cuid = user?.client?.cuid || "";

  const {
    leases,
    totalCount,
    isLoading,
    pagination,
    filters,
    filterOptions,
    handleSortDirectionChange,
    handlePageChange,
    handleFilterChange,
    handleSearch,
  } = useGetAllLeases(cuid);

  const { data: statsData } = useGetLeaseStats(cuid);

  const insightData = useMemo(() => {
    if (!statsData) {
      return [
        {
          id: "active-leases",
          title: "Active Leases",
          value: 0,
          icon: <Icon name="bx-file-blank" />,
          color: "success" as const,
        },
        {
          id: "expiring-soon",
          title: "Expiring Soon",
          value: 0,
          icon: <Icon name="bx-calendar-x" />,
          description: <span>Next 30 days</span>,
          color: "warning" as const,
        },
        {
          id: "total-monthly-rent",
          title: "Total Monthly Rent",
          value: "$0",
          icon: <Icon name="bx-dollar-circle" />,
          color: "revenue" as const,
        },
        {
          id: "occupancy-rate",
          title: "Occupancy Rate",
          value: "0%",
          icon: <Icon name="bx-home-circle" />,
          color: "revenue" as const,
        },
      ];
    }

    return [
      {
        id: "active-leases",
        title: "Active Leases",
        value: statsData.data?.leasesByStatus?.active || 0,
        icon: <Icon name="bx-file-blank" />,
        color: "success" as const,
      },
      {
        id: "expiring-soon",
        title: "Expiring Soon",
        value: statsData.data?.expiringIn30Days || 0,
        icon: <Icon name="bx-calendar-x" />,
        description: <span>Next 30 days</span>,
        color: "warning" as const,
      },
      {
        id: "total-monthly-rent",
        title: "Total Monthly Rent",
        value: formatMonthlyRentTotals(statsData.data?.monthlyRentByCurrency),
        icon: <Icon name="bx-dollar-circle" />,
        color: "revenue" as const,
      },
      {
        id: "occupancy-rate",
        title: "Occupancy Rate",
        value: `${statsData.data?.occupancyRate?.toFixed(1) || 0}%`,
        icon: <Icon name="bx-home-circle" />,
        color: "revenue" as const,
      },
    ];
  }, [statsData]);

  const leaseColumns = useMemo(
    () => [
      {
        title: "Lease #",
        dataIndex: "luid",
        render: (luid: string) => renderTruncatedText(luid, "150px"),
      },
      {
        title: "Property",
        dataIndex: "propertyAddress",
        key: "propertyAddress",
        sorter: (a: LeaseListItem, b: LeaseListItem) => {
          return a.propertyAddress.localeCompare(b.propertyAddress);
        },
        render: (address: string) => renderTruncatedText(address, "250px"),
      },
      {
        title: "Start Date",
        dataIndex: "startDate",
        key: "startDate",
        sorter: (a: LeaseListItem, b: LeaseListItem) => {
          const dateA = new Date(a.startDate).getTime();
          const dateB = new Date(b.startDate).getTime();
          return dateA - dateB;
        },
        render: (startDate: any) => {
          return formatDate(startDate, { displayFormat: "shortMonth" });
        },
      },
      {
        title: "End Date",
        dataIndex: "endDate",
        key: "endDate",
        render: (endDate: string) => {
          return formatDate(endDate, { displayFormat: "shortMonth" });
        },
      },
      {
        title: "Monthly Rent",
        dataIndex: "rentAmount",
        render: (rentAmount: number, record: LeaseListItem) => {
          return formatCurrency(rentAmount, record.currency || "USD");
        },
      },
      {
        title: "Status",
        dataIndex: "status",
        render: (status: string, record: LeaseListItem) => {
          let statusClass = "muted";

          switch (status) {
            case LEASE_STATUS.ACTIVE:
              statusClass = "success";
              break;
            case LEASE_STATUS.PENDING_SIGNATURE:
              statusClass = "warning";
              break;
            case LEASE_STATUS.DRAFT:
              statusClass = "primary";
              break;
            case LEASE_STATUS.EXPIRED:
            case LEASE_STATUS.TERMINATED:
            case LEASE_STATUS.CANCELLED:
              statusClass = "danger";
              break;
          }

          const displayStatus = status.replace(/_/g, " ");
          const daysLeft = record.endDate
            ? getDaysUntilExpiry(record.endDate)
            : null;
          const expiringSoon =
            record.status === LEASE_STATUS.ACTIVE &&
            daysLeft != null &&
            daysLeft >= 0 &&
            daysLeft <= 30;

          return (
            <div className="status-cell">
              <span className={`status ${statusClass}`}>{displayStatus}</span>
              {expiringSoon && (
                <span className="status-expiring-tag">
                  <i className="bx bx-time-five" />
                  {daysLeft <= 0 ? "Expired" : `${daysLeft}d left`}
                </span>
              )}
            </div>
          );
        },
      },
      {
        title: "Actions",
        dataIndex: "luid",
        render: (luid: string, record: LeaseListItem) => (
          <div className="action-icons">
            {record.status !== LEASE_STATUS.DRAFT_RENEWAL && (
              <Link
                href={`/leases/${cuid}/${luid}`}
                className="action-icon view-icon"
                title="View Lease"
              >
                <Icon name="bx-show" />
              </Link>
            )}
            {permissions.isManagerOrAbove &&
              permissions.isSubscriptionActive && (
                <>
                  <Link
                    href={`/leases/${cuid}/${luid}/edit`}
                    className="action-icon edit-icon"
                    title="Edit Lease"
                  >
                    <Icon name="bx-edit" />
                  </Link>
                  {record.status === LEASE_STATUS.ACTIVE && (
                    <Link
                      href={`/leases/${cuid}/new?duplicate=${luid}`}
                      className="action-icon duplicate-icon"
                      title="Duplicate Lease"
                    >
                      <Icon name="bx-copy" />
                    </Link>
                  )}
                </>
              )}
          </div>
        ),
      },
    ],
    [cuid, permissions.isManagerOrAbove, permissions.isSubscriptionActive]
  );

  useTour(TourId.LEASE_PAYMENTS, { waitForSelector: ".page-header" });

  return {
    cuid,
    leases,
    totalCount,
    isLoading,
    pagination,
    filters,
    filterOptions,
    handleSortDirectionChange,
    handlePageChange,
    handleFilterChange,
    handleSearch,
    insightData,
    leaseColumns,
    isSubscriptionActive: permissions.isSubscriptionActive,
    canCreateLease:
      permissions.isManagerOrAbove ||
      (permissions.isStaff && permissions.inDepartment(["management"])),
  };
}

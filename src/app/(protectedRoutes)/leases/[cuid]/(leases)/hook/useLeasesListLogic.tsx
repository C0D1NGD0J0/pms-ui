"use client";

import Link from "next/link";
import { useAuth } from "@src/store";
import React, { useMemo } from "react";
import { LEASE_STATUS } from "@utils/constants";
import { formatCurrency } from "@utils/currencyMapper";
import { renderTruncatedText } from "@src/components/Utils";
import { LeaseListItem } from "@src/interfaces/lease.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";

import { useGetLeaseStats, useGetAllLeases } from "../../hooks";

export function useLeasesListLogic() {
  const { user, client } = useAuth();
  const permissions = useUnifiedPermissions();
  const cuid = user?.client?.cuid || "";
  const currency = (client as any)?.settings?.currency || "USD";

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
          icon: <i className="bx bx-file-blank"></i>,
          color: "success" as const,
        },
        {
          id: "expiring-soon",
          title: "Expiring Soon",
          value: 0,
          icon: <i className="bx bx-calendar-x"></i>,
          description: <span>Next 30 days</span>,
          color: "warning" as const,
        },
        {
          id: "total-monthly-rent",
          title: "Total Monthly Rent",
          value: "$0",
          icon: <i className="bx bx-dollar-circle"></i>,
          color: "revenue" as const,
        },
        {
          id: "occupancy-rate",
          title: "Occupancy Rate",
          value: "0%",
          icon: <i className="bx bx-home-circle"></i>,
          color: "revenue" as const,
        },
      ];
    }

    return [
      {
        id: "active-leases",
        title: "Active Leases",
        value: statsData.data?.leasesByStatus?.active || 0,
        icon: <i className="bx bx-file-blank"></i>,
        color: "success" as const,
      },
      {
        id: "expiring-soon",
        title: "Expiring Soon",
        value: statsData.data?.expiringIn30Days || 0,
        icon: <i className="bx bx-calendar-x"></i>,
        description: <span>Next 30 days</span>,
        color: "warning" as const,
      },
      {
        id: "total-monthly-rent",
        title: "Total Monthly Rent",
        value: formatCurrency(statsData.data?.totalMonthlyRent || 0, currency),
        icon: <i className="bx bx-dollar-circle"></i>,
        color: "revenue" as const,
      },
      {
        id: "occupancy-rate",
        title: "Occupancy Rate",
        value: `${statsData.data?.occupancyRate?.toFixed(1) || 0}%`,
        icon: <i className="bx bx-home-circle"></i>,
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
          return new Date(startDate).toLocaleDateString();
        },
      },
      {
        title: "End Date",
        dataIndex: "endDate",
        key: "endDate",
        render: (endDate: string) => {
          return new Date(endDate).toLocaleDateString();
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
        render: (status: string) => {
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
          return (
            <span className={`status ${statusClass}`}>{displayStatus}</span>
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
                <i className="bx bx-show"></i>
              </Link>
            )}
            {permissions.isManagerOrAbove && (
              <>
                <Link
                  href={`/leases/${cuid}/${luid}/edit`}
                  className="action-icon edit-icon"
                  title="Edit Lease"
                >
                  <i className="bx bx-edit"></i>
                </Link>
                {record.status === LEASE_STATUS.ACTIVE && (
                  <Link
                    href={`/leases/${cuid}/new?duplicate=${luid}`}
                    className="action-icon duplicate-icon"
                    title="Duplicate Lease"
                  >
                    <i className="bx bx-copy"></i>
                  </Link>
                )}
              </>
            )}
          </div>
        ),
      },
    ],
    [cuid, permissions.isManagerOrAbove]
  );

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
  };
}

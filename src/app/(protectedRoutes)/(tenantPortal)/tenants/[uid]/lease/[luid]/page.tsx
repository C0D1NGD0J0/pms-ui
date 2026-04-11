"use client";

import Link from "next/link";
import React, { use } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { leaseService } from "@services/lease";
import { StatusBadge } from "@components/Badge";
import { useQuery } from "@tanstack/react-query";
import { formatDate } from "@utils/dateFormatter";
import { LEASE_QUERY_KEYS } from "@utils/constants";
import { PageHeader } from "@components/PageElements/Header";
import { PanelsWrapper, PanelContent, PanelHeader, Panel } from "@components/Panel";
import {
  LeaseFinancialSummary,
  LeasePropertyDetail,
  LeaseTenantDetail,
  LeaseUnitDetails,
  LeaseStatusEnum,
  LeaseDetailData,
  LeaseTypeEnum,
} from "@interfaces/lease.interface";

// ── Types ─────────────────────────────────────────────────────────────────────

interface TenantLeaseDetailPageProps {
  params: Promise<{ uid: string; luid: string }>;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_BADGE_MAP: Record<
  LeaseStatusEnum,
  {
    status:
      | "active"
      | "inactive"
      | "warning"
      | "in-progress"
      | "completed"
      | "error";
    label: string;
  }
> = {
  [LeaseStatusEnum.ACTIVE]: { status: "active", label: "Active" },
  [LeaseStatusEnum.PENDING_SIGNATURE]: {
    status: "warning",
    label: "Pending Signature",
  },
  [LeaseStatusEnum.DRAFT]: { status: "inactive", label: "Draft" },
  [LeaseStatusEnum.DRAFT_RENEWAL]: {
    status: "in-progress",
    label: "Draft Renewal",
  },
  [LeaseStatusEnum.EXPIRED]: { status: "completed", label: "Expired" },
  [LeaseStatusEnum.TERMINATED]: { status: "error", label: "Terminated" },
  [LeaseStatusEnum.CANCELLED]: { status: "error", label: "Cancelled" },
};

const formatCurrency = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    (cents || 0) / 100
  );

const formatLeaseType = (type: LeaseTypeEnum) =>
  type === LeaseTypeEnum.MONTH_TO_MONTH ? "Month-to-Month" : "Fixed Term";

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="detail-row">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value ?? "—"}</span>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TenantLeaseDetailPage({
  params,
}: TenantLeaseDetailPageProps) {
  const { uid, luid } = use(params);
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  const { data, isLoading, isError } = useQuery({
    enabled: !!cuid && !!luid,
    queryKey: LEASE_QUERY_KEYS.getLeaseByLuid(cuid, luid),
    queryFn: () =>
      leaseService.getLeaseByLuid(cuid, luid, {
        meta: { includeFormattedData: true },
      }),
  });

  if (isLoading) {
    return <Loading description="Loading lease details..." size="regular" />;
  }

  if (isError || !data?.data?.lease) {
    return (
      <div className="page tenant-portal-lease-detail">
        <PageHeader
          title="Lease Details"
          withBreadcrumb={false}
          headerBtn={
            <Link
              href={`/tenants/${uid}/lease`}
              className="btn btn-secondary"
            >
              <i className="bx bx-arrow-back" /> Back to Leases
            </Link>
          }
        />
        <div className="page-content">
          <div className="detail-empty-state">
            <i className="bx bx-error-circle" />
            <h3>Lease not found</h3>
            <p>This lease could not be loaded. Please try again.</p>
          </div>
        </div>
      </div>
    );
  }

  const { lease, property, unit, tenant, financialSummary } = data.data as {
    lease: LeaseDetailData;
    property: LeasePropertyDetail;
    unit?: LeaseUnitDetails;
    tenant: LeaseTenantDetail;
    financialSummary: LeaseFinancialSummary;
  };

  const badge = STATUS_BADGE_MAP[lease.status] ?? {
    status: "inactive" as const,
    label: lease.status,
  };

  return (
    <div className="page tenant-portal-lease-detail">
      <PageHeader
        title={`Lease ${lease.leaseNumber}`}
        subtitle={property?.address?.fullAddress}
        withBreadcrumb={false}
        headerBtn={
          <Link href={`/tenants/${uid}/lease`} className="btn btn-secondary">
            <i className="bx bx-arrow-back" /> Back to Leases
          </Link>
        }
      />

      <div className="page-content">
        <PanelsWrapper>
          {/* Lease Overview */}
          <Panel variant="alt-2">
            <PanelHeader title="Lease Overview" />
            <PanelContent>
              <div className="detail-grid">
                <DetailRow label="Lease Number" value={lease.leaseNumber} />
                <DetailRow
                  label="Status"
                  value={
                    <StatusBadge status={badge.status}>
                      {badge.label}
                    </StatusBadge>
                  }
                />
                <DetailRow
                  label="Type"
                  value={formatLeaseType(lease.type)}
                />
                <DetailRow
                  label="Start Date"
                  value={formatDate(lease.duration.startDate as string, {
                    displayFormat: "short",
                  })}
                />
                <DetailRow
                  label="End Date"
                  value={formatDate(lease.duration.endDate as string, {
                    displayFormat: "short",
                  })}
                />
                {lease.duration.moveInDate && (
                  <DetailRow
                    label="Move-in Date"
                    value={formatDate(lease.duration.moveInDate as string, {
                      displayFormat: "short",
                    })}
                  />
                )}
              </div>
            </PanelContent>
          </Panel>

          {/* Financial Terms */}
          <Panel variant="alt-2">
            <PanelHeader title="Financial Terms" />
            <PanelContent>
              <div className="detail-grid">
                <DetailRow
                  label="Monthly Rent"
                  value={formatCurrency(
                    lease.fees.monthlyRent,
                    lease.fees.currency
                  )}
                />
                <DetailRow
                  label="Security Deposit"
                  value={formatCurrency(
                    lease.fees.securityDeposit,
                    lease.fees.currency
                  )}
                />
                <DetailRow
                  label="Rent Due Day"
                  value={`Day ${lease.fees.rentDueDay} of the month`}
                />
                {lease.fees.lateFeeAmount ? (
                  <DetailRow
                    label="Late Fee"
                    value={formatCurrency(
                      lease.fees.lateFeeAmount,
                      lease.fees.currency
                    )}
                  />
                ) : null}
                {lease.fees.acceptedPaymentMethod && (
                  <DetailRow
                    label="Payment Method"
                    value={lease.fees.acceptedPaymentMethod
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
                  />
                )}
              </div>
            </PanelContent>
          </Panel>

          {/* Property */}
          {property && (
            <Panel variant="alt-2">
              <PanelHeader title="Property" />
              <PanelContent>
                <div className="detail-grid">
                  <DetailRow label="Address" value={property.address?.fullAddress} />
                  <DetailRow label="Property Name" value={property.name} />
                  <DetailRow
                    label="Type"
                    value={property.propertyType
                      ?.replace(/_/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
                  />
                  {unit && (
                    <>
                      <DetailRow
                        label="Unit Number"
                        value={unit.unitNumber}
                      />
                      {unit.specifications.bedrooms > 0 && (
                        <DetailRow
                          label="Bedrooms"
                          value={unit.specifications.bedrooms}
                        />
                      )}
                      {unit.specifications.bathrooms > 0 && (
                        <DetailRow
                          label="Bathrooms"
                          value={unit.specifications.bathrooms}
                        />
                      )}
                    </>
                  )}
                </div>
              </PanelContent>
            </Panel>
          )}

          {/* Included Utilities */}
          {lease.utilitiesIncluded && lease.utilitiesIncluded.length > 0 && (
            <Panel variant="alt-2">
              <PanelHeader title="Included Utilities" />
              <PanelContent>
                <div className="utilities-list">
                  {lease.utilitiesIncluded.map((u) => (
                    <span key={u} className="utility-chip">
                      {u.replace(/\b\w/g, (c) => c.toUpperCase())}
                    </span>
                  ))}
                </div>
              </PanelContent>
            </Panel>
          )}
        </PanelsWrapper>
      </div>
    </div>
  );
}

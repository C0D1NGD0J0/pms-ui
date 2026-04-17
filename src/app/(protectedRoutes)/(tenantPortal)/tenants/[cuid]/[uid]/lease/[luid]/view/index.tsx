import React from "react";
import Link from "next/link";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import { PageHeader } from "@components/PageElements/Header";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  LeasePropertyDetail,
  LeaseUnitDetails,
  LeaseStatusEnum,
  LeaseDetailData,
} from "@interfaces/lease.interface";

import {
  STATUS_BADGE_MAP,
  formatLeaseType,
} from "../hooks/useTenantLeaseDetailLogic";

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

interface TenantLeaseDetailViewProps {
  cuid: string;
  uid: string;
  isLoading: boolean;
  isError: boolean;
  lease: LeaseDetailData | null;
  property: LeasePropertyDetail | null;
  unit: LeaseUnitDetails | undefined;
}

export function TenantLeaseDetailView({
  cuid,
  uid,
  isLoading,
  isError,
  lease,
  property,
  unit,
}: TenantLeaseDetailViewProps) {
  if (isLoading) {
    return <Loading description="Loading lease details..." size="regular" />;
  }

  if (isError || !lease) {
    return (
      <div className="page tenant-portal-lease-detail">
        <PageHeader
          title="Lease Details"
          withBreadcrumb={false}
          headerBtn={
            <Link href={`/tenants/${cuid}/${uid}/lease`} className="btn btn-secondary">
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

  const badge = STATUS_BADGE_MAP[lease.status as LeaseStatusEnum] ?? {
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
          <Link href={`/tenants/${cuid}/${uid}/lease`} className="btn btn-secondary">
            <i className="bx bx-arrow-back" /> Back to Leases
          </Link>
        }
      />

      <div className="page-content">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Lease Overview" }} />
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
                <DetailRow label="Type" value={formatLeaseType(lease.type)} />
                <DetailRow
                  label="Start Date"
                  value={formatDate(lease.duration.startDate as string, {
                    displayFormat: "numeric",
                  })}
                />
                <DetailRow
                  label="End Date"
                  value={formatDate(lease.duration.endDate as string, {
                    displayFormat: "numeric",
                  })}
                />
                {lease.duration.moveInDate && (
                  <DetailRow
                    label="Move-in Date"
                    value={formatDate(lease.duration.moveInDate as string, {
                      displayFormat: "numeric",
                    })}
                  />
                )}
              </div>
            </PanelContent>
          </Panel>

          <Panel variant="alt-2">
            <PanelHeader header={{ title: "Financial Terms" }} />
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

          {property && (
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Property" }} />
              <PanelContent>
                <div className="detail-grid">
                  <DetailRow
                    label="Address"
                    value={property.address?.fullAddress}
                  />
                  <DetailRow label="Property Name" value={property.name} />
                  <DetailRow
                    label="Type"
                    value={property.propertyType
                      ?.replace(/_/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
                  />
                  {unit && (
                    <>
                      <DetailRow label="Unit Number" value={unit.unitNumber} />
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

          {lease.utilitiesIncluded && lease.utilitiesIncluded.length > 0 && (
            <Panel variant="alt-2">
              <PanelHeader header={{ title: "Included Utilities" }} />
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

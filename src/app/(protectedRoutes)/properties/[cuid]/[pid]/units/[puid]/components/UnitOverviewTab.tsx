"use client";
import React from "react";
import { Card } from "@components/Cards";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@utils/index";
import { IUnit } from "@interfaces/unit.interface";
import { Tooltip } from "@components/FormElements";

interface UnitOverviewTabProps {
  unit: IUnit;
  cuid: string;
}

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case "occupied":
      return "success";
    case "available":
      return "info";
    case "maintenance":
      return "warning";
    case "reserved":
      return "primary";
    case "inactive":
      return "default";
    default:
      return "default";
  }
};

export function UnitOverviewTab({ unit, cuid }: UnitOverviewTabProps) {
  const router = useRouter();

  const lease = unit.currentLease;
  const leaseTenant =
    lease && typeof lease === "object" && "tenantId" in lease
      ? (lease as any).tenantId
      : null;
  const activeTenant =
    leaseTenant && typeof leaseTenant === "object" && "uid" in leaseTenant
      ? leaseTenant
      : null;
  const tenantName = activeTenant
    ? `${activeTenant.personalInfo?.firstName || ""} ${activeTenant.personalInfo?.lastName || ""}`.trim() ||
      activeTenant.userId
    : null;

  // Derive status from the current lease — unit.status can lag behind the lease lifecycle
  const leaseStatus = (lease as any)?.status;
  const effectiveStatus = leaseStatus === "active" ? "occupied" : unit.status;

  return (
    <div className="user-detail-tab">
      <div className="metrics-grid cols-3">
        <div className="metric-card">
          <span className="metric-value">
            <span className={`badge ${getStatusBadgeClass(effectiveStatus)}`}>
              {effectiveStatus?.toUpperCase()}
            </span>
          </span>
          <span className="metric-label">Status</span>
        </div>
        <div className="metric-card">
          <span className="metric-value">Floor {unit.floor || 1}</span>
          <span className="metric-label">Floor</span>
        </div>
        <div className="metric-card">
          <span className="metric-value">
            {unit.unitType?.replace(/_/g, " ") || "N/A"}
          </span>
          <span className="metric-label">Unit Type</span>
        </div>
      </div>

      <h4 className="detail-section-title">Specifications</h4>
      <div className="metrics-grid cols-2">
        {unit.specifications?.totalArea > 0 && (
          <div className="metric-card">
            <span className="metric-value">
              {unit.specifications.totalArea} sq ft
            </span>
            <span className="metric-label">
              <i className="bx bx-area"></i> Area
            </span>
          </div>
        )}
        {unit.specifications?.bedrooms !== undefined &&
          unit.specifications.bedrooms > 0 && (
            <div className="metric-card">
              <span className="metric-value">
                {unit.specifications.bedrooms}
              </span>
              <span className="metric-label">
                <i className="bx bx-bed"></i> Bedrooms
              </span>
            </div>
          )}
        {unit.specifications?.bathrooms !== undefined &&
          unit.specifications.bathrooms > 0 && (
            <div className="metric-card">
              <span className="metric-value">
                {unit.specifications.bathrooms}
              </span>
              <span className="metric-label">
                <i className="bx bx-bath"></i> Bathrooms
              </span>
            </div>
          )}
        {unit.specifications?.maxOccupants !== undefined &&
          unit.specifications.maxOccupants > 0 && (
            <div className="metric-card">
              <span className="metric-value">
                {unit.specifications.maxOccupants}
              </span>
              <span className="metric-label">
                <i className="bx bx-group"></i> Max Occupants
              </span>
            </div>
          )}
      </div>

      <h4 className="detail-section-title">Fees</h4>
      <div className="metrics-grid cols-2">
        <div className="metric-card">
          <span className="metric-value">
            {formatCurrency(
              unit.fees?.rentAmount || 0,
              unit.fees?.currency || "USD"
            )}
          </span>
          <Tooltip
            content="Base price — actual rent may differ per lease."
            placement="top"
          >
            <span className="metric-label">
              <i className="bx bx-dollar-circle"></i> Monthly Rent{" "}
              <i className="bx bx-info-circle" />
            </span>
          </Tooltip>
        </div>
        {unit.fees?.securityDeposit !== undefined &&
          unit.fees.securityDeposit > 0 && (
            <div className="metric-card">
              <span className="metric-value">
                {formatCurrency(
                  unit.fees.securityDeposit,
                  unit.fees?.currency || "USD"
                )}
              </span>
              <span className="metric-label">
                <i className="bx bx-lock-alt"></i> Security Deposit
              </span>
            </div>
          )}
      </div>

      {activeTenant && tenantName && (
        <>
          <h4 className="detail-section-title">Current Tenant</h4>
          <Card
            label={tenantName}
            value="View Tenant"
            icon={<i className="bx bx-user" />}
            onClick={() =>
              router.push(`/users/${cuid}/tenants/${activeTenant.uid}`)
            }
          />
        </>
      )}

      {!activeTenant &&
        effectiveStatus === "occupied" &&
        leaseStatus !== "active" && (
          <div className="unit-detail-modal__warning-card">
            <i className="bx bx-info-circle"></i> Unit is occupied but no active
            lease found.
          </div>
        )}
    </div>
  );
}

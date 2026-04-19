import React from "react";
import Link from "next/link";
import { ILease } from "@interfaces/unit.interface";
import { formatCurrency } from "@utils/currencyMapper";
import { IPropertyDocument } from "@interfaces/property.interface";

export interface ActiveLeaseTabProps {
  cuid?: string;
  isMultiUnit?: boolean;
  unitsInfo?: {
    totalUnits: number;
    occupied: number;
    maxAllowedUnits: number;
  } | null;
  property?: IPropertyDocument;
  currentLease?: ILease | string | null;
}

export function ActiveLeaseTab({
  cuid,
  property,
  unitsInfo,
  isMultiUnit,
  currentLease,
}: ActiveLeaseTabProps) {
  // Single-unit occupied: show active lease info only when currentLease is explicitly provided
  if (!isMultiUnit && property?.occupancyStatus === "occupied" && currentLease !== undefined) {
    const lease =
      currentLease && typeof currentLease === "object" ? currentLease : null;
    const leaseHref =
      cuid && lease?.luid ? `/leases/${cuid}/${lease.luid}` : null;

    return (
      <div className="user-detail-tab">
        <h3 className="section-title">Active Lease</h3>
        {lease?.luid ? (
          <>
            <div className="info-grid">
              <div className="info-row">
                <div className="info-label">Lease ID:</div>
                <div className="info-value">
                  {leaseHref ? (
                    <Link href={leaseHref} className="link-primary">
                      {lease.luid}
                    </Link>
                  ) : (
                    lease.luid
                  )}
                </div>
              </div>
              <div className="info-row">
                <div className="info-label">Status:</div>
                <div className="info-value">
                  <span className="badge success">Active</span>
                </div>
              </div>
              {property.fees?.rentalAmount &&
                parseFloat(property.fees.rentalAmount) > 0 && (
                  <div className="info-row">
                    <div className="info-label">Rent:</div>
                    <div className="info-value">
                      {formatCurrency(
                        parseFloat(property.fees.rentalAmount),
                        property.fees.currency ?? "USD"
                      )}
                      /month
                    </div>
                  </div>
                )}
            </div>
            {leaseHref && (
              <div className="form-actions" style={{ marginTop: "1.5rem" }}>
                <Link href={leaseHref} className="btn btn-outline">
                  <i className="bx bx-file btn-icon"></i>
                  View Full Lease
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="detail-empty-state">
            <i className="bx bx-file"></i>
            <h3>Lease Details Unavailable</h3>
            <p>
              This property is marked as occupied but lease details could not be
              loaded.
            </p>
          </div>
        )}
      </div>
    );
  }

  // Property info grid (default / vacant / multi-unit property info tab)
  if (property) {
    const displayOccupancy = property.occupancyStatus
      ? property.occupancyStatus.replace(/_/g, " ")
      : "unknown";

    const propertyDetails = [
      { label: "Occupancy Status", value: displayOccupancy, show: true },
      {
        label: "Property Type",
        value: property.propertyType?.replace(/_/g, " "),
        show: true,
      },
      {
        label: "Units Occupied",
        value: `${unitsInfo?.occupied ?? 0} / ${unitsInfo?.totalUnits ?? 0}`,
        show: isMultiUnit && !!unitsInfo,
      },
      {
        label: "Square Feet",
        value: property.specifications?.totalArea,
        show: (property.specifications?.totalArea ?? 0) > 0,
      },
      {
        label: "Bedrooms",
        value: property.specifications?.bedrooms,
        show: !isMultiUnit && (property.specifications?.bedrooms ?? 0) > 0,
      },
      {
        label: "Bathrooms",
        value: property.specifications?.bathrooms,
        show: !isMultiUnit && (property.specifications?.bathrooms ?? 0) > 0,
      },
      {
        label: "Target Rent",
        value:
          property.fees?.rentalAmount &&
          parseFloat(property.fees.rentalAmount) > 0
            ? formatCurrency(
                parseFloat(property.fees.rentalAmount),
                property.fees.currency ?? "USD"
              ) + "/month"
            : null,
        show:
          !!property.fees?.rentalAmount &&
          parseFloat(property.fees.rentalAmount) > 0,
      },
    ];

    return (
      <>
        <h3 className="section-title">Property Information</h3>
        <div className="info-grid">
          {propertyDetails
            .filter((d) => d.show)
            .map((detail, index) => (
              <div key={index} className="info-row">
                <div className="info-label">{detail.label}:</div>
                <div className="info-value">{detail.value}</div>
              </div>
            ))}
        </div>
      </>
    );
  }

  return (
    <div className="user-detail-tab">
      <div className="detail-empty-state">
        <i className="bx bx-home"></i>
        <h3>Property Currently Vacant</h3>
        <p>No tenant or lease information available.</p>
      </div>
    </div>
  );
}

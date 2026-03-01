import React from "react";
import { Button } from "@components/FormElements";
import { IPropertyDocument } from "@interfaces/property.interface";

export interface TenantData {
  name: string;
  avatar: string;
  lease: string;
  rentDue: string;
  contact: string;
  details: {
    tenantSince: string;
    occupants: string;
    paymentMethod: string;
    paymentHistory: string;
    securityDeposit: string;
    leaseRenewal: string;
  };
}

export interface ActiveLeaseTabProps {
  isMultiUnit?: boolean;
  unitsInfo?: {
    totalUnits: number;
    occupied: number;
    maxAllowedUnits: number;
  } | null;
  tenant?: TenantData | null;
  property?: IPropertyDocument;
}

export function ActiveLeaseTab({
  tenant,
  property,
  unitsInfo,
  isMultiUnit,
}: ActiveLeaseTabProps) {
  if (!tenant && property) {
    const displayOccupancy = property.occupancyStatus
      ? property.occupancyStatus.replace(/_/g, " ")
      : "unknown";

    const propertyDetails = [
      {
        label: "Occupancy Status",
        value: displayOccupancy,
        show: true,
      },
      {
        label: "Property Type",
        value: property.propertyType?.replace(/_/g, " "),
        show: true,
      },
      {
        label: "Units Occupied",
        value: `${unitsInfo?.occupied || 0} / ${unitsInfo?.totalUnits || 0}`,
        show: isMultiUnit && unitsInfo,
      },
      {
        label: "Square Feet",
        value: property.specifications?.totalArea,
        show: property.specifications?.totalArea > 0,
      },
      {
        label: "Bedrooms",
        value: property.specifications?.bedrooms,
        show: !isMultiUnit && property.specifications?.bedrooms > 0,
      },
      {
        label: "Bathrooms",
        value: property.specifications?.bathrooms,
        show: !isMultiUnit && property.specifications?.bathrooms > 0,
      },
      {
        label: "Target Rent",
        value:
          new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: property.fees?.currency || "USD",
          }).format(parseFloat(property.fees?.rentalAmount || "0")) + "/month",
        show:
          property.fees?.rentalAmount &&
          parseFloat(property.fees.rentalAmount) > 0,
      },
    ];

    return (
      <>
        <h3 className="section-title">Property Information</h3>
        <div className="info-grid">
          {propertyDetails
            .filter((detail) => detail.show)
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

  // if no tenant and no property data
  if (!tenant) {
    return (
      <div className="user-detail-tab">
        <div className="detail-empty-state">
          <i className="bx bx-home"></i>
          <h3>Property Currently Vacant</h3>
          <p>No tenant information available</p>
        </div>
      </div>
    );
  }

  // tenant display logic
  return (
    <div className="tenant-info">
      <div className="user-info">
        <div className="tenant-avatar">{tenant.avatar}</div>
        <div className="tenant-details">
          <h4>{tenant.name}</h4>
          <p>Lease: {tenant.lease}</p>
          <p>Rent Due: {tenant.rentDue}</p>
          <p>Contact: {tenant.contact}</p>
        </div>
      </div>

      <div style={{ marginTop: "1.5rem" }}>
        <h5>Tenant Details</h5>
        <div
          className="property-features"
          style={{ gridTemplateColumns: "repeat(3, 1fr)" }}
        >
          <div className="feature-item">
            <i className="bx bx-user-check"></i>
            <div>
              <h5>Tenant Since</h5>
              <span>{tenant.details.tenantSince}</span>
            </div>
          </div>
          <div className="feature-item">
            <i className="bx bx-group"></i>
            <div>
              <h5>Occupants</h5>
              <span>{tenant.details.occupants}</span>
            </div>
          </div>
          <div className="feature-item">
            <i className="bx bx-credit-card"></i>
            <div>
              <h5>Payment Method</h5>
              <span>{tenant.details.paymentMethod}</span>
            </div>
          </div>
          <div className="feature-item">
            <i className="bx bx-check-circle"></i>
            <div>
              <h5>Payment History</h5>
              <span className="badge success">
                {tenant.details.paymentHistory}
              </span>
            </div>
          </div>
          <div className="feature-item">
            <i className="bx bx-shield"></i>
            <div>
              <h5>Security Deposit</h5>
              <span>{tenant.details.securityDeposit}</span>
            </div>
          </div>
          <div className="feature-item">
            <i className="bx bx-calendar-exclamation"></i>
            <div>
              <h5>Lease Renewal</h5>
              <span>{tenant.details.leaseRenewal}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="form-actions" style={{ marginTop: "1.5rem" }}>
        <Button
          className="btn btn-outline"
          label="Message Tenant"
          icon={<i className="bx bx-envelope"></i>}
        />
        <Button
          className="btn btn-outline"
          label="View Lease"
          icon={<i className="bx bx-file"></i>}
        />
        <Button
          className="btn btn-primary"
          label="Renew Lease"
          icon={<i className="bx bx-calendar-edit"></i>}
        />
      </div>
    </div>
  );
}

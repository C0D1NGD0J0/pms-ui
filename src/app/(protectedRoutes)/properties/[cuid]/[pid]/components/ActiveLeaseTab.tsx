import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { InfoGrid } from "@components/InfoGrid";
import { Tooltip } from "@components/FormElements";
import { ILease } from "@interfaces/unit.interface";
import { IPropertyDocument } from "@interfaces/property.interface";
import { dollarsToCents, formatCurrency } from "@utils/currencyMapper";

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

function AmenityTag({ icon, label }: { icon: string; label: string }) {
  return (
    <span className="property-amenity-tag">
      <i className={`bx ${icon}`} />
      {label}
    </span>
  );
}

export function ActiveLeaseTab({
  cuid,
  property,
  unitsInfo,
  isMultiUnit,
  currentLease,
}: ActiveLeaseTabProps) {
  // Single-unit occupied: show active lease info only when currentLease is explicitly provided
  if (
    !isMultiUnit &&
    property?.occupancyStatus === "occupied" &&
    currentLease !== undefined
  ) {
    const lease =
      currentLease && typeof currentLease === "object" ? currentLease : null;
    const leaseHref =
      cuid && lease?.luid ? `/leases/${cuid}/${lease.luid}` : null;

    return (
      <div className="user-detail-tab">
        <h3 className="section-title">Active Lease</h3>
        {lease?.luid ? (
          <>
            <InfoGrid
              items={[
                {
                  label: "Lease ID:",
                  value: leaseHref ? (
                    <Link href={leaseHref} className="link-primary">
                      {lease.luid}
                    </Link>
                  ) : (
                    lease.luid
                  ),
                },
                {
                  label: "Status:",
                  value: <span className="badge success">Active</span>,
                },
                ...(lease.fees?.rentAmount && lease.fees.rentAmount > 0
                  ? [
                      {
                        label: "Rent:",
                        value: `${formatCurrency(
                          lease.fees.rentAmount,
                          lease.fees.currency ?? "USD"
                        )}/month`,
                      },
                    ]
                  : []),
              ]}
            />
            {leaseHref && (
              <div className="form-actions" style={{ marginTop: "1.5rem" }}>
                <Link href={leaseHref} className="btn btn-outline">
                  <Icon name="bx-file" className="btn-icon" />
                  View Full Lease
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="detail-empty-state">
            <Icon name="bx-file" />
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

  if (property) {
    const displayOccupancy = property.occupancyStatus
      ? property.occupancyStatus.replace(/_/g, " ")
      : "unknown";

    const currency = property.fees?.currency ?? "USD";

    const propertyDetails: {
      label: string;
      value: string | number | null | undefined;
      show: boolean;
      tooltip?: string;
    }[] = [
      { label: "Occupancy Status", value: displayOccupancy, show: true },
      {
        label: "Operational Status",
        value: property.operationalStatus?.replace(/_/g, " "),
        show: !!property.operationalStatus,
      },
      {
        label: "Property Type",
        value: property.propertyType?.replace(/_/g, " "),
        show: true,
      },
      {
        label: "Year Built",
        value: property.yearBuilt,
        show: (property.yearBuilt ?? 0) > 1800,
      },
      {
        label: "Units Occupied",
        value: `${unitsInfo?.occupied ?? 0} / ${unitsInfo?.totalUnits ?? 0}`,
        show: !!isMultiUnit && !!unitsInfo,
      },
      {
        label: "Square Feet",
        value: property.specifications?.totalArea
          ? `${property.specifications.totalArea} sq ft`
          : null,
        show: (property.specifications?.totalArea ?? 0) > 0,
      },
      {
        label: "Lot Size",
        value: property.specifications?.lotSize
          ? `${property.specifications.lotSize} sq ft`
          : null,
        show: (property.specifications?.lotSize ?? 0) > 0,
      },
      {
        label: "Floors",
        value: property.specifications?.floors,
        show: (property.specifications?.floors ?? 0) > 0,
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
        label: "Garage Spaces",
        value: property.specifications?.garageSpaces,
        show: (property.specifications?.garageSpaces ?? 0) > 0,
      },
      {
        label: "Max Occupants",
        value: property.specifications?.maxOccupants,
        show: (property.specifications?.maxOccupants ?? 0) > 0,
      },
      {
        label: "Target Rent",
        tooltip: "Base price — actual rent may differ per lease.",
        value:
          property.fees?.rentAmount && parseFloat(property.fees.rentAmount) > 0
            ? formatCurrency(
                dollarsToCents(property.fees.rentAmount),
                currency
              ) + "/month"
            : null,
        show:
          !!property.fees?.rentAmount &&
          parseFloat(property.fees.rentAmount) > 0,
      },
      {
        label: "Security Deposit",
        value:
          property.fees?.securityDeposit &&
          parseFloat(property.fees.securityDeposit) > 0
            ? formatCurrency(
                dollarsToCents(property.fees.securityDeposit),
                currency
              )
            : null,
        show:
          !!property.fees?.securityDeposit &&
          parseFloat(property.fees.securityDeposit) > 0,
      },
      {
        label: "Management Fee",
        value:
          property.fees?.managementFees &&
          parseFloat(property.fees.managementFees) > 0
            ? formatCurrency(
                dollarsToCents(property.fees.managementFees),
                currency
              ) + "/month"
            : null,
        show:
          !!property.fees?.managementFees &&
          parseFloat(property.fees.managementFees) > 0,
      },
    ];

    const utilityMap: {
      key: keyof typeof property.utilities;
      label: string;
      icon: string;
    }[] = [
      { key: "water", label: "Water", icon: "bx-water" },
      { key: "gas", label: "Gas", icon: "bx-flame" },
      { key: "electricity", label: "Electricity", icon: "bx-bolt-circle" },
      { key: "internet", label: "Internet", icon: "bx-wifi" },
      { key: "cableTV", label: "Cable TV", icon: "bx-tv" },
      { key: "trash", label: "Trash", icon: "bx-trash" },
    ];

    const interiorMap: {
      key: keyof typeof property.interiorAmenities;
      label: string;
      icon: string;
    }[] = [
      { key: "airConditioning", label: "Air Conditioning", icon: "bx-wind" },
      { key: "heating", label: "Heating", icon: "bx-sun" },
      { key: "washerDryer", label: "Washer / Dryer", icon: "bx-revision" },
      { key: "dishwasher", label: "Dishwasher", icon: "bx-droplet" },
      { key: "fridge", label: "Refrigerator", icon: "bx-cube" },
      { key: "furnished", label: "Furnished", icon: "bx-home-heart" },
      { key: "storageSpace", label: "Storage Space", icon: "bx-archive" },
    ];

    const communityMap: {
      key: keyof typeof property.communityAmenities;
      label: string;
      icon: string;
    }[] = [
      { key: "swimmingPool", label: "Swimming Pool", icon: "bx-swim" },
      { key: "fitnessCenter", label: "Fitness Center", icon: "bx-dumbbell" },
      { key: "elevator", label: "Elevator", icon: "bx-up-arrow-circle" },
      { key: "parking", label: "Parking", icon: "bx-car" },
      { key: "securitySystem", label: "Security System", icon: "bx-shield" },
      { key: "laundryFacility", label: "Laundry Facility", icon: "bx-recycle" },
      { key: "petFriendly", label: "Pet Friendly", icon: "bx-dog" },
      { key: "doorman", label: "Doorman", icon: "bx-user-check" },
    ];

    const activeUtilities = utilityMap.filter(
      (u) => property.utilities?.[u.key]
    );
    const activeInterior = interiorMap.filter(
      (a) => property.interiorAmenities?.[a.key]
    );
    const activeCommunity = communityMap.filter(
      (a) => property.communityAmenities?.[a.key]
    );

    const hasDescription = !!property.description?.text?.trim();

    return (
      <div className="user-detail-tab">
        <h3 className="section-title">Property Information</h3>
        <InfoGrid
          items={propertyDetails
            .filter((d) => d.show)
            .map((detail) => ({
              label: detail.tooltip ? (
                <Tooltip content={detail.tooltip} placement="top">
                  <span>
                    {detail.label}: <Icon name="bx-info-circle" />
                  </span>
                </Tooltip>
              ) : (
                `${detail.label}:`
              ),
              value: detail.value,
            }))}
        />

        {hasDescription && (
          <>
            <h3 className="section-title">Description</h3>
            <p className="property-info-description">
              {property.description.text}
            </p>
          </>
        )}

        {activeUtilities.length > 0 && (
          <>
            <h3 className="section-title">Utilities Included</h3>
            <div className="property-amenity-grid">
              {activeUtilities.map((u) => (
                <AmenityTag key={u.key} icon={u.icon} label={u.label} />
              ))}
            </div>
          </>
        )}

        {activeInterior.length > 0 && (
          <>
            <h3 className="section-title">Interior Amenities</h3>
            <div className="property-amenity-grid">
              {activeInterior.map((a) => (
                <AmenityTag key={a.key} icon={a.icon} label={a.label} />
              ))}
            </div>
          </>
        )}

        {activeCommunity.length > 0 && (
          <>
            <h3 className="section-title">Community Amenities</h3>
            <div className="property-amenity-grid">
              {activeCommunity.map((a) => (
                <AmenityTag key={a.key} icon={a.icon} label={a.label} />
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="user-detail-tab">
      <div className="detail-empty-state">
        <Icon name="bx-home" />
        <h3>Property Currently Vacant</h3>
        <p>No tenant or lease information available.</p>
      </div>
    </div>
  );
}

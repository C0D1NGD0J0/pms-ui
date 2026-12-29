import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { formatCurrency } from "@utils/currencyMapper";
import { FormInput, Button } from "@components/FormElements";
import { UnitStatus, IUnit } from "@interfaces/unit.interface";
import { IPropertyDocument } from "@interfaces/property.interface";

export interface UnitsListProps {
  units: IUnit[];
  isLoading: boolean;
  searchable?: boolean;
  errors: Error | null;
  onUnitClick?: (unit: IUnit) => void;
  onViewAll?: () => void;
  unitsStats: IPropertyDocument["unitInfo"];
  hideFinancials?: boolean;
}

const formatUnitDetails = (specifications: IUnit["specifications"]) => {
  const parts = [];
  // 0 is a studio, not a missing value
  if (specifications.bedrooms != null)
    parts.push(`${specifications.bedrooms} bed`);
  if (specifications.bathrooms) parts.push(`${specifications.bathrooms} bath`);
  if (specifications.totalArea) parts.push(`${specifications.totalArea} sq ft`);
  return parts.join(", ") || "No details available";
};

const formatRent = (fees: IUnit["fees"]) =>
  `${formatCurrency(fees.rentAmount, fees.currency)}/month`;

const getTenantText = (status: UnitStatus) => {
  switch (status) {
    case "available":
      return "Available for rent";
    case "maintenance":
      return "Under maintenance";
    case "reserved":
      return "Reserved";
    case "inactive":
      return "Inactive";
    default:
      return "Occupied";
  }
};

export function UnitsList({
  units,
  searchable = true,
  onUnitClick,
  onViewAll,
  errors,
  isLoading = false,
  unitsStats,
  hideFinancials = false,
}: UnitsListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredUnits = units.filter((unit) => {
    const unitNumber = unit.unitNumber.toLowerCase();
    const tenantText = getTenantText(unit.status).toLowerCase();
    const searchLower = searchTerm.toLowerCase();

    return unitNumber.includes(searchLower) || tenantText.includes(searchLower);
  });

  if (isLoading) {
    return <Loading description="Fetching property units" />;
  }

  if (errors) {
    return (
      <div className="error-message">
        <p>Error loading units: {errors.message}</p>
      </div>
    );
  }

  return (
    <div className="sidebar-section">
      <div className="units-header">
        <div
          className="header"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h4>Property Units</h4>
          <div className="flex-row gap-xs">
            <span>{`${unitsStats?.unitStats?.occupied || 0} / ${unitsStats?.maxAllowedUnits || 0}`}</span>
            {onViewAll && (
              <Button
                variant="plain"
                type="button"
                className="btn-text"
                onClick={onViewAll}
              >
                View All
              </Button>
            )}
          </div>
        </div>
        {searchable && (
          <div className="units-search">
            <FormInput
              type="search"
              name="unitsSearch"
              placeholder="Search units..."
              className="units-search__input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Icon name="bx-search" className="units-search__icon" />
          </div>
        )}
      </div>
      <div className="units-list">
        {filteredUnits.map((unit) => (
          <div
            key={unit.puid || unit.id}
            className={`unit-card ${unit.status}`}
            onClick={() => onUnitClick?.(unit)}
          >
            <div className="unit-header">
              <div className="unit-number">{unit.unitNumber}</div>
              <div className={`unit-status ${unit.status}`}>
                {unit.status.charAt(0).toUpperCase() + unit.status.slice(1)}
              </div>
            </div>
            <div className="unit-details">
              {formatUnitDetails(unit.specifications)}
            </div>
            <div className="unit-details">{getTenantText(unit.status)}</div>
            {!hideFinancials && (
              <div className="unit-rent">{formatRent(unit.fees)}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

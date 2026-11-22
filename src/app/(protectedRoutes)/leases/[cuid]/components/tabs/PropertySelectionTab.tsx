"use client";

import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import React, { useState, useMemo } from "react";
import { UseFormReturnType } from "@mantine/form";
import {
  FormField,
  FormLabel,
  Tooltip,
  Select,
} from "@components/FormElements";
import {
  LeaseableProperty,
  FilteredProperty,
  LeaseFormValues,
} from "@interfaces/lease.interface";

const BANNER_VISIBLE_LIMIT = 3;

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  propertyOptions: {
    value: string;
    label: string;
    disabled?: boolean;
    property: LeaseableProperty;
  }[];
  unitOptions: { value: string; label: string }[];
  managerOptions: { value: string; label: string }[];
  selectedProperty: LeaseableProperty | null;
  isLoading: boolean;
  isLoadingManagers?: boolean;
  filteredProperties: FilteredProperty[];
  filteredCount: number;
  cuid: string;
  disableFields?: boolean;
  isLimitedEdit?: boolean;
}

export const PropertySelectionTab = ({
  leaseForm,
  handleOnChange,
  propertyOptions,
  unitOptions,
  managerOptions,
  selectedProperty,
  isLoading,
  isLoadingManagers,
  filteredProperties,
  cuid,
  filteredCount,
  isLimitedEdit = false,
}: Props) => {
  const t = useTranslations("leases.form.leasingBlocked");
  const hasUnits = selectedProperty?.units && selectedProperty.units.length > 0;
  const [showAllFiltered, setShowAllFiltered] = useState(false);

  // Properties that fail the ownership checks are listed, disabled, with the reason
  const labelledPropertyOptions = useMemo(
    () =>
      propertyOptions.map((option) => {
        const reason = option.property.leasingBlockedReason;
        return reason
          ? { ...option, label: `${option.label} (${t(reason)})` }
          : option;
      }),
    [propertyOptions, t]
  );
  const blockedProperties = propertyOptions
    .map((option) => option.property)
    .filter((property) => property.leasingBlockedReason);
  const blockedCount = blockedProperties.length;

  const visibleFiltered = showAllFiltered
    ? filteredProperties
    : filteredProperties.slice(0, BANNER_VISIBLE_LIMIT);
  const hiddenFilteredCount = filteredProperties.length - BANNER_VISIBLE_LIMIT;

  return (
    <>
      {filteredCount > 0 && (
        <div className="alert-warning">
          <Icon name="bx-info-circle" />
          <div>
            <strong>
              {filteredCount}{" "}
              {filteredCount === 1 ? "property is" : "properties are"} hidden
            </strong>
            <p>
              The following properties require units before they can be leased:
            </p>
            <ul>
              {visibleFiltered.map((prop) => (
                <li key={prop.pid}>
                  <strong>{prop.name}</strong> ({prop.propertyType})
                </li>
              ))}
            </ul>
            {hiddenFilteredCount > 0 && !showAllFiltered && (
              <button
                type="button"
                className="btn-link"
                onClick={() => setShowAllFiltered(true)}
              >
                +{hiddenFilteredCount} more
              </button>
            )}
            {showAllFiltered && hiddenFilteredCount > 0 && (
              <button
                type="button"
                className="btn-link"
                onClick={() => setShowAllFiltered(false)}
              >
                Show less
              </button>
            )}
            <Link href={`/properties/${cuid}`}>
              Add units to these properties →
            </Link>
          </div>
        </div>
      )}
      {blockedCount > 0 && !isLimitedEdit && (
        <div className="alert-warning">
          <Icon name="bx-info-circle" />
          <div>
            <strong>{t("summary", { count: blockedCount })}</strong>
            <p>{t("detail")}</p>
            <ul>
              {blockedProperties.map((property) => (
                <li key={property.pid}>
                  <Link href={`/properties/${cuid}/${property.pid}`}>
                    <strong>{property.name}</strong>
                  </Link>{" "}
                  — {t(property.leasingBlockedReason!)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["property.pid"] as string) || "",
            touched: leaseForm.isTouched("property.pid"),
          }}
        >
          <FormLabel htmlFor="property" label="Property" required />
          <Select
            id="property"
            name="property.pid"
            onChange={(
              value: string | React.ChangeEvent<HTMLSelectElement>
            ) => {
              handleOnChange(value, "property.pid");
            }}
            options={labelledPropertyOptions}
            placeholder={
              isLoading ? "Loading properties..." : "Select property"
            }
            value={leaseForm.values.property.pid}
            disabled={isLoading || isLimitedEdit}
            searchable={true}
          />
        </FormField>
      </div>

      {hasUnits && leaseForm.values.property.pid && (
        <div className="form-fields">
          <FormField
            error={{
              msg: (leaseForm.errors["property.puid"] as string) || "",
              touched: leaseForm.isTouched("property.puid"),
            }}
          >
            <FormLabel htmlFor="unit" label="Unit" required />
            <Select
              id="unit"
              name="property.puid"
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) => {
                handleOnChange(value, "property.puid");
              }}
              options={unitOptions}
              placeholder="Select unit"
              disabled={isLoading || isLimitedEdit}
              value={leaseForm.values.property.puid || ""}
              searchable={unitOptions.length > 5}
            />
          </FormField>
        </div>
      )}

      <div className="form-fields">
        <FormField>
          <div className="lease-term-label-row">
            <FormLabel htmlFor="propertyManager" label="Assigned To" />
            <Tooltip
              content="Override the default property manager for this lease. Determines who signs as the landlord-side signer when sending for e-signature."
              placement="right"
            >
              <Icon name="bx-info-circle" className="lease-term-lock-icon" />
            </Tooltip>
          </div>
          <Select
            id="propertyManager"
            name="property.managedBy"
            onChange={(
              value: string | React.ChangeEvent<HTMLSelectElement>
            ) => {
              handleOnChange(value, "property.managedBy");
            }}
            options={managerOptions}
            placeholder={
              isLoadingManagers ? "Loading..." : "Select team member"
            }
            value={leaseForm.values.property.managedBy || ""}
            disabled={isLoadingManagers}
            searchable={managerOptions.length > 5}
          />
        </FormField>
      </div>
    </>
  );
};

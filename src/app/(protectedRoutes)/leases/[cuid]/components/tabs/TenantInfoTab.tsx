import React from "react";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { LeaseFormValues } from "@interfaces/lease.interface";
import {
  TENANT_SELECTION_OPTIONS,
  TENANT_SELECTION_TYPE,
} from "@utils/constants";
import {
  FormField,
  FormLabel,
  FormInput,
  Select,
} from "@components/FormElements";

interface TenantOption {
  value: string;
  label: string;
}

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  tenantOptions: TenantOption[];
  tenantSelectionType: "existing" | "invite";
  isLoadingTenants: boolean;
  onTenantSelectionTypeChange: (type: "existing" | "invite") => void;
  disableFields?: boolean;
}

export const TenantInfoTab = ({
  leaseForm,
  handleOnChange,
  tenantOptions,
  tenantSelectionType,
  isLoadingTenants,
  onTenantSelectionTypeChange,
  disableFields,
}: Props) => {
  const t = useTranslations("leases");
  const tc = useTranslations("common.form");

  const handleTypeChange = (
    value: string | React.ChangeEvent<HTMLSelectElement>
  ) => {
    const actualValue = typeof value === "string" ? value : value.target.value;
    onTenantSelectionTypeChange(actualValue as "existing" | "invite");
  };
  return (
    <>
      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["tenantInfo"] as string) || "",
            touched: false,
          }}
        >
          <FormLabel htmlFor="tenantType" label={t("form.tenantSelection")} />
          <Select
            id="tenantType"
            name="tenantType"
            onChange={handleTypeChange}
            options={TENANT_SELECTION_OPTIONS}
            value={tenantSelectionType}
            disabled={disableFields}
          />
        </FormField>
      </div>

      {tenantSelectionType === TENANT_SELECTION_TYPE.EXISTING ? (
        <div className="form-fields">
          <FormField
            error={{
              msg: (leaseForm.errors["tenantInfo.uid"] as string) || "",
              touched: leaseForm.isTouched("tenantInfo.uid"),
            }}
          >
            <FormLabel htmlFor="tenantId" label={t("form.tenant")} required />
            <Select
              id="tenantId"
              name="tenantInfo.uid"
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) => handleOnChange(value, "tenantInfo.uid")}
              options={tenantOptions}
              placeholder={
                isLoadingTenants ? "Loading tenants..." : "Select tenant"
              }
              value={leaseForm.values.tenantInfo.uid || ""}
              disabled={isLoadingTenants || disableFields}
            />
          </FormField>
        </div>
      ) : (
        <>
          <div className="form-fields">
            <FormField
              error={{
                msg: (leaseForm.errors["tenantInfo.firstName"] as string) || "",
                touched: leaseForm.isTouched("tenantInfo.firstName"),
              }}
            >
              <FormLabel
                htmlFor="tenantFirstName"
                label={tc("firstName")}
                required
              />
              <FormInput
                id="tenantFirstName"
                name="tenantInfo.firstName"
                type="text"
                onChange={handleOnChange}
                placeholder="Enter tenant's first name"
                value={leaseForm.values.tenantInfo.firstName || ""}
                hasError={!!leaseForm.errors["tenantInfo.firstName"]}
                disabled={disableFields}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: (leaseForm.errors["tenantInfo.lastName"] as string) || "",
                touched: leaseForm.isTouched("tenantInfo.lastName"),
              }}
            >
              <FormLabel
                htmlFor="tenantLastName"
                label={tc("lastName")}
                required
              />
              <FormInput
                id="tenantLastName"
                name="tenantInfo.lastName"
                type="text"
                onChange={handleOnChange}
                placeholder="Enter tenant's last name"
                value={leaseForm.values.tenantInfo.lastName || ""}
                hasError={!!leaseForm.errors["tenantInfo.lastName"]}
                disabled={disableFields}
              />
            </FormField>
          </div>

          <div className="form-fields">
            <FormField
              error={{
                msg: (leaseForm.errors["tenantInfo.email"] as string) || "",
                touched: leaseForm.isTouched("tenantInfo.email"),
              }}
            >
              <FormLabel htmlFor="tenantEmail" label={tc("email")} required />
              <FormInput
                id="tenantEmail"
                name="tenantInfo.email"
                type="email"
                onChange={handleOnChange}
                placeholder="Enter tenant email"
                value={leaseForm.values.tenantInfo.email || ""}
                hasError={!!leaseForm.errors["tenantInfo.email"]}
                disabled={disableFields}
              />
            </FormField>
          </div>
        </>
      )}
    </>
  );
};

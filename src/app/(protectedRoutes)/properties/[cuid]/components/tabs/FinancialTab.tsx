"use client";
import React from "react";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import {
  EditPropertyFormValues,
  PropertyFormValues,
} from "@interfaces/property.interface";
import {
  DatePicker,
  FormField,
  FormLabel,
  FormInput,
  Select,
} from "@components/FormElements";

interface Props {
  permission: ReturnType<typeof useUnifiedPermissions>;
  currencyOptions: { value: string; label: string }[];
  form: UseFormReturnType<PropertyFormValues | EditPropertyFormValues>;
  handleOnChange: (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | string
  ) => void;
}

export function FinancialTab({ form, handleOnChange, currencyOptions }: Props) {
  const t = useTranslations("properties");

  return (
    <>
      <div className="form-content">
        <div className="form-fields">
          <FormField
            error={{
              msg:
                (form.errors["financialDetails.purchasePrice"] as string) || "",
              touched: form.isTouched("financialDetails.purchasePrice"),
            }}
          >
            <FormLabel
              htmlFor="purchasePrice"
              label={`${t("form.purchasePrice")} ($)`}
              tooltip="Original purchase price of the property"
            />
            <FormInput
              id="purchasePrice"
              name="financialDetails.purchasePrice"
              type="number"
              value={form.values.financialDetails.purchasePrice || ""}
              onChange={handleOnChange}
              placeholder="Enter purchase price"
              min="0"
              hasError={!!form.errors["financialDetails.purchasePrice"]}
            />
          </FormField>
          <FormField
            error={{
              msg:
                (form.errors["financialDetails.purchaseDate"] as string) || "",
              touched: form.isTouched("financialDetails.purchaseDate"),
            }}
          >
            <FormLabel htmlFor="purchaseDate" label={t("form.purchaseDate")} />
            <DatePicker
              id="purchaseDate"
              onChange={handleOnChange}
              placeholder="Select purchase date"
              name="financialDetails.purchaseDate"
              value={form.values.financialDetails.purchaseDate}
              hasError={!!form.errors["financialDetails.purchaseDate"]}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg:
                (form.errors["financialDetails.marketValue"] as string) || "",
              touched: form.isTouched("financialDetails.marketValue"),
            }}
          >
            <FormLabel
              htmlFor="marketValue"
              label={`${t("form.marketValue")} ($)`}
              tooltip="Current estimated market value for reporting purposes"
            />
            <FormInput
              id="marketValue"
              name="financialDetails.marketValue"
              type="number"
              value={form.values.financialDetails.marketValue || ""}
              onChange={handleOnChange}
              placeholder="Enter current market value"
              min="0"
              hasError={!!form.errors["financialDetails.marketValue"]}
            />
          </FormField>
          <FormField
            error={{
              msg:
                (form.errors["financialDetails.propertyTax"] as string) || "",
              touched: form.isTouched("financialDetails.propertyTax"),
            }}
          >
            <FormLabel
              htmlFor="propertyTax"
              label={`${t("form.propertyTax")} ($)`}
              tooltip="Annual property tax amount"
            />
            <FormInput
              id="propertyTax"
              name="financialDetails.propertyTax"
              type="number"
              value={form.values.financialDetails.propertyTax || ""}
              onChange={handleOnChange}
              placeholder="Enter annual property tax"
              min="0"
              hasError={!!form.errors["financialDetails.propertyTax"]}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg:
                (form.errors[
                  "financialDetails.lastAssessmentDate"
                ] as string) || "",
              touched: form.isTouched("financialDetails.lastAssessmentDate"),
            }}
          >
            <FormLabel
              htmlFor="lastAssessmentDate"
              label={t("form.lastAssessment")}
            />
            <DatePicker
              id="lastAssessmentDate"
              onChange={handleOnChange}
              placeholder="Select last assessment date"
              name="financialDetails.lastAssessmentDate"
              value={form.values.financialDetails.lastAssessmentDate}
              hasError={!!form.errors["financialDetails.lastAssessmentDate"]}
            />
          </FormField>
          <div style={{ width: "50%" }}></div>
        </div>
      </div>

      <div className="form-content">
        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["fees.currency"] as string) || "",
              touched: form.isTouched("fees.currency"),
            }}
          >
            <FormLabel htmlFor="currency" label="Currency" />
            <Select
              id="currency"
              name="fees.currency"
              onChange={handleOnChange}
              options={currencyOptions}
              placeholder="Select currency"
              value={form.values.fees?.currency || "USD"}
            />
          </FormField>
          <FormField
            error={{
              msg: (form.errors["fees.rentAmount"] as string) || "",
              touched: form.isTouched("fees.rentAmount"),
            }}
          >
            <FormLabel htmlFor="rentAmount" label={t("form.rentAmount")} />
            <FormInput
              id="rentAmount"
              name="fees.rentAmount"
              type="text"
              value={form.values.fees?.rentAmount || "0.00"}
              onChange={handleOnChange}
              placeholder="Enter rental amount"
              hasError={!!form.errors["fees.rentAmount"]}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["fees.managementFees"] as string) || "",
              touched: form.isTouched("fees.managementFees"),
            }}
          >
            <FormLabel
              htmlFor="managementFees"
              label={t("form.managementFees")}
              tooltip="Monthly fee charged for property management services"
            />
            <FormInput
              id="managementFees"
              name="fees.managementFees"
              type="text"
              value={form.values.fees?.managementFees || "0.00"}
              onChange={handleOnChange}
              placeholder="Enter management fees"
              hasError={!!form.errors["fees.managementFees"]}
            />
          </FormField>
        </div>

        <div className="form-fields">
          <FormField
            error={{
              msg: (form.errors["fees.securityDeposit"] as string) || "",
              touched: form.isTouched("fees.securityDeposit"),
            }}
          >
            <FormLabel
              htmlFor="securityDeposit"
              label={t("form.securityDeposit")}
            />
            <FormInput
              id="securityDeposit"
              name="fees.securityDeposit"
              type="text"
              value={form.values.fees?.securityDeposit || "0.00"}
              onChange={handleOnChange}
              placeholder="Enter security deposit"
              hasError={!!form.errors["fees.securityDeposit"]}
            />
          </FormField>
          <div style={{ width: "50%" }}></div>
        </div>
      </div>
    </>
  );
}

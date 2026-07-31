import React from "react";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { useFormattedInput } from "@hooks/useFormattedInput";
import { LeaseFormValues } from "@interfaces/lease.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  Select,
  Toggle,
} from "@components/FormElements";
import {
  PAYMENT_METHOD_OPTIONS,
  LATE_FEE_TYPE_OPTIONS,
  CURRENCY_INPUT_REGEX,
  CURRENCY_OPTIONS,
} from "@utils/constants";

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  isLimitedEdit?: boolean;
}

export const FinancialDetailsTab = ({
  leaseForm,
  handleOnChange,
  isLimitedEdit = false,
}: Props) => {
  const t = useTranslations("leases");
  const lateFeeType = leaseForm.values.fees.lateFeeType;
  const isFixed = lateFeeType === "fixed";
  const isPercentage = lateFeeType === "percentage";

  const handleLateFeeTypeChange = (
    value: string | React.ChangeEvent<HTMLSelectElement>
  ) => {
    const next = typeof value === "string" ? value : value.target.value;
    handleOnChange(next, "fees.lateFeeType");
    if (next === "percentage") {
      leaseForm.setFieldValue("fees.lateFeeAmount", 0);
    }
    if (next === "fixed") {
      leaseForm.setFieldValue("fees.lateFeePercentage", undefined);
    }
  };

  const rentAmountInput = useFormattedInput({
    value: leaseForm.values.fees.rentAmount,
    onChange: (dollars: number) =>
      leaseForm.setFieldValue("fees.rentAmount", dollars),
    formatForDisplay: (val: number | undefined | null) => (val ?? 0).toFixed(2),
    parseFromInput: (str: string) => parseFloat(str) || 0,
    validateInput: (str: string) =>
      str === "" || CURRENCY_INPUT_REGEX.test(str),
  });

  const securityDepositInput = useFormattedInput({
    value: leaseForm.values.fees.securityDeposit,
    onChange: (dollars: number) =>
      leaseForm.setFieldValue("fees.securityDeposit", dollars),
    formatForDisplay: (val: number | undefined | null) => (val ?? 0).toFixed(2),
    parseFromInput: (str: string) => parseFloat(str) || 0,
    validateInput: (str: string) =>
      str === "" || CURRENCY_INPUT_REGEX.test(str),
  });

  const lateFeeAmountInput = useFormattedInput({
    value: leaseForm.values.fees.lateFeeAmount ?? 0,
    onChange: (dollars: number) =>
      leaseForm.setFieldValue("fees.lateFeeAmount", dollars),
    formatForDisplay: (val: number | undefined | null) => (val ?? 0).toFixed(2),
    parseFromInput: (str: string) => parseFloat(str) || 0,
    validateInput: (str: string) =>
      str === "" || CURRENCY_INPUT_REGEX.test(str),
  });

  return (
    <>
      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["fees.rentAmount"] as string) || "",
            touched: leaseForm.isTouched("fees.rentAmount"),
          }}
        >
          <FormLabel
            htmlFor="rentAmount"
            label={t("form.monthlyRent")}
            required
          />
          <FormInput
            type="text"
            id="rentAmount"
            placeholder="0.00"
            name="fees.rentAmount"
            onChange={rentAmountInput.handleChange}
            onFocus={rentAmountInput.handleFocus}
            onBlur={rentAmountInput.handleBlur}
            hasError={!!leaseForm.errors["fees.rentAmount"]}
            value={rentAmountInput.displayValue}
            disabled={isLimitedEdit}
          />
        </FormField>
        <FormField
          error={{
            msg: (leaseForm.errors["fees.securityDeposit"] as string) || "",
            touched: leaseForm.isTouched("fees.securityDeposit"),
          }}
        >
          <FormLabel
            htmlFor="securityDeposit"
            label={t("form.securityDeposit")}
            required
          />
          <FormInput
            type="text"
            placeholder="0.00"
            id="securityDeposit"
            onChange={securityDepositInput.handleChange}
            onFocus={securityDepositInput.handleFocus}
            onBlur={securityDepositInput.handleBlur}
            name="fees.securityDeposit"
            hasError={!!leaseForm.errors["fees.securityDeposit"]}
            value={securityDepositInput.displayValue}
            disabled={isLimitedEdit}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["fees.rentDueDay"] as string) || "",
            touched: leaseForm.isTouched("fees.rentDueDay"),
          }}
        >
          <FormLabel
            htmlFor="rentDueDay"
            label={t("form.rentDueDay")}
            required
          />
          <FormInput
            id="rentDueDay"
            name="fees.rentDueDay"
            type="number"
            onChange={handleOnChange}
            placeholder="Day of month (1-31)"
            value={leaseForm.values.fees.rentDueDay?.toString() || ""}
            hasError={!!leaseForm.errors["fees.rentDueDay"]}
            min="1"
            max="31"
            disabled={isLimitedEdit}
          />
        </FormField>
        <FormField
          error={{
            msg: (leaseForm.errors["fees.currency"] as string) || "",
            touched: leaseForm.isTouched("fees.currency"),
          }}
        >
          <FormLabel htmlFor="currency" label={t("form.currency")} />
          <Select
            id="currency"
            name="fees.currency"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "fees.currency")
            }
            options={CURRENCY_OPTIONS}
            value={leaseForm.values.fees.currency || "USD"}
            disabled={isLimitedEdit || !!leaseForm.values.property?.id}
          />
          {leaseForm.values.property?.id && (
            <span className="muted" style={{ fontSize: "0.8rem" }}>
              Currency is determined by the property&apos;s country
            </span>
          )}
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg:
              (leaseForm.errors["fees.acceptedPaymentMethod"] as string) || "",
            touched: leaseForm.isTouched("fees.acceptedPaymentMethod"),
          }}
        >
          <FormLabel htmlFor="paymentMethod" label={t("form.paymentMethod")} />
          <Select
            id="paymentMethod"
            name="fees.acceptedPaymentMethod"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "fees.acceptedPaymentMethod")
            }
            options={PAYMENT_METHOD_OPTIONS}
            placeholder="Select payment method"
            value={leaseForm.values.fees.acceptedPaymentMethod || ""}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["fees.lateFeeAmount"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeeAmount"),
          }}
        >
          <FormLabel htmlFor="lateFeeAmount" label={t("form.lateFeeAmount")} />
          <FormInput
            type="text"
            placeholder="0.00"
            id="lateFeeAmount"
            name="fees.lateFeeAmount"
            onChange={lateFeeAmountInput.handleChange}
            onFocus={lateFeeAmountInput.handleFocus}
            onBlur={lateFeeAmountInput.handleBlur}
            hasError={!!leaseForm.errors["fees.lateFeeAmount"]}
            value={lateFeeAmountInput.displayValue}
            disabled={isLimitedEdit || isPercentage}
          />
        </FormField>
        <FormField
          error={{
            msg: (leaseForm.errors["fees.lateFeeDays"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeeDays"),
          }}
        >
          <FormLabel
            htmlFor="lateFeeDays"
            label={t("form.lateFeeGracePeriod")}
          />
          <FormInput
            id="lateFeeDays"
            name="fees.lateFeeDays"
            type="number"
            onChange={handleOnChange}
            placeholder="Days after due date"
            value={leaseForm.values.fees.lateFeeDays?.toString() || ""}
            hasError={!!leaseForm.errors["fees.lateFeeDays"]}
            min="1"
            disabled={isLimitedEdit}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["fees.lateFeeType"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeeType"),
          }}
        >
          <FormLabel htmlFor="lateFeeType" label={t("form.lateFeeType")} />
          <Select
            id="lateFeeType"
            name="fees.lateFeeType"
            onChange={handleLateFeeTypeChange}
            options={LATE_FEE_TYPE_OPTIONS}
            placeholder="Select late fee type"
            value={leaseForm.values.fees.lateFeeType || ""}
            disabled={isLimitedEdit}
          />
        </FormField>
        <FormField
          error={{
            msg: (leaseForm.errors["fees.lateFeePercentage"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeePercentage"),
          }}
        >
          <FormLabel
            htmlFor="lateFeePercentage"
            label={t("form.lateFeePercentage")}
          />
          <FormInput
            id="lateFeePercentage"
            name="fees.lateFeePercentage"
            type="number"
            onChange={handleOnChange}
            placeholder="Enter percentage (0-100)"
            value={leaseForm.values.fees.lateFeePercentage?.toString() || ""}
            hasError={!!leaseForm.errors["fees.lateFeePercentage"]}
            min="0"
            max="100"
            step="0.01"
            disabled={isLimitedEdit || isFixed}
          />
        </FormField>
      </div>

      {/* Payment Generation */}
      {!isLimitedEdit && (
        <div className="toggle-container mt-4">
          <div className="toggle-label">
            <h4>Auto-Generate First Payment</h4>
            <p>
              Automatically create the first month&apos;s invoice (pro-rated
              rent + deposits) when the tenant signs the lease
            </p>
          </div>
          <Toggle
            id="generateFirstPaymentOnActivation"
            name="generateFirstPaymentOnActivation"
            initialState={
              leaseForm.values.generateFirstPaymentOnActivation || false
            }
            onChange={(checked) =>
              handleOnChange(checked, "generateFirstPaymentOnActivation")
            }
          />
        </div>
      )}
    </>
  );
};

import React from "react";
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

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  isLimitedEdit?: boolean;
}

export const FinancialDetailsTab = ({ leaseForm, handleOnChange, isLimitedEdit = false }: Props) => {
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
    formatForDisplay: (val: number | undefined | null) =>
      (val ?? 0).toFixed(2),
    parseFromInput: (str: string) => parseFloat(str) || 0,
    validateInput: (str: string) => str === "" || /^\d*\.?\d{0,2}$/.test(str),
  });

  const securityDepositInput = useFormattedInput({
    value: leaseForm.values.fees.securityDeposit,
    onChange: (dollars: number) =>
      leaseForm.setFieldValue("fees.securityDeposit", dollars),
    formatForDisplay: (val: number | undefined | null) =>
      (val ?? 0).toFixed(2),
    parseFromInput: (str: string) => parseFloat(str) || 0,
    validateInput: (str: string) => str === "" || /^\d*\.?\d{0,2}$/.test(str),
  });

  const lateFeeAmountInput = useFormattedInput({
    value: leaseForm.values.fees.lateFeeAmount ?? 0,
    onChange: (dollars: number) =>
      leaseForm.setFieldValue("fees.lateFeeAmount", dollars),
    formatForDisplay: (val: number | undefined | null) =>
      (val ?? 0).toFixed(2),
    parseFromInput: (str: string) => parseFloat(str) || 0,
    validateInput: (str: string) => str === "" || /^\d*\.?\d{0,2}$/.test(str),
  });

  const currencyOptions = [
    { value: "USD", label: "USD - US Dollar" },
    { value: "CAD", label: "CAD - Canadian Dollar" },
    { value: "EUR", label: "EUR - Euro" },
    { value: "GBP", label: "GBP - British Pound" },
    { value: "NGN", label: "NGN - Nigerian Naira" },
    { value: "KES", label: "KES - Kenyan Shilling" },
    { value: "ZAR", label: "ZAR - South African Rand" },
    { value: "GHS", label: "GHS - Ghanaian Cedi" },
    { value: "AUD", label: "AUD - Australian Dollar" },
    { value: "JPY", label: "JPY - Japanese Yen" },
    { value: "INR", label: "INR - Indian Rupee" },
    { value: "AED", label: "AED - UAE Dirham" },
  ];

  const paymentMethodOptions = [
    { value: "", label: "Select payment method" },
    { value: "auto-debit", label: "Auto-Debit" },
    { value: "cash", label: "Cash" },
    { value: "e-transfer", label: "E-Transfer" },
    { value: "check", label: "Check" },
  ];

  const lateFeeTypeOptions = [
    { value: "", label: "Select late fee type" },
    { value: "fixed", label: "Fixed Amount" },
    { value: "percentage", label: "Percentage" },
  ];

  return (
    <>
      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["fees.rentAmount"] as string) || "",
            touched: leaseForm.isTouched("fees.rentAmount"),
          }}
        >
          <FormLabel htmlFor="rentAmount" label="Monthly Rent" required />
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
            label="Security Deposit"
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
          <FormLabel htmlFor="rentDueDay" label="Rent Due Day" required />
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
          />
        </FormField>
        <FormField
          error={{
            msg: (leaseForm.errors["fees.currency"] as string) || "",
            touched: leaseForm.isTouched("fees.currency"),
          }}
        >
          <FormLabel htmlFor="currency" label="Currency" />
          <Select
            id="currency"
            name="fees.currency"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "fees.currency")
            }
            options={currencyOptions}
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
          <FormLabel htmlFor="paymentMethod" label="Accepted Payment Method" />
          <Select
            id="paymentMethod"
            name="fees.acceptedPaymentMethod"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "fees.acceptedPaymentMethod")
            }
            options={paymentMethodOptions}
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
          <FormLabel htmlFor="lateFeeAmount" label="Late Fee Amount" />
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
            disabled={isPercentage}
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
            label="Late Fee Grace Period (Days)"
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
          <FormLabel htmlFor="lateFeeType" label="Late Fee Type" />
          <Select
            id="lateFeeType"
            name="fees.lateFeeType"
            onChange={handleLateFeeTypeChange}
            options={lateFeeTypeOptions}
            placeholder="Select late fee type"
            value={leaseForm.values.fees.lateFeeType || ""}
          />
        </FormField>
        <FormField
          error={{
            msg: (leaseForm.errors["fees.lateFeePercentage"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeePercentage"),
          }}
        >
          <FormLabel htmlFor="lateFeePercentage" label="Late Fee Percentage" />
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
            disabled={isFixed}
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

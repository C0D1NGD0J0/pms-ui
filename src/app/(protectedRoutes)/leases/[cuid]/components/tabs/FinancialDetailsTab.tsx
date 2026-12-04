import React from "react";
import { Icon } from "@components/Icon";
import { useAuth } from "@store/auth.store";
import { UseFormReturnType } from "@mantine/form";
import { useTranslations, useLocale } from "next-intl";
import { formatCurrency } from "@utils/currencyMapper";
import { monthlyFromAnnual } from "@utils/leaseHelpers";
import { LeaseFormValues } from "@interfaces/lease.interface";
import {
  FormField,
  FormInput,
  FormLabel,
  TextArea,
  Select,
  Toggle,
} from "@components/FormElements";
import {
  formatCurrencyDisplay,
  validateCurrencyInput,
  parseCurrencyInput,
  useFormattedInput,
} from "@hooks/useFormattedInput";
import {
  PROCESSING_FEE_PAYER_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  LATE_FEE_TYPE_OPTIONS,
  BANK_TRANSFER_FEE,
  CURRENCY_OPTIONS,
} from "@utils/constants";

const currencyLabel = (code?: string) =>
  CURRENCY_OPTIONS.find((option) => option.value === code)?.label ?? code ?? "";

const OFFLINE_PAYMENT_METHODS: string[] = [
  "bank-transfer",
  "e-transfer",
  "cash",
  "check",
];

const FIXED_LATE_FEE_OPTIONS = LATE_FEE_TYPE_OPTIONS.filter(
  (option) => option.value !== "percentage"
);

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  isLimitedEdit?: boolean;
  getAutoFillHint?: (field: string) => string | null;
}

export const FinancialDetailsTab = ({
  leaseForm,
  handleOnChange,
  isLimitedEdit = false,
  getAutoFillHint,
}: Props) => {
  const t = useTranslations("leases");
  const locale = useLocale();
  const { user } = useAuth();
  // Auto-debit leases bill through the payment account; the API rejects them until it's ready
  const onlinePaymentsReady = !!(
    user?.paymentProcessor?.chargesEnabled &&
    user?.paymentProcessor?.payoutsEnabled
  );
  const lateFeeType = leaseForm.values.fees.lateFeeType;
  const isFixed = lateFeeType === "fixed";
  const isPercentage = lateFeeType === "percentage";
  const isAnnual = leaseForm.values.fees.paymentFrequency === "annual";
  const paymentMethod = leaseForm.values.fees.acceptedPaymentMethod;
  // Methods the tenant pays outside the app — only these get payment instructions
  const isOfflinePayment = OFFLINE_PAYMENT_METHODS.includes(
    paymentMethod as string
  );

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
    formatForDisplay: formatCurrencyDisplay,
    parseFromInput: parseCurrencyInput,
    validateInput: validateCurrencyInput,
  });

  const annualRentInput = useFormattedInput({
    value: leaseForm.values.fees.annualRentAmount ?? 0,
    onChange: (dollars: number) => {
      leaseForm.setFieldValue("fees.annualRentAmount", dollars);
      leaseForm.setFieldValue("fees.rentAmount", monthlyFromAnnual(dollars));
    },
    formatForDisplay: formatCurrencyDisplay,
    parseFromInput: parseCurrencyInput,
    validateInput: validateCurrencyInput,
  });

  const securityDepositInput = useFormattedInput({
    value: leaseForm.values.fees.securityDeposit,
    onChange: (dollars: number) =>
      leaseForm.setFieldValue("fees.securityDeposit", dollars),
    formatForDisplay: formatCurrencyDisplay,
    parseFromInput: parseCurrencyInput,
    validateInput: validateCurrencyInput,
  });

  const lateFeeAmountInput = useFormattedInput({
    value: leaseForm.values.fees.lateFeeAmount ?? 0,
    onChange: (dollars: number) =>
      leaseForm.setFieldValue("fees.lateFeeAmount", dollars),
    formatForDisplay: formatCurrencyDisplay,
    parseFromInput: parseCurrencyInput,
    validateInput: validateCurrencyInput,
  });

  return (
    <>
      <div className="form-fields">
        {isAnnual ? (
          <FormField
            error={{
              msg: (leaseForm.errors["fees.annualRentAmount"] as string) || "",
              touched: leaseForm.isTouched("fees.annualRentAmount"),
            }}
          >
            <FormLabel
              htmlFor="annualRentAmount"
              label={t("form.annualRent")}
              required
            />
            <FormInput
              type="text"
              id="annualRentAmount"
              placeholder="0.00"
              name="fees.annualRentAmount"
              onChange={annualRentInput.handleChange}
              onFocus={annualRentInput.handleFocus}
              onBlur={annualRentInput.handleBlur}
              hasError={!!leaseForm.errors["fees.annualRentAmount"]}
              value={annualRentInput.displayValue}
              disabled={isLimitedEdit}
            />
          </FormField>
        ) : (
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
        )}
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
      {/* Below the row, not inside the field, so both inputs stay aligned */}
      {isAnnual && (
        <p className="lease-term-hint">
          <Icon name="bx-info-circle" />
          <span>
            {t("form.monthlyEquivalent", {
              amount: formatCurrencyDisplay(
                Number(leaseForm.values.fees.rentAmount) || 0
              ),
            })}{" "}
            {t("form.annualDueHint")}
          </span>
        </p>
      )}

      <div className="form-fields">
        {/* Yearly leases are due on the start-date anniversary, so no due day */}
        {!isAnnual && (
          <FormField
            error={{
              msg: (leaseForm.errors["fees.rentDueDay"] as string) || "",
              touched: leaseForm.isTouched("fees.rentDueDay"),
            }}
          >
            <FormLabel
              htmlFor="rentDueDay"
              label={t("form.rentDueDay")}
              tooltip="Day of the month rent is due (1–31). Day 31 rolls to the last day of shorter months"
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
            {getAutoFillHint?.("fees.rentDueDay") && (
              <span className="field-hint">
                {getAutoFillHint("fees.rentDueDay")}
              </span>
            )}
          </FormField>
        )}
        <FormField
          error={{
            msg: (leaseForm.errors["fees.currency"] as string) || "",
            touched: leaseForm.isTouched("fees.currency"),
          }}
        >
          <FormLabel htmlFor="currency" label={t("form.currency")} />
          {/* Read-only: the API always uses the property's currency (which is the
              account's currency), whatever the form sends */}
          <FormInput
            id="currency"
            name="fees.currency"
            type="text"
            value={
              leaseForm.values.property?.pid
                ? currencyLabel(leaseForm.values.fees.currency)
                : ""
            }
            placeholder="Set from the property"
            onChange={() => {}}
            disabled
          />
          <span className="field-hint">
            Set by your account&apos;s currency, through the property.
          </span>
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
          <FormLabel
            htmlFor="paymentMethod"
            label={t("form.paymentMethod")}
            tooltip="The accepted method of rent payment for this lease"
          />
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
          {paymentMethod === "auto-debit" && !onlinePaymentsReady && (
            <span className="field-hint">
              {t("form.autoDebitNeedsOnboarding")}
            </span>
          )}
        </FormField>
      </div>

      {/* Bank (auto-debit) only: card fees always come out of the payout */}
      {paymentMethod === "auto-debit" && (
        <div className="form-fields">
          <FormField
            error={{
              msg:
                (leaseForm.errors["fees.processingFeePayer"] as string) || "",
              touched: leaseForm.isTouched("fees.processingFeePayer"),
            }}
          >
            <FormLabel
              htmlFor="processingFeePayer"
              label={t("form.processingFeePayer", {
                rate: BANK_TRANSFER_FEE.percentRate.toLocaleString(locale),
                // The cap depends on who pays: lower when it's passed on to the tenant
                cap: formatCurrency(
                  leaseForm.values.fees.processingFeePayer === "tenant"
                    ? BANK_TRANSFER_FEE.tenantCapCents
                    : BANK_TRANSFER_FEE.landlordCapCents,
                  leaseForm.values.fees.currency
                ),
              })}
            />
            <Select
              id="processingFeePayer"
              name="fees.processingFeePayer"
              onChange={(
                value: string | React.ChangeEvent<HTMLSelectElement>
              ) => handleOnChange(value, "fees.processingFeePayer")}
              options={PROCESSING_FEE_PAYER_OPTIONS}
              value={leaseForm.values.fees.processingFeePayer || "landlord"}
            />
            <span className="field-hint">
              {t("form.processingFeePayerHint")}
            </span>
          </FormField>
        </div>
      )}

      {/* Paid outside the app (cash, cheque, transfer): tell the tenant how to pay */}
      {isOfflinePayment && (
        <div className="form-fields">
          <FormField
            error={{
              msg:
                (leaseForm.errors["fees.paymentInstructions"] as string) || "",
              touched: leaseForm.isTouched("fees.paymentInstructions"),
            }}
          >
            <FormLabel
              htmlFor="paymentInstructions"
              label={t("form.paymentInstructions")}
            />
            <TextArea
              id="paymentInstructions"
              name="fees.paymentInstructions"
              value={leaseForm.values.fees.paymentInstructions || ""}
              onChange={(e) =>
                leaseForm.setFieldValue(
                  "fees.paymentInstructions",
                  e.target.value
                )
              }
              rows={3}
              maxLength={1000}
            />
            <span className="field-hint">
              {t("form.paymentInstructionsHint")}
            </span>
          </FormField>
        </div>
      )}

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["fees.lateFeeType"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeeType"),
          }}
        >
          <FormLabel
            htmlFor="lateFeeType"
            label={t("form.lateFeeType")}
            tooltip="Fixed charges a flat amount; Percentage calculates the fee as a percentage of rent"
          />
          <Select
            id="lateFeeType"
            name="fees.lateFeeType"
            onChange={handleLateFeeTypeChange}
            options={isAnnual ? FIXED_LATE_FEE_OPTIONS : LATE_FEE_TYPE_OPTIONS}
            placeholder="Select late fee type"
            value={leaseForm.values.fees.lateFeeType || ""}
            disabled={isLimitedEdit}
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
            tooltip="Number of days after the due date before a late fee is applied"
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
      {isAnnual && (
        <p className="lease-term-hint">
          <Icon name="bx-info-circle" />
          <span>{t("form.annualLateFeeHint")}</span>
        </p>
      )}

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["fees.lateFeeAmount"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeeAmount"),
          }}
        >
          <FormLabel
            htmlFor="lateFeeAmount"
            label={t("form.lateFeeAmount")}
            tooltip="Flat fee charged when rent is late, after the grace period"
          />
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
            msg: (leaseForm.errors["fees.lateFeePercentage"] as string) || "",
            touched: leaseForm.isTouched("fees.lateFeePercentage"),
          }}
        >
          <FormLabel
            htmlFor="lateFeePercentage"
            label={t("form.lateFeePercentage")}
            tooltip="Percentage of rent charged as a late fee, after the grace period"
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
            disabled={isLimitedEdit || isFixed || isAnnual}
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

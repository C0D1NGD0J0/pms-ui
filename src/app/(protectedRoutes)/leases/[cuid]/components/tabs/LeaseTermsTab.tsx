import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { useEntitlements } from "@src/hooks/contexts";
import { formatCurrencyDisplay } from "@hooks/useFormattedInput";
import { useLeaseTemplates } from "@leases/hooks/useLeaseTemplates";
import { toDateInputString, formatDate } from "@utils/dateFormatter";
import { LeaseFormValues, LeaseTypeEnum } from "@interfaces/lease.interface";
import { RENT_FREQUENCY_OPTIONS, LEASE_TYPE_OPTIONS } from "@utils/constants";
import type { AutoAdjustmentChanges } from "@leases/hooks/useAutoAdjustmentsConfirm";
import {
  annualLeaseMinimumEndDate,
  monthlyFromAnnual,
} from "@utils/leaseHelpers";
import {
  differenceInMonths,
  differenceInDays,
  addMonths,
  parseISO,
  addDays,
} from "date-fns";
import {
  DatePicker,
  FormField,
  FormLabel,
  Tooltip,
  Button,
  Select,
} from "@components/FormElements";

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  cuid: string;
  isLimitedEdit?: boolean;
  /** Told what a frequency change filled in or changed, for confirmation on save */
  onAutoAdjust?: (changes: AutoAdjustmentChanges) => void;
  /**
   * Rent paid yearly is offered only in markets where it's the norm (Nigeria for now). The API
   * decides per property from its country — see MARKET_RULES in pms-api app/utils/marketRules.ts
   * for why it's the property's country (not currency or account) and why unknown means monthly.
   */
  annualRentAllowed?: boolean;
}

export const LeaseTermsTab = ({
  leaseForm,
  handleOnChange,
  cuid,
  isLimitedEdit = false,
  onAutoAdjust,
  annualRentAllowed = false,
}: Props) => {
  const t = useTranslations("leases");
  const { hasFeature } = useEntitlements();
  const hasTemplates = hasFeature("leaseTemplates");
  const { data: templates, isLoading } = useLeaseTemplates(cuid);

  const templateOptions = [
    { value: "", label: "Select lease template" },
    ...(templates || []).map((t) => ({
      value: t.templateType,
      label: t.displayName,
    })),
  ];

  const calculateDuration = () => {
    const { startDate, endDate } = leaseForm.values.duration;
    if (!startDate || !endDate) return null;

    const start = new Date(startDate);
    const end = new Date(endDate);
    const totalMonths = differenceInMonths(end, start);

    if (totalMonths > 0) {
      const years = Math.floor(totalMonths / 12);
      const months = totalMonths % 12;
      if (years > 0 && months > 0)
        return `${years} year${years > 1 ? "s" : ""}, ${months} month${months > 1 ? "s" : ""}`;
      if (years > 0) return `${years} year${years > 1 ? "s" : ""}`;
      return `${totalMonths} month${totalMonths > 1 ? "s" : ""}`;
    }

    const days = differenceInDays(end, start);
    return `${days} day${days !== 1 ? "s" : ""}`;
  };

  // How often rent is paid shapes the rest of the lease: a yearly lease is fixed-term,
  // runs at least 12 months, bills annual rent and only takes a fixed late fee
  const isAnnual = leaseForm.values.fees?.paymentFrequency === "annual";
  // A lease already paid yearly keeps showing it, wherever the property is
  const showFrequency = annualRentAllowed || isAnnual;
  const leaseTypeOptions = isAnnual
    ? LEASE_TYPE_OPTIONS.filter(
        (option) => option.value !== LeaseTypeEnum.MONTH_TO_MONTH
      )
    : LEASE_TYPE_OPTIONS;

  const handleFrequencyChange = (
    value: string | React.ChangeEvent<HTMLSelectElement>
  ) => {
    const next = typeof value === "string" ? value : value.target.value;
    leaseForm.setFieldValue("fees.paymentFrequency", next as any);
    if (next !== "annual") {
      // Monthly again: the annual rent no longer applies. The late fee and lease type changes
      // are still in effect, so they stay listed.
      onAutoAdjust?.({ annualRent: null });
      return;
    }

    const { fees } = leaseForm.values;
    const changes: AutoAdjustmentChanges = {};
    // Start from the monthly rent already filled in (e.g. from the property)
    const annual =
      Number(fees.annualRentAmount) || Number(fees.rentAmount) * 12;
    if (!Number(fees.annualRentAmount) && annual > 0) {
      changes.annualRent = t("form.autoAdjust.annualRent", {
        amount: formatCurrencyDisplay(annual),
      });
    }
    leaseForm.setFieldValue("fees.annualRentAmount", annual);
    leaseForm.setFieldValue("fees.rentAmount", monthlyFromAnnual(annual));
    if (fees.lateFeeType === "percentage") {
      leaseForm.setFieldValue("fees.lateFeeType", "fixed");
      leaseForm.setFieldValue("fees.lateFeePercentage", undefined);
      changes.lateFeeFixed = t("form.autoAdjust.lateFeeFixed");
    }
    if (leaseForm.values.type === LeaseTypeEnum.MONTH_TO_MONTH) {
      leaseForm.setFieldValue("type", LeaseTypeEnum.FIXED_TERM);
      changes.fixedTerm = t("form.autoAdjust.fixedTerm");
    }
    if (Object.keys(changes).length) onAutoAdjust?.(changes);
  };

  let frequencyHint = "";
  if (isLimitedEdit) frequencyHint = t("form.frequencyLockedHint");
  else if (isAnnual) frequencyHint = t("form.annualTermHint");

  const isFixedTerm = leaseForm.values.type === LeaseTypeEnum.FIXED_TERM;
  const duration = isFixedTerm ? calculateDuration() : null;

  const startDateStr = leaseForm.values.duration.startDate
    ? toDateInputString(leaseForm.values.duration.startDate)
    : null;

  const endDateStr = leaseForm.values.duration.endDate
    ? toDateInputString(leaseForm.values.duration.endDate)
    : null;

  const isMonthToMonth = leaseForm.values.type === LeaseTypeEnum.MONTH_TO_MONTH;
  let minimumTermLabel = "90 days";
  let leaseKind = "fixed-term leases";
  if (isAnnual) {
    minimumTermLabel = "12 months";
    leaseKind = "leases paid yearly";
  } else if (isMonthToMonth) {
    minimumTermLabel = "1 month";
    leaseKind = "month-to-month leases";
  }

  const minEndDateStr = startDateStr
    ? (() => {
        if (isAnnual) return annualLeaseMinimumEndDate(startDateStr);
        // parseISO reads "YYYY-MM-DD" as a local date (new Date would read it as UTC)
        const start = parseISO(startDateStr);
        const min = isMonthToMonth ? addMonths(start, 1) : addDays(start, 90);
        return toDateInputString(min);
      })()
    : null;
  // Offered, never applied on its own: the end date may already be what the user wants
  const suggestedEndDateStr =
    isAnnual && minEndDateStr && (!endDateStr || endDateStr < minEndDateStr)
      ? minEndDateStr
      : null;

  return (
    <>
      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors.type as string) || "",
            touched: leaseForm.isTouched("type"),
          }}
        >
          <FormLabel
            htmlFor="leaseType"
            label={t("leaseType")}
            tooltip="Fixed-term has set start and end dates. Month-to-month auto-renews each month"
            required
          />
          <Select
            id="leaseType"
            name="type"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "type")
            }
            options={leaseTypeOptions}
            placeholder="Select lease type"
            value={leaseForm.values.type}
            disabled={isLimitedEdit}
          />
        </FormField>

        {showFrequency && (
          <FormField
            error={{
              msg: (leaseForm.errors["fees.paymentFrequency"] as string) || "",
              touched: leaseForm.isTouched("fees.paymentFrequency"),
            }}
          >
            <FormLabel
              htmlFor="paymentFrequency"
              label={t("form.paymentFrequency")}
            />
            <Select
              id="paymentFrequency"
              name="fees.paymentFrequency"
              onChange={handleFrequencyChange}
              options={RENT_FREQUENCY_OPTIONS}
              value={leaseForm.values.fees?.paymentFrequency || "monthly"}
              disabled={isLimitedEdit}
            />
          </FormField>
        )}
      </div>
      {/* Below the row, not inside the field, so Lease Type and this input stay aligned */}
      {frequencyHint && (
        <p className="lease-term-hint">
          <Icon name="bx-info-circle" />
          <span>{frequencyHint}</span>
        </p>
      )}

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors.templateType as string) || "",
            touched: leaseForm.isTouched("templateType"),
          }}
        >
          <div className="lease-term-label-row">
            <FormLabel
              htmlFor="templateType"
              label={t("form.selectTemplate")}
              tooltip="Pre-configured lease template based on property type. Available templates depend on your subscription plan"
              required
            />
            {!hasTemplates && (
              <Tooltip
                content="Available on the Portfolio plan. Upgrade to access the full template library."
                placement="right"
              >
                <Icon name="bx-lock-alt" className="lease-term-lock-icon" />
              </Tooltip>
            )}
          </div>
          <Select
            id="templateType"
            name="templateType"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "templateType")
            }
            options={templateOptions}
            placeholder={
              isLoading ? "Loading templates…" : "Select lease template"
            }
            value={leaseForm.values.templateType || ""}
            disabled={!hasTemplates || isLimitedEdit}
          />
        </FormField>
      </div>

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["duration.startDate"] as string) || "",
            touched: leaseForm.isTouched("duration.startDate"),
          }}
        >
          <div className="lease-term-label-row">
            <FormLabel htmlFor="startDate" label={t("startDate")} required />
            <Tooltip content="Must be today or a future date" placement="right">
              <Icon name="bx-info-circle" className="lease-term-lock-icon" />
            </Tooltip>
          </div>
          <DatePicker
            id="startDate"
            name="duration.startDate"
            onChange={(value) => handleOnChange(value, "duration.startDate")}
            placeholder="Select start date"
            disablePastDates={!isLimitedEdit}
            disabled={isLimitedEdit}
            value={
              leaseForm.values.duration.startDate
                ? toDateInputString(leaseForm.values.duration.startDate)
                : null
            }
          />
        </FormField>
        <FormField
          error={{
            msg: (leaseForm.errors["duration.endDate"] as string) || "",
            touched: leaseForm.isTouched("duration.endDate"),
          }}
        >
          <div className="lease-term-label-row">
            <FormLabel htmlFor="endDate" label={t("endDate")} required />
            <Tooltip
              content={`Must be at least ${minimumTermLabel} after the start date`}
              placement="right"
            >
              <Icon name="bx-info-circle" className="lease-term-lock-icon" />
            </Tooltip>
          </div>
          <DatePicker
            id="endDate"
            name="duration.endDate"
            onChange={(value) => handleOnChange(value, "duration.endDate")}
            placeholder="Select end date"
            minDate={isLimitedEdit ? null : minEndDateStr}
            disabled={isLimitedEdit}
            value={
              leaseForm.values.duration.endDate
                ? toDateInputString(leaseForm.values.duration.endDate)
                : null
            }
          />
        </FormField>
      </div>
      {/* Below the row, not inside the End Date field, so both date inputs stay aligned */}
      {!isLimitedEdit && (
        <p className="lease-term-hint">
          <Icon name="bx-info-circle" />
          <span>
            {minEndDateStr
              ? `Earliest end date: ${formatDate(minEndDateStr, {
                  displayFormat: "shortMonth",
                })} — ${leaseKind} run at least ${minimumTermLabel}.`
              : `${leaseKind.charAt(0).toUpperCase()}${leaseKind.slice(1)} run at least ${minimumTermLabel}. Pick a start date first.`}{" "}
            {suggestedEndDateStr && (
              <Button
                variant="plain"
                type="button"
                className="lease-term-hint__action"
                onClick={() =>
                  handleOnChange(suggestedEndDateStr, "duration.endDate")
                }
              >
                {t("form.useSuggestedEndDate", {
                  date: formatDate(suggestedEndDateStr, {
                    displayFormat: "shortMonth",
                  }),
                })}
              </Button>
            )}
          </span>
        </p>
      )}

      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors["duration.moveInDate"] as string) || "",
            touched: leaseForm.isTouched("duration.moveInDate"),
          }}
        >
          <FormLabel htmlFor="moveInDate" label={t("moveInDate")} />
          <DatePicker
            id="moveInDate"
            name="duration.moveInDate"
            onChange={(value) => handleOnChange(value, "duration.moveInDate")}
            placeholder="Select move-in date (optional)"
            minDate={isLimitedEdit ? null : startDateStr}
            maxDate={isLimitedEdit ? null : endDateStr}
            disabled={isLimitedEdit}
            value={
              leaseForm.values.duration.moveInDate
                ? toDateInputString(leaseForm.values.duration.moveInDate)
                : null
            }
          />
        </FormField>
      </div>

      {isFixedTerm && duration && (
        <div className="info-banner">
          <Icon name="bx-time-five" />
          <div>
            <strong>Lease Duration:</strong> {duration}
          </div>
        </div>
      )}
    </>
  );
};

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { useEntitlements } from "@src/hooks/contexts";
import { LEASE_TYPE_OPTIONS } from "@utils/constants";
import { useLeaseTemplates } from "@leases/hooks/useLeaseTemplates";
import { toDateInputString, formatDate } from "@utils/dateFormatter";
import { LeaseFormValues, LeaseTypeEnum } from "@interfaces/lease.interface";
import {
  DatePicker,
  FormField,
  FormLabel,
  Tooltip,
  Select,
} from "@components/FormElements";
import {
  differenceInMonths,
  differenceInDays,
  addMonths,
  parseISO,
  addDays,
} from "date-fns";

interface Props {
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  handleOnChange: (e: any, field?: string) => void;
  cuid: string;
  isLimitedEdit?: boolean;
}

export const LeaseTermsTab = ({
  leaseForm,
  handleOnChange,
  cuid,
  isLimitedEdit = false,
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

  const isFixedTerm = leaseForm.values.type === LeaseTypeEnum.FIXED_TERM;
  const duration = isFixedTerm ? calculateDuration() : null;

  const startDateStr = leaseForm.values.duration.startDate
    ? toDateInputString(leaseForm.values.duration.startDate)
    : null;

  const endDateStr = leaseForm.values.duration.endDate
    ? toDateInputString(leaseForm.values.duration.endDate)
    : null;

  const isMonthToMonth = leaseForm.values.type === LeaseTypeEnum.MONTH_TO_MONTH;
  const minimumTermLabel = isMonthToMonth ? "1 month" : "90 days";

  const minEndDateStr = startDateStr
    ? (() => {
        // parseISO reads "YYYY-MM-DD" as a local date (new Date would read it as UTC)
        const start = parseISO(startDateStr);
        const min = isMonthToMonth ? addMonths(start, 1) : addDays(start, 90);
        return toDateInputString(min);
      })()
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
            options={LEASE_TYPE_OPTIONS}
            placeholder="Select lease type"
            value={leaseForm.values.type}
            disabled={isLimitedEdit}
          />
        </FormField>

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
                })} — ${isMonthToMonth ? "month-to-month" : "fixed-term"} leases run at least ${minimumTermLabel}.`
              : `${isMonthToMonth ? "Month-to-month" : "Fixed-term"} leases run at least ${minimumTermLabel}. Pick a start date first.`}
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

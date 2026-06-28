import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { useEntitlements } from "@src/hooks/contexts";
import { LEASE_TYPE_OPTIONS } from "@utils/constants";
import { useLeaseTemplates } from "@leases/hooks/useLeaseTemplates";
import { LeaseFormValues, LeaseTypeEnum } from "@interfaces/lease.interface";
import {
  differenceInMonths,
  differenceInDays,
  addMonths,
  addDays,
} from "date-fns";
import {
  DatePicker,
  FormField,
  FormLabel,
  Tooltip,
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
    ? typeof leaseForm.values.duration.startDate === "string"
      ? leaseForm.values.duration.startDate
      : leaseForm.values.duration.startDate.toISOString().split("T")[0]
    : null;

  const endDateStr = leaseForm.values.duration.endDate
    ? typeof leaseForm.values.duration.endDate === "string"
      ? leaseForm.values.duration.endDate
      : leaseForm.values.duration.endDate.toISOString().split("T")[0]
    : null;

  const minEndDateStr = startDateStr
    ? (() => {
        const start = new Date(startDateStr);
        const min =
          leaseForm.values.type === LeaseTypeEnum.MONTH_TO_MONTH
            ? addMonths(start, 1)
            : addDays(start, 90);
        return min.toISOString().split("T")[0];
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
          <FormLabel htmlFor="leaseType" label={t("leaseType")} required />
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
              required
            />
            {!hasTemplates && (
              <Tooltip
                content="Available on Growth and Portfolio plans. Upgrade to choose from the full template library."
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
                ? typeof leaseForm.values.duration.startDate === "string"
                  ? leaseForm.values.duration.startDate
                  : leaseForm.values.duration.startDate
                      .toISOString()
                      .split("T")[0]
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
              content={
                leaseForm.values.type === LeaseTypeEnum.MONTH_TO_MONTH
                  ? "Must be at least 1 month after the start date"
                  : "Must be at least 90 days after the start date"
              }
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
                ? typeof leaseForm.values.duration.endDate === "string"
                  ? leaseForm.values.duration.endDate
                  : leaseForm.values.duration.endDate
                      .toISOString()
                      .split("T")[0]
                : null
            }
          />
        </FormField>
      </div>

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
                ? typeof leaseForm.values.duration.moveInDate === "string"
                  ? leaseForm.values.duration.moveInDate
                  : leaseForm.values.duration.moveInDate
                      .toISOString()
                      .split("T")[0]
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

import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { useEntitlements } from "@src/hooks/contexts";
import { differenceInMonths, differenceInDays } from "date-fns";
import { useLeaseTemplates } from "@leases/hooks/useLeaseTemplates";
import { LeaseFormValues, LeaseTypeEnum } from "@interfaces/lease.interface";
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
}

export const LeaseTermsTab = ({ leaseForm, handleOnChange, cuid }: Props) => {
  const { hasFeature } = useEntitlements();
  const hasTemplates = hasFeature("leaseTemplates");
  const { data: templates, isLoading } = useLeaseTemplates(cuid);

  const leaseTypeOptions = [
    { value: "", label: "Select lease type" },
    { value: LeaseTypeEnum.FIXED_TERM, label: "Fixed Term" },
    { value: LeaseTypeEnum.MONTH_TO_MONTH, label: "Month to Month" },
  ];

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

  return (
    <>
      <div className="form-fields">
        <FormField
          error={{
            msg: (leaseForm.errors.type as string) || "",
            touched: leaseForm.isTouched("type"),
          }}
        >
          <FormLabel htmlFor="leaseType" label="Lease Type" required />
          <Select
            id="leaseType"
            name="type"
            onChange={(value: string | React.ChangeEvent<HTMLSelectElement>) =>
              handleOnChange(value, "type")
            }
            options={leaseTypeOptions}
            placeholder="Select lease type"
            value={leaseForm.values.type}
          />
        </FormField>

        <FormField
          error={{
            msg: (leaseForm.errors.templateType as string) || "",
            touched: leaseForm.isTouched("templateType"),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <FormLabel htmlFor="templateType" label="Lease Template" required />
            {!hasTemplates && (
              <Tooltip
                content="Available on Growth and Portfolio plans. Upgrade to choose from the full template library."
                placement="right"
              >
                <i
                  className="bx bx-lock-alt"
                  style={{
                    cursor: "help",
                    fontSize: "0.85em",
                    marginBottom: "4px",
                  }}
                />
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
            disabled={!hasTemplates}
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
          <FormLabel htmlFor="startDate" label="Start Date" required />
          <DatePicker
            id="startDate"
            name="duration.startDate"
            onChange={(value) => handleOnChange(value, "duration.startDate")}
            placeholder="Select start date"
            disablePastDates={false}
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
          <FormLabel htmlFor="endDate" label="End Date" required />
          <DatePicker
            id="endDate"
            name="duration.endDate"
            onChange={(value) => handleOnChange(value, "duration.endDate")}
            placeholder="Select end date"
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
          <FormLabel htmlFor="moveInDate" label="Move-In Date" />
          <DatePicker
            id="moveInDate"
            name="duration.moveInDate"
            onChange={(value) => handleOnChange(value, "duration.moveInDate")}
            placeholder="Select move-in date (optional)"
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
          <i className="bx bx-time-five"></i>
          <div>
            <strong>Lease Duration:</strong> {duration}
          </div>
        </div>
      )}
    </>
  );
};

"use client";

import { format } from "date-fns";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { Select as AntSelect } from "antd";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { useQuery } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { zodResolver } from "mantine-form-zod-resolver";
import { REPORT_SECTIONS } from "@interfaces/report.interface";
import React, { ChangeEvent, useEffect, useState, useMemo } from "react";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  FormField,
  FormLabel,
  Checkbox,
  Button,
  Select,
  Toggle,
} from "@components/FormElements";
import {
  type ScheduleFormValues,
  defaultScheduleValues,
  scheduleSchema,
} from "@validations/report.validations";

import { useReportSchedule } from "../../hooks/queries/useReportSchedule";
import { useReportScheduleMutations } from "../../hooks/mutations/useReportScheduleMutations";

interface ScheduleTabProps {
  cuid: string;
}

const FREQUENCY_OPTIONS = [
  { label: "Monthly", value: "monthly" },
  { label: "Quarterly", value: "quarterly" },
];

export const ScheduleTab: React.FC<ScheduleTabProps> = ({ cuid }) => {
  const t = useTranslations("reports");
  const [isEditing, setIsEditing] = useState(false);

  const { schedule, isLoading } = useReportSchedule(cuid);
  const { upsertSchedule, isUpserting, deleteSchedule, isDeleting } =
    useReportScheduleMutations(cuid);

  const form = useForm<ScheduleFormValues>({
    validate: zodResolver(scheduleSchema),
    initialValues: { ...defaultScheduleValues },
    validateInputOnBlur: true,
  });

  const { data: propertiesData } = useQuery({
    queryKey: ["report-properties", cuid],
    queryFn: () => propertyService.getClientProperties(cuid),
    enabled: !!cuid,
    staleTime: 5 * 60 * 1000,
  });

  const propertyOptions = useMemo(
    () =>
      ((propertiesData as any)?.items ?? []).map((p: any) => ({
        label: p.name,
        value: p._id,
      })),
    [propertiesData]
  );

  // Populate form when editing an existing schedule
  useEffect(() => {
    if (schedule && isEditing) {
      form.setValues({
        frequency: schedule.frequency,
        sections: schedule.sections,
        emailRecipients: schedule.emailRecipients,
        propertyId: schedule.propertyId ?? "",
        isActive: schedule.isActive,
      });
    }
  }, [schedule, isEditing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = form.validate();
    if (validation.hasErrors) return;
    const values = form.values;
    upsertSchedule(
      {
        frequency: values.frequency,
        sections: values.sections,
        emailRecipients: values.emailRecipients ?? [],
        propertyId: values.propertyId || undefined,
        isActive: values.isActive,
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  };

  const handleSectionToggle = (section: string) => {
    const current = form.values.sections as string[];
    if (current.includes(section)) {
      form.setFieldValue(
        "sections",
        current.filter((s) => s !== section) as any
      );
    } else {
      form.setFieldValue("sections", [...current, section] as any);
    }
  };

  if (isLoading) {
    return <Loading description={t("schedule.loading")} />;
  }

  const values = form.values;
  const showForm = !schedule || isEditing;

  return (
    <div className="payment-detail-page">
      {/* Active schedule summary */}
      {schedule && !isEditing && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: t("schedule.activeTitle") }} />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">
                      {t("schedule.frequencyLabel")}
                    </span>
                    <span className="detail-value">
                      {schedule.frequency.charAt(0).toUpperCase() +
                        schedule.frequency.slice(1)}
                    </span>
                  </div>

                  <div className="detail-row">
                    <span className="detail-label">
                      {t("schedule.sectionsLabel")}
                    </span>
                    <span className="detail-value">
                      {schedule.sections.length} {t("table.sectionsSuffix")}
                    </span>
                  </div>

                  {schedule.nextRunAt && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("schedule.nextRunLabel")}
                      </span>
                      <span className="detail-value">
                        {format(new Date(schedule.nextRunAt), "MMM d, yyyy")}
                      </span>
                    </div>
                  )}

                  {schedule.emailRecipients.length > 0 && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("schedule.recipientsLabel")}
                      </span>
                      <span className="detail-value">
                        {schedule.emailRecipients.join(", ")}
                      </span>
                    </div>
                  )}

                  <div className="detail-row">
                    <span className="detail-label" />
                    <span className="detail-value">
                      <div className="form-actions form-actions--inline">
                        <Button
                          label={t("schedule.edit")}
                          className="btn btn-secondary btn-sm"
                          icon={<Icon name="bx-edit" />}
                          onClick={() => setIsEditing(true)}
                        />
                        <Button
                          label={t("schedule.deactivate")}
                          className="btn btn-danger btn-sm"
                          icon={<Icon name="bx-x" />}
                          onClick={() => deleteSchedule()}
                          disabled={isDeleting}
                          loading={isDeleting}
                        />
                      </div>
                    </span>
                  </div>
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      {/* Schedule form (creating or editing) */}
      {showForm && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader
                header={{
                  title: schedule
                    ? t("schedule.editTitle")
                    : t("schedule.createTitle"),
                }}
              />
              <PanelContent>
                <form className="resource-form" onSubmit={handleSubmit}>
                  <div className="form-fields">
                    <FormField
                      error={{
                        msg: (form.errors.frequency as string) ?? "",
                        touched: form.isTouched("frequency"),
                      }}
                    >
                      <FormLabel
                        htmlFor="frequency"
                        label={t("schedule.frequencyLabel")}
                        required
                      />
                      <Select
                        id="frequency"
                        name="frequency"
                        value={values.frequency}
                        options={FREQUENCY_OPTIONS}
                        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                          form.setFieldValue("frequency", e.target.value as any)
                        }
                        disabled={isUpserting}
                      />
                    </FormField>

                    <FormField>
                      <FormLabel
                        htmlFor="schedulePropertyId"
                        label={t("generate.property")}
                      />
                      <Select
                        id="schedulePropertyId"
                        name="schedulePropertyId"
                        value={values.propertyId ?? ""}
                        options={[
                          { label: t("generate.allProperties"), value: "" },
                          ...propertyOptions,
                        ]}
                        onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                          form.setFieldValue("propertyId", e.target.value)
                        }
                        disabled={isUpserting}
                      />
                    </FormField>

                    <FormField
                      error={{
                        msg: (form.errors.sections as string) ?? "",
                        touched: form.isTouched("sections"),
                      }}
                    >
                      <FormLabel
                        htmlFor="schedule-sections-group"
                        label={t("generate.sections")}
                        required
                      />
                      <div className="checkbox-group">
                        {REPORT_SECTIONS.map((section) => (
                          <Checkbox
                            key={section}
                            id={`section-schedule-${section}`}
                            name={`section-schedule-${section}`}
                            checked={(values.sections as string[]).includes(
                              section
                            )}
                            onChange={() => handleSectionToggle(section)}
                            label={t(`sections.${section}` as any)}
                            disabled={isUpserting}
                          />
                        ))}
                      </div>
                    </FormField>

                    <FormField
                      error={{
                        msg: (form.errors.emailRecipients as string) ?? "",
                        touched: form.isTouched("emailRecipients"),
                      }}
                    >
                      <FormLabel
                        htmlFor="schedule-emailRecipients"
                        label={t("generate.emailRecipients")}
                      />
                      <AntSelect
                        mode="tags"
                        style={{ width: "100%" }}
                        size="large"
                        tokenSeparators={[","]}
                        placeholder={t("generate.emailRecipientsPlaceholder")}
                        value={values.emailRecipients ?? []}
                        onChange={(val: string[]) =>
                          form.setFieldValue("emailRecipients", val)
                        }
                        maxCount={10}
                        disabled={isUpserting}
                      />
                    </FormField>

                    <FormField>
                      <FormLabel
                        htmlFor="scheduleIsActive"
                        label={t("schedule.activeToggle")}
                      />
                      <Toggle
                        id="scheduleIsActive"
                        name="scheduleIsActive"
                        initialState={values.isActive}
                        onChange={(newState) =>
                          form.setFieldValue("isActive", newState)
                        }
                        disabled={isUpserting}
                      />
                    </FormField>
                  </div>

                  <div className="form-actions">
                    {isEditing && (
                      <Button
                        label={t("schedule.cancel")}
                        className="btn btn-ghost btn-sm"
                        type="button"
                        onClick={() => setIsEditing(false)}
                        disabled={isUpserting}
                      />
                    )}
                    <Button
                      type="submit"
                      label={
                        schedule ? t("schedule.update") : t("schedule.save")
                      }
                      className="btn btn-primary"
                      icon={<Icon name="bx-calendar-check" />}
                      disabled={isUpserting}
                      loading={isUpserting}
                    />
                  </div>
                </form>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}
    </div>
  );
};

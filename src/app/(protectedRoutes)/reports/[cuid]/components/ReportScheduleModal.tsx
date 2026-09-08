"use client";

import { format } from "date-fns";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { useQuery } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { zodResolver } from "mantine-form-zod-resolver";
import React, { ChangeEvent, useEffect, useState, useMemo } from "react";
import {
  SELECTABLE_SECTIONS,
  type IReportMeta,
} from "@interfaces/report.interface";
import {
  type ScheduleFormValues,
  defaultScheduleValues,
  scheduleSchema,
} from "@validations/report.validations";
import {
  FormField,
  FormInput,
  FormLabel,
  Button,
  Select,
  Toggle,
  Modal,
} from "@components/FormElements";

import { SECTION_COLORS, SECTION_ICONS } from "../constants";
import { useReportSchedule } from "../hooks/queries/useReportSchedule";
import { useReportScheduleMutations } from "../hooks/mutations/useReportScheduleMutations";

interface ReportScheduleModalProps {
  cuid: string;
  isOpen: boolean;
  onClose: () => void;
  meta?: IReportMeta;
}

const FREQUENCY_OPTIONS = [
  { label: "Monthly", value: "monthly" },
  { label: "Quarterly", value: "quarterly" },
];

export const ReportScheduleModal: React.FC<ReportScheduleModalProps> = ({
  cuid,
  isOpen,
  onClose,
  meta,
}) => {
  const t = useTranslations("reports");
  const [isEditing, setIsEditing] = useState(false);
  const [emailInputStr, setEmailInputStr] = useState("");
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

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
    enabled: !!cuid && isOpen,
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

  useEffect(() => {
    if (schedule && isEditing) {
      const recipients = schedule.emailRecipients ?? [];
      form.setValues({
        frequency: schedule.frequency,
        sections: schedule.sections.filter((s) => s !== "executive_summary"),
        emailRecipients: recipients,
        propertyId: schedule.propertyId ?? "",
        isActive: schedule.isActive,
      });
      setEmailInputStr(recipients.join(", "));
    }
  }, [schedule, isEditing]);

  useEffect(() => {
    if (!isOpen) {
      setIsEditing(false);
      setEmailInputStr("");
      form.reset();
      setConfirmDeactivate(false);
    }
  }, [isOpen]);

  const handleSubmit = () => {
    const validation = form.validate();
    if (validation.hasErrors) return;
    const values = form.values;
    upsertSchedule(
      {
        frequency: values.frequency,
        sections: ["executive_summary", ...values.sections],
        emailRecipients: values.emailRecipients ?? [],
        propertyId: values.propertyId,
        isActive: isEditing ? values.isActive : true,
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  };

  const maxSections = meta?.maxReportSections ?? 9;
  const maxEmails = meta?.maxReportEmails ?? 10;

  const handleSectionToggle = (section: string) => {
    const current = form.values.sections as string[];
    if (current.includes(section)) {
      form.setFieldValue(
        "sections",
        current.filter((s) => s !== section) as any
      );
    } else if (current.length < maxSections) {
      form.setFieldValue("sections", [...current, section] as any);
    }
  };

  const handleEmailChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setEmailInputStr(val);
    const parsed = val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, maxEmails);
    form.setFieldValue("emailRecipients", parsed);
  };

  const values = form.values;
  const selectedSections = values.sections as string[];
  const sectionLimitReached = selectedSections.length >= maxSections;
  const emailCount = (values.emailRecipients ?? []).length;
  const showForm = !schedule || isEditing;

  const modalTitle = schedule
    ? isEditing
      ? t("schedule.editTitle")
      : t("schedule.activeTitle")
    : t("schedule.createTitle");

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
      <Modal.Header title={modalTitle} onClose={onClose} />
      <Modal.Content>
        {isLoading ? (
          <Loading description={t("schedule.loading")} />
        ) : (
          <>
            {/* Active schedule summary */}
            {schedule && !isEditing && (
              <div className="info-grid">
                <div className="info-row">
                  <div className="info-label">
                    {t("schedule.frequencyLabel")}
                  </div>
                  <div className="info-value">
                    {schedule.frequency.charAt(0).toUpperCase() +
                      schedule.frequency.slice(1)}
                  </div>
                </div>

                <div className="info-row">
                  <div className="info-label">{t("generate.property")}</div>
                  <div className="info-value">
                    {propertyOptions.find(
                      (p: { value: string }) => p.value === schedule.propertyId
                    )?.label ?? schedule.propertyId}
                  </div>
                </div>

                <div className="info-row">
                  <div className="info-label">
                    {t("schedule.sectionsLabel")}
                  </div>
                  <div className="info-value">
                    {schedule.sections
                      .filter((s) => s !== "executive_summary")
                      .map((s) => t(`sections.${s}` as any))
                      .join(", ")}
                  </div>
                </div>

                {schedule.nextRunAt && (
                  <div className="info-row">
                    <div className="info-label">
                      {t("schedule.nextRunLabel")}
                    </div>
                    <div className="info-value">
                      {format(new Date(schedule.nextRunAt), "MMM d, yyyy")}
                    </div>
                  </div>
                )}

                {schedule.emailRecipients.length > 0 && (
                  <div className="info-row">
                    <div className="info-label">
                      {t("schedule.recipientsLabel")}
                    </div>
                    <div className="info-value">
                      {schedule.emailRecipients.join(", ")}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Deactivate confirmation message */}
            {schedule && !isEditing && confirmDeactivate && (
              <div
                className="form-banner form-banner--danger"
                style={{ marginTop: "1.5rem" }}
              >
                <Icon name="bx-error" />
                <span>{t("schedule.deactivateConfirm")}</span>
              </div>
            )}

            {/* Create / Edit form */}
            {showForm && (
              <form
                id="schedule-form"
                className="resource-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmit();
                }}
                style={{ padding: 0 }}
              >
                {/* Frequency + Property side by side */}
                <div className="form-row-2">
                  <FormField
                    error={{
                      msg: (form.errors.frequency as string) ?? "",
                      touched: form.isTouched("frequency"),
                    }}
                  >
                    <FormLabel
                      htmlFor="modal-frequency"
                      label={t("schedule.frequencyLabel")}
                      required
                    />
                    <Select
                      id="modal-frequency"
                      name="modal-frequency"
                      value={values.frequency}
                      options={FREQUENCY_OPTIONS}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        form.setFieldValue("frequency", e.target.value as any)
                      }
                      disabled={isUpserting}
                    />
                  </FormField>

                  <FormField
                    error={{
                      msg: (form.errors.propertyId as string) ?? "",
                      touched: form.isTouched("propertyId"),
                    }}
                  >
                    <FormLabel
                      htmlFor="modal-schedulePropertyId"
                      label={t("generate.property")}
                      required
                    />
                    <Select
                      id="modal-schedulePropertyId"
                      name="modal-schedulePropertyId"
                      value={values.propertyId ?? ""}
                      options={[
                        { label: t("generate.selectProperty"), value: "" },
                        ...propertyOptions,
                      ]}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        form.setFieldValue("propertyId", e.target.value)
                      }
                      disabled={isUpserting}
                    />
                  </FormField>
                </div>

                {/* Sections */}
                <div className="form-fields">
                  <FormField
                    error={{
                      msg: (form.errors.sections as string) ?? "",
                      touched: form.isTouched("sections"),
                    }}
                  >
                    <FormLabel
                      htmlFor="modal-schedule-sections-group"
                      label={`${t("generate.sections")} (${selectedSections.length}/${maxSections})`}
                      required
                    />
                    <div className="section-tiles">
                      {SELECTABLE_SECTIONS.map((section) => {
                        const isSelected = selectedSections.includes(section);
                        const color = SECTION_COLORS[section] ?? "primary";
                        const isDisabledTile =
                          isUpserting || (!isSelected && sectionLimitReached);
                        return (
                          <button
                            key={section}
                            type="button"
                            className={`section-tile section-tile--${color}${isSelected ? " section-tile--selected" : ""}`}
                            onClick={() => handleSectionToggle(section)}
                            disabled={isDisabledTile}
                          >
                            <Icon
                              name={SECTION_ICONS[section] ?? "bx-file"}
                              className="section-tile__icon"
                            />
                            <span className="section-tile__label">
                              {t(`sections.${section}` as any)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </FormField>
                </div>

                {/* Email + Active side by side */}
                <div className="form-row-2">
                  <FormField
                    error={{
                      msg: (form.errors.emailRecipients as string) ?? "",
                      touched: form.isTouched("emailRecipients"),
                    }}
                  >
                    <FormLabel
                      htmlFor="modal-schedule-emailRecipients"
                      label={`${t("generate.emailRecipients")} (${emailCount}/${maxEmails})`}
                    />
                    <FormInput
                      id="modal-schedule-emailRecipients"
                      name="modal-schedule-emailRecipients"
                      type="text"
                      value={emailInputStr}
                      onChange={handleEmailChange}
                      placeholder={t("generate.emailRecipientsPlaceholder")}
                      disabled={isUpserting}
                    />
                  </FormField>

                  {isEditing && (
                    <FormField>
                      <FormLabel
                        htmlFor="modal-scheduleIsActive"
                        label={t("schedule.activeToggle")}
                      />
                      <Toggle
                        id="modal-scheduleIsActive"
                        name="modal-scheduleIsActive"
                        initialState={values.isActive}
                        onChange={(newState) =>
                          form.setFieldValue("isActive", newState)
                        }
                        disabled={isUpserting}
                      />
                    </FormField>
                  )}
                </div>
              </form>
            )}
          </>
        )}
      </Modal.Content>
      <Modal.Footer>
        {/* Summary view actions */}
        {schedule && !isEditing && !confirmDeactivate && (
          <>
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
              onClick={() => setConfirmDeactivate(true)}
            />
          </>
        )}

        {/* Deactivate confirmation */}
        {schedule && !isEditing && confirmDeactivate && (
          <>
            <Button
              label={t("schedule.deactivateCancel")}
              className="btn btn-outline btn-sm"
              onClick={() => setConfirmDeactivate(false)}
              disabled={isDeleting}
            />
            <Button
              label={t("schedule.deactivateConfirmBtn")}
              className="btn btn-danger btn-sm"
              icon={<Icon name="bx-x" />}
              onClick={() =>
                deleteSchedule(undefined, {
                  onSuccess: () => {
                    setConfirmDeactivate(false);
                    onClose();
                  },
                })
              }
              disabled={isDeleting}
              loading={isDeleting}
            />
          </>
        )}

        {/* Form actions */}
        {showForm && (
          <>
            {isEditing ? (
              <Button
                label={t("schedule.cancel")}
                className="btn btn-ghost btn-sm"
                type="button"
                onClick={() => setIsEditing(false)}
                disabled={isUpserting}
              />
            ) : (
              <Button
                label={t("schedule.cancel")}
                className="btn btn-ghost btn-sm"
                type="button"
                onClick={onClose}
                disabled={isUpserting}
              />
            )}
            <Button
              type="submit"
              formId="schedule-form"
              label={schedule ? t("schedule.update") : t("schedule.save")}
              className="btn btn-primary"
              icon={<Icon name="bx-calendar-check" />}
              disabled={isUpserting}
              loading={isUpserting}
            />
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
};

"use client";

import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { isUnlimited } from "@utils/planLimits";
import { useQuery } from "@tanstack/react-query";
import { propertyService } from "@services/property";
import { zodResolver } from "mantine-form-zod-resolver";
import type { IReportMeta } from "@interfaces/report.interface";
import { SELECTABLE_SECTIONS } from "@interfaces/report.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import React, {
  ChangeEvent,
  useCallback,
  useEffect,
  useState,
  useMemo,
} from "react";
import {
  DatePicker,
  FormField,
  FormInput,
  FormLabel,
  Button,
  Select,
} from "@components/FormElements";
import {
  type GenerateReportFormValues,
  defaultGenerateReportValues,
  generateReportSchema,
} from "@validations/report.validations";

import { useGenerateReport } from "../hooks/mutations/useGenerateReport";
import { SECTION_COLORS, PERIOD_VALUES, SECTION_ICONS } from "../constants";

interface GenerateReportFormProps {
  cuid: string;
  meta: IReportMeta | null;
}

export const GenerateReportForm: React.FC<GenerateReportFormProps> = ({
  cuid,
  meta,
}) => {
  const t = useTranslations("reports");
  const [emailInputStr, setEmailInputStr] = useState("");

  const form = useForm<GenerateReportFormValues>({
    validate: zodResolver(generateReportSchema),
    initialValues: { ...defaultGenerateReportValues },
    validateInputOnBlur: true,
  });

  const { generate, isGenerating } = useGenerateReport(cuid);

  const periodOptions = useMemo(
    () =>
      PERIOD_VALUES.map((v) => ({
        label: t(`periods.${v}` as any),
        value: v,
      })),
    [t]
  );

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

  // ── Meta-driven constraints (meta is null for staff users) ────────────────
  const hasMeta = !!meta;
  const isUnlimitedQuota = isUnlimited(meta?.maxReportsPerMonth);
  const remaining =
    meta && !isUnlimitedQuota
      ? meta.maxReportsPerMonth - meta.usedThisMonth
      : Infinity;
  const quotaExhausted = hasMeta && remaining <= 0;
  const maxSections = meta?.maxReportSections ?? 9;
  const maxEmails = meta?.maxReportEmails ?? 10;
  const selectedSections = form.values.sections as string[];
  const sectionLimitReached = selectedSections.length >= maxSections;
  const emailCount = (form.values.emailRecipients ?? []).length;

  // ── Cooldown countdown ──────────────────────────────────────────────────
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const cooldownActive = cooldownSeconds > 0;

  useEffect(() => {
    const serverRemaining = meta?.cooldownRemaining ?? 0;
    setCooldownSeconds(serverRemaining);
  }, [meta?.cooldownRemaining]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const formatCountdown = useCallback((seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }, []);

  const isFormDisabled = isGenerating || quotaExhausted || cooldownActive;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFormDisabled) return;
    const validation = form.validate();
    if (validation.hasErrors) return;
    generate(form.values, {
      onSuccess: () => {
        form.reset();
        setEmailInputStr("");
      },
    });
  };

  const handleSectionToggle = (section: string) => {
    const current = form.values.sections as string[];
    if (current.includes(section)) {
      form.setFieldValue(
        "sections",
        current.filter((s) => s !== section) as any
      );
    } else if (!sectionLimitReached) {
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
  const isCustom = values.period === "custom";

  return (
    <div className="flex-row">
      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelHeader header={{ title: t("generate.formTitle") }} />
          <PanelContent>
            <form className="resource-form" onSubmit={handleSubmit}>
              {/* Quota / Cooldown indicators (only shown to management roles) */}
              {hasMeta && quotaExhausted && (
                <div className="form-banner form-banner--warning">
                  <Icon name="bx-error" />
                  <span>
                    {t("generate.quotaExhausted", {
                      max: meta!.maxReportsPerMonth,
                    })}
                  </span>
                </div>
              )}

              {hasMeta && cooldownActive && !quotaExhausted && (
                <div className="form-banner form-banner--info">
                  <Icon name="bx-time-five" />
                  <span>
                    {t("generate.cooldownWithTimer", {
                      time: formatCountdown(cooldownSeconds),
                    })}
                  </span>
                </div>
              )}

              {hasMeta && !quotaExhausted && !cooldownActive && (
                <div className="form-banner form-banner--subtle">
                  <Icon name="bx-bar-chart" />
                  <span>
                    {isUnlimitedQuota
                      ? t("generate.quotaUnlimited")
                      : t("generate.quotaRemaining", {
                          remaining,
                          max: meta!.maxReportsPerMonth,
                        })}
                  </span>
                </div>
              )}

              {/* Period */}
              <div className="form-fields">
                <FormField
                  error={{
                    msg: (form.errors.period as string) ?? "",
                    touched: form.isTouched("period"),
                  }}
                >
                  <FormLabel
                    htmlFor="period"
                    label={t("generate.period")}
                    required
                  />
                  <Select
                    id="period"
                    name="period"
                    value={values.period}
                    options={periodOptions}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      form.setFieldValue("period", e.target.value as any)
                    }
                    disabled={isFormDisabled}
                  />
                </FormField>
              </div>

              {/* Custom date range */}
              {isCustom && (
                <div className="form-row-2">
                  <FormField
                    error={{
                      msg: (form.errors.startDate as string) ?? "",
                      touched: form.isTouched("startDate"),
                    }}
                  >
                    <FormLabel
                      htmlFor="startDate"
                      label={t("generate.startDate")}
                      required
                    />
                    <DatePicker
                      id="startDate"
                      name="startDate"
                      value={values.startDate ?? ""}
                      onChange={(val) => form.setFieldValue("startDate", val)}
                      disabled={isFormDisabled}
                    />
                  </FormField>

                  <FormField
                    error={{
                      msg: (form.errors.endDate as string) ?? "",
                      touched: form.isTouched("endDate"),
                    }}
                  >
                    <FormLabel
                      htmlFor="endDate"
                      label={t("generate.endDate")}
                      required
                    />
                    <DatePicker
                      id="endDate"
                      name="endDate"
                      value={values.endDate ?? ""}
                      onChange={(val) => form.setFieldValue("endDate", val)}
                      disabled={isFormDisabled}
                    />
                  </FormField>
                </div>
              )}

              {/* Property + Email side by side */}
              <div className="form-row-2">
                <FormField
                  error={{
                    msg: (form.errors.propertyId as string) ?? "",
                    touched: form.isTouched("propertyId"),
                  }}
                >
                  <FormLabel
                    htmlFor="propertyId"
                    label={t("generate.property")}
                    required
                  />
                  <Select
                    id="propertyId"
                    name="propertyId"
                    value={values.propertyId ?? ""}
                    options={[
                      { label: t("generate.selectProperty"), value: "" },
                      ...propertyOptions,
                    ]}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      form.setFieldValue("propertyId", e.target.value)
                    }
                    disabled={isFormDisabled}
                  />
                </FormField>

                <FormField
                  error={{
                    msg: (form.errors.emailRecipients as string) ?? "",
                    touched: form.isTouched("emailRecipients"),
                  }}
                >
                  <FormLabel
                    htmlFor="emailRecipients"
                    label={
                      hasMeta
                        ? `${t("generate.emailRecipients")} (${emailCount}/${maxEmails})`
                        : t("generate.emailRecipients")
                    }
                  />
                  <FormInput
                    id="emailRecipients"
                    name="emailRecipients"
                    type="text"
                    value={emailInputStr}
                    onChange={handleEmailChange}
                    placeholder={t("generate.emailRecipientsPlaceholder")}
                    disabled={isFormDisabled}
                  />
                </FormField>
              </div>

              {/* Report Sections */}
              <div className="form-fields">
                <FormField
                  error={{
                    msg: (form.errors.sections as string) ?? "",
                    touched: form.isTouched("sections"),
                  }}
                >
                  <FormLabel
                    htmlFor="sections-group"
                    label={
                      hasMeta
                        ? `${t("generate.sections")} (${selectedSections.length}/${maxSections})`
                        : t("generate.sections")
                    }
                    required
                  />
                  <div className="section-tiles">
                    {SELECTABLE_SECTIONS.map((section) => {
                      const isSelected = selectedSections.includes(section);
                      const color = SECTION_COLORS[section] ?? "primary";
                      const isDisabledTile =
                        isFormDisabled || (!isSelected && sectionLimitReached);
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

              <div className="form-actions">
                <Button
                  type="submit"
                  label={
                    quotaExhausted
                      ? t("generate.quotaExhaustedBtn")
                      : cooldownActive
                        ? `${t("generate.cooldownBtn")} (${formatCountdown(cooldownSeconds)})`
                        : t("generate.submit")
                  }
                  className="btn btn-primary"
                  icon={<Icon name="bx-file" />}
                  disabled={isFormDisabled}
                  loading={isGenerating}
                />
              </div>
            </form>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );
};

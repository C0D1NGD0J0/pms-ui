"use client";

import { format } from "date-fns";
import { useForm } from "@mantine/form";
import { Icon } from "@components/Icon";
import { Select as AntSelect } from "antd";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { reportService } from "@services/report";
import React, { ChangeEvent, useMemo } from "react";
import { EmptyState } from "@components/EmptyState";
import { propertyService } from "@services/property";
import { TableColumn, Table } from "@components/Table";
import { zodResolver } from "mantine-form-zod-resolver";
import { StatusBadge } from "@components/Badge/StatusBadge";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  type IReportListItem,
  type ReportStatus,
  REPORT_SECTIONS,
} from "@interfaces/report.interface";
import {
  DatePicker,
  FormField,
  FormLabel,
  Checkbox,
  Button,
  Select,
} from "@components/FormElements";
import {
  type GenerateReportFormValues,
  defaultGenerateReportValues,
  generateReportSchema,
} from "@validations/report.validations";

import { useReportsList } from "../../hooks/queries/useReportsList";
import { useGenerateReport } from "../../hooks/mutations/useGenerateReport";

interface GenerateReportTabProps {
  cuid: string;
}

const PERIOD_OPTIONS = [
  { label: "Last 30 Days", value: "last_30_days" },
  { label: "Last 90 Days", value: "last_90_days" },
  { label: "Custom Range", value: "custom" },
];

const PERIOD_LABELS: Record<string, string> = {
  last_30_days: "Last 30 Days",
  last_90_days: "Last 90 Days",
  custom: "Custom Range",
};

const STATUS_MAP: Record<
  ReportStatus,
  "active" | "pending" | "completed" | "in-progress" | "error" | "warning"
> = {
  pending: "pending",
  processing: "in-progress",
  completed: "completed",
  failed: "error",
};

export const GenerateReportTab: React.FC<GenerateReportTabProps> = ({
  cuid,
}) => {
  const t = useTranslations("reports");

  const form = useForm<GenerateReportFormValues>({
    validate: zodResolver(generateReportSchema),
    initialValues: { ...defaultGenerateReportValues },
    validateInputOnBlur: true,
  });

  const {
    generate,
    isGenerating,
    reportStatus,
    pollingReportId,
    clearPolling,
  } = useGenerateReport(cuid);

  const {
    reports,
    isLoading: isLoadingReports,
    pagination,
    page,
    setPage,
  } = useReportsList(cuid);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = form.validate();
    if (validation.hasErrors) return;
    generate(form.values, { onSuccess: () => form.reset() });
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

  const handleDownload = async (reportId: string) => {
    try {
      const res = await reportService.getReportStatus(cuid, reportId);
      if (res.data?.presignedUrl) {
        window.open(res.data.presignedUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      // silently fail — stale presigned URL or network error
    }
  };

  const columns: TableColumn<IReportListItem>[] = [
    {
      title: t("table.date"),
      dataIndex: "createdAt",
      render: (val: string) =>
        val ? format(new Date(val), "MMM d, yyyy") : "—",
    },
    {
      title: t("table.period"),
      dataIndex: "period",
      render: (val: string) => PERIOD_LABELS[val] ?? val,
    },
    {
      title: t("table.status"),
      dataIndex: "status",
      render: (val: ReportStatus) => (
        <StatusBadge status={STATUS_MAP[val] ?? "pending"} variant="text">
          {val.charAt(0).toUpperCase() + val.slice(1)}
        </StatusBadge>
      ),
    },
    {
      title: t("table.sections"),
      dataIndex: "sections",
      render: (val: string[]) =>
        `${val?.length ?? 0} ${t("table.sectionsSuffix")}`,
    },
    {
      title: t("table.actions"),
      dataIndex: "reportId",
      render: (reportId: string, record: IReportListItem) =>
        record.status === "completed" ? (
          <Button
            label={t("generate.download")}
            className="btn btn-ghost btn-sm"
            icon={<Icon name="bx-download" />}
            onClick={() => handleDownload(reportId)}
          />
        ) : null,
    },
  ];

  const values = form.values;
  const isCustom = values.period === "custom";

  return (
    <div className="payment-detail-page">
      {/* Generate form */}
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: t("generate.formTitle") }} />
            <PanelContent>
              <form className="resource-form" onSubmit={handleSubmit}>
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
                      options={PERIOD_OPTIONS}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        form.setFieldValue("period", e.target.value as any)
                      }
                      disabled={isGenerating}
                    />
                  </FormField>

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
                          onChange={(val) =>
                            form.setFieldValue("startDate", val)
                          }
                          disabled={isGenerating}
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
                          disabled={isGenerating}
                        />
                      </FormField>
                    </div>
                  )}

                  <FormField>
                    <FormLabel
                      htmlFor="propertyId"
                      label={t("generate.property")}
                    />
                    <Select
                      id="propertyId"
                      name="propertyId"
                      value={values.propertyId ?? ""}
                      options={[
                        { label: t("generate.allProperties"), value: "" },
                        ...propertyOptions,
                      ]}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        form.setFieldValue("propertyId", e.target.value)
                      }
                      disabled={isGenerating}
                    />
                  </FormField>

                  <FormField
                    error={{
                      msg: (form.errors.sections as string) ?? "",
                      touched: form.isTouched("sections"),
                    }}
                  >
                    <FormLabel
                      htmlFor="sections-group"
                      label={t("generate.sections")}
                      required
                    />
                    <div className="checkbox-group">
                      {REPORT_SECTIONS.map((section) => (
                        <Checkbox
                          key={section}
                          id={`section-generate-${section}`}
                          name={`section-generate-${section}`}
                          checked={(values.sections as string[]).includes(
                            section
                          )}
                          onChange={() => handleSectionToggle(section)}
                          label={t(`sections.${section}` as any)}
                          disabled={isGenerating}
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
                      htmlFor="emailRecipients"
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
                      disabled={isGenerating}
                    />
                  </FormField>
                </div>

                <div className="form-actions">
                  <Button
                    type="submit"
                    label={t("generate.submit")}
                    className="btn btn-primary"
                    icon={<Icon name="bx-file" />}
                    disabled={isGenerating}
                    loading={isGenerating}
                  />
                </div>
              </form>
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {/* Generation progress panel */}
      {pollingReportId && reportStatus && (
        <div className="flex-row">
          <PanelsWrapper>
            <Panel variant="alt-2">
              <PanelHeader header={{ title: t("generate.progressTitle") }} />
              <PanelContent>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-label">{t("generate.status")}</span>
                    <span className="detail-value">
                      <StatusBadge
                        status={STATUS_MAP[reportStatus.status] ?? "pending"}
                        variant="text"
                      >
                        {reportStatus.status.charAt(0).toUpperCase() +
                          reportStatus.status.slice(1)}
                      </StatusBadge>
                    </span>
                  </div>

                  {reportStatus.status === "completed" &&
                    reportStatus.presignedUrl && (
                      <div className="detail-row">
                        <span className="detail-label">
                          {t("generate.downloadLabel")}
                        </span>
                        <span className="detail-value">
                          <Button
                            label={t("generate.download")}
                            className="btn btn-primary btn-sm"
                            icon={<Icon name="bx-download" />}
                            onClick={() => {
                              window.open(
                                reportStatus.presignedUrl!,
                                "_blank",
                                "noopener,noreferrer"
                              );
                              clearPolling();
                            }}
                          />
                        </span>
                      </div>
                    )}

                  {reportStatus.status === "failed" && (
                    <div className="detail-row">
                      <span className="detail-label">
                        {t("generate.errorLabel")}
                      </span>
                      <span className="detail-value">
                        {reportStatus.failedReason ||
                          t("generate.errorFallback")}
                      </span>
                    </div>
                  )}

                  {(reportStatus.status === "completed" ||
                    reportStatus.status === "failed") && (
                    <div className="detail-row">
                      <span className="detail-label" />
                      <span className="detail-value">
                        <Button
                          label={t("generate.dismiss")}
                          className="btn btn-ghost btn-sm"
                          onClick={clearPolling}
                        />
                      </span>
                    </div>
                  )}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        </div>
      )}

      {/* Recent reports table */}
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: t("generate.recentReports") }} />
            <PanelContent>
              <Table<IReportListItem>
                columns={columns}
                dataSource={reports}
                rowKey="reportId"
                loading={isLoadingReports}
                emptyText={
                  <EmptyState
                    icon={{ name: "bx-file", variant: "boxicon" }}
                    title={t("generate.noReports")}
                    description={t("generate.noReportsDesc")}
                  />
                }
                pagination={
                  pagination && pagination.totalPages > 1
                    ? {
                        current: page,
                        total: pagination.total,
                        pageSize: pagination.perPage,
                        onChange: setPage,
                      }
                    : false
                }
              />
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
};

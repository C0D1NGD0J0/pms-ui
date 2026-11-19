"use client";

import { format } from "date-fns";
import { Icon } from "@components/Icon";
import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { reportService } from "@services/report";
import { EmptyState } from "@components/EmptyState";
import { TableColumn, Table } from "@components/Table";
import { useNotification } from "@hooks/useNotification";
import { Button, Modal } from "@components/FormElements";
import { PreviewModal } from "@components/DocumentPreview";
import { StatusBadge } from "@components/Badge/StatusBadge";
import {
  type IReportListItem,
  type ReportStatus,
} from "@interfaces/report.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { STATUS_MAP } from "../constants";
import { useReportsList } from "../hooks/queries/useReportsList";
import { useDeleteReport } from "../hooks/mutations/useDeleteReport";

interface RecentReportsTableProps {
  cuid: string;
}

export const RecentReportsTable: React.FC<RecentReportsTableProps> = ({
  cuid,
}) => {
  const t = useTranslations("reports");
  const tc = useTranslations("common.actions");
  const { openNotification } = useNotification();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [aiSummaryReport, setAiSummaryReport] =
    useState<IReportListItem | null>(null);

  const { reports, isLoading, pagination, page, setPage } =
    useReportsList(cuid);

  const { deleteReport, isDeleting } = useDeleteReport(cuid);

  const fetchReportFile = async (reportId: string) => {
    try {
      const res = await reportService.getReportStatus(cuid, reportId);
      return {
        url: res.data?.presignedUrl ?? null,
        filename: res.data?.filename ?? "",
      };
    } catch {
      return { url: null, filename: "" };
    }
  };

  const handleDownload = async (reportId: string) => {
    const { url, filename } = await fetchReportFile(reportId);
    if (!url) {
      openNotification(
        "error",
        t("notifications.downloadFailed"),
        t("notifications.downloadFailedDesc")
      );
      return;
    }
    const a = document.createElement("a");
    a.href = url;
    // Hint the filename (honoured for same-origin; S3 presigned URLs also set
    // Content-Disposition server-side so cross-origin downloads are named too).
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePreview = async (reportId: string) => {
    const { url } = await fetchReportFile(reportId);
    if (!url) {
      openNotification(
        "error",
        t("notifications.previewFailed"),
        t("notifications.previewFailedDesc")
      );
      return;
    }
    setPreviewUrl(url);
  };

  const handleConfirmDelete = () => {
    if (!deleteTargetId) return;
    deleteReport(deleteTargetId, {
      onSettled: () => setDeleteTargetId(null),
    });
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
      render: (val: string) => t(`periods.${val}` as any),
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
      dataIndex: "_id",
      render: (_id: string, record: IReportListItem) => (
        <div className="table-actions">
          {record.status === "completed" && (
            <>
              {record.aiSummary && (
                <Button
                  label=""
                  className="btn btn-ghost btn-sm"
                  ariaLabel={t("generate.aiInsights")}
                  icon={<Icon name="bx-bulb" />}
                  onClick={() => setAiSummaryReport(record)}
                />
              )}
              <Button
                label=""
                className="btn btn-ghost btn-sm"
                icon={<Icon name="bx-show" />}
                onClick={() => handlePreview(_id)}
              />
              <Button
                label=""
                className="btn btn-ghost btn-sm"
                icon={<Icon name="bx-download" />}
                onClick={() => handleDownload(_id)}
              />
            </>
          )}
          <Button
            label=""
            className="btn btn-ghost btn-sm"
            icon={<Icon name="bx-trash" />}
            onClick={() => setDeleteTargetId(_id)}
            disabled={isDeleting}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="flex-row">
        <PanelsWrapper>
          <Panel variant="alt-2">
            <PanelHeader header={{ title: t("generate.recentReports") }} />
            <PanelContent>
              <Table<IReportListItem>
                columns={columns}
                dataSource={reports}
                rowKey="_id"
                loading={isLoading}
                emptyText={
                  <EmptyState
                    icon={{ name: "bx-file", variant: "boxicon" }}
                    title={t("generate.noReports")}
                    description={t("generate.noReportsDesc")}
                  />
                }
                pagination={{
                  current: page,
                  total: pagination?.total ?? 0,
                  pageSize: pagination?.perPage ?? 10,
                  onChange: setPage,
                }}
              />
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      </div>

      {previewUrl && (
        <PreviewModal
          isOpen={!!previewUrl}
          onClose={() => setPreviewUrl(null)}
          title={t("generate.previewTitle")}
          destroyOnHidden
          previewProps={{
            type: "pdf",
            url: previewUrl,
            renderMode: "iframe",
            isExternalUrl: true,
            allowExternalContent: true,
            height: "75vh",
          }}
        />
      )}

      <Modal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        size="small"
        destroyOnHidden
      >
        <Modal.Header
          title={t("generate.deleteConfirmTitle")}
          onClose={() => setDeleteTargetId(null)}
        />
        <Modal.Content>
          <p>{t("generate.deleteConfirm")}</p>
        </Modal.Content>
        <Modal.Footer>
          <Button
            label={t("generate.cancelDelete")}
            className="btn btn-ghost btn-sm"
            onClick={() => setDeleteTargetId(null)}
            disabled={isDeleting}
          />
          <Button
            label={t("generate.confirmDelete")}
            className="btn btn-danger btn-sm"
            icon={<Icon name="bx-trash" />}
            onClick={handleConfirmDelete}
            disabled={isDeleting}
            loading={isDeleting}
          />
        </Modal.Footer>
      </Modal>

      <Modal
        isOpen={!!aiSummaryReport}
        onClose={() => setAiSummaryReport(null)}
        size="medium"
        destroyOnHidden
      >
        <Modal.Header
          title={t("generate.aiInsights")}
          onClose={() => setAiSummaryReport(null)}
        />
        <Modal.Content>
          <p className="report-ai-summary">{aiSummaryReport?.aiSummary}</p>
        </Modal.Content>
        <Modal.Footer>
          <Button
            label={tc("close")}
            className="btn btn-ghost btn-sm"
            onClick={() => setAiSummaryReport(null)}
          />
        </Modal.Footer>
      </Modal>
    </>
  );
};

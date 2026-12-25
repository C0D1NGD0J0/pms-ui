"use client";

import { format } from "date-fns";
import { Icon } from "@components/Icon";
import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { isUnlimited } from "@utils/planLimits";
import { useEntitlements } from "@hooks/contexts";
import { Button } from "@components/FormElements";
import { CardGrid, Card } from "@components/Cards";
import { PageHeader } from "@components/PageElements";
import { AccessRestricted } from "@components/AccessRestricted";
import { IUnifiedPermissions } from "@interfaces/permission.interface";

import { useReportsList } from "../hooks/queries/useReportsList";
import { GenerateReportForm } from "../components/GenerateReportForm";
import { RecentReportsTable } from "../components/RecentReportsTable";
import { useReportSchedule } from "../hooks/queries/useReportSchedule";
import { ReportScheduleModal } from "../components/ReportScheduleModal";

interface ReportsViewProps {
  cuid: string;
  permission: IUnifiedPermissions;
}

export function ReportsView({ cuid, permission }: ReportsViewProps) {
  const t = useTranslations("reports");
  const { hasFeature } = useEntitlements();
  const hasReporting = hasFeature("reportingAnalytics");
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);

  const { reports, pagination, meta } = useReportsList(cuid);
  const { schedule } = useReportSchedule(cuid);

  const lastReport = reports[0];
  const lastGeneratedLabel = lastReport?.createdAt
    ? format(new Date(lastReport.createdAt), "MMM d, yyyy")
    : t("cards.never");

  const scheduleLabel = schedule?.isActive
    ? schedule.frequency.charAt(0).toUpperCase() + schedule.frequency.slice(1)
    : t("cards.notScheduled");

  const nextRunLabel =
    schedule?.isActive && schedule.nextRunAt
      ? format(new Date(schedule.nextRunAt), "MMM d, yyyy")
      : "—";

  if (!hasReporting || !permission.canViewReports()) {
    return (
      <div className="page-container">
        <div className="page">
          <PageHeader title={t("pageTitle")} />
          <AccessRestricted reason={!hasReporting ? "feature" : "permission"} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page">
        <PageHeader
          title={t("pageTitle")}
          headerBtn={
            permission.canCreateReport() ? (
              <Button
                type="button"
                className={schedule?.isActive ? "btn-secondary" : "btn-outline"}
                onClick={() => setScheduleModalOpen(true)}
                icon={<Icon name="bx-calendar" />}
                label={
                  schedule?.isActive
                    ? t("schedule.manageSchedule")
                    : t("schedule.createTitle")
                }
              />
            ) : undefined
          }
        />

        <CardGrid>
          {meta ? (
            <Card
              label={t("cards.monthlyQuota")}
              value={
                isUnlimited(meta.maxReportsPerMonth)
                  ? `${meta.usedThisMonth} / ∞`
                  : `${meta.usedThisMonth} / ${meta.maxReportsPerMonth}`
              }
              icon={<Icon name="bx-bar-chart" />}
              color={
                !isUnlimited(meta.maxReportsPerMonth) &&
                meta.usedThisMonth >= meta.maxReportsPerMonth
                  ? "danger"
                  : "primary"
              }
              description={t("cards.monthlyQuotaDesc")}
            />
          ) : (
            <Card
              label={t("cards.totalReports")}
              value={pagination?.total ?? reports.length}
              icon={<Icon name="bx-file" />}
              color="primary"
              description={t("cards.totalReportsDesc")}
            />
          )}
          <Card
            label={t("cards.lastGenerated")}
            value={lastGeneratedLabel}
            icon={<Icon name="bx-time-five" />}
            color="info"
            description={t("cards.lastGeneratedDesc")}
          />
          <Card
            label={t("cards.schedule")}
            value={scheduleLabel}
            icon={<Icon name="bx-calendar" />}
            color="success"
            description={t("cards.scheduleDesc")}
          />
          <Card
            label={t("cards.nextRun")}
            value={nextRunLabel}
            icon={<Icon name="bx-alarm" />}
            color="warning"
            description={t("cards.nextRunDesc")}
          />
        </CardGrid>

        <GenerateReportForm cuid={cuid} meta={meta} />
        <RecentReportsTable cuid={cuid} />

        {permission.canCreateReport() && (
          <ReportScheduleModal
            cuid={cuid}
            isOpen={scheduleModalOpen}
            onClose={() => setScheduleModalOpen(false)}
            meta={meta ?? undefined}
          />
        )}
      </div>
    </div>
  );
}

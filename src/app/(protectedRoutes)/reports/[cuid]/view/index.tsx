"use client";

import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import React, { useState, useMemo } from "react";
import { useEntitlements } from "@hooks/contexts";
import { PageHeader } from "@components/PageElements";
import { IUnifiedPermissions } from "@interfaces/permission.interface";

import { ReportsSidebar } from "../components/ReportsSidebar";
import {
  FinancialReportsTab,
  GenerateReportTab,
  ScheduleTab,
} from "../components/tabs";

interface ReportsViewProps {
  cuid: string;
  permission: IUnifiedPermissions;
}

export function ReportsView({ cuid, permission }: ReportsViewProps) {
  const t = useTranslations("reports");
  const { hasFeature } = useEntitlements();
  const hasReporting = hasFeature("reportingAnalytics");
  const [activeTab, setActiveTab] = useState("financial-reports");

  const tabs = useMemo(
    () => [
      {
        key: "financial-reports",
        label: t("financialReports"),
        icon: "bx-line-chart",
        group: t("groups.analytics"),
        isVisible: true,
      },
      {
        key: "generate",
        label: t("generateReport"),
        icon: "bx-file",
        group: t("groups.generate"),
        isVisible: permission.canCreateReport(),
      },
      {
        key: "schedule",
        label: t("schedule.title"),
        icon: "bx-calendar",
        group: t("groups.generate"),
        isVisible: permission.canCreateReport(),
      },
    ],
    [t, permission]
  );

  if (!hasReporting || !permission.canViewReports()) {
    return (
      <div className="page-container">
        <div className="page payments-page">
          <PageHeader title={t("pageTitle")} />
          <div className="access-denied">
            <Icon name="bx-lock-alt" />
            <h3>{t("accessRestricted")}</h3>
            <p>{t("accessRestrictedDesc")}</p>
          </div>
        </div>
      </div>
    );
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case "financial-reports":
        return (
          <FinancialReportsTab
            cuid={cuid}
            canViewPlatformFees={
              permission.isSuperAdmin ||
              permission.inDepartment(["accounting", "finance"])
            }
          />
        );
      case "generate":
        return <GenerateReportTab cuid={cuid} />;
      case "schedule":
        return <ScheduleTab cuid={cuid} />;
      default:
        return (
          <FinancialReportsTab
            cuid={cuid}
            canViewPlatformFees={
              permission.isSuperAdmin ||
              permission.inDepartment(["accounting", "finance"])
            }
          />
        );
    }
  };

  return (
    <div className="page-container">
      <div className="page payments-page">
        <PageHeader title={t("pageTitle")} />

        <div className="settings-layout">
          <ReportsSidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            tabs={tabs}
          />
          <main className="settings-main">{renderActiveTab()}</main>
        </div>
      </div>
    </div>
  );
}

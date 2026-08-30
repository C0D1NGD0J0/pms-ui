import React from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@components/EmptyState";

interface FinancialReportsTabProps {
  cuid: string;
  canViewPlatformFees?: boolean;
}

export const FinancialReportsTab: React.FC<FinancialReportsTabProps> = () => {
  const t = useTranslations("reports");

  return (
    <EmptyState
      icon={{ name: "bx-line-chart", variant: "boxicon" }}
      title={t("financialReports")}
      description={t("comingSoon")}
    />
  );
};

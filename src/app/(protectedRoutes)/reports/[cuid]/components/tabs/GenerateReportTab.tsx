import React from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@components/EmptyState";

interface GenerateReportTabProps {
  cuid: string;
}

export const GenerateReportTab: React.FC<GenerateReportTabProps> = () => {
  const t = useTranslations("reports");

  return (
    <EmptyState
      icon={{ name: "bx-file", variant: "boxicon" }}
      title={t("generateReport")}
      description={t("comingSoon")}
    />
  );
};

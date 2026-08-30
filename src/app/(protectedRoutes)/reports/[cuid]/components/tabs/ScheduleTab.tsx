import React from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@components/EmptyState";

interface ScheduleTabProps {
  cuid: string;
}

export const ScheduleTab: React.FC<ScheduleTabProps> = () => {
  const t = useTranslations("reports");

  return (
    <EmptyState
      icon={{ name: "bx-calendar", variant: "boxicon" }}
      title={t("schedule.title")}
      description={t("comingSoon")}
    />
  );
};

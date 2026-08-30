import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface ScheduleTabProps {
  cuid: string;
}

export const ScheduleTab: React.FC<ScheduleTabProps> = () => {
  const t = useTranslations("reports");

  return (
    <div className="payment-detail-page">
      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelHeader header={{ title: t("schedule.title") }} />
          <PanelContent>
            <div className="detail-grid">
              <div className="detail-row">
                <span className="detail-label">
                  <Icon name="bx-calendar" /> {t("schedule.automated")}
                </span>
                <span className="detail-value">
                  {t("schedule.automatedDesc")}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">
                  <Icon name="bx-time-five" /> {t("schedule.frequency")}
                </span>
                <span className="detail-value">
                  {t("schedule.frequencyDesc")}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">
                  <Icon name="bx-mail-send" /> {t("schedule.delivery")}
                </span>
                <span className="detail-value">
                  {t("schedule.deliveryDesc")}
                </span>
              </div>
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );
};

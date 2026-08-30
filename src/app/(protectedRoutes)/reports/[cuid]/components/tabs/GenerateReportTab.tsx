import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface GenerateReportTabProps {
  cuid: string;
}

export const GenerateReportTab: React.FC<GenerateReportTabProps> = () => {
  const t = useTranslations("reports");

  return (
    <div className="payment-detail-page">
      <PanelsWrapper>
        <Panel variant="alt-2">
          <PanelHeader header={{ title: t("generateReport") }} />
          <PanelContent>
            <div className="detail-grid">
              <div className="detail-row">
                <span className="detail-label">
                  <Icon name="bx-file" /> {t("generate.pdfReport")}
                </span>
                <span className="detail-value">
                  {t("generate.pdfReportDesc")}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">
                  <Icon name="bx-envelope" /> {t("generate.emailDelivery")}
                </span>
                <span className="detail-value">
                  {t("generate.emailDeliveryDesc")}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">
                  <Icon name="bx-customize" /> {t("generate.customSections")}
                </span>
                <span className="detail-value">
                  {t("generate.customSectionsDesc")}
                </span>
              </div>
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>
    </div>
  );
};

import React from "react";
import { Link } from "@components/Link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatCurrency } from "@utils/index";
import type { IJurisdictionForm } from "@interfaces/property.interface";
import { PreviewDrawer } from "@components/Accordion/components/PreviewDrawer";

export interface ComplianceDrawerData {
  jurisdictionName?: string;
  legislation?: string;
  guidelineYear?: number;
  guidelinePercentage?: number;
  noticePeriodDays?: number;
  noticeForm?: string;
  exemptionNote?: string;
  forms?: IJurisdictionForm[];

  // Lease-context rent math, in cents (formatCurrency expects cents) — convert
  // dollar amounts with dollarsToCents(). Present on lease forms, absent on the
  // property page (a multi-unit property has no single rent).
  currentRent?: number;
  maxAllowedRent?: number;
  proposedRent?: number;
  currency?: string;
}

interface ComplianceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  data: ComplianceDrawerData;
}

export const ComplianceDrawer: React.FC<ComplianceDrawerProps> = ({
  isOpen,
  onClose,
  data,
}) => {
  const t = useTranslations("compliance");
  const currency = data.currency || "USD";
  const hasRentMath =
    typeof data.maxAllowedRent === "number" && data.maxAllowedRent > 0;
  const exceedsGuideline =
    hasRentMath &&
    typeof data.proposedRent === "number" &&
    data.proposedRent > (data.maxAllowedRent as number);

  return (
    <PreviewDrawer isOpen={isOpen} onClose={onClose} title={t("title")}>
      <div className="compliance-drawer">
        {(data.jurisdictionName || data.legislation) && (
          <header className="compliance-drawer__jurisdiction">
            <span className="compliance-drawer__pin">
              <Icon name="bx-map" />
            </span>
            <div>
              <h4 className="compliance-drawer__place">
                {data.jurisdictionName}
              </h4>
              {data.legislation && (
                <p className="compliance-drawer__legislation">
                  {data.legislation}
                </p>
              )}
            </div>
          </header>
        )}

        {typeof data.guidelinePercentage === "number" && (
          <section className="compliance-drawer__stat">
            <span className="compliance-drawer__stat-label">
              {t("guideline", { year: data.guidelineYear ?? "" })}
            </span>
            <span className="compliance-drawer__stat-value">
              {data.guidelinePercentage}
              <span className="compliance-drawer__stat-unit">%</span>
            </span>
          </section>
        )}

        {hasRentMath && (
          <section
            className={`compliance-drawer__rent ${
              exceedsGuideline ? "compliance-drawer__rent--warning" : ""
            }`}
          >
            <div className="compliance-drawer__rent-row">
              <span>{t("currentRent")}</span>
              <span>{formatCurrency(data.currentRent ?? 0, currency)}</span>
            </div>
            <div className="compliance-drawer__rent-row compliance-drawer__rent-row--max">
              <span>{t("maxAllowed")}</span>
              <span>{formatCurrency(data.maxAllowedRent ?? 0, currency)}</span>
            </div>
            {exceedsGuideline && (
              <p className="compliance-drawer__alert">
                <Icon name="bx-error" />
                <span>{t("exceeds")}</span>
              </p>
            )}
          </section>
        )}

        {(data.noticePeriodDays || data.noticeForm) && (
          <section className="compliance-drawer__kv">
            <span className="compliance-drawer__label">
              {t("noticeRequired")}
            </span>
            <span className="compliance-drawer__kv-value">
              {data.noticePeriodDays
                ? t("noticeDays", { days: data.noticePeriodDays })
                : ""}
              {data.noticeForm && (
                <span className="compliance-drawer__chip">
                  {data.noticeForm}
                </span>
              )}
            </span>
          </section>
        )}

        {data.exemptionNote && (
          <p className="compliance-drawer__note">
            <Icon name="bx-info-circle" />
            <span>{data.exemptionNote}</span>
          </p>
        )}

        {data.forms && data.forms.length > 0 && (
          <section className="compliance-drawer__section">
            <span className="compliance-drawer__label">{t("forms")}</span>
            <ul className="compliance-drawer__forms">
              {data.forms.map((form) => (
                <li key={form.code}>
                  <Link
                    href={form.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="compliance-drawer__form-link"
                  >
                    <span className="compliance-drawer__form-code">
                      {form.code}
                    </span>
                    <span className="compliance-drawer__form-name">
                      <strong>{form.name}</strong>
                      <span className="compliance-drawer__muted">
                        {form.description}
                      </span>
                    </span>
                    <Icon name="bx-link-external" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="compliance-drawer__disclaimer">{t("disclaimer")}</p>
      </div>
    </PreviewDrawer>
  );
};

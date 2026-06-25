"use client";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";

interface AccountTypeSelectionProps {
  onSelectAccountType: (type: "business" | "individual") => void;
}

export default function AccountTypeSelection({
  onSelectAccountType,
}: AccountTypeSelectionProps) {
  const t = useTranslations("auth.register");

  return (
    <div className="account-type-selection">
      <div className="account-type-selection__login">
        <span>{t("haveAccount")}</span>
        <Link href="/login" className="btn btn-outline btn-sm">
          {t("signIn")}
        </Link>
      </div>

      <div className="account-type-selection__hero">
        <h1 className="account-type-selection__title">
          {t("accountType.title")}
        </h1>
        <p className="account-type-selection__subtitle">
          {t("accountType.subtitle")}
        </p>
      </div>

      <div className="account-type-cards">
        <div
          className="account-type-card"
          onClick={() => onSelectAccountType("individual")}
        >
          <div className="account-type-card__icon">
            <Icon name="bx-user" />
          </div>
          <h2 className="account-type-card__name">
            {t("accountType.individual.title")}
          </h2>
          <p className="account-type-card__description">
            {t("accountType.individual.description")}
          </p>
          <ul className="account-type-card__features">
            <li>
              <Icon name="bx-check" /> Perfect for landlords
            </li>
            <li>
              <Icon name="bx-check" /> Simplified setup
            </li>
            <li>
              <Icon name="bx-check" /> Quick onboarding
            </li>
          </ul>
          <button className="account-type-card__cta">
            {t("accountType.individual.cta")}
          </button>
        </div>

        <div
          className="account-type-card account-type-card--featured"
          onClick={() => onSelectAccountType("business")}
        >
          <span className="account-type-card__badge">
            Recommended for Teams
          </span>
          <div className="account-type-card__icon">
            <Icon name="bx-buildings" />
          </div>
          <h2 className="account-type-card__name">
            {t("accountType.business.title")}
          </h2>
          <p className="account-type-card__description">
            {t("accountType.business.description")}
          </p>
          <ul className="account-type-card__features">
            <li>
              <Icon name="bx-check" /> Team collaboration
            </li>
            <li>
              <Icon name="bx-check" /> Company branding
            </li>
            <li>
              <Icon name="bx-check" /> Advanced features
            </li>
          </ul>
          <button className="account-type-card__cta account-type-card__cta--primary">
            {t("accountType.business.cta")}
          </button>
        </div>
      </div>
    </div>
  );
}

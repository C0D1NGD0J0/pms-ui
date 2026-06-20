"use client";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { authCopy } from "@utils/authCopy";

interface AccountTypeSelectionProps {
  onSelectAccountType: (type: "business" | "individual") => void;
}

const { accountType } = authCopy.register;

export default function AccountTypeSelection({
  onSelectAccountType,
}: AccountTypeSelectionProps) {
  return (
    <div className="account-type-selection">
      <div className="account-type-selection__login">
        <span>{authCopy.register.haveAccount}</span>
        <Link href="/login" className="btn btn-outline btn-sm">
          {authCopy.register.signIn}
        </Link>
      </div>

      <div className="account-type-selection__hero">
        <h1 className="account-type-selection__title">
          {accountType.title}
        </h1>
        <p className="account-type-selection__subtitle">
          {accountType.subtitle}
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
          <h2 className="account-type-card__name">{accountType.individual.title}</h2>
          <p className="account-type-card__description">
            {accountType.individual.description}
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
            {accountType.individual.cta}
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
          <h2 className="account-type-card__name">{accountType.business.title}</h2>
          <p className="account-type-card__description">
            {accountType.business.description}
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
            {accountType.business.cta}
          </button>
        </div>
      </div>
    </div>
  );
}

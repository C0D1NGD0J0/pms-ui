"use client";
import { useState } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Button } from "@components/FormElements";

interface AccountTypeSelectionProps {
  onSelectAccountType: (type: "business" | "individual") => void;
}

export default function AccountTypeSelection({
  onSelectAccountType,
}: AccountTypeSelectionProps) {
  const t = useTranslations("auth.register.accountType");
  const [selected, setSelected] = useState<"individual" | "business">(
    "individual"
  );

  const handleKeyDown =
    (type: "individual" | "business") => (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setSelected(type);
      }
    };

  return (
    <>
      <div
        className="account-type-toggle-cards"
        role="radiogroup"
        aria-label={t("title")}
      >
        <div
          className={`account-type-toggle-card${selected === "individual" ? " account-type-toggle-card--selected" : ""}`}
          onClick={() => setSelected("individual")}
          onKeyDown={handleKeyDown("individual")}
          role="radio"
          tabIndex={0}
          aria-checked={selected === "individual"}
        >
          <div className="account-type-toggle-card__radio" />
          <div className="account-type-toggle-card__icon">
            <Icon name="bx-user" />
          </div>
          <h3 className="account-type-toggle-card__name">
            {t("individual.title")}
          </h3>
          <p className="account-type-toggle-card__desc">
            {t("individual.description")}
          </p>
        </div>

        <div
          className={`account-type-toggle-card${selected === "business" ? " account-type-toggle-card--selected" : ""}`}
          onClick={() => setSelected("business")}
          onKeyDown={handleKeyDown("business")}
          role="radio"
          tabIndex={0}
          aria-checked={selected === "business"}
        >
          <div className="account-type-toggle-card__radio" />
          <div className="account-type-toggle-card__icon">
            <Icon name="bx-buildings" />
          </div>
          <h3 className="account-type-toggle-card__name">
            {t("business.title")}
          </h3>
          <p className="account-type-toggle-card__desc">
            {t("business.description")}
          </p>
        </div>
      </div>

      <Button
        label={t("cta")}
        className="btn btn-primary btn-block"
        onClick={() => onSelectAccountType(selected)}
      />
    </>
  );
}

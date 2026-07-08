"use client";
import { useState } from "react";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";

interface AccountTypeSelectionProps {
  onSelectAccountType: (type: "business" | "individual") => void;
}

export default function AccountTypeSelection({
  onSelectAccountType,
}: AccountTypeSelectionProps) {
  const [selected, setSelected] = useState<"individual" | "business">(
    "individual"
  );

  return (
    <>
      <div className="account-type-toggle-cards">
        <div
          className={`account-type-toggle-card${selected === "individual" ? " account-type-toggle-card--selected" : ""}`}
          onClick={() => setSelected("individual")}
        >
          <div className="account-type-toggle-card__radio" />
          <div className="account-type-toggle-card__icon">
            <Icon name="bx-user" />
          </div>
          <h3 className="account-type-toggle-card__name">Individual</h3>
          <p className="account-type-toggle-card__desc">
            I own or manage a small number of properties myself.
          </p>
        </div>

        <div
          className={`account-type-toggle-card${selected === "business" ? " account-type-toggle-card--selected" : ""}`}
          onClick={() => setSelected("business")}
        >
          <div className="account-type-toggle-card__radio" />
          <div className="account-type-toggle-card__icon">
            <Icon name="bx-buildings" />
          </div>
          <h3 className="account-type-toggle-card__name">Business</h3>
          <p className="account-type-toggle-card__desc">
            I&apos;m part of a property management company or team.
          </p>
        </div>
      </div>

      <Button
        label="Continue →"
        className="btn btn-primary btn-block"
        onClick={() => onSelectAccountType(selected)}
      />
    </>
  );
}

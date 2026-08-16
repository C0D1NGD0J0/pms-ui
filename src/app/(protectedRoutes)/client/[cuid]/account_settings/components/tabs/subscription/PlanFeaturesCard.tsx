import React from "react";
import { Icon } from "@components/Icon";

interface PlanFeature {
  text: string;
  included: boolean;
}

interface PlanFeaturesCardProps {
  features: PlanFeature[];
  planName: string;
  isCurrent: boolean;
  onChangePlan: () => void;
}

export function PlanFeaturesCard({
  features,
  planName,
  isCurrent,
}: PlanFeaturesCardProps) {
  return (
    <div
      className={`settings-card${isCurrent ? " settings-card--highlight" : ""}`}
    >
      <div className="settings-card__header">
        <div className="settings-card__icon settings-card__icon--primary">
          <Icon name="bx-check-shield" />
        </div>
        <div>
          <h3 className="settings-card__title">Plan Features</h3>
          <p className="settings-card__subtitle">
            What&apos;s included in {planName}
          </p>
        </div>
        {isCurrent && <span className="status-badge info">Current</span>}
      </div>
      <div className="settings-card__body">
        <ul className="feature-list">
          {features.map((f) => (
            <li key={f.text} className={f.included ? "" : "off"}>
              <Icon name={f.included ? "bx-check" : "bx-x"} />
              {f.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

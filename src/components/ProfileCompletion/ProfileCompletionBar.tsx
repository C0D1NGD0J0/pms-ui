"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@src/store";
import { Icon } from "@components/Icon";
import { Button } from "@components/FormElements";
import {
  useProfileCompletion,
  ICompletionSection,
} from "@hooks/useProfileCompletion";

interface ProfileCompletionBarProps {
  /** compact=true shows only the bar + percent; compact=false shows full section breakdown */
  compact?: boolean;
}

const SectionRow: React.FC<{ section: ICompletionSection }> = ({ section }) => (
  <div className="profile-completion__section-row">
    <span className="profile-completion__section-label">{section.label}</span>
    <div className="profile-completion__section-bar">
      <div
        className="profile-completion__section-fill"
        style={{ width: `${section.percent}%` }}
      />
    </div>
    <span className="profile-completion__section-percent">
      {section.percent}%
    </span>
  </div>
);

export const ProfileCompletionBar: React.FC<ProfileCompletionBarProps> = ({
  compact = false,
}) => {
  const { user } = useAuth();
  const { data, isLoading } = useProfileCompletion();
  const [expanded, setExpanded] = React.useState(false);

  if (isLoading) {
    return <div className="profile-completion__skeleton" />;
  }

  if (!data) return null;

  const { percent, missingFields, sections } = data;

  if (compact) {
    return (
      <div className="profile-completion profile-completion--compact">
        <div className="profile-completion__bar-row">
          <div className="profile-completion__bar">
            <div
              className="profile-completion__fill"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="profile-completion__percent">{percent}%</span>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-completion">
      <div className="profile-completion__header">
        <div>
          <p className="profile-completion__title">Profile Completion</p>
          <p className="profile-completion__subtitle">
            {missingFields.length > 0
              ? `${missingFields.length} field${missingFields.length > 1 ? "s" : ""} missing`
              : "Your profile is complete!"}
          </p>
        </div>
        <span className="profile-completion__big-percent">{percent}%</span>
      </div>

      <div className="profile-completion__bar profile-completion__bar--lg">
        <div
          className="profile-completion__fill"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="profile-completion__sections">
        {sections.map((section) => (
          <SectionRow key={section.key} section={section} />
        ))}
      </div>

      {missingFields.length > 0 && (
        <div className="profile-completion__missing">
          <Button
            variant="plain"
            className="profile-completion__toggle"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Hide" : "What's missing?"}
            <i className={`bx bx-chevron-${expanded ? "up" : "down"}`} />
          </Button>
          {expanded && (
            <ul className="profile-completion__missing-list">
              {missingFields.map((f) => (
                <li key={f}>
                  <Icon name="bx-x-circle" /> {f}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {missingFields.length > 0 && user?.uid && (
        <Link
          href={`/profile/${user.uid}/edit`}
          className="btn btn-primary btn-sm profile-completion__cta"
        >
          Complete profile
        </Link>
      )}
    </div>
  );
};

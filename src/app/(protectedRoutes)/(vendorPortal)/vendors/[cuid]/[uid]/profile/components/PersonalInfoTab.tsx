"use client";

import React from "react";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { ListItem } from "@components/ListItem/ListItem";
import { IProfileCompletion } from "@interfaces/user.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface PersonalInfoTabProps {
  profile: Record<string, any>;
  completionData?: IProfileCompletion;
  onEditProfile?: () => void;
}

export const PersonalInfoTab: React.FC<PersonalInfoTabProps> = ({
  profile: p,
  completionData,
  onEditProfile,
}) => {
  const overviewItems = [
    { icon: "bx-badge", label: "Display Name", value: p.displayName },
    { icon: "bx-info-circle", label: "First Name", value: p.firstName },
    { icon: "bx-info-circle", label: "Last Name", value: p.lastName },
    { icon: "bx-envelope", label: "Email", value: p.email },
    { icon: "bx-phone", label: "Phone Number", value: p.phoneNumber },
    { icon: "bx-map", label: "Location", value: p.location },
    {
      icon: "bx-calendar",
      label: "Date of Birth",
      value: p.dob
        ? formatDate(p.dob, { displayFormat: "numeric" })
        : undefined,
    },
    { icon: "bx-badge", label: "Headline", value: p.headline },
    { icon: "bx-text", label: "Bio", value: p.about || p.bio },
  ];

  const showCompletion =
    completionData && completionData.missingFields.length > 0;

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Personal Information" }} />
        <PanelContent>
          <div className="info-list">
            {overviewItems.map((item, i) => (
              <ListItem
                key={i}
                variant="info"
                icon={item.icon}
                title={item.label}
                subtitle={
                  item.value ? (
                    item.value
                  ) : (
                    <span className="muted">Not provided</span>
                  )
                }
              />
            ))}
          </div>
        </PanelContent>
      </Panel>

      {showCompletion && (
        <Panel>
          <PanelHeader
            headerTitleComponent={
              <div className="profile-completion-header">
                <h4>Profile Completion</h4>
                <span className="profile-completion-header__badge">
                  {completionData.percent}%
                </span>
              </div>
            }
          />
          <PanelContent>
            <div className="info-list">
              {completionData.missingFields.map((field, i) => (
                <ListItem
                  key={i}
                  variant="generic"
                  icon="bx-error-circle"
                  title={field}
                  subtitle="Missing — add this to complete your profile"
                />
              ))}
            </div>
            {onEditProfile && (
              <div className="profile-completion-cta">
                <Button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={onEditProfile}
                  label="Complete Profile"
                />
              </div>
            )}
          </PanelContent>
        </Panel>
      )}
    </PanelsWrapper>
  );
};

PersonalInfoTab.displayName = "PersonalInfoTab";

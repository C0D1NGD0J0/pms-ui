"use client";

import React from "react";
import Link from "next/link";
import { ListItem } from "@components/ListItem/ListItem";
import { IProfileCompletion } from "@interfaces/user.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface OverviewTabProps {
  profileData: {
    personalInfo?: {
      displayName?: string;
      firstName?: string;
      lastName?: string;
      phoneNumber?: string;
      email?: string;
      location?: string;
    };
  };
  completionData: IProfileCompletion | undefined;
  uid: string;
  isOwnProfile: boolean;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  completionData,
  isOwnProfile,
  profileData,
  uid,
}) => {
  const p = profileData?.personalInfo;

  const overviewItems = [
    { icon: "bx-user", label: "Display Name", value: p?.displayName },
    { icon: "bx-info-circle", label: "First Name", value: p?.firstName },
    { icon: "bx-info-circle", label: "Last Name", value: p?.lastName },
    { icon: "bx-phone", label: "Phone Number", value: p?.phoneNumber },
    { icon: "bx-envelope", label: "Email", value: p?.email },
    { icon: "bx-map", label: "Location", value: p?.location },
  ];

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
                subtitle={item.value || "N/A"}
              />
            ))}
          </div>
        </PanelContent>
      </Panel>

      {isOwnProfile &&
        completionData &&
        completionData.missingFields.length > 0 && (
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
              <div className="profile-completion-cta">
                <Link
                  href={`/profile/${uid}/edit`}
                  className="btn btn-primary btn-sm"
                >
                  Complete Profile
                </Link>
              </div>
            </PanelContent>
          </Panel>
        )}
    </PanelsWrapper>
  );
};

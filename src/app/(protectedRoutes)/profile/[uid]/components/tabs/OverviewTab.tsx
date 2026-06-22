"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("profile.view");
  const tp = useTranslations("profile.personalInfo");
  const tc = useTranslations("common.form");

  const p = profileData?.personalInfo;

  const overviewItems = [
    { icon: "bx-user", label: tp("displayName"), value: p?.displayName },
    { icon: "bx-info-circle", label: tc("firstName"), value: p?.firstName },
    { icon: "bx-info-circle", label: tc("lastName"), value: p?.lastName },
    { icon: "bx-phone", label: tp("phoneNumber"), value: p?.phoneNumber },
    { icon: "bx-envelope", label: tc("email"), value: p?.email },
    { icon: "bx-map", label: tp("location"), value: p?.location },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: t("personalInformation") }} />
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
                  <h4>{t("profileCompletion")}</h4>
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
                    subtitle={t("missingField")}
                  />
                ))}
              </div>
              <div className="profile-completion-cta">
                <Link
                  href={`/profile/${uid}/edit`}
                  className="btn btn-primary btn-sm"
                >
                  {t("completeProfile")}
                </Link>
              </div>
            </PanelContent>
          </Panel>
        )}
    </PanelsWrapper>
  );
};

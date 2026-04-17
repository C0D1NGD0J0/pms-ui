"use client";

import React from "react";
import { formatDate } from "@utils/dateFormatter";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface OverviewTabProps {
  profile: any;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ profile: p }) => {
  const overviewItems = [
    { icon: "bx-user", label: "Display Name", value: p.displayName },
    { icon: "bx-info-circle", label: "First Name", value: p.firstName },
    { icon: "bx-info-circle", label: "Last Name", value: p.lastName },
    { icon: "bx-envelope", label: "Email", value: p.email },
    { icon: "bx-phone", label: "Phone Number", value: p.phoneNumber },
    { icon: "bx-map", label: "Location", value: p.location },
    {
      icon: "bx-calendar",
      label: "Date of Birth",
      value: p.dob ? formatDate(p.dob, { displayFormat: "numeric" }) : undefined,
    },
    { icon: "bx-badge", label: "Headline", value: p.headline },
    { icon: "bx-text", label: "Bio", value: p.bio },
  ];

  const hasAnyValue = overviewItems.some((item) => item.value);

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Personal Information" }} />
        <PanelContent>
          <div className="info-list">
            {overviewItems.map((item, i) =>
              item.value ? (
                <ListItem
                  key={i}
                  variant="info"
                  icon={item.icon}
                  title={item.label}
                  subtitle={item.value}
                />
              ) : null
            )}
            {!hasAnyValue && (
              <p className="info-list__empty">
                No information added yet. Edit your profile to get started.
              </p>
            )}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
};

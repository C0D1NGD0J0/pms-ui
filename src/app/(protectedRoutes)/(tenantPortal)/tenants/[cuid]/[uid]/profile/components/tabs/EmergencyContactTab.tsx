"use client";

import React from "react";
import { EmptyState } from "@components/EmptyState";
import { ListItem } from "@components/ListItem/ListItem";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface EmergencyContactTabProps {
  emergencyContact: any;
}

export const EmergencyContactTab: React.FC<EmergencyContactTabProps> = ({
  emergencyContact: ec,
}) => {
  const emergencyItems = [
    { icon: "bx-user", label: "Name", value: ec?.name },
    { icon: "bx-heart", label: "Relationship", value: ec?.relationship },
    { icon: "bx-phone", label: "Phone", value: ec?.phone },
    { icon: "bx-envelope", label: "Email", value: ec?.email },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Emergency Contact" }} />
        <PanelContent>
          {ec?.name ? (
            <div className="info-list">
              {emergencyItems.map((item, i) =>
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
            </div>
          ) : (
            <EmptyState
              type="info"
              title="No Emergency Contact"
              description="No emergency contact has been added to your profile."
            />
          )}
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
};

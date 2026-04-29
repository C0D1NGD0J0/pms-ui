"use client";

import React from "react";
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
          <div className="info-list">
            {emergencyItems.map((item, i) => (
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
    </PanelsWrapper>
  );
};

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

interface PetsTabProps {
  pets: any[];
}

export const PetsTab: React.FC<PetsTabProps> = ({ pets }) => (
  <PanelsWrapper>
    <Panel>
      <PanelHeader header={{ title: "Pets" }} />
      <PanelContent>
        {pets.length > 0 ? (
          <div className="info-list">
            {pets.map((pet, i) => (
              <ListItem
                key={i}
                variant="generic"
                icon="bx-bone"
                title={pet.type}
                subtitle={
                  [
                    pet.breed || null,
                    pet.isServiceAnimal ? "Service Animal" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "No additional info"
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            type="empty"
            title="No Pets"
            description="No pets have been added to your profile."
          />
        )}
      </PanelContent>
    </Panel>
  </PanelsWrapper>
);

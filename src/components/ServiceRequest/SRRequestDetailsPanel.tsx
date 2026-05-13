import React from "react";
import { InfoGrid } from "@components/InfoGrid";
import { formatDate } from "@utils/dateFormatter";
import { MR_CATEGORY_LABEL as CATEGORY_LABEL } from "@utils/statusMaps";
import type { MaintenanceRequest } from "@interfaces/maintenanceRequest.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

export interface SRRequestDetailsPanelProps {
  request: MaintenanceRequest;
  extraItems?: { label: React.ReactNode; value: React.ReactNode }[];
  children?: React.ReactNode;
}

export function SRRequestDetailsPanel({
  request,
  extraItems,
  children,
}: SRRequestDetailsPanelProps) {
  const items: { label: React.ReactNode; value: React.ReactNode }[] = [
    { label: "Category", value: CATEGORY_LABEL[request.category] },
    ...(request.locationDescription
      ? [{ label: "Location", value: request.locationDescription }]
      : []),
    {
      label: "Permission to Enter",
      value: (
        <span
          className={
            request.permissionToEnter ? "mr-access-yes" : "mr-access-no"
          }
        >
          {request.permissionToEnter ? "✓ Granted" : "✗ Not granted"}
        </span>
      ),
    },
    {
      label: "Pets on Premises",
      value: (
        <span className={request.hasPets ? "mr-pets-yes" : "mr-access-no"}>
          {request.hasPets ? "Yes — please be aware" : "No"}
        </span>
      ),
    },
    ...(request.scheduledDate
      ? [{ label: "Scheduled Date", value: fmtDate(request.scheduledDate) }]
      : []),
    ...(extraItems ?? []),
  ];

  return (
    <PanelsWrapper>
      <Panel variant="alt-2">
        <PanelHeader header={{ title: "Request Details" }} />
        <PanelContent>
          <div className="mr-panel-body">
            <p className="mr-description">
              {typeof request.description === "object"
                ? request.description.text
                : request.description}
            </p>
            <InfoGrid items={items} />
            {children}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
}

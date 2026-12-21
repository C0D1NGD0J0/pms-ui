import React from "react";
import DOMPurify from "dompurify";
import { StatusBadge } from "@components/Badge";
import { PM_ROLES } from "@hooks/permissionHOCs";
import { PriorityBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { formatCurrency } from "@utils/currencyMapper";
import type { UserRole } from "@interfaces/common.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import type {
  MaintenanceRequest,
  MRPriority,
} from "@interfaces/maintenanceRequest.interface";
import {
  MR_STATUS_BADGE_MAP as STATUS_BADGE_MAP,
  MR_CATEGORY_LABEL as CATEGORY_LABEL,
  MR_STATUS_LABEL as STATUS_LABEL,
} from "@utils/statusMaps";

const fmtDate = (d?: string | null) =>
  formatDate(d, { displayFormat: "shortMonth" });

export interface SRRequestDetailsPanelProps {
  request: MaintenanceRequest;
  panelVariant?: "default" | "alt-2";
  userRole?: UserRole;
}

export function SRRequestDetailsPanel({
  request,
  panelVariant = "alt-2",
  userRole,
}: SRRequestDetailsPanelProps) {
  const isPMRole =
    !userRole || PM_ROLES.includes(userRole as (typeof PM_ROLES)[number]);
  const description =
    typeof request.description === "object"
      ? request.description.text
      : request.description;

  const statusBadge =
    request.status === "awaiting_invoice" &&
    request.invoice?.status === "approved" ? (
      <StatusBadge status="completed">Invoice Approved</StatusBadge>
    ) : (
      <StatusBadge status={STATUS_BADGE_MAP[request.status]}>
        {STATUS_LABEL[request.status]}
      </StatusBadge>
    );

  return (
    <PanelsWrapper>
      <Panel variant={panelVariant}>
        <PanelHeader header={{ title: "Request Details" }} />
        <PanelContent>
          <div className="mr-panel-body">
            <div
              className="mr-description"
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(description),
              }}
            />
            <div className="info-grid">
              <div className="info-row">
                <span className="info-label">Category</span>
                <span className="info-value">
                  {CATEGORY_LABEL[request.category]}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Priority</span>
                <span className="info-value">
                  <PriorityBadge priority={request.priority as MRPriority} />
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Status</span>
                <span className="info-value">{statusBadge}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Submitted</span>
                <span className="info-value">{fmtDate(request.createdAt)}</span>
              </div>
              {request.locationDescription && (
                <div className="info-row">
                  <span className="info-label">Location in Unit</span>
                  <span className="info-value">
                    {request.locationDescription}
                  </span>
                </div>
              )}
              {request.availabilityInfo?.preferredDate && (
                <div className="info-row">
                  <span className="info-label">Preferred Date</span>
                  <span className="info-value">
                    {fmtDate(request.availabilityInfo.preferredDate)}
                  </span>
                </div>
              )}
              {request.scheduledDate && (
                <div className="info-row">
                  <span className="info-label">Scheduled Date</span>
                  <span className="info-value">
                    {fmtDate(request.scheduledDate)}
                  </span>
                </div>
              )}
              {isPMRole && request.estimatedCost !== undefined && (
                <div className="info-row">
                  <span className="info-label">Estimated Cost</span>
                  <span className="info-value info-value--highlight">
                    {formatCurrency(
                      request.estimatedCost,
                      request.currency ?? undefined
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
}

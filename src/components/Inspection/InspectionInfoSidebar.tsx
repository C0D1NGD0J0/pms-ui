import React from "react";
import { Icon } from "@components/Icon";
import { formatDate } from "@utils/dateFormatter";
import { StatusBadge } from "@components/Badge/StatusBadge";
import { TimelineItem, Timeline } from "@components/Timeline/Timeline";
import {
  InspectionStatus,
  IInspection,
} from "@interfaces/inspection.interface";

import {
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_BADGE,
  INSPECTION_TYPE_LABELS,
  getInspectorEmail,
  getInspectorName,
  getTenantEmail,
  getTenantName,
} from "./constants";

interface InspectionInfoSidebarProps {
  inspection: IInspection;
  timelineItems: TimelineItem[];
  showTenantInfo?: boolean;
}

export function InspectionInfoSidebar({
  inspection,
  timelineItems,
  showTenantInfo = true,
}: InspectionInfoSidebarProps) {
  const statusBadgeStatus =
    INSPECTION_STATUS_BADGE[inspection.status] || "inactive";
  const statusLabel =
    INSPECTION_STATUS_LABELS[inspection.status] || inspection.status;
  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;

  return (
    <div className="inspection-sidebar">
      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-info-circle" /> Details
        </h4>
        <div className="inspection-sidebar-info">
          <div className="inspection-sidebar-info__item">
            <span className="inspection-sidebar-info__label">Status</span>
            <StatusBadge status={statusBadgeStatus}>{statusLabel}</StatusBadge>
          </div>
          <div className="inspection-sidebar-info__item">
            <span className="inspection-sidebar-info__label">Type</span>
            <span className="inspection-sidebar-info__value">{typeLabel}</span>
          </div>
          <div className="inspection-sidebar-info__item">
            <span className="inspection-sidebar-info__label">Scheduled</span>
            <span className="inspection-sidebar-info__value">
              {formatDate(inspection.scheduledDate, {
                displayFormat: "shortMonth",
              })}
            </span>
          </div>
          {inspection.completedDate && (
            <div className="inspection-sidebar-info__item">
              <span className="inspection-sidebar-info__label">Completed</span>
              <span className="inspection-sidebar-info__value">
                {formatDate(inspection.completedDate, {
                  displayFormat: "shortMonth",
                })}
              </span>
            </div>
          )}
          {inspection.refundInfo && (
            <div className="inspection-sidebar-info__item">
              <span className="inspection-sidebar-info__label">
                Security Deposit
              </span>
              <span className="inspection-sidebar-info__value">
                $
                {(inspection.refundInfo.amount / 100).toLocaleString(
                  undefined,
                  { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                )}
              </span>
              {inspection.refundInfo.proposedRefund !== undefined &&
                inspection.refundInfo.proposedRefund !==
                  inspection.refundInfo.amount && (
                  <span className="inspection-sidebar-info__detail">
                    Proposed refund: $
                    {(
                      inspection.refundInfo.proposedRefund / 100
                    ).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                )}
              {/* Business rule: approved + not refunded = deposit withheld.
                  The backend does not track a separate "withheld" flag —
                  approval without refund is the explicit PM decision to withhold. */}
              <StatusBadge
                status={
                  inspection.refundInfo.isRefunded
                    ? "success"
                    : inspection.status === InspectionStatus.APPROVED
                      ? "error"
                      : "warning"
                }
              >
                {inspection.refundInfo.isRefunded
                  ? "Refunded"
                  : inspection.status === InspectionStatus.APPROVED
                    ? "Withheld"
                    : "Pending Review"}
              </StatusBadge>
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-user" /> Inspector
        </h4>
        <div className="inspection-person-card">
          <span className="inspection-person-card__name">
            {getInspectorName(inspection)}
          </span>
          <span className="inspection-person-card__email">
            {getInspectorEmail(inspection)}
          </span>
        </div>
      </div>

      {showTenantInfo && (
        <div className="sidebar-panel">
          <h4 className="sidebar-panel__header">
            <Icon name="bx-user-circle" /> Tenant
          </h4>
          <div className="inspection-person-card">
            <span className="inspection-person-card__name">
              {getTenantName(inspection)}
              {" · "}
              <span className="inspection-person-card__email-inline">
                {getTenantEmail(inspection)}
              </span>
            </span>
            <span className="inspection-person-card__detail">
              <strong>Acknowledged:</strong>{" "}
              {inspection.tenantAcknowledgedAt
                ? formatDate(inspection.tenantAcknowledgedAt, {
                    displayFormat: "shortMonth",
                  })
                : "Pending"}
            </span>
          </div>
        </div>
      )}

      <div className="sidebar-panel sidebar-timeline">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-time" /> Timeline
        </h4>
        <Timeline items={timelineItems} />
      </div>
    </div>
  );
}

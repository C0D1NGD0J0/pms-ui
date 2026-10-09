import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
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

/**
 * isRefunded only flips once the Stripe refund succeeds, so an approved inspection with a
 * refund still owed is "pending", not refunded. Approved with nothing to refund = withheld.
 * `labelKey` is under the `payments` translation namespace.
 */
export function getDepositRefundBadge(inspection: IInspection): {
  status: "success" | "error" | "warning";
  labelKey: `depositRefundStatus.${
    | "refunded"
    | "pendingReview"
    | "refundPending"
    | "withheld"}`;
} {
  const refundInfo = inspection.refundInfo;
  if (refundInfo?.isRefunded) {
    return { status: "success", labelKey: "depositRefundStatus.refunded" };
  }
  if (inspection.status !== InspectionStatus.APPROVED) {
    return { status: "warning", labelKey: "depositRefundStatus.pendingReview" };
  }
  const refundOwed = refundInfo?.proposedRefund ?? refundInfo?.amount ?? 0;
  return refundOwed > 0
    ? { status: "warning", labelKey: "depositRefundStatus.refundPending" }
    : { status: "error", labelKey: "depositRefundStatus.withheld" };
}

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
  const tPayments = useTranslations("payments");
  const statusBadgeStatus =
    INSPECTION_STATUS_BADGE[inspection.status] || "inactive";
  const statusLabel =
    INSPECTION_STATUS_LABELS[inspection.status] || inspection.status;
  const typeLabel = INSPECTION_TYPE_LABELS[inspection.type] || inspection.type;
  const depositRefundBadge = getDepositRefundBadge(inspection);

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
              <StatusBadge status={depositRefundBadge.status}>
                {tPayments(depositRefundBadge.labelKey)}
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

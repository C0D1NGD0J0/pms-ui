import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { TimelineItem, Timeline } from "@components/Timeline";
import {
  LeaseStatusEnum,
  LeaseTimeline,
} from "@src/interfaces/lease.interface";

export interface QuickAction {
  icon: string;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "default" | "primary" | "danger";
  visible?: boolean;
}

interface LeaseSidebarProps {
  timeline: LeaseTimeline;
  leaseStatus: LeaseStatusEnum;
  renewalNoticeDays?: number;
  quickActions?: QuickAction[];
}

export const LeaseSidebar: React.FC<LeaseSidebarProps> = ({
  timeline,
  leaseStatus,
  renewalNoticeDays = 60,
  quickActions = [],
}) => {
  const today = new Date();
  const startDate = new Date(timeline.startDate);
  const endDate = timeline.endDate ? new Date(timeline.endDate) : null;
  const moveInDate = timeline.moveInDate ? new Date(timeline.moveInDate) : null;
  const renewalNoticeDate = endDate ? new Date(endDate) : null;
  if (renewalNoticeDate) {
    renewalNoticeDate.setDate(endDate!.getDate() - renewalNoticeDays);
  }

  // A lease that reached activation at some point (active, expired, terminated)
  const leaseWasActivated = [
    LeaseStatusEnum.ACTIVE,
    LeaseStatusEnum.EXPIRED,
    LeaseStatusEnum.TERMINATED,
  ].includes(leaseStatus);

  const leaseHasStarted = leaseWasActivated && today >= startDate;
  const tenantHasMovedIn = Boolean(
    leaseWasActivated && moveInDate && today >= moveInDate
  );

  const timelineItems: TimelineItem[] = [
    ...(endDate
      ? [
          {
            date: endDate.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            title: timeline.isExpiringSoon
              ? "Lease Ending Soon"
              : "Lease End Date",
            desc: timeline.isActive
              ? `${timeline.daysRemaining} days remaining`
              : "End of lease term",
            completed: leaseWasActivated && today >= endDate,
          },
          ...(renewalNoticeDate
            ? [
                {
                  date: renewalNoticeDate.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  }),
                  title: "Renewal Decision",
                  desc: leaseWasActivated
                    ? `Notice required by (${renewalNoticeDays} days)`
                    : "Pending lease activation",
                  completed: leaseWasActivated && today >= renewalNoticeDate,
                },
              ]
            : []),
        ]
      : []),
    ...(moveInDate
      ? [
          {
            date: moveInDate.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            title: "Move-in Date",
            desc: tenantHasMovedIn
              ? "Tenant moved in"
              : leaseWasActivated
                ? "Scheduled move-in"
                : "Awaiting lease activation",
            completed: tenantHasMovedIn,
          },
        ]
      : []),
    {
      date: startDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      title: "Lease Start Date",
      desc: leaseWasActivated
        ? "Lease is active"
        : today >= startDate
          ? "Awaiting activation"
          : "Scheduled start date",
      completed: leaseHasStarted,
    },
    {
      date: new Date(timeline.created).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      title: "Lease Created",
      desc: "Agreement drafted",
      completed: true,
    },
  ];

  const visibleActions = quickActions.filter((a) => a.visible !== false);

  return (
    <div className="lease-sidebar">
      {/* Quick Actions — above timeline */}
      {visibleActions.length > 0 && (
        <div className="sidebar-panel">
          <h4 className="sidebar-panel__header">
            <Icon name="bx-rocket" /> Quick Actions
          </h4>
          <div className="quick-actions">
            {visibleActions.map((action, idx) =>
              action.href ? (
                <Link
                  key={idx}
                  href={action.href}
                  className={`quick-action-btn${action.variant ? ` quick-action-btn--${action.variant}` : ""}`}
                >
                  <span>
                    <i className={`bx ${action.icon}`}></i> {action.label}
                  </span>
                  <Icon name="bx-chevron-right" />
                </Link>
              ) : (
                <button
                  key={idx}
                  className={`quick-action-btn${action.variant ? ` quick-action-btn--${action.variant}` : ""}`}
                  onClick={action.onClick}
                >
                  <span>
                    <i className={`bx ${action.icon}`}></i> {action.label}
                  </span>
                  <Icon name="bx-chevron-right" />
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="sidebar-panel sidebar-timeline">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-time-five" /> Lease Timeline
        </h4>
        <Timeline items={timelineItems} ariaLabel="Lease timeline" />
      </div>
    </div>
  );
};

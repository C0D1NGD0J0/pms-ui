import React from "react";
import { Icon } from "@components/Icon";
import { TimelineItem, Timeline } from "@components/Timeline";
import { LeaseTimeline } from "@src/interfaces/lease.interface";

interface LeaseSidebarProps {
  timeline: LeaseTimeline;
  renewalNoticeDays?: number;
}

export const LeaseSidebar: React.FC<LeaseSidebarProps> = ({
  timeline,
  renewalNoticeDays = 60,
}) => {
  const today = new Date();
  const startDate = new Date(timeline.startDate);
  const endDate = timeline.endDate ? new Date(timeline.endDate) : null;
  const moveInDate = timeline.moveInDate ? new Date(timeline.moveInDate) : null;
  const renewalNoticeDate = endDate ? new Date(endDate) : null;
  if (renewalNoticeDate) {
    renewalNoticeDate.setDate(endDate!.getDate() - renewalNoticeDays);
  }

  // Determine completion status based on isActive flag and dates
  const leaseHasStarted = timeline.isActive && today >= startDate;
  const tenantHasMovedIn = Boolean(
    timeline.isActive && moveInDate && today >= moveInDate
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
            completed: timeline.isActive && today >= endDate,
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
                  desc: timeline.isActive
                    ? `Notice required by (${renewalNoticeDays} days)`
                    : "Pending lease activation",
                  completed: timeline.isActive && today >= renewalNoticeDate,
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
              : timeline.isActive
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
      desc: timeline.isActive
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

  const quickActions = [
    { icon: "bx-message", label: "Send Message to Tenant" },
    { icon: "bx-file-blank", label: "Generate Invoice" },
    { icon: "bx-wrench", label: "Create Maintenance Request" },
    { icon: "bx-calendar", label: "Schedule Inspection" },
    { icon: "bx-edit", label: "Renew/Terminate Lease" },
  ];

  return (
    <div className="lease-sidebar">
      {/* Timeline */}
      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-time-five" /> Lease Timeline
        </h4>
        <Timeline items={timelineItems} ariaLabel="Lease timeline" />
      </div>

      {/* Quick Actions */}
      <div className="sidebar-panel">
        <h4 className="sidebar-panel__header">
          <Icon name="bx-rocket" /> Quick Actions
        </h4>
        <div className="quick-actions">
          {quickActions.map((action, idx) => (
            <button key={idx} className="quick-action-btn">
              <span>
                <i className={`bx ${action.icon}`}></i> {action.label}
              </span>
              <Icon name="bx-chevron-right" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

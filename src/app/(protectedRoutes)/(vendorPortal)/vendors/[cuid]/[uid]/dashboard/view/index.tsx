import React from "react";
import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { CardGrid, Card } from "@components/Cards";
import { PageHeader } from "@components/PageElements";
import { MR_STATUS_BADGE_MAP } from "@utils/statusMaps";
import { ListItem } from "@components/ListItem/ListItem";
import { MRStatus } from "@interfaces/maintenanceRequest.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { PayoutSetupModal } from "../components/PayoutSetupModal";
import type { useVendorDashboardLogic } from "../hooks/useVendorDashboardLogic";

type VendorDashboardLogic = ReturnType<typeof useVendorDashboardLogic>;

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function VendorDashboardView({
  isLoading,
  stats,
  info,
  companyName,
  firstName,
  businessInfoItems,
  showPayoutBanner,
  showSetupModal,
  setShowSetupModal,
  initiateOnboarding,
  isInitiating,
  isPrimaryVendor,
  myActiveJobs,
  myCompletedJobs,
  recentAssignments,
  myInvoices,
  messages,
}: VendorDashboardLogic) {
  if (isLoading) {
    return <Loading description="Loading your dashboard..." size="regular" />;
  }

  // ── Team member view ──────────────────────────────────────────────────────
  if (!isPrimaryVendor) {
    const myInvoiceCount = (myInvoices ?? []).filter(
      (j) => j.status === "awaiting_invoice"
    ).length;

    return (
      <div className="page">
        <div className="page-content tm-dashboard">
          {/* Hero */}
          <div className="tm-dashboard__hero">
            <div className="tm-dashboard__hero-left">
              <span className="tm-dashboard__hero-greeting">Good day</span>
              <span className="tm-dashboard__hero-name">{firstName}</span>
              <span className="tm-dashboard__hero-sub">{companyName}</span>
            </div>
            <div className="tm-dashboard__hero-avatar">
              {initials(firstName)}
            </div>
          </div>

          {/* Stats */}
          <div className="tm-dashboard__stats">
            <div className="tm-dashboard__stat tm-dashboard__stat--active">
              <div className="tm-dashboard__stat-icon">
                <Icon name="bx-wrench" />
              </div>
              <div className="tm-dashboard__stat-body">
                <span className="tm-dashboard__stat-value">{myActiveJobs}</span>
                <span className="tm-dashboard__stat-label">Active Jobs</span>
              </div>
            </div>
            <div className="tm-dashboard__stat tm-dashboard__stat--done">
              <div className="tm-dashboard__stat-icon">
                <Icon name="bx-check-circle" />
              </div>
              <div className="tm-dashboard__stat-body">
                <span className="tm-dashboard__stat-value">
                  {myCompletedJobs}
                </span>
                <span className="tm-dashboard__stat-label">Completed</span>
              </div>
            </div>
            <div className="tm-dashboard__stat tm-dashboard__stat--invoice">
              <div className="tm-dashboard__stat-icon">
                <Icon name="bx-receipt" />
              </div>
              <div className="tm-dashboard__stat-body">
                <span className="tm-dashboard__stat-value">
                  {myInvoiceCount}
                </span>
                <span className="tm-dashboard__stat-label">
                  Awaiting Invoice
                </span>
              </div>
            </div>
          </div>

          {/* Two-column grid */}
          <div className="tm-dashboard__grid">
            {/* Recent Assignments */}
            <div className="tm-dashboard__section">
              <div className="tm-dashboard__section-header">
                <span className="tm-dashboard__section-title">
                  <Icon name="bx-list-ul" />
                  Recent Assignments
                </span>
                {recentAssignments.length > 0 && (
                  <span className="tm-dashboard__section-badge">
                    {recentAssignments.length}
                  </span>
                )}
              </div>
              <div className="tm-dashboard__section-body">
                {recentAssignments.length === 0 ? (
                  <div className="tm-dashboard__empty">
                    <Icon name="bx-briefcase" />
                    <p>No assignments yet</p>
                  </div>
                ) : (
                  recentAssignments.map((job) => (
                    <div key={job.mruid} className="tm-dashboard__job">
                      <div className="tm-dashboard__job-icon">
                        <Icon name="bx-wrench" />
                      </div>
                      <div className="tm-dashboard__job-body">
                        <span className="tm-dashboard__job-title">
                          {job.title}
                        </span>
                        <span className="tm-dashboard__job-meta">
                          {(job.propertyId as any)?.address?.fullAddress ??
                            (job.propertyId as any)?.title ??
                            "—"}
                        </span>
                      </div>
                      <div className="tm-dashboard__job-right">
                        <StatusBadge
                          status={
                            MR_STATUS_BADGE_MAP[job.status as MRStatus] ??
                            "inactive"
                          }
                        >
                          {job.status.replace(/_/g, " ")}
                        </StatusBadge>
                        <span className="tm-dashboard__job-date">
                          {formatDate(job.createdAt, {
                            displayFormat: "relative",
                          })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Submitted Invoices */}
            <div className="tm-dashboard__section">
              <div className="tm-dashboard__section-header">
                <span className="tm-dashboard__section-title">
                  <Icon name="bx-receipt" />
                  Submitted Invoices
                </span>
                {(myInvoices ?? []).length > 0 && (
                  <span className="tm-dashboard__section-badge">
                    {(myInvoices ?? []).length}
                  </span>
                )}
              </div>
              <div className="tm-dashboard__section-body">
                {(myInvoices ?? []).length === 0 ? (
                  <div className="tm-dashboard__empty">
                    <Icon name="bx-receipt" />
                    <p>No invoices submitted yet</p>
                  </div>
                ) : (
                  (myInvoices ?? []).slice(0, 5).map((job) => (
                    <div key={job.mruid} className="tm-dashboard__job">
                      <div className="tm-dashboard__job-icon">
                        <Icon name="bx-file-blank" />
                      </div>
                      <div className="tm-dashboard__job-body">
                        <span className="tm-dashboard__job-title">
                          {job.title}
                        </span>
                        <span className="tm-dashboard__job-meta">
                          Invoice submitted
                        </span>
                      </div>
                      <div className="tm-dashboard__job-right">
                        <StatusBadge status="success">completed</StatusBadge>
                        <span className="tm-dashboard__job-date">
                          {formatDate(
                            (job as any).updatedAt ?? job.createdAt,
                            { displayFormat: "relative" }
                          )}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Messages — full width */}
            <div className="tm-dashboard__section tm-dashboard__section--full">
              <div className="tm-dashboard__section-header">
                <span className="tm-dashboard__section-title">
                  <Icon name="bx-message-square-dots" />
                  Messages
                </span>
                {(messages ?? []).filter((m) => m.unread).length > 0 && (
                  <span className="tm-dashboard__section-badge">
                    {(messages ?? []).filter((m) => m.unread).length} unread
                  </span>
                )}
              </div>
              <div className="tm-dashboard__section-body">
                {(messages ?? []).length === 0 ? (
                  <div className="tm-dashboard__empty">
                    <Icon name="bx-message" />
                    <p>No messages</p>
                  </div>
                ) : (
                  (messages ?? []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`tm-dashboard__msg${msg.unread ? " tm-dashboard__msg--unread" : ""}`}
                    >
                      <div className="tm-dashboard__msg-avatar-wrap">
                        <div className="tm-dashboard__msg-avatar">
                          {initials(msg.sender)}
                        </div>
                        {msg.unread && (
                          <div className="tm-dashboard__msg-dot" />
                        )}
                      </div>
                      <div className="tm-dashboard__msg-body">
                        <div className="tm-dashboard__msg-top">
                          <span className="tm-dashboard__msg-sender">
                            {msg.sender}
                          </span>
                          <span className="tm-dashboard__msg-time">
                            {msg.timestamp}
                          </span>
                        </div>
                        <span className="tm-dashboard__msg-preview">
                          {msg.preview}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Primary vendor view (unchanged) ──────────────────────────────────────
  return (
    <div className="page vendor-portal-dashboard">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        subtitle={companyName}
        withBreadcrumb={false}
      />

      <div className="page-content">
        {showPayoutBanner && (
          <Banner
            type="warning"
            icon="bx-credit-card"
            title="Payout account setup required"
            description="Complete your payout account setup to receive payments for completed jobs."
            actions={[
              {
                label: "Set up now",
                variant: "primary" as const,
                onClick: () => setShowSetupModal(true),
              },
            ]}
          />
        )}

        <CardGrid cols={3}>
          <Card
            label="Completed Jobs"
            value={stats?.completedJobs ?? 0}
            color={(stats?.completedJobs ?? 0) > 0 ? "success" : "primary"}
            icon={<Icon name="bx-briefcase-alt" />}
            trend={{ value: "All time", direction: "up" }}
          />
          <Card
            label="Active Jobs"
            value={stats?.activeJobs ?? 0}
            color={(stats?.activeJobs ?? 0) > 0 ? "info" : "primary"}
            icon={<Icon name="bx-loader-circle" />}
            trend={{ value: "In progress", direction: "neutral" }}
          />
          <Card
            label="Years in Business"
            value={info?.yearsInBusiness ?? 0}
            color="info"
            icon={<Icon name="bx-history" />}
            trend={{ value: "Experience", direction: "neutral" }}
          />
          <Card
            label="Rating"
            value={stats?.rating ?? "N/A"}
            color={
              !stats?.rating
                ? "primary"
                : parseFloat(String(stats.rating)) >= 4
                  ? "success"
                  : parseFloat(String(stats.rating)) >= 3
                    ? "warning"
                    : "danger"
            }
            icon={<Icon name="bx-star" />}
            trend={{ value: "Average score", direction: "neutral" }}
          />
          <Card
            label="On-Time Rate"
            value={stats?.onTimeRate ?? "N/A"}
            color={
              !stats?.onTimeRate
                ? "primary"
                : parseFloat(String(stats.onTimeRate)) >= 90
                  ? "success"
                  : parseFloat(String(stats.onTimeRate)) >= 70
                    ? "warning"
                    : "danger"
            }
            icon={<Icon name="bx-check-circle" />}
            trend={{ value: "Reliability", direction: "neutral" }}
          />
          <Card
            label="Response Time"
            value={stats?.responseTime ?? "N/A"}
            color="info"
            icon={<Icon name="bx-time" />}
            trend={{ value: "Average", direction: "neutral" }}
          />
        </CardGrid>

        {info && businessInfoItems.length > 0 && (
          <PanelsWrapper>
            <Panel>
              <PanelHeader header={{ title: "Business Info" }} />
              <PanelContent>
                <div className="info-list">
                  {businessInfoItems.map((item) => (
                    <ListItem
                      key={item.label}
                      variant="info"
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.value}
                    />
                  ))}
                </div>
              </PanelContent>
            </Panel>
          </PanelsWrapper>
        )}
      </div>

      <PayoutSetupModal
        isOpen={showSetupModal}
        isInitiating={isInitiating}
        onClose={() => setShowSetupModal(false)}
        onSetup={initiateOnboarding}
      />
    </div>
  );
}

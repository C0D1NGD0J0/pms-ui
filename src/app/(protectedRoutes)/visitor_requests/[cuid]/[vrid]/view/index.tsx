import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { Button } from "@components/FormElements";
import { EmptyState } from "@components/EmptyState";
import { PageHeader } from "@components/PageElements";
import { GP_STATUS_BADGE_MAP } from "@utils/statusMaps";
import { PanelsWrapper, Panel } from "@components/Panel";
import { RevokeGuestPassModal } from "@components/GuestPass";
import { GuestPassStatus } from "@interfaces/guestPass.interface";
import type { IGuestPass } from "@interfaces/guestPass.interface";
import {
  getGuestPassCreatorName,
  getGuestPassHostName,
  getGuestPassProperty,
  getGuestPassUnit,
} from "@utils/guestPassHelpers";

// ── Helpers ───────────────────────────────────────────────────────────────────

function getTimeRemaining(validUntil: string): {
  text: string;
  isActive: boolean;
} {
  const diff = new Date(validUntil).getTime() - Date.now();
  if (diff <= 0) return { text: "", isActive: false };

  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return { text: `${mins} min remaining`, isActive: true };

  const hrs = Math.floor(mins / 60);
  const remainMins = mins % 60;
  return {
    text:
      remainMins > 0
        ? `${hrs} hr ${remainMins} min remaining`
        : `${hrs} hr remaining`,
    isActive: true,
  };
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface GuestPassDetailViewProps {
  cuid: string;
  pass: IGuestPass | null;
  isLoading: boolean;
  isRevoking: boolean;
  isRevokeOpen: boolean;
  handleRevoke: () => void;
  handleCloseRevoke: () => void;
  handleConfirmRevoke: (reason?: string) => void;
  handleBack: () => void;
}

// ── View ──────────────────────────────────────────────────────────────────────

export function GuestPassDetailView({
  cuid,
  pass,
  isLoading,
  isRevoking,
  isRevokeOpen,
  handleRevoke,
  handleCloseRevoke,
  handleConfirmRevoke,
  handleBack,
}: GuestPassDetailViewProps) {
  const t = useTranslations("guestPass");

  if (isLoading) {
    return (
      <EmptyState
        type="info"
        title="Loading..."
        description="Loading guest pass details."
      />
    );
  }

  if (!pass) {
    return (
      <EmptyState
        type="info"
        title="Pass Not Found"
        description="The guest pass you are looking for does not exist."
      />
    );
  }

  const badge = GP_STATUS_BADGE_MAP[pass.status];
  const property = getGuestPassProperty(pass);
  const unit = getGuestPassUnit(pass);
  const hostName = getGuestPassHostName(pass);
  const creatorName = getGuestPassCreatorName(pass);
  const expiryTime = getTimeRemaining(pass.validUntil);
  const isActive =
    pass.status === GuestPassStatus.ACTIVE ||
    pass.status === GuestPassStatus.PENDING;

  return (
    <div className="page guest-pass-detail">
      <PageHeader
        title={t("detail.title")}
        withBreadcrumb
        breadcrumbItems={[
          { title: "Dashboard", href: "/dashboard" },
          {
            title: t("title"),
            href: `/visitor_requests/${cuid}`,
          },
          { title: pass.visitorInfo.name },
        ]}
        headerBtn={
          <Button
            label="Back"
            className="btn btn-default"
            onClick={handleBack}
            icon={<Icon name="bx-arrow-back" />}
          />
        }
      />

      <div className="page-content">
        {/* ── Status + Code ────────────────────────────────────────── */}
        <PanelsWrapper>
          <Panel>
            <div className={`gp-status-bar gp-status-bar--${pass.status}`}>
              <StatusBadge status={badge.status}>{badge.label}</StatusBadge>
              {expiryTime.isActive && (
                <span className="gp-status-bar__time">{expiryTime.text}</span>
              )}
            </div>

            {isActive && (
              <div className="gp-detail-code">
                <div className="gp-detail-code__code">
                  {pass.code.split("").join(" ")}
                </div>
                {expiryTime.isActive && (
                  <div className="gp-detail-code__expires">
                    Expires in {expiryTime.text}
                  </div>
                )}
              </div>
            )}
          </Panel>
        </PanelsWrapper>

        <div className="flex-row gap-md">
          {/* ── Visitor Info ─────────────────────────────────────────── */}
          <PanelsWrapper>
            <Panel>
              <div className="gp-detail-section">
                <div className="gp-detail-section__title">
                  {t("detail.visitorInfo")}
                </div>
                <div className="gp-detail-row">
                  <span className="label">Name</span>
                  <span className="value">{pass.visitorInfo.name}</span>
                </div>
                {pass.visitorInfo.phone && (
                  <div className="gp-detail-row">
                    <span className="label">Phone</span>
                    <span className="value">{pass.visitorInfo.phone}</span>
                  </div>
                )}
                {pass.visitorInfo.email && (
                  <div className="gp-detail-row">
                    <span className="label">Email</span>
                    <span className="value">{pass.visitorInfo.email}</span>
                  </div>
                )}
                {pass.purpose && (
                  <div className="gp-detail-row">
                    <span className="label">Purpose</span>
                    <span className="value">{pass.purpose}</span>
                  </div>
                )}
                {pass.hostNotes && (
                  <div className="gp-detail-row">
                    <span className="label">Note for security</span>
                    <span className="value">{pass.hostNotes}</span>
                  </div>
                )}
              </div>
            </Panel>
          </PanelsWrapper>

          {/* ── Host Info ────────────────────────────────────────────── */}
          <PanelsWrapper>
            <Panel>
              <div className="gp-detail-section">
                <div className="gp-detail-section__title">
                  {t("detail.hostInfo")}
                </div>
                <div className="gp-detail-row">
                  <span className="label">Host</span>
                  <span className="value">{hostName || "—"}</span>
                </div>
                {pass.hostInfo?.phone && (
                  <div className="gp-detail-row">
                    <span className="label">Phone</span>
                    <span className="value">{pass.hostInfo.phone}</span>
                  </div>
                )}
                {unit && (
                  <div className="gp-detail-row">
                    <span className="label">Unit</span>
                    <span className="value">{unit.unitNumber}</span>
                  </div>
                )}
              </div>
            </Panel>
          </PanelsWrapper>
        </div>

        <div className="flex-row gap-md">
          {/* ── Property ────────────────────────────────────────────── */}
          <PanelsWrapper>
            <Panel>
              <div className="gp-detail-section">
                <div className="gp-detail-section__title">
                  {t("detail.propertyInfo")}
                </div>
                <div className="gp-detail-row">
                  <span className="label">Name</span>
                  <span className="value">{property?.name || "—"}</span>
                </div>
                {property?.address?.fullAddress && (
                  <div className="gp-detail-row">
                    <span className="label">Address</span>
                    <span className="value">
                      {property.address.fullAddress}
                    </span>
                  </div>
                )}
              </div>
            </Panel>
          </PanelsWrapper>

          {/* ── Delivery ────────────────────────────────────────────── */}
          <PanelsWrapper>
            <Panel>
              <div className="gp-detail-section">
                <div className="gp-detail-section__title">
                  {t("detail.delivery")}
                </div>
                <div className="gp-detail-row">
                  <span className="label">{t("detail.sentVia")}</span>
                  <span className="value">
                    {pass.sentVia.map((method) => (
                      <span
                        key={method}
                        className={`gp-delivery-badge gp-delivery-badge--${
                          pass.deliveryStatus[
                            method as keyof typeof pass.deliveryStatus
                          ] || "pending"
                        }`}
                        style={{ marginLeft: "0.4rem" }}
                      >
                        {method.toUpperCase()}{" "}
                        {pass.deliveryStatus[
                          method as keyof typeof pass.deliveryStatus
                        ] === "sent"
                          ? "✓"
                          : ""}
                      </span>
                    ))}
                  </span>
                </div>
              </div>
            </Panel>
          </PanelsWrapper>
        </div>

        {/* ── Audit Trail ───────────────────────────────────────────── */}
        <PanelsWrapper>
          <Panel>
            <div className="gp-detail-section">
              <div className="gp-detail-section__title">
                {t("detail.audit")}
              </div>
              <div className="gp-detail-row">
                <span className="label">{t("detail.createdAt")}</span>
                <span className="value">
                  {formatDate(pass.createdAt, { displayFormat: "numeric" })}
                </span>
              </div>
              {creatorName && (
                <div className="gp-detail-row">
                  <span className="label">Created by</span>
                  <span className="value">{creatorName}</span>
                </div>
              )}
              <div className="gp-detail-row">
                <span className="label">{t("detail.acknowledged")}</span>
                <span className="value">
                  {pass.isAcknowledged && pass.acknowledgedAt
                    ? formatDate(pass.acknowledgedAt, {
                        displayFormat: "numeric",
                      })
                    : t("detail.notYet")}
                </span>
              </div>
              {pass.usedAt && (
                <div className="gp-detail-row">
                  <span className="label">{t("detail.validated")}</span>
                  <span className="value">
                    {formatDate(pass.usedAt, { displayFormat: "numeric" })}
                  </span>
                </div>
              )}
              {pass.revokedAt && (
                <div className="gp-detail-row">
                  <span className="label">{t("detail.revokedAt")}</span>
                  <span className="value">
                    {formatDate(pass.revokedAt, {
                      displayFormat: "numeric",
                    })}
                  </span>
                </div>
              )}
              {pass.revokedReason && (
                <div className="gp-detail-row">
                  <span className="label">{t("detail.revokedReason")}</span>
                  <span className="value">{pass.revokedReason}</span>
                </div>
              )}
            </div>
          </Panel>
        </PanelsWrapper>

        {/* ── Revoke Action ─────────────────────────────────────────── */}
        {isActive && (
          <PanelsWrapper>
            <Panel>
              <Button
                label={t("revokePass")}
                className="btn btn-default gp-revoke-btn"
                onClick={handleRevoke}
                disabled={isRevoking}
              />
            </Panel>
          </PanelsWrapper>
        )}

        <RevokeGuestPassModal
          isOpen={isRevokeOpen}
          visitorName={pass.visitorInfo?.name}
          isRevoking={isRevoking}
          onClose={handleCloseRevoke}
          onConfirm={handleConfirmRevoke}
        />
      </div>
    </div>
  );
}

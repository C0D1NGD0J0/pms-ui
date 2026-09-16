"use client";

import Link from "next/link";
import React, { useMemo } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { formatDate } from "@utils/dateFormatter";
import { Button, Modal } from "@components/FormElements";

interface RenewalMetadata {
  daysUntilExpiry: number;
  renewalWindowDays: number;
  isEligible: boolean;
  canRenew: boolean;
  ineligibilityReason: string | null;
  renewalDates: {
    startDate: string;
    endDate: string;
    moveInDate: string;
  };
}

interface RenewalConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  renewalMetadata: RenewalMetadata | undefined;
  cuid: string;
  luid: string;
  canRenewLease: boolean;
}

export function RenewalConfirmationModal({
  isOpen,
  onClose,
  renewalMetadata,
  cuid,
  luid,
  canRenewLease,
}: RenewalConfirmationModalProps) {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");

  const windowOpenDate = useMemo(() => {
    if (!renewalMetadata) return null;
    const { daysUntilExpiry, renewalWindowDays } = renewalMetadata;
    const daysUntilOpen = daysUntilExpiry - renewalWindowDays;
    if (daysUntilOpen <= 0) return null;
    const date = new Date();
    date.setDate(date.getDate() + daysUntilOpen);
    return formatDate(date, { displayFormat: "full" });
  }, [renewalMetadata]);

  if (!renewalMetadata) {
    return null;
  }

  const { canRenew, ineligibilityReason, daysUntilExpiry, renewalDates } =
    renewalMetadata;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="medium">
      <Modal.Header title={t("modals.renewalTitle")} onClose={onClose} />
      <Modal.Content>
        {!canRenewLease ? (
          <div className="renewal-ineligible">
            <div className="banner banner-danger mb-3">
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-lock-alt" />
                </div>
                <div className="banner-content__info">
                  <h4 className="mb-1">Access Restricted</h4>
                  <p className="mb-0">
                    You don&apos;t have permission to renew this lease. Only
                    administrators and super-admins can initiate lease renewals.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : canRenew ? (
          <div className="renewal-confirmation">
            <div className="banner banner-success mb-3">
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-check-circle" />
                </div>
                <div className="banner-content__info">
                  <h4 className="mb-1">Lease is Eligible for Renewal</h4>
                  <p className="mb-0">
                    This lease can be renewed. The lease expires in{" "}
                    <strong>{daysUntilExpiry} days</strong>.
                  </p>
                </div>
              </div>
            </div>

            <div className="info-grid">
              <div className="info-row">
                <div className="info-label">New Start Date</div>
                <div className="info-value">
                  {formatDate(renewalDates.startDate, {
                    displayFormat: "shortMonth",
                  })}
                </div>
              </div>
              <div className="info-row">
                <div className="info-label">New End Date</div>
                <div className="info-value">
                  {formatDate(renewalDates.endDate, {
                    displayFormat: "shortMonth",
                  })}
                </div>
              </div>
              <div className="info-row">
                <div className="info-label">Move-in Date</div>
                <div className="info-value">
                  {formatDate(renewalDates.moveInDate, {
                    displayFormat: "shortMonth",
                  })}
                </div>
              </div>
            </div>

            <p className="muted mt-3">
              Click &quot;Proceed to Renewal&quot; to continue with the lease
              renewal process.
            </p>
          </div>
        ) : (
          <div className="renewal-ineligible">
            <div className="banner banner-warning mb-3">
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-info-circle" />
                </div>
                <div className="banner-content__info">
                  <h4 className="mb-1">Lease Cannot Be Renewed Yet</h4>
                  <p className="mb-0">{ineligibilityReason}</p>
                </div>
              </div>
            </div>

            <div className="info-grid">
              <div className="info-row">
                <div className="info-label">Days Until Expiry</div>
                <div className="info-value">
                  <strong>{daysUntilExpiry} days</strong>
                </div>
              </div>
              {renewalMetadata.renewalWindowDays && (
                <div className="info-row">
                  <div className="info-label">Renewal Window</div>
                  <div className="info-value">
                    {renewalMetadata.renewalWindowDays} days before expiry
                  </div>
                </div>
              )}
            </div>

            {windowOpenDate && (
              <p className="muted mt-3">
                Renewal window opens on <strong>{windowOpenDate}</strong>.
              </p>
            )}
          </div>
        )}
      </Modal.Content>
      <Modal.Footer>
        <Button
          type="button"
          label={tc("close")}
          className="btn-default"
          onClick={onClose}
          icon={<Icon name="bx-x" />}
        />
        {canRenewLease && canRenew && (
          <Link
            href={`/leases/${cuid}/${luid}/renew`}
            className="btn btn-primary"
          >
            <Icon name="bx-arrow-right" />
            Proceed to Renewal
          </Link>
        )}
      </Modal.Footer>
    </Modal>
  );
}

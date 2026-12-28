import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Banner } from "@components/Banner";
import { formatDate } from "@utils/dateFormatter";
import { useEntitlements } from "@src/hooks/contexts";
import { Button, Modal } from "@components/FormElements";
import { LeaseDetailData } from "@interfaces/lease.interface";

interface ScheduleRenewalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  renewalLease: LeaseDetailData;
  newStartDate?: string;
  newEndDate?: string;
  isLoading?: boolean;
  /** Advisory guideline notice shown when the proposed rent exceeds the
   * jurisdiction guideline. Informational only — never blocks the renewal. */
  guidelineWarning?: { message: string } | null;
}

export const ScheduleRenewalModal = React.memo<ScheduleRenewalModalProps>(
  ({
    isOpen,
    onClose,
    onConfirm,
    renewalLease,
    newStartDate,
    newEndDate,
    isLoading = false,
    guidelineWarning = null,
  }) => {
    const t = useTranslations("leases");
    const tc = useTranslations("common.actions");
    const tCompliance = useTranslations("compliance");
    const { hasFeature } = useEntitlements();
    const hasESignature = hasFeature("eSignature");
    const daysBeforeExpiry =
      renewalLease?.renewalOptions?.daysBeforeExpiryToAutoSendSignature || 7;

    const renewalStartDate = new Date(
      newStartDate || renewalLease.duration.endDate
    );
    const signatureDate = new Date(renewalStartDate);
    signatureDate.setDate(renewalStartDate.getDate() - daysBeforeExpiry);

    return (
      <Modal isOpen={isOpen} onClose={onClose} size="medium" destroyOnHidden>
        <Modal.Header title={t("modals.scheduleRenewalTitle")} />
        <Modal.Content>
          {guidelineWarning && (
            <Banner
              type="warning"
              icon="bx-shield-quarter"
              title={tCompliance("rentAboveGuidelineTitle")}
              description={guidelineWarning.message}
              className="mb-4"
            />
          )}

          <div className="banner banner-info">
            <div className="banner-content">
              <div className="banner-content__icon">
                <Icon name="bx-calendar-star" />
              </div>
              <div className="banner-content__info">
                {!hasESignature ? (
                  <p className="mb-0">
                    {t("modals.scheduleRenewalNoSignatureInfo", {
                      tenant: renewalLease.tenant?.fullname ?? "",
                      date: formatDate(renewalStartDate.toISOString(), {
                        displayFormat: "shortMonth",
                      }),
                    })}
                  </p>
                ) : (
                  <p className="mb-0">
                    This renewal will be automatically sent to{" "}
                    <strong>{renewalLease.tenant?.fullname}</strong> for
                    signature on{" "}
                    <strong>
                      {formatDate(signatureDate.toISOString(), {
                        displayFormat: "shortMonth",
                      })}
                    </strong>
                    . You can edit or cancel anytime before it&apos;s sent.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: "2rem" }}>
            <h4 className="section-title">Renewal Details</h4>

            <div className="info-grid">
              <div className="info-row">
                <div className="info-label">Lease Number:</div>
                <div className="info-value">{renewalLease.leaseNumber}</div>
              </div>

              <div className="info-row">
                <div className="info-label">Current Lease Term:</div>
                <div className="info-value">
                  {formatDate(renewalLease.duration.startDate as string, {
                    displayFormat: "shortMonth",
                  })}{" "}
                  -{" "}
                  {formatDate(renewalLease.duration.endDate as string, {
                    displayFormat: "shortMonth",
                  })}
                </div>
              </div>

              {newStartDate && newEndDate && (
                <div className="info-row">
                  <div className="info-label">New Renewal Term:</div>
                  <div className="info-value">
                    {formatDate(newStartDate, {
                      displayFormat: "shortMonth",
                    })}{" "}
                    -{" "}
                    {formatDate(newEndDate, {
                      displayFormat: "shortMonth",
                    })}
                  </div>
                </div>
              )}

              {hasESignature && (
                <div className="info-row">
                  <div className="info-label">Signature Request Date:</div>
                  <div className="info-value">
                    {formatDate(signatureDate.toISOString(), {
                      displayFormat: "shortMonth",
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="banner banner-warning" style={{ marginTop: "2rem" }}>
            <div className="banner-content">
              <div className="banner-content__icon">
                <Icon name="bx-info-circle" />
              </div>
              <div className="banner-content__info">
                <p className="mb-1">
                  <strong>What happens next?</strong>
                </p>
                {hasESignature ? (
                  <p className="mb-0">
                    The renewal will be saved as a <strong>draft</strong>. Our
                    automated system will send it to the tenant{" "}
                    {daysBeforeExpiry} days before the new lease starts for
                    electronic signature.
                  </p>
                ) : (
                  <p className="mb-0">
                    {t("modals.scheduleRenewalNoSignatureNext")}
                  </p>
                )}
              </div>
            </div>
          </div>
        </Modal.Content>
        <Modal.Footer>
          <Button
            className="btn btn-outline"
            label={tc("cancel")}
            onClick={onClose}
            disabled={isLoading}
          />
          <Button
            className="btn btn-primary"
            label={isLoading ? "Scheduling..." : t("renewal.scheduleRenewal")}
            icon={
              <i
                className={
                  isLoading
                    ? "bx bx-loader-alt bx-spin"
                    : "bx bx-calendar-check"
                }
              ></i>
            }
            onClick={onConfirm}
            disabled={isLoading}
          />
        </Modal.Footer>
      </Modal>
    );
  }
);

ScheduleRenewalModal.displayName = "ScheduleRenewalModal";

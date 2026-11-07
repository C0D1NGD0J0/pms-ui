"use client";

import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { UseFormReturnType } from "@mantine/form";
import { PageHeader } from "@components/PageElements";
import { Button, Modal } from "@components/FormElements";
import { LeaseFormValues } from "@interfaces/lease.interface";
import { LeaseComplianceDrawer } from "@components/Compliance";
import { AccordionContainer, AccordionItem } from "@components/Accordion";
import { FormIssuesSummary, FormIssue } from "@components/FormIssuesSummary";

interface LeaseFormViewProps {
  cuid: string;
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  isSubmitting: boolean;
  isFormValid: boolean;
  incompleteSections: FormIssue[];
  openSectionId: string;
  setOpenSectionId: (sectionId: string) => void;
  handleGoToSection: (sectionId: string) => void;
  accordionItems: AccordionItem[];
  showCoTenantWarning: boolean;
  setShowCoTenantWarning: (show: boolean) => void;
  showAutoRenewalWarning: boolean;
  setShowAutoRenewalWarning: (show: boolean) => void;
  isDuplicating: boolean;
  duplicateSource: string | null;
  duplicateError: string | null;
  handleCreateLease: () => void;
  handleConfirmAutoRenewalWarning: () => void;
  handleConfirmWithoutCoTenants: () => void;
  handleCancel: () => void;
}

export function LeaseFormView({
  cuid,
  leaseForm,
  isSubmitting,
  isFormValid,
  incompleteSections,
  openSectionId,
  setOpenSectionId,
  handleGoToSection,
  accordionItems,
  showCoTenantWarning,
  setShowCoTenantWarning,
  showAutoRenewalWarning,
  setShowAutoRenewalWarning,
  isDuplicating,
  duplicateSource,
  duplicateError,
  handleCreateLease,
  handleConfirmAutoRenewalWarning,
  handleConfirmWithoutCoTenants,
  handleCancel,
}: LeaseFormViewProps) {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");

  return (
    <div className="page-container">
      <div className="page add-lease">
        <PageHeader
          title={t("createNewLease")}
          headerBtn={
            <div className="flex-row">
              <Button
                label={tc("back")}
                className="btn btn-outline"
                onClick={handleCancel}
                disabled={isSubmitting}
                icon={<Icon name="bx-arrow-back" />}
              />
              <LeaseComplianceDrawer
                cuid={cuid}
                pid={leaseForm.values.property?.pid}
              />
            </div>
          }
        />

        {duplicateSource && !isDuplicating && (
          <div className="duplication-banner">
            <Icon name="bx-copy" />
            <div className="duplication-banner__content">
              <strong>Duplicating lease</strong>
              <span>Based on: {duplicateSource}</span>
            </div>
            <Button
              label="Start Fresh"
              className="btn btn-sm btn-primary"
              onClick={() => (window.location.href = `/leases/${cuid}/new`)}
              disabled={isSubmitting}
            />
          </div>
        )}

        {isDuplicating && (
          <div className="loading-overlay">
            <Icon name="bx-loader-alt" spin />
            <p>Loading lease data for duplication...</p>
          </div>
        )}

        {duplicateError && (
          <div className="error-banner">
            <Icon name="bx-error" />
            <span>Failed to load lease: {duplicateError}</span>
          </div>
        )}

        <div className="resource-form">
          <AccordionContainer
            items={accordionItems}
            showSidebar={true}
            defaultActiveId={openSectionId}
            ariaLabel="Create lease form sections"
            onChange={setOpenSectionId}
            showPreviewDrawer={false}
          />

          <div className="form-actions">
            <Button
              className="btn btn-outline"
              label={tc("cancel")}
              icon={<Icon name="bx-x" />}
              onClick={handleCancel}
              disabled={isSubmitting}
            />
            <FormIssuesSummary
              issues={isSubmitting || isFormValid ? [] : incompleteSections}
              onGoToSection={handleGoToSection}
              action="create this lease"
            >
              <Button
                className="btn btn-primary"
                label={isSubmitting ? "Creating..." : t("createNewLease")}
                icon={
                  <i
                    className={
                      isSubmitting ? "bx bx-loader-alt bx-spin" : "bx bx-check"
                    }
                  ></i>
                }
                onClick={handleCreateLease}
                disabled={isSubmitting || !isFormValid}
              />
            </FormIssuesSummary>
          </div>

          <p className="form-legal-disclaimer">{t("legalDisclaimer")}</p>
        </div>

        <Modal
          isOpen={showAutoRenewalWarning}
          onClose={() => setShowAutoRenewalWarning(false)}
          size="small"
        >
          <Modal.Header title="Auto-Renewal Disabled" />
          <Modal.Content>
            <div className="banner banner-warning">
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-info-circle" />
                </div>
                <div className="banner-content__info">
                  <p className="mb-2">
                    Auto-renewal is <strong>disabled</strong> for this lease.
                  </p>
                  <p className="mb-0">
                    The lease will <strong>not</strong> renew automatically when
                    it expires. You will need to manually create a new lease or
                    renewal before the end date.
                  </p>
                </div>
              </div>
            </div>
          </Modal.Content>
          <Modal.Footer>
            <Button
              className="btn btn-outline"
              label="Go Back"
              onClick={() => setShowAutoRenewalWarning(false)}
              disabled={isSubmitting}
            />
            <Button
              className="btn btn-primary"
              label="Continue"
              onClick={handleConfirmAutoRenewalWarning}
              disabled={isSubmitting}
            />
          </Modal.Footer>
        </Modal>

        <Modal
          isOpen={showCoTenantWarning}
          onClose={() => setShowCoTenantWarning(false)}
          size="medium"
        >
          <Modal.Header title="No Co-Tenants Added" />
          <Modal.Content>
            <div className="banner banner-warning">
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-info-circle" />
                </div>
                <div className="banner-content__info">
                  <p className="mb-2">
                    You haven&apos;t added any co-tenants to this lease.
                  </p>
                  <p className="mb-0">
                    If you proceed without adding co-tenants, they will not
                    appear on the lease document and will not have signing
                    rights.
                  </p>
                </div>
              </div>
            </div>
          </Modal.Content>
          <Modal.Footer>
            <Button
              className="btn btn-outline"
              label="Go Back"
              onClick={() => setShowCoTenantWarning(false)}
              disabled={isSubmitting}
            />
            <Button
              className="btn btn-primary"
              label="Continue Without Co-Tenants"
              onClick={handleConfirmWithoutCoTenants}
              disabled={isSubmitting}
            />
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
}

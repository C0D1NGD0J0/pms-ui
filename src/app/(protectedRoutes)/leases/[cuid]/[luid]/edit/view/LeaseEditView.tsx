import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { useEntitlements } from "@src/hooks/contexts";
import { PageHeader } from "@components/PageElements";
import { Button, Modal } from "@components/FormElements";
import { LeaseFormValues } from "@interfaces/lease.interface";
import { LeaseComplianceDrawer } from "@components/Compliance";
import { AccordionContainer, AccordionItem } from "@components/Accordion";
import { FormIssuesSummary, FormIssue } from "@components/FormIssuesSummary";
import { DocumentPreview } from "@components/DocumentPreview/DocumentPreview";
import { SendForSignatureModal } from "@leases/components/SendForSignatureModal";

interface LeaseEditViewProps {
  cuid: string;
  luid: string;
  leaseForm: UseFormReturnType<
    LeaseFormValues,
    (values: LeaseFormValues) => LeaseFormValues
  >;
  isSubmitting: boolean;
  html: string;
  isLoadingPreview: boolean;
  isFormValid: boolean;
  incompleteSections: FormIssue[];
  openSectionId: string;
  setOpenSectionId: (sectionId: string) => void;
  handleGoToSection: (sectionId: string) => void;
  accordionItems: AccordionItem[];
  showCoTenantWarning: boolean;
  setShowCoTenantWarning: (show: boolean) => void;
  showPropertyChangeWarning: boolean;
  setShowPropertyChangeWarning: (show: boolean) => void;
  showSignatureModal: boolean;
  setShowSignatureModal: (show: boolean) => void;
  isEditing: boolean;
  editLuid: string | null;
  leaseStatus?: string | null;
  requestSignatures: (action: "send" | "cancel") => Promise<void>;
  signatureRequestError: any;
  isSignatureRequestLoading: boolean;
  isLoadingEdit: boolean;
  editError: string | null;
  isLimitedEdit?: boolean;
  handleUpdateLease: () => void;
  handleConfirmPropertyChange: () => void;
  handleConfirmWithoutCoTenants: () => void;
  handlePreviewClick: () => void;
  handleCancel: () => void;
  clearPreview: () => void;
}

export function LeaseEditView({
  cuid,
  leaseForm,
  isSubmitting,
  html,
  isLoadingPreview,
  isFormValid,
  incompleteSections,
  openSectionId,
  setOpenSectionId,
  handleGoToSection,
  accordionItems,
  showCoTenantWarning,
  setShowCoTenantWarning,
  showPropertyChangeWarning,
  setShowPropertyChangeWarning,
  showSignatureModal,
  setShowSignatureModal,
  isEditing,
  editLuid,
  leaseStatus,
  isLoadingEdit,
  editError,
  isLimitedEdit = false,
  requestSignatures,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  signatureRequestError,
  isSignatureRequestLoading,
  handleUpdateLease,
  handleConfirmPropertyChange,
  handleConfirmWithoutCoTenants,
  handlePreviewClick,
  handleCancel,
  clearPreview,
}: LeaseEditViewProps) {
  const t = useTranslations("leases");
  const tc = useTranslations("common.actions");
  const { hasFeature } = useEntitlements();
  const canUseESignature = hasFeature("eSignature");
  const isMutating = isSubmitting || isSignatureRequestLoading;

  const isReadOnlyStatus =
    leaseStatus &&
    ["active", "terminated", "expired", "cancelled"].includes(leaseStatus) &&
    !isLimitedEdit;

  if (isLoadingEdit) {
    return <Loading description={t("loadingData")} />;
  }

  if (editError) {
    return (
      <div className="page-container">
        <div className="page add-lease">
          <PageHeader
            title={t("editLease")}
            headerBtn={
              <Button
                label={tc("back")}
                className="btn btn-outline"
                onClick={handleCancel}
                icon={<Icon name="bx-arrow-back" />}
              />
            }
          />
          <div className="empty-state">
            <div className="empty-state__icon error">
              <Icon name="bx-error-circle" />
            </div>
            <h3>Failed to Load Lease</h3>
            <p className="muted">{editError}</p>
            <Button
              label="Go Back"
              className="btn btn-outline"
              onClick={handleCancel}
              icon={<Icon name="bx-arrow-back" />}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page add-lease">
        <PageHeader
          title={t("editLease")}
          headerBtn={
            <div className="flex-row">
              <Button
                label={tc("back")}
                className="btn btn-outline"
                onClick={handleCancel}
                disabled={isMutating}
                icon={<Icon name="bx-arrow-back" />}
              />
              <LeaseComplianceDrawer
                cuid={cuid}
                pid={leaseForm.values.property?.pid}
              />
            </div>
          }
        />

        {isEditing && editLuid && (
          <div className="duplication-banner">
            <Icon name="bx-edit" />
            <div className="duplication-banner__content">
              <strong>Editing lease</strong>
              <span>Lease ID: {editLuid}</span>
              <span style={{ marginTop: "4px", fontSize: "13px" }}>
                Note: Tenant fields cannot be changed after lease creation
              </span>
            </div>
          </div>
        )}

        {leaseStatus &&
          ["active", "terminated", "expired", "cancelled"].includes(
            leaseStatus
          ) &&
          (isLimitedEdit ? (
            <div
              className="banner banner-info"
              style={{ marginBottom: "2rem" }}
            >
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-edit-alt" />
                </div>
                <div className="banner-content__info">
                  <p>
                    <strong>Limited Administrative Edit</strong>
                  </p>
                  <p className="mb-0">
                    Core lease terms (dates, rent, property, co-tenants, signing
                    method) are locked. You can update administrative fields:
                    late fees, payment method, renewal options, documents, and
                    internal notes.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="banner banner-warning"
              style={{ marginBottom: "2rem" }}
            >
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-lock-alt" />
                </div>
                <div className="banner-content__info">
                  <p>
                    <strong>This lease cannot be edited</strong>
                  </p>
                  <p className="mb-0">
                    Leases with status &apos;{leaseStatus}&apos; are read-only.
                    {leaseStatus === "active" &&
                      " To make changes, you must terminate the lease first."}
                    {leaseStatus === "terminated" &&
                      " This lease has been terminated and cannot be modified."}
                    {leaseStatus === "expired" &&
                      " This lease has expired and cannot be modified."}
                    {leaseStatus === "cancelled" &&
                      " This lease has been cancelled and cannot be modified."}
                  </p>
                </div>
              </div>
            </div>
          ))}

        <div className="resource-form">
          <AccordionContainer
            items={accordionItems}
            showSidebar={true}
            defaultActiveId={openSectionId}
            ariaLabel="Edit lease form sections"
            onChange={setOpenSectionId}
            showPreviewDrawer={isFormValid}
            previewTitle="Lease Review"
            renderPreview={() => {
              if (!html && !isLoadingPreview) {
                return (
                  <div className="empty-state">
                    <p className="mb-2 muted">
                      Click &quot;Generate Preview&quot; to view the lease
                      template with your data
                    </p>
                    <Button
                      className="btn btn-primary"
                      label="Generate Preview"
                      icon={<Icon name="bx-file-blank" />}
                      onClick={handlePreviewClick}
                      disabled={!isFormValid}
                    />
                  </div>
                );
              }

              if (isLoadingPreview) {
                return (
                  <div className="loading-overlay">
                    <Icon name="bx-loader-alt" spin />
                    <p>Loading preview...</p>
                  </div>
                );
              }

              if (html) {
                return (
                  <div>
                    <div className="preview-actions mb-2">
                      <Button
                        className="btn btn-outline btn-sm"
                        label="Refresh Preview"
                        icon={<Icon name="bx-refresh" />}
                        onClick={handlePreviewClick}
                        disabled={isMutating}
                      />
                    </div>
                    <DocumentPreview
                      type="html"
                      content={html}
                      height="600px"
                      renderMode="iframe"
                    />
                  </div>
                );
              }

              return null;
            }}
            previewActions={
              html ? (
                <Button
                  className="btn btn-primary btn-block"
                  label="Update Lease"
                  icon={<Icon name="bx-check" />}
                  onClick={handleUpdateLease}
                  disabled={isMutating || !isFormValid}
                />
              ) : null
            }
            onPreviewToggle={(isOpen) => {
              if (!isOpen) {
                clearPreview();
              }
            }}
          />

          <div className="form-actions">
            <Button
              className="btn btn-outline"
              label={tc("cancel")}
              icon={<Icon name="bx-x" />}
              onClick={handleCancel}
              disabled={isMutating}
            />
            {canUseESignature && (
              <Button
                className="btn btn-danger"
                label={
                  isSignatureRequestLoading
                    ? "Sending..."
                    : t("sendForSignature")
                }
                icon={
                  <i
                    className={
                      isSignatureRequestLoading
                        ? "bx bx-loader-alt bx-spin"
                        : "bx bx-send ghost"
                    }
                  ></i>
                }
                onClick={() => setShowSignatureModal(true)}
                disabled={isMutating || !isFormValid}
              />
            )}
            {/* Read-only leases already have a banner explaining why */}
            <FormIssuesSummary
              issues={
                isMutating || isFormValid || isReadOnlyStatus
                  ? []
                  : incompleteSections
              }
              onGoToSection={handleGoToSection}
              action="save these changes"
            >
              <Button
                className="btn btn-primary"
                label={isSubmitting ? "Updating..." : t("editLease")}
                icon={
                  <i
                    className={
                      isSubmitting ? "bx bx-loader-alt bx-spin" : "bx bx-check"
                    }
                  ></i>
                }
                onClick={handleUpdateLease}
                disabled={isMutating || !isFormValid || !!isReadOnlyStatus}
              />
            </FormIssuesSummary>
          </div>

          <p className="form-legal-disclaimer">{t("legalDisclaimer")}</p>
        </div>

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

        <Modal
          isOpen={showPropertyChangeWarning}
          onClose={() => setShowPropertyChangeWarning(false)}
          size="medium"
        >
          <Modal.Header title="Property Changed" />
          <Modal.Content>
            <div className="banner banner-warning">
              <div className="banner-content">
                <div className="banner-content__icon">
                  <Icon name="bx-info-circle" />
                </div>
                <div className="banner-content__info">
                  <p className="mb-2">
                    <strong>
                      You have changed the property for this lease.
                    </strong>
                  </p>
                  <p className="mb-2">
                    Please ensure you have reviewed and updated the financial
                    details (rent amount, security deposit, etc.) to match the
                    new property.
                  </p>
                  <p className="mb-0">
                    Do you want to proceed with this property change?
                  </p>
                </div>
              </div>
            </div>
          </Modal.Content>
          <Modal.Footer>
            <Button
              className="btn btn-outline"
              label="Cancel"
              onClick={() => setShowPropertyChangeWarning(false)}
              disabled={isSubmitting}
            />
            <Button
              className="btn btn-primary"
              label="Confirm & Continue"
              onClick={handleConfirmPropertyChange}
              disabled={isSubmitting}
            />
          </Modal.Footer>
        </Modal>

        <SendForSignatureModal
          isOpen={showSignatureModal}
          onClose={() => setShowSignatureModal(false)}
          onConfirm={() => requestSignatures("send")}
          tenantName={
            `${leaseForm.values.tenantInfo?.firstName || ""} ${
              leaseForm.values.tenantInfo?.lastName || ""
            }`.trim() || "Tenant"
          }
          coTenants={
            leaseForm.values.coTenants?.map((ct) => ({
              name: ct.name,
              email: ct.email,
            })) || []
          }
          isLoading={isSignatureRequestLoading}
        />
      </div>
    </div>
  );
}

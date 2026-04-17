import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { IClient } from "@interfaces/client.interface";
import { Button, Modal } from "@src/components/FormElements";
import { PageHeader } from "@components/PageElements/Header";
import { UpdateClientDetailsFormData } from "@src/validations/client.validations";

import { AccountTabs } from "../components/AccountTabs";
import { AccountOverview } from "../components/AccountOverview";

interface SaveStatus {
  isAutoSaving: boolean;
  lastAutoSave: Date | null;
  hasUnsavedChanges: boolean;
}

export interface AccountSettingsViewProps {
  isLoading: boolean;
  isError: boolean;
  clientInfo: IClient | undefined;
  activeTab: string;
  saveStatus: SaveStatus;
  clientForm: UseFormReturnType<UpdateClientDetailsFormData>;
  hasTabErrors: (tabId: string) => boolean;
  hasUnsavedChanges: boolean;
  isManuallySaving: boolean;
  isFormTab: boolean;
  isAdmin: boolean;
  showPaymentModal: boolean;
  paymentStatus: string | null;
  paymentMessage: string | null;
  tenantFeaturesDirty: boolean;
  tenantFeaturesSaveRef: React.MutableRefObject<(() => Promise<void>) | null>;
  setActiveTab: (tab: string) => void;
  setTenantFeaturesDirty: (isDirty: boolean) => void;
  handleSave: () => Promise<void>;
  handleTenantFeaturesSave: () => Promise<void>;
  handleCancel: () => void;
  closePaymentModal: () => void;
}

export function AccountSettingsView({
  isLoading,
  isError,
  clientInfo,
  activeTab,
  saveStatus,
  clientForm,
  hasTabErrors,
  hasUnsavedChanges,
  isManuallySaving,
  isFormTab,
  isAdmin,
  showPaymentModal,
  paymentStatus,
  paymentMessage,
  tenantFeaturesDirty,
  tenantFeaturesSaveRef,
  setActiveTab,
  setTenantFeaturesDirty,
  handleSave,
  handleTenantFeaturesSave,
  handleCancel,
  closePaymentModal,
}: AccountSettingsViewProps) {
  if (isLoading) {
    return <Loading description="Loading client details..." size="regular" />;
  }

  if (isError || !clientInfo) {
    return (
      <Loading description="Unable to fetch client details" size="regular" />
    );
  }

  return (
    <div className="page client-account">
      <PageHeader title="Account Settings" />

      <div className="save-status-bar">
        {saveStatus.isAutoSaving && (
          <span className="save-status auto-saving">
            <i className="bx bx-loader-alt bx-spin"></i>
            Auto-saving...
          </span>
        )}
        {saveStatus.lastAutoSave && !saveStatus.isAutoSaving && (
          <span className="save-status auto-saved">
            <i className="bx bx-check"></i>
            Auto-saved at {saveStatus.lastAutoSave.toLocaleTimeString()}
          </span>
        )}
        {saveStatus.hasUnsavedChanges && (
          <span className="save-status pending">
            <i className="bx bx-time"></i>
            Unsaved changes
          </span>
        )}
      </div>

      <AccountOverview
        accountStats={{
          isVerified: clientInfo.isVerified,
          planName: clientInfo.subscription?.planName,
          totalUsers: clientInfo.clientStats.totalUsers,
          totalProperties: clientInfo.clientStats.totalProperties,
        }}
      />
      {isAdmin && activeTab === "tenant-features" && tenantFeaturesDirty && (
        <div className="btn-group tenant-features-top-actions">
          <Button
            label="Save Changes"
            onClick={handleTenantFeaturesSave}
            className="btn-primary"
            icon={<i className="bx bx-save"></i>}
          />
        </div>
      )}

      <AccountTabs
        inEditMode={false}
        clientForm={clientForm}
        clientInfo={clientInfo}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        hasTabErrors={hasTabErrors}
        onTenantFeaturesDirtyChange={setTenantFeaturesDirty}
        tenantFeaturesSaveRef={tenantFeaturesSaveRef}
      />

      {isAdmin && isFormTab && (
        <div className="btn-group">
          <Button
            label="Cancel"
            onClick={handleCancel}
            className="btn-outline"
            icon={<i className="bx bx-x"></i>}
            disabled={isManuallySaving || !hasUnsavedChanges}
          />
          <Button
            label={
              isManuallySaving
                ? "Saving..."
                : saveStatus.hasUnsavedChanges
                  ? "Save Changes"
                  : "Save"
            }
            onClick={handleSave}
            className="btn-primary"
            icon={
              isManuallySaving ? (
                <i className="bx bx-loader-alt bx-spin"></i>
              ) : (
                <i className="bx bx-save"></i>
              )
            }
            disabled={
              !clientForm.isValid() ||
              isManuallySaving ||
              !saveStatus.hasUnsavedChanges
            }
          />
        </div>
      )}

      {showPaymentModal && (
        <Modal
          isOpen={showPaymentModal}
          onClose={closePaymentModal}
          title={
            paymentStatus === "success"
              ? "Payment Successful!"
              : paymentStatus === "failed"
                ? "Payment Failed"
                : "Payment Canceled"
          }
        >
          <div style={{ textAlign: "center", padding: "2rem" }}>
            <Icon
              name={
                paymentStatus === "success" ? "bx-check-circle" : "bx-x-circle"
              }
              size="4rem"
              color={
                paymentStatus === "success"
                  ? "var(--success-color)"
                  : "var(--warning-color)"
              }
              style={{ marginBottom: "1rem" }}
            />
            <h3 style={{ marginBottom: "1rem" }}>
              {paymentStatus === "success"
                ? "Payment Processed Successfully"
                : paymentStatus === "failed"
                  ? "Payment Failed"
                  : "Payment Was Not Completed"}
            </h3>
            <p style={{ marginBottom: "2rem" }}>
              {paymentMessage ||
                (paymentStatus === "success"
                  ? "Your payment has been processed. Your subscription has been updated."
                  : "Your payment was not completed. You can retry anytime from this page.")}
            </p>
            <Button
              label="Close"
              className="btn-primary"
              onClick={closePaymentModal}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}

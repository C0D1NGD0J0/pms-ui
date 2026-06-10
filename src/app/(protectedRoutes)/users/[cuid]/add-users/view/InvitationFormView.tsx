"use client";
import React from "react";
import { Icon } from "@components/Icon";
import { IUnifiedPermissions } from "@src/interfaces";
import { Button, Form } from "@components/FormElements";
import { TabContainer, TabListItem, TabList } from "@components/Tab";
import { InvitationFormValues } from "@validations/invitation.validations";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  IInvitationTableData,
  IInvitationFormData,
} from "@interfaces/invitation.interface";

import { useInvitationFormBase } from "../hooks";
import {
  VendorInvitationTab,
  EmployeeDetailsTab,
  TenantDetailsTab,
  RoleSelectionTab,
  ReviewTab,
} from "../components";

interface InvitationFormViewProps {
  onCancel: () => void;
  onPreview: () => void;
  isSubmitting?: boolean;
  isRoleLocked?: boolean;
  editingInvitation?: IInvitationTableData;
  currentUserRole?: string;
  permission: IUnifiedPermissions;
  onSubmit: (values: InvitationFormValues) => void;
  formBase: ReturnType<typeof useInvitationFormBase>;
  onSaveDraft: (values: InvitationFormValues) => void;
}

export const InvitationFormView: React.FC<InvitationFormViewProps> = ({
  onSubmit,
  onSaveDraft,
  onCancel,
  formBase,
  onPreview,
  isSubmitting = false,
  isRoleLocked = false,
  permission,
  editingInvitation,
}) => {
  const {
    activeTab,
    selectedRole,
    messageCount,
    showInviteMessage,
    invitationForm,
    hasTabErrors,
    isTabVisible,
    getTabLabel,
    handleTabChange,
    handleRoleSelect,
    handleMessageCountChange,
    handleShowInviteMessageToggle,
  } = formBase;

  const tabs = [
    {
      key: "role",
      tabLabel: getTabLabel("role"),
      isVisible: isTabVisible("role"),
      content: (
        <RoleSelectionTab
          formData={invitationForm}
          selectedRole={selectedRole}
          messageCount={messageCount}
          showInviteMessage={showInviteMessage}
          onRoleSelect={handleRoleSelect}
          onFieldChange={(field, value) =>
            invitationForm.setFieldValue(
              field as keyof InvitationFormValues,
              value
            )
          }
          onMessageCountChange={handleMessageCountChange}
          onShowInviteMessageToggle={handleShowInviteMessageToggle}
          permission={permission}
          isRoleLocked={isRoleLocked}
          editingInvitation={editingInvitation}
        />
      ),
    },
    {
      key: "details",
      tabLabel: getTabLabel("details"),
      isVisible: isTabVisible("details"),
      content: (
        <>
          {selectedRole === "vendor" && (
            <VendorInvitationTab
              form={invitationForm}
              messageCount={messageCount}
              onMessageCountChange={handleMessageCountChange}
            />
          )}
          {selectedRole === "tenant" && (
            <TenantDetailsTab
              formData={invitationForm}
              onFieldChange={(field, value) =>
                invitationForm.setFieldValue(
                  field as keyof InvitationFormValues,
                  value as InvitationFormValues[keyof InvitationFormValues]
                )
              }
            />
          )}
          {selectedRole &&
            selectedRole !== "vendor" &&
            selectedRole !== "tenant" && (
              <EmployeeDetailsTab
                form={invitationForm}
                collapsableSections={false}
              />
            )}
        </>
      ),
    },
    {
      key: "review",
      tabLabel: getTabLabel("review"),
      isVisible: isTabVisible("review"),
      content: (
        <ReviewTab
          formData={invitationForm.values as IInvitationFormData}
          selectedRole={selectedRole}
        />
      ),
    },
  ];

  const handleFormSubmit = (values: InvitationFormValues) => {
    onSubmit(values);
  };

  const handleSaveDraft = () => {
    onSaveDraft(invitationForm.values);
  };

  return (
    <div className="flex-row resource-form">
      <PanelsWrapper>
        <Panel>
          <PanelHeader
            headerTitleComponent={
              <TabContainer
                onChange={handleTabChange}
                defaultTab="role"
                mode="new"
              >
                <TabList>
                  {tabs
                    .filter((tab) => tab.isVisible)
                    .map((tab) => (
                      <TabListItem
                        key={tab.key}
                        id={tab.key}
                        label={tab.tabLabel}
                        hasError={hasTabErrors(tab.key)}
                      />
                    ))}
                </TabList>
              </TabContainer>
            }
          />

          <Form
            disabled={isSubmitting}
            className="resource-form"
            onSubmit={invitationForm.onSubmit(handleFormSubmit)}
          >
            {tabs.map((tab) => (
              <PanelContent
                key={tab.key}
                className={`tab-content ${
                  activeTab === tab.key ? "active" : ""
                }`}
              >
                {activeTab === tab.key && tab.content}
              </PanelContent>
            ))}

            <div className="form-actions">
              <Button
                label="Cancel"
                className="btn-outline-ghost"
                onClick={onCancel}
                disabled={isSubmitting}
              />
              {invitationForm.isValid() && (
                <Button
                  label="Preview"
                  className="btn-outline"
                  icon={<Icon name="bx-show" />}
                  onClick={onPreview}
                  disabled={isSubmitting}
                />
              )}
              <Button
                type="button"
                className="btn-outline"
                disabled={isSubmitting}
                onClick={handleSaveDraft}
                label={isSubmitting ? "Saving..." : "Save as Draft"}
              />
              <Button
                type="submit"
                label={isSubmitting ? "Sending..." : "Send Invitation"}
                className="btn-primary"
                disabled={!invitationForm.isValid() || isSubmitting}
              />
            </div>
          </Form>
        </Panel>
      </PanelsWrapper>
    </div>
  );
};

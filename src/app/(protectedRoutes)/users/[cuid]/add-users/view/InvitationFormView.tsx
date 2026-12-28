"use client";
import { Icon } from "@components/Icon";
import React, { useEffect } from "react";
import { useTranslations } from "next-intl";
import { FormSection } from "@components/FormLayout";
import { useEntitlements } from "@src/hooks/contexts";
import { useFacilityAccess } from "@hooks/useFacilityAccess";
import { FormIssuesSummary } from "@components/FormIssuesSummary";
import { TabContainer, TabListItem, TabList } from "@components/Tab";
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
import {
  InvitationFormValues,
  OWNER_INVITE_ERRORS,
} from "@validations/invitation.validations";
import {
  FormInput,
  FormLabel,
  FormField,
  TextArea,
  Checkbox,
  Button,
  Form,
} from "@components/FormElements";

import { useInvitationFormBase, useOwnerUnitOptions } from "../hooks";
import {
  VendorInvitationTab,
  EmployeeDetailsTab,
  TenantDetailsTab,
  RoleSelectionTab,
  OwnerDetailsTab,
  ReviewTab,
} from "../components";

interface InvitationFormViewProps {
  onCancel: () => void;
  onPreview: () => void;
  isSubmitting?: boolean;
  isRoleLocked?: boolean;
  editingInvitation?: IInvitationTableData;
  currentUserRole?: string;
  onSubmit: (values: InvitationFormValues) => void;
  formBase: ReturnType<typeof useInvitationFormBase>;
  onSaveDraft: (values: InvitationFormValues) => void;
  adminSupervisorOptions?: { value: string; label: string }[];
  managerSupervisorOptions?: { value: string; label: string }[];
  staffSupervisorOptions?: { value: string; label: string }[];
  // Property → unit choices for an owner invitation
  ownerUnitOptions?: ReturnType<typeof useOwnerUnitOptions>;
}

export const InvitationFormView: React.FC<InvitationFormViewProps> = ({
  onSubmit,
  onSaveDraft,
  onCancel,
  formBase,
  onPreview,
  isSubmitting = false,
  isRoleLocked = false,
  editingInvitation,
  adminSupervisorOptions = [],
  managerSupervisorOptions = [],
  staffSupervisorOptions = [],
  ownerUnitOptions,
}) => {
  const supervisorOptionsByRole: Record<string, typeof staffSupervisorOptions> =
    {
      admin: adminSupervisorOptions,
      manager: managerSupervisorOptions,
      staff: staffSupervisorOptions,
    };

  const {
    activeTab,
    selectedRole,
    selectedDepartment,
    messageCount,
    showInviteMessage,
    invitationForm,
    hasTabErrors,
    sectionIssues,
    isTabVisible,
    getTabLabel,
    handleTabChange,
    handleRoleSelect,
    handleDepartmentSelect,
    handleMessageCountChange,
    handleShowInviteMessageToggle,
  } = formBase;
  // Owner rules return translation keys; every other rule's message is already text
  const tAll = useTranslations();
  const ownerErrorKeys: string[] = Object.values(OWNER_INVITE_ERRORS);
  const translatedIssues = sectionIssues.map((issue) =>
    ownerErrorKeys.includes(issue.message)
      ? { ...issue, message: tAll(issue.message) }
      : issue
  );

  // A role the plan doesn't include can't be preselected (e.g. through ?role=vendor);
  // an invitation saved before the plan changed keeps its role
  const { hasFeature, entitlementsLoading } = useEntitlements();
  const { walletOn } = useFacilityAccess();
  const isVendorIncluded = hasFeature("vendorManagement");
  const isGatedRoleSelected =
    (selectedRole === "vendor" && !isVendorIncluded) ||
    (selectedRole === "owner" && !walletOn);
  useEffect(() => {
    if (entitlementsLoading || editingInvitation || !isGatedRoleSelected) {
      return;
    }
    formBase.resetForm();
  }, [entitlementsLoading, editingInvitation, isGatedRoleSelected]);

  // Restore invite message state when editing an existing invitation
  useEffect(() => {
    if (invitationForm.values.metadata?.inviteMessage) {
      handleShowInviteMessageToggle(true);
      handleMessageCountChange(
        invitationForm.values.metadata.inviteMessage.length
      );
    }
  }, []);

  const tabs = [
    {
      key: "role",
      tabLabel: getTabLabel("role"),
      isVisible: isTabVisible("role"),
      content: (
        <RoleSelectionTab
          formData={invitationForm}
          selectedRole={selectedRole}
          selectedDepartment={selectedDepartment}
          onRoleSelect={handleRoleSelect}
          onDepartmentSelect={handleDepartmentSelect}
          isRoleLocked={isRoleLocked && !!selectedRole}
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
          <FormSection
            title="Invitee Details"
            description="Details of the person who will receive this invitation"
          >
            <div className="form-fields">
              <FormField
                error={{
                  msg: (invitationForm.errors["inviteeEmail"] as string) || "",
                  touched: invitationForm.isTouched("inviteeEmail"),
                }}
              >
                <FormLabel htmlFor="inviteeEmail" label="Email Address *" />
                <FormInput
                  required
                  type="email"
                  id="inviteeEmail"
                  name="inviteeEmail"
                  placeholder="Enter email address"
                  value={invitationForm.values.inviteeEmail}
                  onChange={(e) =>
                    invitationForm.setFieldValue("inviteeEmail", e.target.value)
                  }
                />
              </FormField>
            </div>

            <div className="form-fields">
              <FormField
                error={{
                  msg:
                    (invitationForm.errors[
                      "personalInfo.firstName"
                    ] as string) || "",
                  touched: invitationForm.isTouched("personalInfo.firstName"),
                }}
              >
                <FormLabel htmlFor="firstName" label="First Name *" />
                <FormInput
                  id="firstName"
                  type="text"
                  name="firstName"
                  placeholder="Enter first name"
                  value={invitationForm.values.personalInfo.firstName}
                  onChange={(e) =>
                    invitationForm.setFieldValue(
                      "personalInfo.firstName",
                      e.target.value
                    )
                  }
                  required
                />
              </FormField>
              <FormField
                error={{
                  msg:
                    (invitationForm.errors[
                      "personalInfo.lastName"
                    ] as string) || "",
                  touched: invitationForm.isTouched("personalInfo.lastName"),
                }}
              >
                <FormLabel htmlFor="lastName" label="Last Name *" />
                <FormInput
                  id="lastName"
                  type="text"
                  name="lastName"
                  placeholder="Enter last name"
                  value={invitationForm.values.personalInfo.lastName}
                  onChange={(e) =>
                    invitationForm.setFieldValue(
                      "personalInfo.lastName",
                      e.target.value
                    )
                  }
                  required
                />
              </FormField>
            </div>

            <div className="form-fields">
              <FormField
                error={{
                  msg:
                    (invitationForm.errors[
                      "personalInfo.phoneNumber"
                    ] as string) || "",
                  touched: invitationForm.isTouched("personalInfo.phoneNumber"),
                }}
              >
                <FormLabel htmlFor="phoneNumber" label="Phone Number" />
                <FormInput
                  id="phoneNumber"
                  type="tel"
                  name="phoneNumber"
                  placeholder="+1 (555) 123-4567"
                  value={invitationForm.values.personalInfo.phoneNumber || ""}
                  onChange={(e) =>
                    invitationForm.setFieldValue(
                      "personalInfo.phoneNumber",
                      e.target.value
                    )
                  }
                />
              </FormField>
            </div>

            <div className="form-fields">
              <FormField>
                <Checkbox
                  id="showInviteMessage"
                  name="showInviteMessage"
                  label="Add personal message to invitation"
                  checked={showInviteMessage}
                  onChange={(e) =>
                    handleShowInviteMessageToggle(e.target.checked)
                  }
                />
              </FormField>
            </div>

            {showInviteMessage && (
              <div className="form-fields">
                <FormField
                  error={{
                    msg:
                      (invitationForm.errors[
                        "metadata.inviteMessage"
                      ] as string) || "",
                    touched: invitationForm.isTouched("metadata.inviteMessage"),
                  }}
                >
                  <FormLabel htmlFor="inviteMessage" label="Personal Message" />
                  <TextArea
                    id="inviteMessage"
                    name="inviteMessage"
                    rows={5}
                    placeholder="Add a personal message to the invitation (optional)"
                    value={invitationForm.values.metadata?.inviteMessage || ""}
                    onChange={(e: any) => {
                      invitationForm.setFieldValue(
                        "metadata.inviteMessage",
                        e.target.value
                      );
                      handleMessageCountChange(e.target.value.length);
                    }}
                    maxLength={500}
                  />
                  <small className="add-users__char-count">
                    {messageCount}/500 characters
                  </small>
                </FormField>
              </div>
            )}
          </FormSection>

          {selectedRole === "vendor" &&
            (isVendorIncluded || editingInvitation) && (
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
          {selectedRole === "owner" && (
            <OwnerDetailsTab
              cuid={ownerUnitOptions?.cuid ?? ""}
              formData={invitationForm}
              propertyOptions={ownerUnitOptions?.propertyOptions ?? []}
              unitOptions={ownerUnitOptions?.unitOptions ?? []}
              isLoadingProperties={!!ownerUnitOptions?.isLoadingProperties}
              isLoadingUnits={!!ownerUnitOptions?.isLoadingUnits}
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
            selectedRole !== "tenant" &&
            selectedRole !== "owner" && (
              <EmployeeDetailsTab
                form={invitationForm}
                collapsableSections={false}
                hideRoleScoping={selectedRole === "manager"}
                reportsToRequired={
                  selectedRole === "manager" ||
                  selectedRole === "staff" ||
                  (selectedRole === "admin" &&
                    adminSupervisorOptions.length > 0)
                }
                reportsToError={
                  invitationForm.errors["employeeInfo.reportsTo"] as string
                }
                managers={supervisorOptionsByRole[selectedRole] ?? []}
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
                requestedTab={activeTab}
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
              {/* Review is the last step, after the user has been through every section */}
              <FormIssuesSummary
                issues={
                  activeTab === "review" &&
                  !isSubmitting &&
                  !invitationForm.isValid()
                    ? translatedIssues
                    : []
                }
                onGoToSection={(tabId) => {
                  handleTabChange(tabId);
                  invitationForm.validate();
                }}
                action="send this invitation"
              >
                <Button
                  type="submit"
                  label={isSubmitting ? "Sending..." : "Send Invitation"}
                  className="btn-primary"
                  disabled={!invitationForm.isValid() || isSubmitting}
                />
              </FormIssuesSummary>
            </div>
          </Form>
        </Panel>
      </PanelsWrapper>
    </div>
  );
};

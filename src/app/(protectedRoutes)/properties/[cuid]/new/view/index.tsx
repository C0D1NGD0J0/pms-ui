import { Icon } from "@components/Icon";
import { Banner } from "@components/Banner";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import React, { useState, useMemo } from "react";
import { UseFormReturnType } from "@mantine/form";
import { PageHeader } from "@components/PageElements";
import { Button, Modal, Form } from "@components/FormElements";
import { PropertyComplianceDrawer } from "@components/Compliance";
import { TabContainer, TabListItem, TabList } from "@components/Tab";
import { UseOptimisticMediaReturn } from "@hooks/useOptimisticMedia";
import { EditPropertyFormValues } from "@interfaces/property.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { FormIssuesSummary, FormIssue } from "@components/FormIssuesSummary";
import { CsvUploadConfig, CsvUploadModal } from "@components/CsvUploadModal";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import { CreateMethodSelector } from "@app/(protectedRoutes)/properties/[cuid]/components/CreateMethodSelector";
import {
  OwnershipTypeSelector,
  OwnershipType,
} from "@app/(protectedRoutes)/properties/[cuid]/components/OwnershipTypeSelector";
import {
  PropertyInfoTab,
  BasicInfoTab,
  AmenitiesTab,
  DocumentsTab,
  OwnerTab,
} from "@app/(protectedRoutes)/properties/[cuid]/components";

// Document that verifies each ownership type
const REQUIRED_DOC_TYPE: Record<OwnershipType, string> = {
  company_owned: "deed",
  external_owner: "authorization_letter",
  self_owned: "proof_of_ownership",
};

interface CreatePropertyViewProps {
  permission: ReturnType<typeof useUnifiedPermissions>;
  activeTab: string;
  formConfig: any;
  saveAddress: (address: any) => void;
  setActiveTab: (tab: string) => void;
  hasTabErrors: (tab: string) => boolean;
  getSectionIssues: (sections: { id: string; label: string }[]) => FormIssue[];
  propertyForm: UseFormReturnType<EditPropertyFormValues>;
  handleOnChange: (e: any, field?: string) => void;
  propertyManagers: any[];
  formConfigLoading: boolean;
  documentTypeOptions: { value: string; label: string }[];
  propertyTypeOptions: { value: string; label: string }[];
  propertyStatusOptions: { value: string; label: string }[];
  isSubmitting: boolean;
  handleSubmit: (values: EditPropertyFormValues) => void;
  propertyMedia?: UseOptimisticMediaReturn;
  isCSVModalOpen: boolean;
  csvUploadConfig: CsvUploadConfig;
  handleOpenCSVModal: () => void;
  handleCloseCSVModal: () => void;
  handleReset: () => void;
  handleNextTab: (tabKeys?: string[]) => void;
}

export function CreatePropertyView({
  permission,
  activeTab,
  formConfig,
  saveAddress,
  setActiveTab,
  hasTabErrors,
  getSectionIssues,
  propertyForm,
  handleOnChange,
  propertyManagers,
  formConfigLoading,
  documentTypeOptions,
  propertyTypeOptions,
  propertyStatusOptions,
  isSubmitting,
  handleSubmit,
  propertyMedia,
  isCSVModalOpen,
  csvUploadConfig,
  handleOpenCSVModal,
  handleCloseCSVModal,
  handleReset,
  handleNextTab,
}: CreatePropertyViewProps) {
  const params = useParams();
  const complianceCuid = (params?.cuid as string) || "";
  const t = useTranslations("properties");
  const tc = useTranslations("common.actions");
  const tv = useTranslations("properties.ownership.verification");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingValues, setPendingValues] =
    useState<EditPropertyFormValues | null>(null);
  const [ownershipType, setOwnershipType] = useState<OwnershipType | null>(
    null
  );
  const [createMethod, setCreateMethod] = useState<"manual" | null>(null);

  // CSV import is the primary path; managers pick a method first. Non-managers
  // (no CSV access) fall straight through to the single-property manual form.
  const showMethodStep = permission.isManagerOrAbove && createMethod === null;

  const handleOwnershipSelect = (type: OwnershipType | null) => {
    setOwnershipType(type);
    if (type) {
      propertyForm.setFieldValue("owner.type", type);
      setActiveTab("basic");
    }
  };

  const handleCancel = () => {
    handleReset();
    setOwnershipType(null);
    setCreateMethod(null);
  };

  const handlePreSubmit = (values: EditPropertyFormValues) => {
    setPendingValues(values);
    setShowConfirmModal(true);
  };

  const handleConfirmCreate = () => {
    setShowConfirmModal(false);
    if (pendingValues) {
      handleSubmit(pendingValues);
      setPendingValues(null);
    }
  };

  const needsOwnerTab =
    ownershipType === "external_owner" || ownershipType === "self_owned";

  const hasVerificationDoc = ownershipType
    ? propertyForm.values.documents?.some(
        (doc: any) => doc.documentType === REQUIRED_DOC_TYPE[ownershipType]
      )
    : false;

  const tabs = useMemo(() => {
    const baseTabs = [
      {
        key: "basic",
        tabLabel: t("basicInfo"),
        content: (
          <BasicInfoTab
            permission={permission}
            saveAddress={saveAddress}
            propertyForm={propertyForm}
            handleOnChange={handleOnChange}
            propertyManagers={propertyManagers}
            propertyTypeOptions={propertyTypeOptions}
            propertyStatusOptions={propertyStatusOptions}
          />
        ),
      },
      {
        key: "property",
        tabLabel: t("propertyDetails"),
        content: (
          <PropertyInfoTab
            permission={permission}
            propertyForm={propertyForm}
            formConfig={formConfig}
            handleOnChange={handleOnChange}
            propertyTypeOptions={propertyTypeOptions}
            propertyStatusOptions={propertyStatusOptions}
          />
        ),
      },
      {
        key: "amenities",
        tabLabel: t("amenities"),
        content: <AmenitiesTab propertyForm={propertyForm} />,
      },
    ];

    if (needsOwnerTab) {
      baseTabs.push({
        key: "owner",
        tabLabel:
          ownershipType === "external_owner"
            ? t("ownerAuthorizationTab")
            : t("ownerInfoTab"),
        content: (
          <OwnerTab form={propertyForm} handleOnChange={handleOnChange} />
        ),
      });
    }

    baseTabs.push({
      key: "documents",
      tabLabel: t("documents"),
      content: (
        <DocumentsTab
          permission={permission}
          propertyForm={propertyForm}
          documentTypeOptions={documentTypeOptions}
          ownershipType={ownershipType}
          media={propertyMedia}
          onRetryUpload={() => handleSubmit(propertyForm.values)}
        />
      ),
    });

    return baseTabs;
  }, [
    needsOwnerTab,
    ownershipType,
    permission,
    saveAddress,
    propertyForm,
    handleOnChange,
    propertyManagers,
    propertyTypeOptions,
    propertyStatusOptions,
    formConfig,
    documentTypeOptions,
    t,
  ]);

  const lastTabKey = tabs[tabs.length - 1].key;

  if (formConfigLoading) {
    return <Loading size="regular" description={t("newProperty")} />;
  }

  return (
    <div className="page add-property">
      <PageHeader
        title={t("newProperty")}
        subtitle="/properties/new"
        headerBtn={
          <>
            <PropertyComplianceDrawer
              cuid={complianceCuid}
              state={propertyForm.values.address?.state}
            />
            {permission.isManagerOrAbove && (
              <Button
                className="btn btn-secondary"
                label={tc("upload") + " CSV"}
                icon={<Icon name="bx-upload" className="ghost" />}
                onClick={handleOpenCSVModal}
                disabled={isSubmitting}
              />
            )}
          </>
        }
      />

      <CsvUploadModal
        isOpen={isCSVModalOpen}
        onClose={handleCloseCSVModal}
        config={csvUploadConfig}
      />

      <Modal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setPendingValues(null);
        }}
        size="small"
      >
        <Modal.Header
          title={t("confirmCreate.title")}
          onClose={() => {
            setShowConfirmModal(false);
            setPendingValues(null);
          }}
        />
        <Modal.Content>
          <div className="confirm-create-modal">
            <div className="confirm-create-modal__icon">
              <Icon name="bx-building-house" />
            </div>
            <p className="confirm-create-modal__description">
              {t("confirmCreate.description")}
            </p>
            <ul className="confirm-create-modal__list">
              <li className="confirm-create-modal__item">
                <span className="item-icon">
                  <Icon name="bx-dollar-circle" />
                </span>
                <span className="item-label">
                  {t("confirmCreate.financials")}
                </span>
              </li>
              {!needsOwnerTab && (
                <>
                  <li className="confirm-create-modal__item">
                    <span className="item-icon">
                      <Icon name="bx-user" />
                    </span>
                    <span className="item-label">
                      {t("confirmCreate.ownership")}
                    </span>
                  </li>
                  <li className="confirm-create-modal__item">
                    <span className="item-icon">
                      <Icon name="bx-file" />
                    </span>
                    <span className="item-label">
                      {t("confirmCreate.authorization")}
                    </span>
                  </li>
                </>
              )}
            </ul>
            {!hasVerificationDoc && (
              <Banner
                type="warning"
                icon="bx-shield-quarter"
                title={tv("unverifiedWarning")}
                className="mt-3"
              />
            )}
          </div>
        </Modal.Content>
        <Modal.Footer>
          <Button
            className="btn btn-default"
            label={t("confirmCreate.goBack")}
            onClick={() => {
              setShowConfirmModal(false);
              setPendingValues(null);
            }}
            disabled={isSubmitting}
          />
          <Button
            className="btn btn-primary"
            label={t("confirmCreate.confirm")}
            onClick={handleConfirmCreate}
            disabled={isSubmitting}
            loading={isSubmitting}
            icon={<Icon name="bx-check" />}
          />
        </Modal.Footer>
      </Modal>

      <div className="flex-row resource-form">
        <PanelsWrapper>
          <Panel>
            {showMethodStep ? (
              <PanelContent>
                <CreateMethodSelector
                  onSelectCsv={handleOpenCSVModal}
                  onSelectManual={() => setCreateMethod("manual")}
                />
              </PanelContent>
            ) : !ownershipType ? (
              <PanelContent>
                <OwnershipTypeSelector
                  selected={ownershipType}
                  onSelect={handleOwnershipSelect}
                />
              </PanelContent>
            ) : (
              <>
                <PanelContent>
                  <OwnershipTypeSelector
                    selected={ownershipType}
                    onSelect={handleOwnershipSelect}
                  />
                </PanelContent>
                <PanelHeader
                  headerTitleComponent={
                    <TabContainer
                      mode="new"
                      onChange={setActiveTab}
                      defaultTab={activeTab}
                      requestedTab={activeTab}
                    >
                      <TabList>
                        {tabs.map((tab) => (
                          <TabListItem
                            id={tab.key}
                            key={tab.key}
                            disabled={false}
                            label={tab.tabLabel}
                            hasError={hasTabErrors(tab.key)}
                          />
                        ))}
                      </TabList>
                    </TabContainer>
                  }
                />
                <Form
                  id="propertyForm"
                  disabled={isSubmitting}
                  onSubmit={propertyForm.onSubmit(handlePreSubmit)}
                >
                  {tabs.map((tab) => (
                    <PanelContent
                      key={tab.key}
                      className={`tab-content ${
                        activeTab === tab.key ? "active" : "hidden"
                      }`}
                    >
                      {tab.content}
                    </PanelContent>
                  ))}

                  <div className="form-actions form-actions--inset">
                    <Button
                      type="button"
                      className="btn btn-default"
                      label={tc("cancel")}
                      onClick={handleCancel}
                    />

                    {activeTab !== lastTabKey ? (
                      <Button
                        key="next-btn"
                        type="button"
                        className="btn btn-primary"
                        label={tc("next")}
                        onClick={() => handleNextTab(tabs.map((t) => t.key))}
                      />
                    ) : (
                      // Only reached on the last step, after every section
                      <FormIssuesSummary
                        key="submit-btn"
                        issues={
                          isSubmitting || propertyForm.isValid()
                            ? []
                            : getSectionIssues(
                                tabs.map((tab) => ({
                                  id: tab.key,
                                  label: tab.tabLabel,
                                }))
                              )
                        }
                        onGoToSection={(tabKey) => {
                          setActiveTab(tabKey);
                          propertyForm.validate();
                        }}
                        action="create this property"
                      >
                        <Button
                          type="submit"
                          label={tc("create")}
                          className="btn btn-primary"
                          disabled={!propertyForm.isValid() || isSubmitting}
                        />
                      </FormIssuesSummary>
                    )}
                  </div>
                </Form>
              </>
            )}
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
}

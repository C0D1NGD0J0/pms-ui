import React, { useState } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { PageHeader } from "@components/PageElements";
import { Button, Modal, Form } from "@components/FormElements";
import { TabContainer, TabListItem, TabList } from "@components/Tab";
import { EditPropertyFormValues } from "@interfaces/property.interface";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";
import {
  PropertyInfoTab,
  CsvUploadModal,
  BasicInfoTab,
  AmenitiesTab,
  DocumentsTab,
} from "@app/(protectedRoutes)/properties/[cuid]/components";

interface CreatePropertyViewProps {
  permission: ReturnType<typeof useUnifiedPermissions>;
  activeTab: string;
  formConfig: any;
  saveAddress: (address: any) => void;
  setActiveTab: (tab: string) => void;
  hasTabErrors: (tab: string) => boolean;
  propertyForm: UseFormReturnType<EditPropertyFormValues>;
  handleOnChange: (e: any, field?: string) => void;
  propertyManagers: any[];
  formConfigLoading: boolean;
  documentTypeOptions: { value: string; label: string }[];
  propertyTypeOptions: { value: string; label: string }[];
  propertyStatusOptions: { value: string; label: string }[];
  isSubmitting: boolean;
  handleSubmit: (values: EditPropertyFormValues) => void;
  isCSVModalOpen: boolean;
  handleOpenCSVModal: () => void;
  handleCloseCSVModal: () => void;
  handleReset: () => void;
  handleNextTab: () => void;
}

export function CreatePropertyView({
  permission,
  activeTab,
  formConfig,
  saveAddress,
  setActiveTab,
  hasTabErrors,
  propertyForm,
  handleOnChange,
  propertyManagers,
  formConfigLoading,
  documentTypeOptions,
  propertyTypeOptions,
  propertyStatusOptions,
  isSubmitting,
  handleSubmit,
  isCSVModalOpen,
  handleOpenCSVModal,
  handleCloseCSVModal,
  handleReset,
  handleNextTab,
}: CreatePropertyViewProps) {
  const t = useTranslations("properties");
  const tc = useTranslations("common.actions");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingValues, setPendingValues] =
    useState<EditPropertyFormValues | null>(null);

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

  const tabs = React.useMemo(
    () => [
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
        content: (
          <AmenitiesTab
            propertyForm={propertyForm}
            handleOnChange={handleOnChange}
          />
        ),
      },
      {
        key: "documents",
        tabLabel: t("documents"),
        content: (
          <DocumentsTab
            permission={permission}
            propertyForm={propertyForm}
            documentTypeOptions={
              documentTypeOptions as {
                value:
                  | "deed"
                  | "tax"
                  | "insurance"
                  | "inspection"
                  | "other"
                  | "lease";
                label: string;
              }[]
            }
          />
        ),
      },
    ],
    [
      saveAddress,
      propertyForm,
      handleOnChange,
      propertyManagers,
      propertyTypeOptions,
      propertyStatusOptions,
      formConfig,
      permission,
      documentTypeOptions,
      propertyForm.values.propertyType,
      propertyForm.values.maxAllowedUnits,
    ]
  );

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
            {permission.isManagerOrAbove && (
              <Button
                className="btn btn-secondary"
                label={tc("upload") + " CSV"}
                icon={<Icon name="bx-upload" className="ghost" />}
                onClick={handleOpenCSVModal}
              />
            )}
          </>
        }
      />

      <CsvUploadModal isOpen={isCSVModalOpen} onClose={handleCloseCSVModal} />

      <Modal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setPendingValues(null);
        }}
        title="Create Property"
      >
        <div className="confirm-create-modal">
          <p>
            Your property will be created with the details provided. You can add
            the following after creation:
          </p>
          <ul>
            <li>
              <Icon name="bx-dollar-circle" /> Financial details (purchase
              price, market value, taxes)
            </li>
            <li>
              <Icon name="bx-user" /> Ownership information
            </li>
            <li>
              <Icon name="bx-file" /> Management authorization
            </li>
          </ul>
          <div className="form-actions">
            <Button
              className="btn btn-default"
              label="Go Back"
              onClick={() => {
                setShowConfirmModal(false);
                setPendingValues(null);
              }}
            />
            <Button
              className="btn btn-primary"
              label={isSubmitting ? "Creating..." : "Create Property"}
              onClick={handleConfirmCreate}
              disabled={isSubmitting}
              icon={<Icon name="bx-check" />}
            />
          </div>
        </div>
      </Modal>

      <div className="flex-row resource-form">
        <PanelsWrapper>
          <Panel>
            <PanelHeader
              headerTitleComponent={
                <TabContainer
                  mode="new"
                  onChange={setActiveTab}
                  defaultTab={activeTab}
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
                    activeTab === tab.key ? "active" : ""
                  }`}
                >
                  {activeTab === tab.key && tab.content}
                </PanelContent>
              ))}

              <div className="form-actions">
                <Button
                  className="btn btn-default"
                  label={tc("cancel")}
                  onClick={handleReset}
                />

                {activeTab !== "documents" ? (
                  <Button
                    className="btn btn-primary"
                    label={tc("next")}
                    onClick={handleNextTab}
                  />
                ) : (
                  <Button
                    type="submit"
                    label={tc("create")}
                    className="btn btn-primary"
                    disabled={!propertyForm.isValid() || isSubmitting}
                  />
                )}
              </div>
            </Form>
          </Panel>
        </PanelsWrapper>
      </div>
    </div>
  );
}

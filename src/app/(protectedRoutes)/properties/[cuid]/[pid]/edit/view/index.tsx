import { useAuth } from "@store/index";
import { Icon } from "@components/Icon";
import { stripHTML } from "@utils/helpers";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import React, { useEffect, useState } from "react";
import { propertyTypeRules } from "@utils/constants";
import { useEntitlements } from "@src/hooks/contexts";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { PropertyChangesModal } from "@components/Property";
import { PropertyComplianceDrawer } from "@components/Compliance";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { UseOptimisticMediaReturn } from "@hooks/useOptimisticMedia";
import { AuthorizationBanner } from "@components/AuthorizationBanner";
import { EditPropertyFormValues } from "@interfaces/property.interface";
import { AccordionContainer, AccordionItem } from "@components/Accordion";
import { PendingChangesBanner } from "@src/components/PendingChangesBanner";
import { FormIssuesSummary, FormIssue } from "@components/FormIssuesSummary";
import {
  PropertyInfoTab,
  BasicInfoTab,
  AmenitiesTab,
  DocumentsTab,
  FinancialTab,
  OwnerTab,
  UnitsTab,
  NotesTab,
} from "@properties/components";

interface EditPropertyViewProps {
  user: ReturnType<typeof useAuth>["user"];
  data: any;
  permission: ReturnType<typeof useUnifiedPermissions>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  initialTab: string;
  openSectionId: string;
  handleSectionChange: (sectionId: string) => void;
  handleGoToSection: (sectionId: string) => void;
  getSectionIssues: (sections: { id: string; label: string }[]) => FormIssue[];
  formConfig: any;
  saveAddress: (address: any) => void;
  hasTabErrors: (tab: string) => boolean;
  isTabVisible: (tab: string) => boolean;
  propertyForm: UseFormReturnType<EditPropertyFormValues>;
  handleOnChange: (e: any, field?: string) => void;
  propertyManagers: any[];
  documentTypeOptions: { value: string; label: string }[];
  propertyTypeOptions: { value: string; label: string }[];
  propertyStatusOptions: { value: string; label: string }[];
  handleUpdate: (e?: React.FormEvent<HTMLFormElement>) => void;
  propertyData: any;
  isDataLoading: boolean;
  isSubmitting: boolean;
  propertyMedia?: UseOptimisticMediaReturn;
  canEdit: boolean;
  hasLeaseHistory: boolean;
  isChangesModalOpen: boolean;
  handleViewChanges: () => void;
  closeChangesModal: () => void;
  handleModalSuccess: () => void;
  handleBack: () => void;
  handleCancel: () => void;
}

export function EditPropertyView({
  user,
  data,
  permission,
  activeTab,
  openSectionId,
  handleSectionChange,
  handleGoToSection,
  getSectionIssues,
  formConfig,
  saveAddress,
  hasTabErrors,
  isTabVisible,
  propertyForm,
  handleOnChange,
  propertyManagers,
  documentTypeOptions,
  propertyTypeOptions,
  propertyStatusOptions,
  handleUpdate,
  propertyData,
  isDataLoading,
  isSubmitting,
  propertyMedia,
  canEdit,
  hasLeaseHistory,
  isChangesModalOpen,
  handleViewChanges,
  closeChangesModal,
  handleModalSuccess,
  handleBack,
  handleCancel,
}: EditPropertyViewProps) {
  const t = useTranslations("properties");
  const tc = useTranslations("common.actions");

  const { canCreate, showUpgradeModal } = useEntitlements();
  const [isUnitCsvImportOpen, setIsUnitCsvImportOpen] = useState(false);
  // Only on the Units tab, and only while the property can take more units
  const canImportUnits = activeTab === "units" && !!data?.unitInfo?.canAddUnit;

  const handleImportUnitsCsv = () => {
    if (!canCreate("unit")) {
      showUpgradeModal(
        "You've reached your unit limit. Upgrade your plan to add more units."
      );
      return;
    }
    setIsUnitCsvImportOpen(true);
  };

  const accordionItems: AccordionItem[] = React.useMemo(() => {
    const allItems = [
      {
        id: "basic",
        label: t("basicInfo"),
        subtitle: "Property name, type, status, and address",
        icon: <Icon name="bx-info-circle" />,
        hasError: hasTabErrors("basic"),
        isCompleted: !!propertyData,
        content: (
          <BasicInfoTab
            permission={permission}
            canEditProperty={canEdit}
            hasLeaseHistory={hasLeaseHistory}
            isEditing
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
        id: "financial",
        label: t("financials"),
        subtitle: "Rent, fees, and financial details",
        icon: <Icon name="bx-dollar-circle" />,
        hasError: hasTabErrors("financial"),
        isCompleted: !!propertyData,
        content: (
          <FinancialTab
            form={propertyForm}
            permission={permission}
            handleOnChange={handleOnChange}
            currencyOptions={formConfig?.currencies || []}
          />
        ),
      },
      {
        id: "owner",
        label: "Owner Information",
        subtitle: "Property ownership and management authorization",
        icon: <Icon name="bx-user-pin" />,
        hasError: hasTabErrors("owner"),
        isCompleted: !!propertyData,
        content: (
          <OwnerTab form={propertyForm} handleOnChange={handleOnChange} />
        ),
      },
      {
        id: "property",
        label: t("propertyDetails"),
        subtitle: "Specifications, utilities, and description",
        icon: <Icon name="bx-building" />,
        hasError: hasTabErrors("property"),
        isCompleted: !!propertyData,
        content: (
          <PropertyInfoTab
            formConfig={formConfig}
            propertyForm={propertyForm}
            handleOnChange={handleOnChange}
            permission={permission}
            propertyTypeOptions={propertyTypeOptions}
            propertyStatusOptions={propertyStatusOptions}
          />
        ),
      },
      {
        id: "amenities",
        label: t("amenities"),
        subtitle: "Interior and community amenities",
        icon: <Icon name="bx-star" />,
        hasError: hasTabErrors("amenities"),
        isCompleted: !!propertyData,
        content: <AmenitiesTab propertyForm={propertyForm} />,
      },
      {
        id: "documents",
        label: t("documents"),
        subtitle: "Property images and documents",
        icon: <Icon name="bx-image" />,
        hasError: hasTabErrors("documents"),
        isCompleted: !!propertyData,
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
            media={propertyMedia}
            onRetryUpload={handleUpdate}
          />
        ),
      },
      {
        id: "notes",
        label: "Notes",
        subtitle: "Internal notes and comments",
        icon: <Icon name="bx-note" />,
        hasError: false,
        isCompleted: !!propertyData,
        content: (
          <NotesTab
            notes={propertyForm.values.notes || []}
            onAddNote={(noteHtml) => {
              const currentUser = {
                uid: user?.uid || "unknown",
                name: user?.displayName || user?.email || "Unknown User",
              };
              const newNote = {
                text: stripHTML(noteHtml),
                html: noteHtml,
                author: currentUser,
                createdAt: new Date().toISOString(),
              };
              const updatedNotes = [
                ...(propertyForm.values.notes || []),
                newNote,
              ];
              propertyForm.setFieldValue("notes", updatedNotes);
            }}
            onEditNote={(index, noteHtml) => {
              const notes = [...(propertyForm.values.notes || [])];
              if (notes[index]) {
                notes[index] = {
                  ...notes[index],
                  text: stripHTML(noteHtml),
                  html: noteHtml,
                  updatedAt: new Date().toISOString(),
                };
                propertyForm.setFieldValue("notes", notes);
              }
            }}
            onDeleteNote={(index) => {
              const notes = [...(propertyForm.values.notes || [])];
              notes.splice(index, 1);
              propertyForm.setFieldValue("notes", notes);
            }}
          />
        ),
      },
    ];

    if (
      propertyTypeRules[propertyData?.property?.propertyType ?? ""]?.isMultiUnit
    ) {
      allItems.push({
        id: "units",
        label: t("units.title"),
        subtitle: "Manage property units",
        icon: <Icon name="bx-buildings" />,
        hasError: false,
        isCompleted: !!propertyData,
        content: (
          <UnitsTab
            property={propertyForm.values}
            isCsvImportOpen={isUnitCsvImportOpen}
            onCsvImportClose={() => setIsUnitCsvImportOpen(false)}
          />
        ),
      });
    }

    return allItems.filter((item) => isTabVisible(item.id));
  }, [
    saveAddress,
    propertyForm,
    handleOnChange,
    propertyManagers,
    propertyTypeOptions,
    propertyStatusOptions,
    formConfig,
    permission,
    documentTypeOptions,
    propertyData,
    isTabVisible,
    canEdit,
    hasLeaseHistory,
    isUnitCsvImportOpen,
  ]);

  if (isDataLoading) {
    return <Loading size="regular" description="Loading property data..." />;
  }

  if (!propertyData) {
    return <PropertyNotFound cuid={user?.client?.cuid || ""} />;
  }

  return (
    <div className="page edit-property">
      <AuthorizationBanner authorizationStatus={data?.authorizationStatus} />
      {data?.property?.pendingChangesPreview && (
        <PendingChangesBanner
          entityType="property"
          onViewChanges={handleViewChanges}
          pendingChanges={data.property.pendingChangesPreview}
          requesterName={data.property?.pendingChanges?.displayName || ""}
        />
      )}
      <PageHeader
        title={`${t("editProperty")} ${activeTab === "units" ? t("units.title").toLowerCase() : ""}`}
        headerBtn={
          <div className="flex-row">
            <Button
              className="btn btn-default mr-2"
              label={tc("back")}
              onClick={handleBack}
              icon={<Icon name="bx-arrow-back" />}
              disabled={isSubmitting}
            />
            <PropertyComplianceDrawer
              cuid={user?.client?.cuid || ""}
              state={propertyForm.values.address?.state}
            />
            {canImportUnits && (
              <Button
                className="btn btn-secondary"
                label={t("units.importCsv")}
                onClick={handleImportUnitsCsv}
                icon={<Icon name="bx-upload" />}
                disabled={isSubmitting}
              />
            )}
          </div>
        }
      />

      <div className="resource-form">
        <Form
          id="property-form"
          onSubmit={handleUpdate}
          disabled={isSubmitting}
        >
          <AccordionContainer
            items={accordionItems}
            showSidebar={true}
            // The Units section only exists for multi-unit properties, once the property loads
            defaultActiveId={
              accordionItems.some((item) => item.id === openSectionId)
                ? openSectionId
                : "basic"
            }
            ariaLabel="Edit property form sections"
            onChange={handleSectionChange}
            showPreviewDrawer={false}
          />

          {/* One save per tab: Update saves the property; units have their own save in the unit editor */}
          {activeTab !== "units" && (
            <div className="form-actions">
              <Button
                className="btn btn-outline"
                label={tc("cancel")}
                icon={<Icon name="bx-x" />}
                onClick={handleCancel}
              />
              <FormIssuesSummary
                issues={
                  !canEdit || isSubmitting || propertyForm.isValid()
                    ? []
                    : getSectionIssues(
                        accordionItems.map((item) => ({
                          id: item.id,
                          label: item.label as string,
                        }))
                      )
                }
                onGoToSection={handleGoToSection}
                action="save these changes"
              >
                <Button
                  type="submit"
                  label={isSubmitting ? `${tc("update")}...` : tc("update")}
                  icon={
                    <i
                      className={
                        isSubmitting
                          ? "bx bx-loader-alt bx-spin"
                          : "bx bx-check"
                      }
                    ></i>
                  }
                  className="btn btn-primary"
                  disabled={!propertyForm.isValid() || !canEdit || isSubmitting}
                />
              </FormIssuesSummary>
            </div>
          )}
        </Form>
      </div>

      {data?.property?.pendingChangesPreview && (
        <PropertyChangesModal
          property={data.property}
          permission={permission}
          visible={isChangesModalOpen}
          pendingChanges={data.property.pendingChangesPreview}
          requesterName={
            (data.property as any).approvalDetails?.requestedBy?.name ||
            data.property?.pendingChanges?.displayName ||
            "Unknown User"
          }
          onSuccess={handleModalSuccess}
          onCancel={closeChangesModal}
        />
      )}
    </div>
  );
}

function PropertyNotFound({ cuid }: { cuid: string }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace(cuid ? `/properties/${cuid}` : "/");
    }, 3000);
    return () => clearTimeout(timer);
  }, [cuid, router]);

  return (
    <div className="page">
      <Loading
        size="regular"
        description="Property not found. Redirecting to properties list..."
      />
    </div>
  );
}

import React from "react";
import { useAuth } from "@store/index";
import { stripHTML } from "@utils/helpers";
import { Loading } from "@components/Loading";
import { UseFormReturnType } from "@mantine/form";
import { propertyTypeRules } from "@utils/constants";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { PropertyChangesModal } from "@components/Property";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { EditPropertyFormValues } from "@interfaces/property.interface";
import { AccordionContainer, AccordionItem } from "@components/Accordion";
import { PendingChangesBanner } from "@src/components/PendingChangesBanner";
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
  canEdit,
  hasLeaseHistory,
  isChangesModalOpen,
  handleViewChanges,
  closeChangesModal,
  handleModalSuccess,
  handleBack,
  handleCancel,
}: EditPropertyViewProps) {
  const accordionItems: AccordionItem[] = React.useMemo(() => {
    const allItems = [
      {
        id: "basic",
        label: "Basic Information",
        subtitle: "Property name, type, status, and address",
        icon: <i className="bx bx-info-circle"></i>,
        hasError: hasTabErrors("basic"),
        isCompleted: !!propertyData,
        content: (
          <BasicInfoTab
            permission={permission}
            canEditProperty={canEdit}
            hasLeaseHistory={hasLeaseHistory}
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
        label: "Financial",
        subtitle: "Rent, fees, and financial details",
        icon: <i className="bx bx-dollar-circle"></i>,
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
        icon: <i className="bx bx-user-pin"></i>,
        hasError: hasTabErrors("owner"),
        isCompleted: !!propertyData,
        content: (
          <OwnerTab
            form={propertyForm}
            permission={permission}
            handleOnChange={handleOnChange}
          />
        ),
      },
      {
        id: "property",
        label: "Property Details",
        subtitle: "Specifications, utilities, and description",
        icon: <i className="bx bx-building"></i>,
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
        label: "Amenities",
        subtitle: "Interior and community amenities",
        icon: <i className="bx bx-star"></i>,
        hasError: hasTabErrors("amenities"),
        isCompleted: !!propertyData,
        content: (
          <AmenitiesTab
            propertyForm={propertyForm}
            handleOnChange={handleOnChange}
          />
        ),
      },
      {
        id: "documents",
        label: "Photos & Documents",
        subtitle: "Property images and documents",
        icon: <i className="bx bx-image"></i>,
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
          />
        ),
      },
      {
        id: "notes",
        label: "Notes",
        subtitle: "Internal notes and comments",
        icon: <i className="bx bx-note"></i>,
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
        label: "Units",
        subtitle: "Manage property units",
        icon: <i className="bx bx-buildings"></i>,
        hasError: false,
        isCompleted: !!propertyData,
        content: <UnitsTab property={propertyForm.values} />,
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
  ]);

  if (isDataLoading) {
    return <Loading size="regular" description="Loading property data..." />;
  }

  if (!propertyData) {
    return <Loading size="regular" description="Property data not found." />;
  }

  return (
    <div className="page edit-property">
      {data?.property?.pendingChangesPreview && (
        <PendingChangesBanner
          entityType="property"
          onViewChanges={handleViewChanges}
          updatedAt={
            data.property?.pendingChanges?.updatedAt || new Date().toISOString()
          }
          pendingChanges={data.property.pendingChangesPreview}
          requesterName={data.property?.pendingChanges?.displayName || ""}
        />
      )}
      <PageHeader
        title={`Edit property ${activeTab === "units" ? "units" : ""}`}
        headerBtn={
          <div className="flex-row">
            <Button
              className="btn btn-default mr-2"
              label="Back"
              onClick={handleBack}
              icon={<i className="bx bx-arrow-back"></i>}
            />
            {activeTab !== "units" && (
              <Button
                type="submit"
                form="property-form"
                label="Save Changes"
                onClick={handleUpdate}
                className="btn-primary"
                icon={<i className="bx bx-save"></i>}
                disabled={!propertyForm.isValid() || !canEdit || isSubmitting}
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
            defaultActiveId="basic"
            ariaLabel="Edit property form sections"
            onChange={() => {}}
            showPreviewDrawer={false}
          />

          <div className="form-actions">
            <Button
              className="btn btn-outline"
              label="Cancel"
              icon={<i className="bx bx-x"></i>}
              onClick={handleCancel}
            />
            <Button
              type="submit"
              label={isSubmitting ? "Updating..." : "Update Property"}
              icon={
                <i
                  className={
                    isSubmitting ? "bx bx-loader-alt bx-spin" : "bx bx-check"
                  }
                ></i>
              }
              className="btn btn-primary"
              disabled={!propertyForm.isValid() || !canEdit || isSubmitting}
            />
          </div>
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

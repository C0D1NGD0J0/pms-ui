"use client";
import { useAuth } from "@store/index";
import { stripHTML } from "@utils/helpers";
import React, { useState, use } from "react";
import { Loading } from "@components/Loading";
import { propertyTypeRules } from "@utils/constants";
import { PageHeader } from "@components/PageElements";
import { Button, Form } from "@components/FormElements";
import { withClientAccess } from "@hooks/permissionHOCs";
import { PropertyChangesModal } from "@components/Property";
import { useSearchParams, useRouter } from "next/navigation";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { AccordionContainer, AccordionItem } from "@components/Accordion";
import { PendingChangesBanner } from "@src/components/PendingChangesBanner";
import {
  usePropertyEditForm,
  usePropertyFormBase,
  usePropertyData,
} from "@properties/hooks";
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

interface EditPropertyProps {
  params: Promise<{ cuid: string; pid: string }>;
}

function EditProperty({ params }: EditPropertyProps) {
  const router = useRouter();
  const { pid } = use(params);
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);

  const {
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
  } = usePropertyFormBase();
  const { handleUpdate, propertyData, isDataLoading, isSubmitting } =
    usePropertyEditForm({
      propertyForm,
      pid,
    });
  const permission = useUnifiedPermissions();
  const { data, refetch } = usePropertyData(pid);

  React.useEffect(() => {
    const showChanges = searchParams.get("showChanges");
    if (
      showChanges === "true" &&
      data?.property?.pendingChangesPreview &&
      !isChangesModalOpen
    ) {
      setIsChangesModalOpen(true);

      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete("showChanges");
      router.replace(newUrl.pathname, { scroll: false });
    }
  }, [
    searchParams,
    data?.property?.pendingChangesPreview,
    isChangesModalOpen,
    router,
  ]);

  const handleViewChanges = () => {
    setIsChangesModalOpen(true);
  };

  const closeChangesModal = () => {
    setIsChangesModalOpen(false);
  };

  const handleModalSuccess = () => {
    closeChangesModal();
    router.refresh();
    refetch();
  };

  const canEdit = data?.property
    ? Object.keys(data.property?.pendingChanges || []).length === 0 ||
      permission.isManagerOrAbove
    : true;

  const handleBack = React.useCallback(() => {
    router.back();
  }, [router]);

  const handleCancel = React.useCallback(() => {
    router.back();
  }, [router]);

  const accordionItems: AccordionItem[] = React.useMemo(
    () => {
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
                const updatedNotes = [...(propertyForm.values.notes || []), newNote];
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

      if (propertyTypeRules[propertyData?.property?.propertyType ?? ""]?.isMultiUnit) {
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
    },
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
      propertyData,
      isTabVisible,
      canEdit,
    ]
  );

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
              disabled={
                !propertyForm.isValid() || !canEdit || isSubmitting
              }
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

export default withClientAccess(EditProperty);

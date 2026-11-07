"use client";
import { useAuth } from "@store/index";
import React, { useCallback, useState, use } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import {
  usePropertyEditForm,
  usePropertyFormBase,
  usePropertyData,
} from "@properties/hooks";

interface UsePropertyEditLogicProps {
  params: Promise<{ cuid: string; pid: string }>;
}

export function usePropertyEditLogic({ params }: UsePropertyEditLogicProps) {
  const { pid } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [isChangesModalOpen, setIsChangesModalOpen] = useState(false);

  const {
    activeTab,
    setActiveTab,
    formConfig,
    saveAddress,
    hasTabErrors,
    getSectionIssues,
    isTabVisible,
    propertyForm,
    handleOnChange,
    propertyManagers,
    documentTypeOptions,
    propertyTypeOptions,
    propertyStatusOptions,
  } = usePropertyFormBase();
  const {
    handleUpdate,
    propertyData,
    isDataLoading,
    isSubmitting,
    propertyMedia,
  } = usePropertyEditForm({ propertyForm, pid });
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

  // Staff only see a preview of their own submission, so a pending change without one
  // belongs to someone else — that locks staff out until a manager decides on it
  const pendingFromSomeoneElse =
    !!data?.property?.pendingChanges && !data.property.pendingChangesPreview;
  const canEdit = permission.isManagerOrAbove || !pendingFromSomeoneElse;

  // Structural fields (address, propertyType) are locked for ALL roles once the property
  // has had any non-draft lease. The API enforces this server-side; the UI reflects it.
  const hasLeaseHistory = data?.hasLeaseHistory ?? false;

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

  const handleBack = React.useCallback(() => {
    router.back();
  }, [router]);

  const handleCancel = React.useCallback(() => {
    router.back();
  }, [router]);

  // Links can open a section directly, e.g. "Add unit" on the property page → ?activeTab=units
  const initialTab = searchParams.get("activeTab") || "basic";

  // Section the accordion shows; starts at ?activeTab= and follows accordion clicks
  // and the "needs attention" links
  const [openSectionId, setOpenSectionId] = useState(initialTab);
  const handleSectionChange = useCallback(
    (sectionId: string) => {
      setOpenSectionId(sectionId);
      setActiveTab(sectionId);
    },
    [setActiveTab]
  );
  const handleGoToSection = useCallback(
    (sectionId: string) => {
      handleSectionChange(sectionId);
      propertyForm.validate();
    },
    [handleSectionChange, propertyForm]
  );

  return {
    pid,
    user,
    data,
    permission,
    activeTab,
    setActiveTab,
    initialTab,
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
  };
}

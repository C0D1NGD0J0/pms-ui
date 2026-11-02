"use client";
import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { CLIENT_QUERY_KEYS } from "@utils/constants";
import { useEntitlements } from "@src/hooks/contexts";
import { useQueryClient } from "@tanstack/react-query";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import { getPropertyCsvUploadConfig } from "@properties/utils/csvUploadConfig";
import {
  usePropertyCreateForm,
  usePropertyFormBase,
} from "@app/(protectedRoutes)/properties/[cuid]/hooks";

export function usePropertyCreateLogic() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { client } = useAuth();
  const tCsv = useTranslations("properties.csvUpload");
  const { canCreate, showUpgradeModal, status } = useEntitlements();
  const [isCSVModalOpen, setIsCSVModalOpen] = useState(false);

  const {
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
  } = usePropertyFormBase();
  const permission = useUnifiedPermissions();
  const { isSubmitting, handleSubmit, propertyMedia } = usePropertyCreateForm();

  const cannotCreateProperty = !canCreate("property");

  React.useEffect(() => {
    if (cannotCreateProperty) {
      if (status === "pending_payment") {
        showUpgradeModal(
          "Complete your payment to start adding properties.",
          "payment"
        );
      } else {
        showUpgradeModal(
          "You've reached your property limit. Upgrade your plan to add more properties."
        );
      }
      if (client?.cuid) {
        router.replace(`/properties/${client.cuid}`);
      }
    }
  }, [cannotCreateProperty, showUpgradeModal, status, router, client?.cuid]);

  const handleOpenCSVModal = React.useCallback(() => {
    setIsCSVModalOpen(true);
  }, []);

  const handleCloseCSVModal = React.useCallback(() => {
    setIsCSVModalOpen(false);
  }, []);

  const handleReset = React.useCallback(() => {
    propertyForm.reset();
  }, [propertyForm]);

  const handleNextTab = React.useCallback(
    (tabKeys?: string[]) => {
      const tabs = tabKeys || ["basic", "property", "amenities", "documents"];
      const currentIndex = tabs.indexOf(activeTab);
      if (currentIndex < tabs.length - 1) {
        setActiveTab(tabs[currentIndex + 1]);
      }
    },
    [activeTab, setActiveTab]
  );

  return {
    cuid: client?.cuid || "",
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
    // The property list is cached; mark it stale so it shows imported properties
    csvUploadConfig: getPropertyCsvUploadConfig(
      client?.cuid || "",
      tCsv,
      ({ action, stage }) => {
        if (action === "import" && stage === "completed" && client?.cuid) {
          queryClient.invalidateQueries({
            queryKey: CLIENT_QUERY_KEYS.getClientProperties(client.cuid),
          });
        }
      }
    ),
    handleOpenCSVModal,
    handleCloseCSVModal,
    handleReset,
    handleNextTab,
  };
}

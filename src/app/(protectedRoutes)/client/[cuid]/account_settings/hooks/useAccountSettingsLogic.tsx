"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useRef, use } from "react";
import { useUnifiedPermissions } from "@src/hooks/useUnifiedPermissions";
import {
  useSSENotificationActions,
  useSSENotifications,
} from "@store/sseNotification.store";

import { useGetClientDetails, useClientForm } from "../hooks/index";

const FORM_TABS = ["profile", "company", "preferences"] as const;

export interface AccountSettingsLogic {
  cuid: string;
  activeTab: string;
  isLoading: boolean;
  isError: boolean;
  clientInfo: ReturnType<typeof useGetClientDetails>["data"];
  saveStatus: ReturnType<typeof useClientForm>["saveStatus"];
  clientForm: ReturnType<typeof useClientForm>["form"];
  hasTabErrors: ReturnType<typeof useClientForm>["hasTabErrors"];
  hasUnsavedChanges: boolean;
  isManuallySaving: boolean;
  isFormTab: boolean;
  isAdmin: boolean;
  showPaymentModal: boolean;
  paymentStatus: string | null;
  paymentMessage: string | null;
  tenantFeaturesDirty: boolean;
  isSavingTenantFeatures: boolean;
  tenantFeaturesSaveRef: React.MutableRefObject<(() => Promise<void>) | null>;
  setActiveTab: (tab: string) => void;
  setTenantFeaturesDirty: (isDirty: boolean) => void;
  setIsSavingTenantFeatures: (isPending: boolean) => void;
  handleSave: () => Promise<void>;
  handleTenantFeaturesSave: () => Promise<void>;
  handleCancel: () => void;
  closePaymentModal: () => void;
}

export function useAccountSettingsLogic(
  params: Promise<{ cuid: string }>
): AccountSettingsLogic {
  const queryClient = useQueryClient();
  const permissions = useUnifiedPermissions();
  const searchParams = useSearchParams();
  const { cuid } = use(params);
  const { subscriptionInfo } = useSSENotifications();
  const { closePaymentModal: dismissModal } = useSSENotificationActions();

  const closePaymentModal = () => {
    dismissModal();
    queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    queryClient.invalidateQueries({ queryKey: ["clientInfo"] });
    queryClient.invalidateQueries({ queryKey: ["closureStatus", cuid] });
  };

  const queryTab = searchParams.get("activeTab");
  const [activeTab, setActiveTab] = useState(queryTab || "profile");

  useEffect(() => {
    if (queryTab) {
      setActiveTab(queryTab);
    }
  }, [queryTab]);

  const [tenantFeaturesDirty, setTenantFeaturesDirty] = useState(false);
  const [isSavingTenantFeatures, setIsSavingTenantFeatures] = useState(false);
  const tenantFeaturesSaveRef = useRef<(() => Promise<void>) | null>(null);

  const { showPaymentModal, paymentStatus, paymentMessage } = subscriptionInfo;

  useEffect(() => {
    if (showPaymentModal && paymentStatus === "success") {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      queryClient.invalidateQueries({ queryKey: ["clientInfo"] });
    }
  }, [showPaymentModal, paymentStatus, queryClient]);

  const {
    data: clientInfo,
    isLoading,
    isError,
  } = useGetClientDetails(cuid || "");

  const {
    saveStatus,
    triggerManualSave,
    isManuallySaving,
    form: clientForm,
    hasUnsavedChanges,
    revertChanges,
    hasTabErrors,
  } = useClientForm({
    clientData:
      clientInfo ?? ({} as Parameters<typeof useClientForm>[0]["clientData"]),
    cuid: cuid || "",
  });

  const handleSave = async () => {
    try {
      await triggerManualSave();
    } catch {
      // Error already handled by useClientForm mutation onError
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      revertChanges();
    }
  };

  const handleTenantFeaturesSave = async () => {
    await tenantFeaturesSaveRef.current?.();
  };

  useTour(TourId.ACCOUNT_SETTINGS, { waitForSelector: ".settings-sidebar" });

  return {
    cuid,
    activeTab,
    isLoading,
    isError,
    clientInfo,
    saveStatus,
    clientForm,
    hasTabErrors,
    hasUnsavedChanges,
    isManuallySaving,
    isFormTab: FORM_TABS.includes(activeTab as (typeof FORM_TABS)[number]),
    isAdmin: permissions.isAdmin,
    showPaymentModal,
    paymentStatus,
    paymentMessage,
    tenantFeaturesDirty,
    isSavingTenantFeatures,
    tenantFeaturesSaveRef,
    setActiveTab,
    setTenantFeaturesDirty,
    setIsSavingTenantFeatures,
    handleSave,
    handleTenantFeaturesSave,
    handleCancel,
    closePaymentModal,
  };
}

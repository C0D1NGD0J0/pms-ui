"use client";

import { Icon } from "@components/Icon";
import { useRouter } from "next/navigation";
import { userService } from "@services/users";
import React, { useCallback, use } from "react";
import { useNotification } from "@hooks/useNotification";
import { AccordionItem } from "@components/Accordion/interface";
import { useTenantFormBase, useTenantEditForm } from "@users/tenants/hooks";
import {
  EmergencyContactTab,
  RentalReferencesTab,
  PersonalInfoTab,
  EmploymentTab,
  PetsTab,
} from "@users/tenants/[uid]/edit/tabs";

import { TenantProfilePhotoTab, NotificationsTab } from "../components/tabs";

interface TenantProfileEditLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantProfileEditLogic({
  params,
}: TenantProfileEditLogicParams) {
  const { cuid, uid } = use(params);
  const router = useRouter();
  const { openNotification } = useNotification();

  const backUrl = `/tenants/${cuid}/${uid}/profile`;

  const {
    tenantForm,
    activeTab,
    setActiveTab,
    hasTabErrors,
    handleProfilePhotoChange,
    addPet,
    removePet,
    addEmployerInfo,
    removeEmployerInfo,
    addRentalReference,
    removeRentalReference,
  } = useTenantFormBase();

  const { isDataLoading, isSubmitting, handleUpdate, tenantData } =
    useTenantEditForm({
      tenantForm,
      cuid,
      uid,
    });

  const isPhoneVerified =
    tenantData?.settings?.phoneVerification?.verified || false;
  const smsConsented =
    tenantData?.profile?.settings?.smsConsent?.consented || false;

  const handleSMSConsentChange = useCallback(
    async (consented: boolean) => {
      if (!cuid) return;
      try {
        await userService.updateSMSConsent(cuid, consented);
        openNotification(
          "success",
          consented ? "SMS Enabled" : "SMS Disabled",
          consented
            ? "You will now receive SMS notifications."
            : "SMS notifications have been turned off."
        );
      } catch (error: unknown) {
        const err = error as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        openNotification(
          "error",
          "Update Failed",
          err?.response?.data?.message ||
            err?.message ||
            "Could not update SMS consent."
        );
      }
    },
    [cuid, openNotification]
  );

  const pi = tenantForm.values.personalInfo;
  const ec = tenantForm.values.tenantInfo.emergencyContact;
  const pets = tenantForm.values.tenantInfo.pets;
  const employers = tenantForm.values.tenantInfo.employerInfo;
  const rentalRefs = tenantForm.values.tenantInfo.rentalReferences;

  const accordionItems: AccordionItem[] = React.useMemo(
    () => [
      {
        id: "photo",
        label: "Profile Photo",
        subtitle: "Upload or change your profile picture",
        icon: <Icon name="bx-image" />,
        hasError: false,
        content: (
          <TenantProfilePhotoTab
            tenantForm={tenantForm}
            handleProfilePhotoChange={handleProfilePhotoChange}
          />
        ),
      },
      {
        id: "personal",
        label: "Personal Info",
        icon: <Icon name="bx-user" />,
        hasError: hasTabErrors("personal"),
        isCompleted: !!(pi.firstName && pi.lastName && pi.email),
        content: <PersonalInfoTab tenantForm={tenantForm} hideHeader />,
      },
      {
        id: "pets",
        label: "Pets",
        icon: <Icon name="bx-bone" />,
        hasError: hasTabErrors("pets"),
        isCompleted: pets.length > 0,
        content: (
          <PetsTab
            tenantForm={tenantForm}
            addPet={addPet}
            removePet={removePet}
            hideHeader
          />
        ),
      },
      {
        id: "emergency",
        label: "Emergency Contact",
        icon: <Icon name="bx-phone" />,
        hasError: hasTabErrors("emergency"),
        isCompleted: !!ec?.name,
        content: <EmergencyContactTab tenantForm={tenantForm} hideHeader />,
      },
      {
        id: "employment",
        label: "Employment",
        icon: <Icon name="bx-briefcase" />,
        hasError: hasTabErrors("employment"),
        isCompleted: employers.length > 0,
        content: (
          <EmploymentTab
            tenantForm={tenantForm}
            addEmployerInfo={addEmployerInfo}
            removeEmployerInfo={removeEmployerInfo}
          />
        ),
      },
      {
        id: "rentalReferences",
        label: "Rental References",
        icon: <Icon name="bx-building-house" />,
        hasError: hasTabErrors("rentalReferences"),
        isCompleted: rentalRefs.length > 0,
        content: (
          <RentalReferencesTab
            tenantForm={tenantForm}
            addRentalReference={addRentalReference}
            removeRentalReference={removeRentalReference}
          />
        ),
      },
      {
        id: "notifications",
        label: "Notification Preferences",
        icon: <Icon name="bx-bell" />,
        hasError: hasTabErrors("notifications"),
        content: (
          <NotificationsTab
            tenantForm={tenantForm}
            isPhoneVerified={isPhoneVerified}
            smsConsented={smsConsented}
            onSMSConsentChange={handleSMSConsentChange}
          />
        ),
      },
    ],
    [
      tenantForm.errors,
      tenantForm.values,
      handleProfilePhotoChange,
      addPet,
      removePet,
      addEmployerInfo,
      removeEmployerInfo,
      addRentalReference,
      removeRentalReference,
      isPhoneVerified,
      smsConsented,
      handleSMSConsentChange,
    ]
  );

  return {
    isDataLoading,
    isSubmitting,
    handleUpdate,
    tenantForm,
    activeTab,
    setActiveTab,
    accordionItems,
    backUrl,
    handleBack: () => router.push(backUrl),
  };
}

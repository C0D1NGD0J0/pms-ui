"use client";

import React, { use } from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { AccordionItem } from "@components/Accordion/interface";
import { useTenantFormBase, useTenantEditForm } from "@users/tenants/hooks";
import { NotificationPreferences } from "@components/NotificationPreferences";
import { EmailChangePendingBanner } from "@components/Banner/EmailChangePendingBanner";
import {
  EmergencyContactTab,
  RentalReferencesTab,
  PersonalInfoTab,
  EmploymentTab,
  PetsTab,
} from "@users/tenants/[uid]/edit/tabs";

import { TenantProfilePhotoTab } from "../components/tabs";

interface TenantProfileEditLogicParams {
  params: Promise<{ cuid: string; uid: string }>;
}

export function useTenantProfileEditLogic({
  params,
}: TenantProfileEditLogicParams) {
  const tView = useTranslations("profile.view");
  const { cuid, uid } = use(params);
  const router = useRouter();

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

  const {
    isDataLoading,
    isSubmitting,
    handleUpdate,
    pendingEmail,
    currentEmail,
    resendEmailChange,
    cancelEmailChange,
    isEmailChangeBusy,
  } = useTenantEditForm({
    tenantForm,
    cuid,
    uid,
  });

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
        content: (
          <PersonalInfoTab
            tenantForm={tenantForm}
            hideHeader
            emailNotice={
              <EmailChangePendingBanner
                pendingEmail={pendingEmail}
                currentEmail={currentEmail}
                onResend={resendEmailChange}
                onCancel={cancelEmailChange}
                isBusy={isEmailChangeBusy}
              />
            }
          />
        ),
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
        label: tView("notificationPreferences"),
        icon: <Icon name="bx-bell" />,
        content: <NotificationPreferences />,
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
      pendingEmail,
      currentEmail,
      isEmailChangeBusy,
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

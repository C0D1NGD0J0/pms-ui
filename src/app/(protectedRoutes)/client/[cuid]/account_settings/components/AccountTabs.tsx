"use client";
import React, { useMemo } from "react";
import { IClient } from "@src/interfaces";
import { Form } from "@components/FormElements";
import { UseFormReturnType } from "@mantine/form";
import { SUBSCRIPTION_STATUS } from "@utils/constants";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { UpdateClientDetailsFormData } from "@src/validations/client.validations";

import { CompanyTab } from "./tabs/CompanyTab";
import { ProfileTab } from "./tabs/ProfileTab";
import { PaymentTab } from "./tabs/PaymentTab";
import { SMSUsageTab } from "./tabs/SMSUsageTab";
import { AdminUsersTab } from "./tabs/AdminUsersTab";
import { PreferencesTab } from "./tabs/PreferencesTab";
import { SubscriptionTab } from "./tabs/SubscriptionTab";
import { TenantFeaturesTab } from "./tabs/TenantFeaturesTab";
import { AccountSettingsSidebar } from "./AccountSettingsSidebar";

interface AccountTabsProps {
  inEditMode: boolean;
  clientInfo: IClient;
  activeTab: string;
  onTabChange: (tab: string) => void;
  hasTabErrors: (tabId: string) => boolean;
  clientForm?: UseFormReturnType<UpdateClientDetailsFormData>;
  onTenantFeaturesDirtyChange?: (isDirty: boolean) => void;
  onTenantFeaturesPendingChange?: (isPending: boolean) => void;
  tenantFeaturesSaveRef?: React.MutableRefObject<(() => Promise<void>) | null>;
}

export function AccountTabs({
  inEditMode,
  clientForm,
  clientInfo,
  activeTab,
  onTabChange,
  onTenantFeaturesDirtyChange,
  onTenantFeaturesPendingChange,
  tenantFeaturesSaveRef,
}: AccountTabsProps) {
  const { isSuperAdmin, isAdmin } = useUnifiedPermissions();
  const { hasFeature } = useEntitlements();

  const subscriptionStatus =
    clientInfo.subscription?.status || SUBSCRIPTION_STATUS.INACTIVE;
  const hasSubscriptionAlert =
    subscriptionStatus === SUBSCRIPTION_STATUS.INACTIVE ||
    subscriptionStatus === SUBSCRIPTION_STATUS.PENDING_PAYMENT;

  const tabs = useMemo(
    () => [
      {
        key: "profile",
        label: "Profile",
        icon: "bx-user",
        group: "Account",
        groupVariant: "danger" as const,
        isVisible: true,
      },
      {
        key: "company",
        label: "Company",
        icon: "bx-building",
        group: "Account",
        groupVariant: "danger" as const,
        isVisible: clientInfo.accountType.isEnterpriseAccount,
      },
      {
        key: "preferences",
        label: "Preferences",
        icon: "bx-cog",
        group: "Account",
        groupVariant: "danger" as const,
        isVisible: true,
      },
      {
        key: "admin-users",
        label: "Admin Users",
        icon: "bx-group",
        group: "Account",
        groupVariant: "danger" as const,
        isVisible: isAdmin,
      },
      {
        key: "tenant-features",
        label: "Tenant Features",
        icon: "bx-slider-alt",
        group: "Account",
        groupVariant: "danger" as const,
        isVisible: isAdmin,
      },
      {
        key: "subscription",
        label: "Subscription",
        icon: "bx-package",
        group: "Billing",
        groupVariant: "success" as const,
        isVisible: isSuperAdmin,
        hasAlert: hasSubscriptionAlert,
        alertVariant: "danger" as const,
      },
      {
        key: "payment",
        label: "Payment",
        icon: "bx-credit-card",
        group: "Billing",
        groupVariant: "success" as const,
        isVisible: isSuperAdmin,
      },
      {
        key: "sms-usage",
        label: "SMS Usage",
        icon: "bx-message-square-dots",
        group: "Tools",
        groupVariant: "warning" as const,
        isVisible: isSuperAdmin && hasFeature("smsService"),
      },
    ],
    [
      clientInfo.accountType.isEnterpriseAccount,
      isSuperAdmin,
      isAdmin,
      hasFeature,
      hasSubscriptionAlert,
    ]
  );

  const handleTabChange = (newTab: string) => {
    onTabChange(newTab);
  };

  const renderActiveTabContent = (tab: string) => {
    const tabProps = {
      inEditMode,
      clientInfo,
      clientForm,
    };

    switch (tab) {
      case "profile":
        return <ProfileTab {...tabProps} />;
      case "company":
        return <CompanyTab {...tabProps} />;
      case "preferences":
        return <PreferencesTab {...tabProps} />;
      case "subscription":
        return (
          <SubscriptionTab
            clientInfo={clientInfo}
            currentProperties={clientInfo.clientStats.totalProperties}
            currentSeats={clientInfo.clientStats.totalUsers}
          />
        );
      case "payment":
        return <PaymentTab cuid={clientInfo.cuid} />;
      case "sms-usage":
        return <SMSUsageTab clientInfo={clientInfo} />;
      case "tenant-features":
        return (
          <TenantFeaturesTab
            clientInfo={clientInfo}
            onDirtyChange={onTenantFeaturesDirtyChange}
            onPendingChange={onTenantFeaturesPendingChange}
            saveRef={tenantFeaturesSaveRef}
          />
        );
      case "admin-users":
        return <AdminUsersTab cuid={clientInfo.cuid} />;
      default:
        return <ProfileTab {...tabProps} />;
    }
  };

  return (
    <div className="settings-layout">
      <AccountSettingsSidebar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        tabs={tabs}
      />
      <main className="settings-main">
        <Form id="client-form" onSubmit={() => ""} disabled={inEditMode}>
          {renderActiveTabContent(activeTab)}
        </Form>
      </main>
    </div>
  );
}

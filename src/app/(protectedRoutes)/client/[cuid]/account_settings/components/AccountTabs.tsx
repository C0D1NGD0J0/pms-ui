"use client";
import React, { useMemo } from "react";
import { IClient } from "@src/interfaces";
import { Form } from "@components/FormElements";
import { UseFormReturnType } from "@mantine/form";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";
import { useEntitlements } from "@hooks/contexts/EntitlementsContext";
import { TabContainer, TabListItem, TabList } from "@components/Tab/components";
import { UpdateClientDetailsFormData } from "@src/validations/client.validations";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

import { CompanyTab } from "./tabs/CompanyTab";
import { ProfileTab } from "./tabs/ProfileTab";
import { PaymentTab } from "./tabs/PaymentTab";
import { SMSUsageTab } from "./tabs/SMSUsageTab";
import { AdminUsersTab } from "./tabs/AdminUsersTab";
import { PreferencesTab } from "./tabs/PreferencesTab";
import { SubscriptionTab } from "./tabs/SubscriptionTab";
import { TenantFeaturesTab } from "./tabs/TenantFeaturesTab";

interface AccountTabsProps {
  inEditMode: boolean;
  clientInfo: IClient;
  activeTab: string;
  onTabChange: (tab: string) => void;
  hasTabErrors: (tabId: string) => boolean;
  clientForm?: UseFormReturnType<UpdateClientDetailsFormData>;
  onTenantFeaturesDirtyChange?: (isDirty: boolean) => void;
  tenantFeaturesSaveRef?: React.MutableRefObject<(() => Promise<void>) | null>;
}

export function AccountTabs({
  inEditMode,
  clientForm,
  clientInfo,
  activeTab,
  onTabChange,
  hasTabErrors,
  onTenantFeaturesDirtyChange,
  tenantFeaturesSaveRef,
}: AccountTabsProps) {
  const { isSuperAdmin, isAdmin } = useUnifiedPermissions();
  const { hasFeature } = useEntitlements();

  const tabs = useMemo(
    () => [
      {
        key: "profile",
        tabLabel: "Profile",
        isVisible: true,
      },

      {
        key: "company",
        tabLabel: "Company",
        isVisible: clientInfo.accountType.isEnterpriseAccount,
      },
      {
        key: "preferences",
        tabLabel: "Preferences",
        isVisible: true,
      },
      {
        key: "subscription",
        tabLabel: "Subscription",
        isVisible: isSuperAdmin,
      },
      {
        key: "payment",
        tabLabel: "Payment",
        isVisible: isSuperAdmin,
      },
      {
        key: "sms-usage",
        tabLabel: "SMS Usage",
        isVisible: isSuperAdmin && hasFeature("smsService"),
      },
      {
        key: "tenant-features",
        tabLabel: "Tenant Features",
        isVisible: isAdmin,
      },
      {
        key: "admin-users",
        tabLabel: "Admin Users",
        isVisible: isAdmin,
      },
    ],
    [
      clientInfo.accountType.isEnterpriseAccount,
      isSuperAdmin,
      isAdmin,
      hasFeature,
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
            {...tabProps}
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
    <div className="client-account__tabs">
      <PanelsWrapper>
        <Panel>
          <PanelHeader
            headerTitleComponent={
              <TabContainer
                onChange={handleTabChange}
                defaultTab={activeTab}
                scrollOnChange={false}
              >
                <TabList>
                  {tabs.map((tab) => {
                    if (!tab.isVisible) return null;
                    return (
                      <TabListItem
                        id={tab.key}
                        key={tab.key}
                        label={tab.tabLabel}
                        hasError={hasTabErrors(tab.key)}
                      />
                    );
                  })}
                </TabList>
              </TabContainer>
            }
          />
          <Form id="client-form" onSubmit={() => ""} disabled={inEditMode}>
            <PanelContent className="tab-content active">
              {renderActiveTabContent(activeTab)}
            </PanelContent>
          </Form>
        </Panel>
      </PanelsWrapper>
    </div>
  );
}

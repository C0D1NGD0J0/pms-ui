import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import type { VendorDetailResponse } from "@interfaces/user.interface";

import { BusinessProfileTab, PreferencesTab, PayoutTab } from "../components";

interface VendorAccountViewProps {
  vendor: VendorDetailResponse | undefined;
  isLoading: boolean;
  cuid: string;
  vuid: string;
  uid: string;
  isPrimaryVendor: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function VendorAccountView({
  vendor,
  isLoading,
  cuid,
  vuid,
  uid,
  isPrimaryVendor,
  activeTab,
  setActiveTab,
}: VendorAccountViewProps) {
  if (isLoading) {
    return <Loading description="Loading account settings..." size="regular" />;
  }

  const tabItems: TabItem[] = [
    {
      id: "business-profile",
      label: "Business Profile",
      icon: <Icon name="bx-building" />,
      isHidden: !isPrimaryVendor,
      content: vendor ? (
        <BusinessProfileTab cuid={cuid} vuid={vuid} uid={uid} vendor={vendor} />
      ) : null,
    },
    {
      id: "payout",
      label: "Payout",
      icon: <Icon name="bx-credit-card" />,
      isHidden: !isPrimaryVendor,
      content: <PayoutTab cuid={cuid} vuid={vuid} uid={uid} />,
    },
    {
      id: "preferences",
      label: "Preferences",
      icon: <Icon name="bx-slider-alt" />,
      content: <PreferencesTab />,
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Account Settings"
        subtitle="Manage your business profile, team, and preferences"
        withBreadcrumb={false}
      />

      <div className="page-content">
        <TabContainer
          variant="settings"
          tabItems={tabItems}
          defaultTab={activeTab}
          onChange={setActiveTab}
          scrollOnChange={false}
          ariaLabel="Vendor account settings tabs"
        />
      </div>
    </div>
  );
}

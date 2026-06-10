import React from "react";
import { Icon } from "@components/Icon";
import { Loading } from "@components/Loading";
import { EmptyState } from "@components/EmptyState";
import { TabItem } from "@components/Tab/interface";
import { PageHeader } from "@components/PageElements";
import { TabContainer } from "@components/Tab/components";
import type { VendorDetailResponse } from "@interfaces/user.interface";

import { BusinessProfileTab, PayoutTab } from "../components";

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

  if (!isPrimaryVendor) {
    return (
      <div className="page">
        <PageHeader
          title="Account Settings"
          subtitle="Payout and business settings are managed by the primary account holder"
          withBreadcrumb={false}
        />
        <EmptyState
          type="info"
          title="No Account Settings"
          description="Business profile and payout settings are managed by the primary vendor on this account."
        />
      </div>
    );
  }

  const tabItems: TabItem[] = [
    {
      id: "business-profile",
      label: "Business Profile",
      icon: <Icon name="bx-building" />,
      content: vendor ? (
        <BusinessProfileTab cuid={cuid} vuid={vuid} uid={uid} vendor={vendor} />
      ) : null,
    },
    {
      id: "payout",
      label: "Payout",
      icon: <Icon name="bx-credit-card" />,
      content: <PayoutTab cuid={cuid} vuid={vuid} uid={uid} />,
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Account Settings"
        subtitle="Manage your business profile and payout settings"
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

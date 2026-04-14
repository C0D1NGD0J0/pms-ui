"use client";

import React, { use, useState } from "react";
import { useAuth } from "@store/auth.store";
import { Loading } from "@components/Loading";
import { TabItem } from "@components/Tab/interface";
import { useGetVendor } from "@users/vendors/hooks";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { PageHeader } from "@components/PageElements/Header";
import { TabContainer } from "@components/Tab/components";

import {
  BusinessProfileTab,
  TeamTab,
  PayoutTab,
  PreferencesTab,
} from "./components";

interface AccountPageProps {
  params: Promise<{ uid: string }>;
}

export default function VendorAccountPage({ params }: AccountPageProps) {
  const { uid } = use(params);
  const { client, user } = useAuth();
  const { refreshUser } = useCurrentUser();
  const cuid = client?.cuid ?? "";
  const vuid = user?.vendorInfo?.vuid ?? uid;
  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor === true;

  const [activeTab, setActiveTab] = useState(
    isPrimaryVendor ? "business-profile" : "preferences"
  );

  const { vendor, isLoading } = useGetVendor(cuid, uid);

  if (isLoading) {
    return <Loading description="Loading account settings..." size="regular" />;
  }

  const tabItems: TabItem[] = [
    {
      id: "business-profile",
      label: "Business Profile",
      icon: <i className="bx bx-building" />,
      isHidden: !isPrimaryVendor,
      content: vendor ? (
        <BusinessProfileTab cuid={cuid} vuid={vuid} uid={uid} vendor={vendor} />
      ) : null,
    },
    {
      id: "team",
      label: "Team",
      icon: <i className="bx bx-group" />,
      isHidden: !isPrimaryVendor,
      content: <TeamTab cuid={cuid} vuid={vuid} />,
    },
    {
      id: "payout",
      label: "Payout",
      icon: <i className="bx bx-credit-card" />,
      isHidden: !isPrimaryVendor,
      content: <PayoutTab cuid={cuid} vuid={vuid} uid={uid} />,
    },
    {
      id: "preferences",
      label: "Preferences",
      icon: <i className="bx bx-slider-alt" />,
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
          variant="default"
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

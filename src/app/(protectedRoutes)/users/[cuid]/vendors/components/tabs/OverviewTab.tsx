"use client";

import React from "react";
import { ListItem } from "@components/ListItem/ListItem";
import { VendorDetailResponse } from "@interfaces/user.interface";
import { PanelsWrapper, PanelContent, PanelHeader, Panel } from "@components/Panel";

interface OverviewTabProps {
  vendor: VendorDetailResponse;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ vendor }) => {
  const getVendorProperty = (path: string, fallback: string = "N/A"): string => {
    return path.split(".").reduce((obj: any, key) => obj?.[key], vendor) || fallback;
  };

  const personalInfoItems = [
    { icon: "bx-user", label: "Full Name", value: getVendorProperty("profile.fullName") },
    { icon: "bx-envelope", label: "Email", value: getVendorProperty("profile.email") },
    { icon: "bx-phone", label: "Phone", value: getVendorProperty("profile.phoneNumber") },
  ];

  const businessItems = [
    { icon: "bx-building", label: "Company", value: getVendorProperty("vendorInfo.companyName") },
    { icon: "bx-briefcase", label: "Business Type", value: getVendorProperty("vendorInfo.businessType") },
    { icon: "bx-id-card", label: "Registration #", value: getVendorProperty("vendorInfo.registrationNumber") },
    { icon: "bx-history", label: "Years in Business", value: getVendorProperty("vendorInfo.yearsInBusiness") },
  ];

  return (
    <PanelsWrapper>
      <Panel>
        <PanelHeader header={{ title: "Personal Information" }} />
        <PanelContent>
          <div className="info-list">
            {personalInfoItems.map((item, i) => (
              <ListItem key={i} variant="info" icon={item.icon} title={item.label} subtitle={item.value || "N/A"} />
            ))}
          </div>
        </PanelContent>
      </Panel>
      <Panel>
        <PanelHeader header={{ title: "Business Details" }} />
        <PanelContent>
          <div className="info-list">
            {businessItems.map((item, i) => (
              <ListItem key={i} variant="info" icon={item.icon} title={item.label} subtitle={item.value || "N/A"} />
            ))}
          </div>
        </PanelContent>
      </Panel>
    </PanelsWrapper>
  );
};

OverviewTab.displayName = "OverviewTab";

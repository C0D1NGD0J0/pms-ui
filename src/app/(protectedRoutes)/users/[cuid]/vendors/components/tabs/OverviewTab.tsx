"use client";

import React from "react";
import { Button } from "@components/FormElements";
import { formatCurrency } from "@utils/currencyMapper";
import { ListItem } from "@components/ListItem/ListItem";
import {
  VendorDetailResponse,
  IProfileCompletion,
} from "@interfaces/user.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface OverviewTabProps {
  vendor: VendorDetailResponse;
  completionData?: IProfileCompletion;
  onEditProfile?: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  vendor,
  completionData,
  onEditProfile,
}) => {
  const vendorInfo = vendor.vendorInfo;

  const getVendorProperty = (
    path: string,
    fallback: string = "N/A"
  ): string => {
    return (
      path.split(".").reduce((obj: any, key) => obj?.[key], vendor) || fallback
    );
  };

  const personalInfoItems = [
    {
      icon: "bx-user",
      label: "Full Name",
      value: getVendorProperty("profile.fullName"),
    },
    {
      icon: "bx-envelope",
      label: "Email",
      value: getVendorProperty("profile.email"),
    },
    {
      icon: "bx-phone",
      label: "Phone",
      value: getVendorProperty("profile.phoneNumber"),
    },
  ];

  const businessItems = [
    {
      icon: "bx-building",
      label: "Company",
      value: getVendorProperty("vendorInfo.companyName"),
    },
    {
      icon: "bx-briefcase",
      label: "Business Type",
      value: getVendorProperty("vendorInfo.businessType"),
    },
    {
      icon: "bx-id-card",
      label: "Registration #",
      value: getVendorProperty("vendorInfo.registrationNumber"),
    },
    {
      icon: "bx-history",
      label: "Years in Business",
      value: getVendorProperty("vendorInfo.yearsInBusiness"),
    },
    {
      icon: "bx-map-pin",
      label: "Address",
      value: getVendorProperty("vendorInfo.address.fullAddress"),
    },
  ];

  const insuranceExpiry = vendorInfo?.insuranceInfo?.expirationDate
    ? new Date(vendorInfo.insuranceInfo.expirationDate)
    : null;
  const isInsuranceExpired = insuranceExpiry
    ? insuranceExpiry < new Date()
    : false;

  const insuranceItems = [
    {
      icon: "bx-shield",
      label: "Provider",
      value: getVendorProperty("vendorInfo.insuranceInfo.provider"),
    },
    {
      icon: "bx-file",
      label: "Policy #",
      value: getVendorProperty("vendorInfo.insuranceInfo.policyNumber"),
    },
    {
      icon: "bx-calendar",
      label: "Expiration",
      value: insuranceExpiry
        ? `${insuranceExpiry.toLocaleDateString()}${isInsuranceExpired ? " (Expired)" : ""}`
        : "N/A",
    },
    {
      icon: "bx-dollar",
      label: "Coverage",
      value: vendorInfo?.insuranceInfo?.coverageAmount
        ? formatCurrency(vendorInfo.insuranceInfo.coverageAmount)
        : "N/A",
    },
  ];

  const serviceAreaItems = [
    {
      icon: "bx-map",
      label: "Base Location",
      value:
        getVendorProperty("vendorInfo.serviceAreas.baseLocation.address", "") ||
        getVendorProperty("vendorInfo.serviceAreas.baseLocation"),
    },
    {
      icon: "bx-target-lock",
      label: "Max Distance",
      value: `${getVendorProperty("vendorInfo.serviceAreas.maxDistance", "25")} km`,
    },
  ];

  const contactItems = [
    {
      icon: "bx-user",
      label: "Name",
      value: getVendorProperty("vendorInfo.contactPerson.name"),
    },
    {
      icon: "bx-briefcase",
      label: "Title",
      value: getVendorProperty("vendorInfo.contactPerson.jobTitle"),
    },
    {
      icon: "bx-envelope",
      label: "Email",
      value: getVendorProperty("vendorInfo.contactPerson.email"),
    },
    {
      icon: "bx-phone",
      label: "Phone",
      value: getVendorProperty("vendorInfo.contactPerson.phone"),
    },
  ];

  const performanceItems = vendorInfo?.stats
    ? [
        {
          icon: "bx-check-circle",
          label: "Completed Jobs",
          value: vendorInfo.stats.completedJobs.toString(),
        },
        {
          icon: "bx-briefcase",
          label: "Active Jobs",
          value: vendorInfo.stats.activeJobs.toString(),
        },
        {
          icon: "bx-trending-up",
          label: "On-Time Rate",
          value: vendorInfo.stats.onTimeRate || "N/A",
        },
        {
          icon: "bx-star",
          label: "Rating",
          value: vendorInfo.stats.rating
            ? `${vendorInfo.stats.rating} / 5`
            : "N/A",
        },
        {
          icon: "bx-time",
          label: "Response Time",
          value: vendorInfo.stats.responseTime || "N/A",
        },
      ]
    : [];

  const formatServiceName = (key: string): string =>
    key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());

  const servicesOffered = vendorInfo?.servicesOffered
    ? Object.entries(vendorInfo.servicesOffered)
        .filter(([, v]) => v === true)
        .map(([k]) => formatServiceName(k))
    : [];

  const showCompletion =
    completionData && completionData.missingFields.length > 0;

  return (
    <div className="vendor-overview">
      {showCompletion && (
        <PanelsWrapper>
          <Panel>
            <PanelHeader
              headerTitleComponent={
                <div className="profile-completion-header">
                  <h4>Profile Completion</h4>
                  <span className="profile-completion-header__badge">
                    {completionData.percent}%
                  </span>
                </div>
              }
            />
            <PanelContent>
              <div className="info-list">
                {completionData.missingFields.map((field, i) => (
                  <ListItem
                    key={i}
                    variant="generic"
                    icon="bx-error-circle"
                    title={field}
                    subtitle="Missing — add this to complete your profile"
                  />
                ))}
              </div>
              {onEditProfile && (
                <div className="profile-completion-cta">
                  <Button
                    type="button"
                    label="Complete Profile"
                    className="btn btn-primary btn-sm"
                    onClick={onEditProfile}
                  />
                </div>
              )}
            </PanelContent>
          </Panel>
        </PanelsWrapper>
      )}

      <div className="vendor-overview__grid">
        <div className="vendor-overview__col">
          <Panel>
            <PanelHeader header={{ title: "Personal Information" }} />
            <PanelContent>
              <div className="info-list">
                {personalInfoItems.map((item, i) => (
                  <ListItem
                    key={i}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>

          <Panel>
            <PanelHeader header={{ title: "Insurance Information" }} />
            <PanelContent>
              <div className="info-list">
                {insuranceItems.map((item, i) => (
                  <ListItem
                    key={i}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>

          {performanceItems.length > 0 && (
            <Panel>
              <PanelHeader header={{ title: "Performance" }} />
              <PanelContent>
                <div className="info-list">
                  {performanceItems.map((item, i) => (
                    <ListItem
                      key={i}
                      variant="info"
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.value}
                    />
                  ))}
                </div>
              </PanelContent>
            </Panel>
          )}
        </div>

        <div className="vendor-overview__col">
          <Panel>
            <PanelHeader header={{ title: "Business Details" }} />
            <PanelContent>
              <div className="info-list">
                {businessItems.map((item, i) => (
                  <ListItem
                    key={i}
                    variant="info"
                    icon={item.icon}
                    title={item.label}
                    subtitle={item.value}
                  />
                ))}
              </div>
            </PanelContent>
          </Panel>

          <Panel>
            <PanelHeader header={{ title: "Service Area & Contact" }} />
            <PanelContent>
              <div className="vendor-overview__section">
                <p className="vendor-overview__section-label">Service Area</p>
                <div className="info-list">
                  {serviceAreaItems.map((item, i) => (
                    <ListItem
                      key={i}
                      variant="info"
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.value}
                    />
                  ))}
                </div>
              </div>

              <div className="vendor-overview__divider" />

              <div className="vendor-overview__section">
                <p className="vendor-overview__section-label">Contact Person</p>
                <div className="info-list">
                  {contactItems.map((item, i) => (
                    <ListItem
                      key={i}
                      variant="info"
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.value}
                    />
                  ))}
                </div>
              </div>
            </PanelContent>
          </Panel>

          {servicesOffered.length > 0 && (
            <Panel>
              <PanelHeader header={{ title: "Services Offered" }} />
              <PanelContent>
                <div className="info-list">
                  {servicesOffered.map((service, i) => (
                    <ListItem
                      key={i}
                      variant="info"
                      icon="bx-check"
                      title={service}
                      subtitle=""
                    />
                  ))}
                </div>
              </PanelContent>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
};

OverviewTab.displayName = "OverviewTab";

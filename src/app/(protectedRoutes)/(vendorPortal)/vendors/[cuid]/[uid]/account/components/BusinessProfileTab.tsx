"use client";

import React from "react";
import { Icon } from "@components/Icon";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Button } from "@components/FormElements";
import { formatCurrency } from "@utils/currencyMapper";
import { ListItem } from "@components/ListItem/ListItem";
import { renderTruncatedText } from "@src/components/Utils";
import { VendorDetailResponse } from "@interfaces/user.interface";
import {
  PanelsWrapper,
  PanelContent,
  PanelHeader,
  Panel,
} from "@components/Panel";

interface BusinessProfileTabProps {
  cuid: string;
  vuid: string;
  uid: string;
  vendor: VendorDetailResponse;
}

export const BusinessProfileTab: React.FC<BusinessProfileTabProps> = ({
  cuid,
  uid,
  vendor,
}) => {
  const router = useRouter();
  const t = useTranslations("vendorPortal.account");
  const vendorInfo = vendor.vendorInfo;

  const getVendorProperty = (
    path: string,
    fallback: string = "N/A"
  ): string => {
    return (
      path.split(".").reduce((obj: any, key) => obj?.[key], vendor) || fallback
    );
  };

  const companyItems = [
    {
      icon: "bx-building",
      label: t("companyName"),
      value: getVendorProperty("vendorInfo.companyName"),
    },
    {
      icon: "bx-briefcase",
      label: t("businessType"),
      value: getVendorProperty("vendorInfo.businessType"),
    },
    {
      icon: "bx-history",
      label: t("yearsInBusiness"),
      value: getVendorProperty("vendorInfo.yearsInBusiness"),
    },
    {
      icon: "bx-id-card",
      label: t("registrationNumber"),
      value: getVendorProperty("vendorInfo.registrationNumber"),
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
      label: t("policyNumber"),
      value: getVendorProperty("vendorInfo.insuranceInfo.policyNumber"),
    },
    {
      icon: "bx-calendar",
      label: t("expirationDate"),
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
      value: getVendorProperty("vendorInfo.address.fullAddress"),
    },
    {
      icon: "bx-target-lock",
      label: "Max Distance",
      value: `${getVendorProperty("vendorInfo.serviceAreas.maxDistance", "25")} km`,
    },
  ];

  const formatServiceName = (key: string): string =>
    key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());

  const servicesOffered = vendorInfo?.servicesOffered
    ? Object.entries(vendorInfo.servicesOffered)
        .filter(([, v]) => v === true)
        .map(([k]) => formatServiceName(k))
    : [];

  return (
    <div className="vendor-overview">
      <PanelsWrapper>
        <Panel>
          <PanelHeader
            headerTitleComponent={
              <div className="mr-panel-header-row">
                <h4>{t("companyInfo")}</h4>
                <Button
                  label="Edit Profile"
                  className="btn btn-primary btn-sm"
                  icon={<Icon name="bx-edit" />}
                  onClick={() =>
                    router.push(`/vendors/${cuid}/${uid}/account/edit`)
                  }
                />
              </div>
            }
          />
          <PanelContent>
            <div className="info-list">
              {companyItems.map((item, i) => (
                <ListItem
                  key={i}
                  variant="info"
                  icon={item.icon}
                  title={item.label}
                  subtitle={renderTruncatedText(item.value, "180px")}
                />
              ))}
            </div>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader header={{ title: t("contactPerson") }} />
          <PanelContent>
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
          </PanelContent>
        </Panel>
      </PanelsWrapper>

      <PanelsWrapper>
        <Panel>
          <PanelHeader header={{ title: t("insurance") }} />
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

        <Panel>
          <PanelHeader header={{ title: "Service Area" }} />
          <PanelContent>
            <div className="info-list">
              {serviceAreaItems.map((item, i) => (
                <ListItem
                  key={i}
                  variant="info"
                  icon={item.icon}
                  title={item.label}
                  subtitle={renderTruncatedText(item.value, "180px")}
                />
              ))}
            </div>
          </PanelContent>
        </Panel>
      </PanelsWrapper>

      {servicesOffered.length > 0 && (
        <PanelsWrapper>
          <Panel>
            <PanelHeader header={{ title: t("servicesOffered") }} />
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
        </PanelsWrapper>
      )}
    </div>
  );
};

BusinessProfileTab.displayName = "BusinessProfileTab";

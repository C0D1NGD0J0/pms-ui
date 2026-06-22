import React from "react";
import Link from "next/link";
import { Table } from "@components/Table";
import { useTranslations } from "next-intl";
import { InfoGrid } from "@components/InfoGrid";
import { renderTruncatedText } from "@src/components/Utils";
import { PropertyTypeManager } from "@utils/propertyTypeManager";
import {
  LeasePropertyDetail,
  LeaseUnitDetails,
  LeaseDetailData,
} from "@src/interfaces/lease.interface";

interface PropertyTenantTabProps {
  tenantInfo?: LeaseDetailData["tenant"];
  unitInfo?: LeaseUnitDetails;
  propertyInfo?: Partial<LeasePropertyDetail>;
  additionalOccupants?: LeaseDetailData["coTenants"];
}

export const PropertyTenantTab: React.FC<PropertyTenantTabProps> = ({
  tenantInfo,
  propertyInfo = {},
  additionalOccupants,
  unitInfo,
}) => {
  const t = useTranslations("leases");

  const isMultiUnit = PropertyTypeManager.supportsMultipleUnits(
    propertyInfo.propertyType || ""
  );

  const propertyItems = [
    {
      label: "Property Name",
      value: renderTruncatedText(propertyInfo.name || "", "150px"),
    },
    ...(isMultiUnit && unitInfo
      ? [
          {
            label: "Unit Number",
            value: renderTruncatedText(unitInfo.unitNumber || "N/A", "150px"),
          },
        ]
      : []),
    {
      label: "Property Type",
      value: renderTruncatedText(propertyInfo.propertyType || "", "150px"),
    },
    {
      label: "Bedrooms / Bathrooms",
      value:
        isMultiUnit && unitInfo
          ? `${unitInfo.specifications?.bedrooms || 0} / ${unitInfo.specifications?.bathrooms || 0}`
          : `${propertyInfo.specifications?.bedrooms || 0} / ${propertyInfo.specifications?.bathrooms || 0}`,
    },
    {
      label: "Square Footage",
      value:
        isMultiUnit && unitInfo
          ? unitInfo.specifications?.totalArea || 0
          : propertyInfo.specifications?.totalArea || 0,
    },
    { label: "Furnished", value: "No" },
  ];

  const tenantItems = tenantInfo
    ? [
        { label: "Name", value: tenantInfo.fullname },
        {
          label: "Email",
          value: (
            <Link href={`mailto:${tenantInfo.email}`}>{tenantInfo.email}</Link>
          ),
        },
        {
          label: "Phone",
          value: (
            <Link href={`tel:${tenantInfo.phone}`}>{tenantInfo.phone}</Link>
          ),
        },
      ]
    : [];

  return (
    <>
      <h3 className="section-title">{t("detail.propertyInfo")}</h3>
      <InfoGrid items={propertyItems} />

      {tenantInfo && (
        <>
          <h3 className="section-title">{t("detail.primaryTenant")}</h3>
          <InfoGrid items={tenantItems} />
        </>
      )}

      <h3 className="section-title">{t("detail.additionalOccupants")}</h3>
      <Table
        dataSource={additionalOccupants || []}
        columns={[
          {
            title: "Name",
            dataIndex: "name",
            key: "name",
            render: (text: string) => <strong>{text}</strong>,
          },
          {
            title: "Relationship",
            dataIndex: "relationship",
            key: "relationship",
            render: (text: string) => <strong>{text || "N/A"}</strong>,
          },
          {
            title: "Contact",
            dataIndex: "phone",
            key: "phone",
            render: (text: string, record: any) => (
              <>
                <Link href={`tel:${record.phone}`} className="text-sm">
                  {record.phone}
                </Link>
                <br />
                <Link href={`mailto:${record.email}`} className="text-sm">
                  {record.email}
                </Link>
              </>
            ),
          },
          {
            title: "Occupation",
            dataIndex: "occupation",
            key: "occupation",
            render: (job: string) => <strong>{job || "N/A"}</strong>,
          },
        ]}
        rowKey="email"
        pagination={false}
      />
    </>
  );
};

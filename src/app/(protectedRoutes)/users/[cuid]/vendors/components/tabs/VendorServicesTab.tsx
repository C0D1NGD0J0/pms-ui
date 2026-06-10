import React from "react";
import { Icon } from "@components/Icon";
import { TableColumn, Table } from "@components/Table";
import { VendorDetailResponse } from "@interfaces/user.interface";

interface ServiceData {
  id: string;
  service: string;
  category: string;
}

interface VendorServicesTabProps {
  vendor: VendorDetailResponse;
}

export const VendorServicesTab: React.FC<VendorServicesTabProps> = ({
  vendor,
}) => {
  const formatServiceName = (key: string): string => {
    return key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase());
  };

  const servicesOffered = vendor.vendorInfo?.servicesOffered
    ? Object.entries(vendor.vendorInfo.servicesOffered)
        .filter(([, value]) => value === true)
        .map(([key]) => formatServiceName(key))
    : [];

  const serviceData: ServiceData[] =
    servicesOffered.length > 0
      ? servicesOffered.map((service, index) => ({
          id: `service-${index}`,
          service: service,
          category: vendor.vendorInfo?.businessType || "General",
        }))
      : [];

  const serviceColumns: TableColumn<ServiceData>[] = [
    {
      title: "Service",
      dataIndex: "service",
      render: (service: string) => <strong>{service}</strong>,
    },
    {
      title: "Category",
      dataIndex: "category",
      render: (category: string) => (
        <span className="service-badge">
          <Icon name="bx-wrench" /> {category}
        </span>
      ),
    },
  ];

  if (serviceData.length === 0) {
    return (
      <div className="services-tab">
        <h3 className="services-tab__title">Services & Pricing</h3>
        <p className="text-muted">No services have been configured yet.</p>
      </div>
    );
  }

  return (
    <div className="services-tab">
      <h3 className="services-tab__title">Services & Pricing</h3>
      <Table
        columns={serviceColumns}
        dataSource={serviceData}
        rowKey="id"
        pagination={false}
        tableVariant="default"
      />
    </div>
  );
};

VendorServicesTab.displayName = "VendorServicesTab";

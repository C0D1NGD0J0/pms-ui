import React from "react";
import Link from "next/link";
import { Icon } from "@components/Icon";
import { TableColumn, Table } from "@components/Table";

interface Property {
  id: string;
  pid?: string;
  name: string;
  location: string;
  units: number;
  occupancy: string;
  since: string;
}

interface PropertiesTabProps {
  userType: "employee" | "vendor";
  cuid?: string;
  properties: Property[];
}

export const PropertiesTab: React.FC<PropertiesTabProps> = ({
  userType,
  cuid,
  properties,
}) => {
  const columns: TableColumn<Property>[] = [
    {
      title: "Property Name",
      dataIndex: "name",
      render: (value: string) => <strong>{value}</strong>,
    },
    {
      title: "Location",
      dataIndex: "location",
    },
    {
      title: "Units",
      dataIndex: "units",
    },
    {
      title: "Occupancy",
      dataIndex: "occupancy",
      render: (value: string) => {
        const occupancyRate = parseInt(value.replace("%", ""));
        const color =
          occupancyRate >= 90 ? "hsl(130, 100%, 37%)" : "hsl(39, 73%, 49%)";
        return <span style={{ color }}>{value}</span>;
      },
    },
    {
      title: "Since",
      dataIndex: "since",
    },
    ...(cuid
      ? [
          {
            title: "Actions",
            dataIndex: "pid",
            render: (_: string, row: Property) => {
              const pid = row.pid || row.id;
              if (!pid) return null;
              return (
                <Link
                  href={`/properties/${cuid}/${pid}`}
                  title="View property"
                  style={{ color: "hsl(194, 66%, 24%)" }}
                >
                  <Icon name="bx-show" style={{ fontSize: "1.25rem" }} />
                </Link>
              );
            },
          } as TableColumn<Property>,
        ]
      : []),
  ];

  const title =
    userType === "employee" ? "Managed Properties" : "Serviced Properties";

  return (
    <div className="properties-tab">
      <h3 style={{ marginBottom: "1.5rem", color: "hsl(194, 66%, 24%)" }}>
        {title}
      </h3>
      <Table<Property>
        columns={columns}
        dataSource={properties}
        rowKey="id"
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
};

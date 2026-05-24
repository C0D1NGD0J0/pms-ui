"use client";
import { Icon } from "@components/Icon";
import { useRouter } from "next/navigation";
import { UNIT_STATUS } from "@utils/constants";
import { TableColumn, Table } from "@components/Table";
import { formatCurrency } from "@utils/currencyMapper";
import { Tooltip, Button } from "@components/FormElements";
import { ILease, IUnit } from "@interfaces/unit.interface";

interface ActiveLeasesTabProps {
  units?: IUnit[];
  isLoading?: boolean;
  cuid: string;
}

export function ActiveLeasesTab({
  units,
  isLoading,
  cuid,
}: ActiveLeasesTabProps) {
  const router = useRouter();

  const handleViewLease = (lease: ILease) => {
    if (lease?.luid) {
      router.push(`/leases/${cuid}/${lease.luid}`);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case UNIT_STATUS.OCCUPIED:
        return "success";
      case UNIT_STATUS.AVAILABLE:
        return "info";
      case UNIT_STATUS.MAINTENANCE:
        return "warning";
      default:
        return "default";
    }
  };

  if (isLoading) {
    return (
      <div className="user-detail-tab">
        <div className="detail-empty-state">
          <Icon name="bx-loader-alt" spin />
          <h3>Loading Units...</h3>
          <p>Please wait while we fetch the occupied units.</p>
        </div>
      </div>
    );
  }

  // Filter for occupied units only
  const occupiedUnits =
    units?.filter((unit) => unit.status === UNIT_STATUS.OCCUPIED) || [];

  if (occupiedUnits.length === 0) {
    return (
      <div className="user-detail-tab">
        <div className="detail-empty-state">
          <Icon name="bx-home" />
          <h3>No Occupied Units</h3>
          <p>This property currently has no occupied units.</p>
          <p>
            Occupied units will appear here once tenants have active leases.
          </p>
        </div>
      </div>
    );
  }

  const unitColumns: TableColumn<IUnit>[] = [
    {
      title: "Unit",
      dataIndex: "unitNumber",
      render: (_, record) => (
        <div>
          <div className="table-primary-text">Unit {record.unitNumber}</div>
          <div className="table-secondary-text">Floor {record.floor || 1}</div>
        </div>
      ),
    },
    {
      title: "Lease",
      dataIndex: "tenant",
      render: (_, record) => {
        const lease = record.currentLease;
        const leaseId =
          lease && typeof lease === "object" && "luid" in lease
            ? lease.luid
            : typeof lease === "string"
              ? lease
              : "";

        return (
          <div>
            <div className="table-primary-text">{leaseId}</div>
          </div>
        );
      },
    },
    {
      title: "Type",
      dataIndex: "unitType",
      render: (_, record) => (
        <div className="table-secondary-text">
          {record.unitType?.replace(/_/g, " ") || "N/A"}
        </div>
      ),
    },
    {
      title: "Rent",
      dataIndex: "rent",
      render: (_, record) => (
        <Tooltip
          content="Base price — actual rent may differ per lease."
          placement="top"
        >
          <div className="table-primary-text" style={{ fontWeight: 600 }}>
            {record.fees?.rentAmount
              ? formatCurrency(
                  record.fees.rentAmount,
                  record.fees.currency || "USD"
                )
              : "N/A"}{" "}
            <Icon
              name="bx-info-circle"
              style={{ opacity: 0.5, fontSize: "1.2rem" }}
            />
          </div>
        </Tooltip>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (_, record) => (
        <span className={`badge ${getStatusBadgeClass(record.status)}`}>
          {record.status?.toUpperCase()}
        </span>
      ),
    },
    {
      title: "Actions",
      dataIndex: "actions",
      render: (_, record) => {
        const lease = record.currentLease;
        if (!lease || typeof lease === "string") return;
        return (
          <div className="table-actions">
            <Button
              label="View"
              className="btn-sm btn-primary"
              onClick={() => handleViewLease(lease)}
            />
          </div>
        );
      },
    },
  ];

  return (
    <div className="user-detail-tab" style={{ maxHeight: "fit-content" }}>
      <Table
        columns={unitColumns}
        dataSource={occupiedUnits}
        loading={isLoading}
        pagination={true}
        rowKey={"puid"}
      />
    </div>
  );
}

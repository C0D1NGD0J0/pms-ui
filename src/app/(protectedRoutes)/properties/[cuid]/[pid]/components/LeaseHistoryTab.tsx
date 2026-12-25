import Link from "next/link";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
import { TableColumn, Table } from "@components/Table";
import { LEASE_STATUS_BADGE_MAP } from "@utils/statusMaps";
import { LeaseStatusEnum } from "@interfaces/lease.interface";

interface LeaseHistoryItem {
  luid: string;
  leaseNumber: string;
  status: LeaseStatusEnum;
  type?: string;
  duration: { startDate: string; endDate: string };
  fees: { rentAmount: number; currency: string };
  tenantId?: {
    email?: string;
    uid?: string;
    profile?: {
      personalInfo?: { firstName?: string; lastName?: string };
    };
  };
}

interface LeaseHistoryTabProps {
  cuid: string;
  leaseHistory?: Record<string, unknown>[];
  isLoading?: boolean;
}

function getTenantName(tenant: LeaseHistoryItem["tenantId"]): string {
  if (!tenant) return "—";
  const first = tenant.profile?.personalInfo?.firstName || "";
  const last = tenant.profile?.personalInfo?.lastName || "";
  const name = `${first} ${last}`.trim();
  return name || tenant.email || "—";
}

export function LeaseHistoryTab({
  cuid,
  leaseHistory,
  isLoading,
}: LeaseHistoryTabProps) {
  const leases = (leaseHistory || []) as unknown as LeaseHistoryItem[];

  if (isLoading && leases.length === 0) {
    return <Loading size="bar" />;
  }

  if (leases.length === 0) {
    return (
      <EmptyState
        type="info"
        title="No Lease History"
        description="No leases have been created for this property yet."
      />
    );
  }

  const columns: TableColumn<LeaseHistoryItem>[] = [
    {
      title: "Lease #",
      dataIndex: "leaseNumber",
      render: (_, lease) => (
        <Link href={`/leases/${cuid}/${lease.luid}`} className="table-link">
          {lease.leaseNumber}
        </Link>
      ),
    },
    {
      title: "Tenant",
      dataIndex: "tenantId",
      render: (_, lease) => getTenantName(lease.tenantId),
    },
    {
      title: "Start Date",
      dataIndex: "startDate",
      render: (_, lease) =>
        formatDate(lease.duration.startDate, { displayFormat: "shortMonth" }),
    },
    {
      title: "End Date",
      dataIndex: "endDate",
      render: (_, lease) =>
        formatDate(lease.duration.endDate, { displayFormat: "shortMonth" }),
    },
    {
      title: "Rent",
      dataIndex: "rent",
      render: (_, lease) =>
        formatCurrency(lease.fees.rentAmount, lease.fees.currency || "USD"),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (_, lease) => {
        const badge = LEASE_STATUS_BADGE_MAP[lease.status] ?? {
          status: "inactive" as const,
          label: lease.status,
        };
        return <StatusBadge status={badge.status}>{badge.label}</StatusBadge>;
      },
    },
  ];

  return (
    <div className="info-grid">
      <Table
        columns={columns}
        dataSource={leases}
        rowKey="luid"
        tableVariant="alt-2"
        pagination={false}
      />
    </div>
  );
}

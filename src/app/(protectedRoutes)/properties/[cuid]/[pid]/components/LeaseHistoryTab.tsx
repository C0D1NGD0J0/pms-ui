import Link from "next/link";
import { Loading } from "@components/Loading";
import { StatusBadge } from "@components/Badge";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { formatCurrency } from "@utils/currencyMapper";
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

  return (
    <div className="info-grid">
      <table className="table-alt-2">
        <thead>
          <tr>
            <th>Lease #</th>
            <th>Tenant</th>
            <th>Start Date</th>
            <th>End Date</th>
            <th>Rent</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {leases.map((lease) => {
            const badge = LEASE_STATUS_BADGE_MAP[lease.status] ?? {
              status: "inactive" as const,
              label: lease.status,
            };
            const isActive = lease.status === LeaseStatusEnum.ACTIVE;

            return (
              <tr
                key={lease.luid}
                className={isActive ? "row-highlight" : undefined}
              >
                <td>
                  <Link
                    href={`/leases/${cuid}/${lease.luid}`}
                    className="table-link"
                  >
                    {lease.leaseNumber}
                  </Link>
                </td>
                <td>{getTenantName(lease.tenantId)}</td>
                <td>
                  {formatDate(lease.duration.startDate, {
                    displayFormat: "shortMonth",
                  })}
                </td>
                <td>
                  {formatDate(lease.duration.endDate, {
                    displayFormat: "shortMonth",
                  })}
                </td>
                <td>
                  {formatCurrency(
                    lease.fees.rentAmount,
                    lease.fees.currency || "USD"
                  )}
                </td>
                <td>
                  <StatusBadge status={badge.status}>{badge.label}</StatusBadge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

import React from "react";
import { Icon } from "@components/Icon";
import { formatCurrency, formatDate } from "@utils/index";

interface LeaseDetailsTabProps {
  tenant: any;
}

export const LeaseDetailsTab: React.FC<LeaseDetailsTabProps> = ({ tenant }) => {
  // Extract active leases from nested tenantInfo
  const activeLeases = tenant.tenantInfo?.activeLeases || [];
  const hasActiveLease = activeLeases.length > 0;

  // If no active lease, show informational message
  if (!hasActiveLease) {
    return (
      <div className="user-detail-tab">
        <div className="detail-empty-state">
          <Icon name="bx-info-circle" />
          <h3>No Active Lease</h3>
          <p>
            This tenant does not have any active lease information at this time.
          </p>
          <p>
            Lease details will be available once the lease management system is
            implemented and leases are created.
          </p>
        </div>
      </div>
    );
  }

  // For now, show basic info about active leases
  // Full lease details will come from Lease entity once implemented
  const activeLease = activeLeases[0];

  const leaseBasicInfo = [
    {
      label: "Lease Status",
      value: <span className="badge success">Active</span>,
    },
    {
      label: "Rent Status",
      value: (
        <span
          className={`badge ${
            tenant.tenantMetrics?.currentRentStatus === "current"
              ? "success"
              : "warning"
          }`}
        >
          {tenant.tenantMetrics?.currentRentStatus?.charAt(0).toUpperCase() +
            tenant.tenantMetrics?.currentRentStatus
              ?.slice(1)
              .replace("_", " ") || "Unknown"}
        </span>
      ),
    },
    {
      label: "Lease Number",
      value: activeLease?.leaseNumber || activeLease?.luid || "N/A",
    },
    {
      label: "Property Address",
      value: activeLease?.propertyAddress || "N/A",
    },
    ...(activeLease?.unitNumber
      ? [
          {
            label: "Unit Number",
            value: activeLease.unitNumber,
          },
        ]
      : []),
    {
      label: "Monthly Rent",
      value: formatCurrency(activeLease?.rentAmount || 0),
    },
    {
      label: "Lease Start",
      value: formatDate(activeLease?.startDate, { displayFormat: "full" }),
    },
    {
      label: "Lease End",
      value: formatDate(activeLease?.endDate, { displayFormat: "full" }),
    },
  ];

  const paymentInfo = [
    {
      label: "Total Rent Paid",
      value: formatCurrency(tenant.tenantMetrics?.totalRentPaid || 0),
    },
    {
      label: "On-Time Payment Rate",
      value: `${tenant.tenantMetrics?.onTimePaymentRate || 0}%`,
    },
    {
      label: "Average Payment Delay",
      value: `${tenant.tenantMetrics?.averagePaymentDelay || 0} days`,
    },
  ];

  return (
    <div className="user-detail-tab">
      <h3 className="detail-section-title">Active Lease Information</h3>

      <div className="metrics-grid">
        {leaseBasicInfo.map((info, index) => (
          <div key={index} className="metric-card">
            <span className="metric-value">{info.value}</span>
            <span className="metric-label">{info.label}</span>
          </div>
        ))}
      </div>

      <h3 className="detail-section-title">Payment Information</h3>

      <div className="metrics-grid cols-3">
        {paymentInfo.map((info, index) => (
          <div key={index} className="metric-card">
            <span className="metric-value">{info.value}</span>
            <span className="metric-label">{info.label}</span>
          </div>
        ))}
      </div>

      {tenant.tenantInfo?.leaseHistory &&
        tenant.tenantInfo.leaseHistory.length > 0 && (
          <>
            <h3 className="detail-section-title">Lease History</h3>
            <div className="metrics-grid">
              {tenant.tenantInfo.leaseHistory.map(
                (lease: any, index: number) => (
                  <div key={index} className="metric-card">
                    <span className="metric-value">
                      {lease.leaseNumber || lease.luid || "Lease"}
                    </span>
                    <span className="metric-label">
                      {formatCurrency(lease.rentAmount || 0)}/month
                      {lease.unitNumber ? ` • Unit ${lease.unitNumber}` : ""}
                    </span>
                    <span
                      style={{
                        fontSize: "12px",
                        color: "#666",
                        marginTop: "0.25rem",
                      }}
                    >
                      {formatDate(lease.leaseStart, { displayFormat: "full" })}{" "}
                      - {formatDate(lease.leaseEnd, { displayFormat: "full" })}
                      <span
                        className={`badge ${lease.status === "active" ? "success" : "default"}`}
                        style={{ marginLeft: "0.5rem" }}
                      >
                        {lease.status}
                      </span>
                    </span>
                  </div>
                )
              )}
            </div>
          </>
        )}
    </div>
  );
};

LeaseDetailsTab.displayName = "LeaseDetailsTab";

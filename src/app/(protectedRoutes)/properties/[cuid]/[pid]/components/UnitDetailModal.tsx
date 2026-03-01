import Link from "next/link";
import { Modal } from "@components/FormElements";
import { IUnit } from "@interfaces/unit.interface";

interface UnitDetailModalProps {
  unit: IUnit | null;
  isOpen: boolean;
  onClose: () => void;
  cuid: string;
}

export function UnitDetailModal({
  unit,
  isOpen,
  onClose,
  cuid,
}: UnitDetailModalProps) {
  if (!unit) return null;

  const formatCurrency = (amountInCents: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format((amountInCents || 0) / 100);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "occupied":
        return "success";
      case "available":
        return "info";
      case "maintenance":
        return "warning";
      default:
        return "default";
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Unit ${unit.unitNumber}`}>
      <div style={{ padding: "1.5rem" }}>
        {/* Status Badge */}
        <div style={{ marginBottom: "1.5rem" }}>
          <span className={`badge ${getStatusBadgeClass(unit.status)}`}>
            {unit.status?.toUpperCase()}
          </span>
        </div>

        {/* Specifications */}
        <div style={{ marginBottom: "1.5rem" }}>
          <h4 style={{ marginBottom: "1rem", fontSize: "1rem", fontWeight: 600 }}>
            Specifications
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <div>
              <div className="table-secondary-text">Floor</div>
              <div className="table-primary-text">Floor {unit.floor || 1}</div>
            </div>
            <div>
              <div className="table-secondary-text">Type</div>
              <div className="table-primary-text">
                {unit.unitType?.replace(/_/g, " ") || "N/A"}
              </div>
            </div>
            {unit.specifications?.totalArea && (
              <div>
                <div className="table-secondary-text">Total Area</div>
                <div className="table-primary-text">
                  {unit.specifications.totalArea} sq ft
                </div>
              </div>
            )}
            {unit.specifications?.rooms !== undefined && (
              <div>
                <div className="table-secondary-text">Bedrooms</div>
                <div className="table-primary-text">
                  {unit.specifications.rooms}
                </div>
              </div>
            )}
            {unit.specifications?.bathrooms !== undefined && (
              <div>
                <div className="table-secondary-text">Bathrooms</div>
                <div className="table-primary-text">
                  {unit.specifications.bathrooms}
                </div>
              </div>
            )}
            {unit.specifications?.maxOccupants && (
              <div>
                <div className="table-secondary-text">Max Occupants</div>
                <div className="table-primary-text">
                  {unit.specifications.maxOccupants}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fees */}
        <div style={{ marginBottom: "1.5rem" }}>
          <h4 style={{ marginBottom: "1rem", fontSize: "1rem", fontWeight: 600 }}>
            Fees
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            {unit.fees?.rentAmount && (
              <div>
                <div className="table-secondary-text">Monthly Rent</div>
                <div className="table-primary-text" style={{ fontWeight: 600, color: "var(--success-color)" }}>
                  {formatCurrency(unit.fees.rentAmount)}
                </div>
              </div>
            )}
            {unit.fees?.securityDeposit && (
              <div>
                <div className="table-secondary-text">Security Deposit</div>
                <div className="table-primary-text">
                  {formatCurrency(unit.fees.securityDeposit)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Amenities */}
        {unit.amenities && (
          <div style={{ marginBottom: "1.5rem" }}>
            <h4 style={{ marginBottom: "1rem", fontSize: "1rem", fontWeight: 600 }}>
              Amenities
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              {Object.entries(unit.amenities).map(([key, value]) => (
                value && (
                  <div key={key} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <i className={`bx ${value ? "bx-check-circle" : "bx-x-circle"}`} style={{ color: value ? "var(--success-color)" : "var(--text-muted)" }}></i>
                    <span style={{ fontSize: "0.9rem" }}>
                      {key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase())}
                    </span>
                  </div>
                )
              ))}
            </div>
          </div>
        )}

        {/* Current Lease */}
        {unit.currentLease && (
          <div style={{ marginTop: "1.5rem", padding: "1rem", background: "var(--background-secondary)", borderRadius: "8px" }}>
            <h4 style={{ marginBottom: "1rem", fontSize: "1rem", fontWeight: 600 }}>
              Current Lease
            </h4>
            <div style={{ marginBottom: "1rem" }}>
              <div className="table-secondary-text">Lease ID</div>
              <div className="table-primary-text">
                {typeof unit.currentLease === "string"
                  ? unit.currentLease
                  : unit.currentLease.luid}
              </div>
            </div>
            <Link
              href={`/leases/${cuid}/${typeof unit.currentLease === "string" ? unit.currentLease : unit.currentLease.luid}`}
              className="btn btn-primary btn-sm"
            >
              <i className="bx bx-file"></i>
              View Lease Details
            </Link>
          </div>
        )}

        {!unit.currentLease && unit.status === "occupied" && (
          <div style={{ marginTop: "1.5rem", padding: "1rem", background: "var(--warning-light)", borderRadius: "8px", color: "var(--warning-color)" }}>
            <i className="bx bx-info-circle"></i> No active lease found for this occupied unit.
          </div>
        )}
      </div>
    </Modal>
  );
}

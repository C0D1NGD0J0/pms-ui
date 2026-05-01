import Link from "next/link";
import { IUnit } from "@interfaces/unit.interface";
import { Tooltip, Modal } from "@components/FormElements";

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
      <div className="unit-detail-modal__body">
        {/* Status Badge */}
        <div className="unit-detail-modal__section">
          <span className={`badge ${getStatusBadgeClass(unit.status)}`}>
            {unit.status?.toUpperCase()}
          </span>
        </div>

        {/* Specifications */}
        <div className="unit-detail-modal__section">
          <h4 className="unit-detail-modal__section-title">Specifications</h4>
          <div className="unit-detail-modal__grid">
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
            {unit.specifications?.bedrooms !== undefined && (
              <div>
                <div className="table-secondary-text">Bedrooms</div>
                <div className="table-primary-text">
                  {unit.specifications.bedrooms}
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
        <div className="unit-detail-modal__section">
          <h4 className="unit-detail-modal__section-title">Fees</h4>
          <div className="unit-detail-modal__grid">
            {unit.fees?.rentAmount && (
              <div>
                <Tooltip
                  content="Base price — actual rent may differ per lease."
                  placement="top"
                >
                  <div className="table-secondary-text">
                    Monthly Rent <i className="bx bx-info-circle" />
                  </div>
                </Tooltip>
                <div className="table-primary-text unit-detail-modal__rent-value">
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
          <div className="unit-detail-modal__section">
            <h4 className="unit-detail-modal__section-title">Amenities</h4>
            <div className="unit-detail-modal__amenities-grid">
              {Object.entries(unit.amenities).map(
                ([key, value]) =>
                  value && (
                    <div key={key} className="unit-detail-modal__amenity-item">
                      <i className="bx bx-check-circle unit-detail-modal__amenity-icon"></i>
                      <span className="unit-detail-modal__amenity-label">
                        {key
                          .replace(/([A-Z])/g, " $1")
                          .replace(/^./, (str) => str.toUpperCase())}
                      </span>
                    </div>
                  )
              )}
            </div>
          </div>
        )}

        {/* Current Lease */}
        {unit.currentLease && (
          <div className="unit-detail-modal__lease-card">
            <h4 className="unit-detail-modal__section-title">Current Lease</h4>
            <div className="unit-detail-modal__section">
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
          <div className="unit-detail-modal__warning-card">
            <i className="bx bx-info-circle"></i> No active lease found for this
            occupied unit.
          </div>
        )}
      </div>
    </Modal>
  );
}

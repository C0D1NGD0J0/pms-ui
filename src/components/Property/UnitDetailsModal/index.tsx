import React from "react";
import Link from "next/link";
import { useAuth } from "@store/index";
import { IUnit } from "@interfaces/unit.interface";
import { Modal, ModalHeader, ModalContent } from "@components/FormElements/Modal";

interface UnitDetailsModalProps {
  unit: IUnit | null;
  visible: boolean;
  onClose: () => void;
}

export function UnitDetailsModal({ unit, visible, onClose }: UnitDetailsModalProps) {
  const { client } = useAuth();
  const formatCurrency = (amountInCents: number, currency: string = "NGN") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(amountInCents / 100);
  };

  if (!unit) return null;

  const unitDetails = [
    {
      label: "Unit Number",
      value: unit.unitNumber,
      icon: "bx-hash",
      show: true,
    },
    {
      label: "Floor",
      value: unit.floor || 1,
      icon: "bx-layer",
      show: true,
    },
    {
      label: "Unit Type",
      value: unit.unitType?.replace(/_/g, " "),
      icon: "bx-category",
      show: true,
    },
    {
      label: "Status",
      value: <span className={`badge ${unit.status === "occupied" ? "success" : "default"}`} style={{ textTransform: "capitalize" }}>{unit.status}</span>,
      icon: "bx-info-circle",
      show: true,
    },
    {
      label: "Monthly Rent",
      value: formatCurrency(unit.fees?.rentAmount || 0, unit.fees?.currency),
      icon: "bx-dollar-circle",
      show: true,
    },
    {
      label: "Bedrooms",
      value: unit.specifications?.bedrooms || "N/A",
      icon: "bx-bed",
      show: unit.specifications?.bedrooms,
    },
    {
      label: "Bathrooms",
      value: unit.specifications?.bathrooms || "N/A",
      icon: "bx-bath",
      show: unit.specifications?.bathrooms,
    },
    {
      label: "Square Feet",
      value: `${unit.specifications?.squareFeet || unit.specifications?.totalArea || "N/A"} sq ft`,
      icon: "bx-area",
      show: unit.specifications?.squareFeet || unit.specifications?.totalArea,
    },
  ];

  return (
    <Modal isOpen={visible} onClose={onClose} size="medium">
      <ModalHeader title={`Unit ${unit.unitNumber} Details`} onClose={onClose} />
      <ModalContent>
        <div className="user-detail-tab" style={{ padding: "1rem 0" }}>
          <div className="metrics-grid cols-2">
            {unitDetails.filter(detail => detail.show).map((detail, index) => (
              <div key={index} className="metric-card">
                <span className="metric-value">{detail.value}</span>
                <span className="metric-label">
                  {detail.icon && <i className={`bx ${detail.icon}`} style={{ marginRight: "0.25rem" }}></i>}
                  {detail.label}
                </span>
              </div>
            ))}
          </div>

          {(() => {
            const lease = unit.currentLease;
            const tenant = lease && typeof lease === 'object' && 'tenantId' in lease ? lease.tenantId : null;

            if (lease && tenant && typeof tenant === 'object' && 'uid' in tenant && unit.status === "occupied") {
              return (
                <div style={{ marginTop: "1.5rem", paddingTop: "1.5rem", borderTop: "1px solid var(--border-color)" }}>
                  <h4 className="detail-section-title" style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>Active Lease</h4>
                  <Link
                    href={`/users/${client?.cuid}/tenants/${tenant.uid}`}
                    className="metric-card"
                    style={{
                      display: "block",
                      textDecoration: "none",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                      background: "linear-gradient(135deg, #124e66 0%, #1a6a8a 100%)",
                      color: "white",
                      position: "relative",
                      overflow: "hidden"
                    }}
                    onClick={onClose}
                  >
                    <div style={{
                      position: "absolute",
                      top: "0.5rem",
                      right: "0.5rem",
                      opacity: 0.15,
                      fontSize: "3rem"
                    }}>
                      <i className="bx bx-file-blank"></i>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", position: "relative", zIndex: 1 }}>
                      <div>
                        <span className="metric-value" style={{ color: "white", fontSize: "1.2rem" }}>
                          <i className="bx bx-file" style={{ marginRight: "0.5rem" }}></i>
                          View Lease Details
                        </span>
                        <span className="metric-label" style={{ color: "rgba(255,255,255,0.9)" }}>
                          {`${tenant.personalInfo?.firstName || ''} ${tenant.personalInfo?.lastName || ''}`.trim() || tenant.userId}
                        </span>
                      </div>
                      <i className="bx bx-right-arrow-alt" style={{ fontSize: "2rem", color: "rgba(255,255,255,0.8)" }}></i>
                    </div>
                  </Link>
                </div>
              );
            }
            return null;
          })()}
        </div>
      </ModalContent>
    </Modal>
  );
}

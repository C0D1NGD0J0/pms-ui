"use client";
import React from "react";
import Link from "next/link";
import { useAuth } from "@store/index";
import { Icon } from "@components/Icon";
import { Card } from "@components/Cards";
import { useRouter } from "next/navigation";
import { IUnit } from "@interfaces/unit.interface";
import {
  ModalContent,
  ModalHeader,
  Modal,
} from "@components/FormElements/Modal";

interface UnitDetailsModalProps {
  unit: IUnit | null;
  visible: boolean;
  onClose: () => void;
  pid?: string;
}

export function UnitDetailsModal({
  unit,
  visible,
  onClose,
  pid,
}: UnitDetailsModalProps) {
  const { client } = useAuth();
  const router = useRouter();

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
    { label: "Floor", value: unit.floor || 1, icon: "bx-layer", show: true },
    {
      label: "Unit Type",
      value: unit.unitType?.replace(/_/g, " "),
      icon: "bx-category",
      show: true,
    },
    {
      label: "Status",
      value: (
        <span
          className={`badge ${unit.status === "occupied" ? "success" : "default"}`}
        >
          {unit.status?.toUpperCase()}
        </span>
      ),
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
      // 0 is a studio, not a missing value
      value: unit.specifications?.bedrooms ?? "N/A",
      icon: "bx-bed",
      show: unit.specifications?.bedrooms != null,
    },
    {
      label: "Bathrooms",
      value: unit.specifications?.bathrooms || "N/A",
      icon: "bx-bath",
      show: unit.specifications?.bathrooms,
    },
    {
      label: "Square Feet",
      value: `${unit.specifications?.totalArea || "N/A"} sq ft`,
      icon: "bx-area",
      show: unit.specifications?.totalArea,
    },
  ];

  const lease = unit.currentLease;
  const leaseTenant =
    lease && typeof lease === "object" && "tenantId" in lease
      ? lease.tenantId
      : null;
  const activeLease =
    leaseTenant &&
    typeof leaseTenant === "object" &&
    "uid" in leaseTenant &&
    unit.status === "occupied"
      ? leaseTenant
      : null;

  const tenantName = activeLease
    ? `${activeLease.personalInfo?.firstName || ""} ${activeLease.personalInfo?.lastName || ""}`.trim() ||
      activeLease.userId
    : null;

  return (
    <Modal isOpen={visible} onClose={onClose} size="medium">
      <ModalHeader
        title={`Unit ${unit.unitNumber} Details`}
        onClose={onClose}
      />
      <ModalContent>
        <div className="user-detail-tab">
          <div className="metrics-grid cols-2">
            {unitDetails
              .filter((detail) => detail.show)
              .map((detail, index) => (
                <div key={index} className="metric-card">
                  <span className="metric-value">{detail.value}</span>
                  <span className="metric-label">
                    <i className={`bx ${detail.icon}`}></i>
                    {detail.label}
                  </span>
                </div>
              ))}
          </div>

          {activeLease && tenantName && (
            <div className="unit-detail-modal__lease-card">
              <h4 className="detail-section-title">Active Lease</h4>
              <Card
                label={tenantName}
                value="View Lease Details"
                icon={<Icon name="bx-file" />}
                onClick={() => {
                  router.push(
                    `/users/${client?.cuid}/tenants/${activeLease.uid}`
                  );
                  onClose();
                }}
              />
            </div>
          )}

          {pid && unit?.puid && (
            <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
              <Link
                href={`/properties/${client?.cuid}/${pid}/units/${unit.puid}`}
                className="btn btn-outline btn-sm"
                onClick={onClose}
              >
                <Icon name="bx-expand-alt" /> View Full Details
              </Link>
            </div>
          )}
        </div>
      </ModalContent>
    </Modal>
  );
}

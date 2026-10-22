"use client";
import React, { useState } from "react";
import { Panel } from "@components/Panel";
import { Table } from "@components/Table";
import { ILease, IUnit } from "@interfaces/unit.interface";
import { IPropertyDocument } from "@interfaces/property.interface";
import {
  ModalContent,
  ModalHeader,
  Modal,
} from "@components/FormElements/Modal";

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "all" },
  { label: "Available", value: "available" },
  { label: "Occupied", value: "occupied" },
  { label: "Maintenance", value: "maintenance" },
  { label: "Reserved", value: "reserved" },
  { label: "Inactive", value: "inactive" },
];

interface AllUnitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  units: IUnit[];
  isLoading: boolean;
  unitsStats: IPropertyDocument["unitInfo"];
  onUnitClick: (unit: IUnit) => void;
  hideFinancials?: boolean;
}

export function AllUnitsModal({
  isOpen,
  onClose,
  units,
  isLoading,
  unitsStats,
  onUnitClick,
  hideFinancials = false,
}: AllUnitsModalProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = units.filter((u) => {
    const matchStatus = statusFilter === "all" || u.status === statusFilter;
    const matchSearch = u.unitNumber
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const formatRent = (unit: IUnit) => {
    const lease =
      unit.currentLease && typeof unit.currentLease === "object"
        ? (unit.currentLease as ILease)
        : null;
    const amountInCents = lease?.fees?.rentAmount ?? unit.fees?.rentAmount ?? 0;
    const currency = lease?.fees?.currency ?? unit.fees?.currency ?? "USD";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(amountInCents / 100);
  };

  const formatSpecs = (unit: IUnit) => {
    const parts: string[] = [];
    // 0 is a studio, not a missing value
    if (unit.specifications?.bedrooms != null)
      parts.push(`${unit.specifications.bedrooms}bd`);
    if (unit.specifications?.bathrooms)
      parts.push(`${unit.specifications.bathrooms}ba`);
    return parts.join(" · ") || "—";
  };

  const columns = [
    {
      title: "Unit #",
      dataIndex: "unitNumber",
      key: "unitNumber",
      render: (_: unknown, r: IUnit) => (
        <div>
          <div className="table-primary-text">Unit {r.unitNumber}</div>
          <div className="table-secondary-text">Floor {r.floor ?? 1}</div>
        </div>
      ),
    },
    {
      title: "Type",
      dataIndex: "unitType",
      key: "unitType",
      render: (_: unknown, r: IUnit) => (
        <div className="table-secondary-text">
          {r.unitType?.replace(/_/g, " ") ?? "—"}
        </div>
      ),
    },
    { title: "Status", dataIndex: "status", key: "status", isStatus: true },
    {
      title: "Beds · Baths",
      dataIndex: "specifications",
      key: "specs",
      render: (_: unknown, r: IUnit) => (
        <div className="table-secondary-text">{formatSpecs(r)}</div>
      ),
    },
    {
      title: "Sq ft",
      dataIndex: "specifications",
      key: "area",
      render: (_: unknown, r: IUnit) => (
        <div className="table-secondary-text">
          {r.specifications?.totalArea ?? "—"}
        </div>
      ),
    },
    {
      title: "Rent / mo",
      dataIndex: "fees",
      key: "rent",
      render: (_: unknown, r: IUnit) => (
        <div className="table-primary-text">{formatRent(r)}</div>
      ),
    },
  ];

  const visibleColumns = hideFinancials
    ? columns.filter((c) => c.key !== "rent")
    : columns;

  const total = unitsStats?.currentUnits ?? units.length;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="large">
      <ModalHeader title={`All Units (${total})`} onClose={onClose} />
      <ModalContent>
        <div className="panels">
          <Panel variant="alt-2">
            <Table
              columns={visibleColumns}
              dataSource={filtered}
              loading={isLoading}
              rowKey="puid"
              pagination={false}
              tableVariant="alt-2"
              withHeader
              searchOpts={{
                isVisible: true,
                placeholder: "Search by unit number...",
                value: search,
                onChange: (e) => setSearch(e.target.value),
              }}
              filterOpts={{
                isVisible: true,
                value: statusFilter,
                options: STATUS_OPTIONS,
                onFilterChange: setStatusFilter,
                filterPlaceholder: "Filter by status",
              }}
              antTableProps={{
                onRow: (record) => ({
                  onClick: () => {
                    onClose();
                    onUnitClick(record as IUnit);
                  },
                  style: { cursor: "pointer" },
                }),
              }}
            />
          </Panel>
        </div>
      </ModalContent>
    </Modal>
  );
}

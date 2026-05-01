"use client";
import React from "react";
import Image from "next/image";
import { Table } from "@components/Table";
import { IUnit } from "@interfaces/unit.interface";

interface UnitInspectionsTabProps {
  unit: IUnit;
}

const inspectionStatusBadge = (status: string) => {
  switch (status?.toLowerCase()) {
    case "passed":
      return "success";
    case "failed":
      return "danger";
    case "in_progress":
      return "warning";
    default:
      return "default";
  }
};

const formatDate = (date: string | Date | undefined) => {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export function UnitInspectionsTab({ unit }: UnitInspectionsTabProps) {
  const inspections: any[] = (unit as any).inspections || [];
  const photos: any[] = (unit as any).media?.photos || [];

  const inspectionColumns = [
    {
      title: "Date",
      dataIndex: "inspectionDate",
      key: "date",
      render: (_: unknown, r: any) => (
        <div className="table-secondary-text">
          {formatDate(r.inspectionDate)}
        </div>
      ),
    },
    {
      title: "Inspector",
      dataIndex: "inspector",
      key: "inspector",
      render: (_: unknown, r: any) => (
        <div className="table-primary-text">{r.inspector?.name || "N/A"}</div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (_: unknown, r: any) => (
        <span className={`badge ${inspectionStatusBadge(r.status)}`}>
          {r.status?.replace(/_/g, " ").toUpperCase()}
        </span>
      ),
    },
    {
      title: "Notes",
      dataIndex: "notes",
      key: "notes",
      render: (_: unknown, r: any) => (
        <div className="table-secondary-text">{r.notes || "—"}</div>
      ),
    },
  ];

  return (
    <div className="user-detail-tab">
      <h4 className="detail-section-title">Inspection Records</h4>
      {inspections.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <i className="bx bx-clipboard"></i>
          </div>
          <p className="empty-state__description">
            No inspections recorded for this unit.
          </p>
        </div>
      ) : (
        <Table
          columns={inspectionColumns}
          dataSource={inspections}
          rowKey="_id"
          pagination={false}
          tableVariant="alt-2"
        />
      )}

      <h4 className="detail-section-title">Photos</h4>
      {photos.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <i className="bx bx-image"></i>
          </div>
          <p className="empty-state__description">
            No photos uploaded for this unit.
          </p>
        </div>
      ) : (
        <div className="unit-detail-modal__amenities-grid">
          {photos.map((photo: any, index: number) => (
            <div key={photo._id || index} className="metric-card">
              <Image
                src={photo.url}
                alt={photo.caption || `Unit photo ${index + 1}`}
                width={300}
                height={200}
              />
              {photo.isPrimary && (
                <span className="badge primary">Primary</span>
              )}
              {photo.caption && (
                <p className="table-secondary-text">{photo.caption}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@components/EmptyState";
import { MaintenanceRecord, MaintenanceTable } from "@components/Property";

interface MaintenanceLogTabProps {
  cuid: string;
  maintenanceHistory?: Record<string, unknown>[];
}

export function MaintenanceLogTab({
  cuid,
  maintenanceHistory,
}: MaintenanceLogTabProps) {
  const router = useRouter();

  const records: MaintenanceRecord[] = (maintenanceHistory ?? []).map((r) => ({
    id: ((r.mruid ?? r._id ?? r.id) as string) || "",
    date: r.createdAt
      ? new Date(r.createdAt as string).toLocaleDateString()
      : "—",
    issue: (r.title as string) ?? "Untitled",
    priority: (r.priority as string) ?? "medium",
    status: (r.status as string) ?? "open",
    cost: r.estimatedCost ? `$${Number(r.estimatedCost).toFixed(2)}` : "—",
    contractor:
      r.assignedVendor && typeof r.assignedVendor === "object"
        ? (((r.assignedVendor as Record<string, unknown>)
            .businessName as string) ?? "—")
        : "—",
  }));

  const handleViewDetails = (id: string) => {
    router.push(`/service_requests/${cuid}/${id}`);
  };

  if (records.length === 0) {
    return (
      <EmptyState
        type="info"
        title="No Maintenance Records"
        description="No maintenance requests have been logged for this property yet."
      />
    );
  }

  return (
    <MaintenanceTable
      viewType="landlord"
      data={records}
      onViewDetails={handleViewDetails}
    />
  );
}

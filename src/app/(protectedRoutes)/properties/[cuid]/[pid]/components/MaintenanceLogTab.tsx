"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Loading } from "@components/Loading";
import { formatDate } from "@utils/dateFormatter";
import { EmptyState } from "@components/EmptyState";
import { centsToDollars } from "@utils/currencyMapper";
import { MaintenanceRecord, MaintenanceTable } from "@components/Property";

import { usePropertyData } from "../../hooks";

interface MaintenanceLogTabProps {
  cuid: string;
  pid: string;
}

export function MaintenanceLogTab({ cuid, pid }: MaintenanceLogTabProps) {
  const router = useRouter();
  const { data, isFetching } = usePropertyData(pid, ["maintenance"]);

  const maintenanceHistory = data?.maintenanceHistory;

  const requestsWithMruid = (maintenanceHistory ?? []).filter(
    (r) => typeof r.mruid === "string" && !!r.mruid
  );

  const records: MaintenanceRecord[] = requestsWithMruid.map((r) => ({
    id: r.mruid as string,
    date: r.createdAt
      ? formatDate(r.createdAt as string, { displayFormat: "shortMonth" })
      : "—",
    issue: (r.title as string) ?? "Untitled",
    priority: (r.priority as string) ?? "medium",
    status: (r.status as string) ?? "open",
    cost: (() => {
      const invoice = r.invoiceId as Record<string, unknown> | undefined;
      const workOrder = r.workOrder as Record<string, unknown> | undefined;
      // Use invoice amount for completed jobs, otherwise work order estimate
      const amountCents = (
        r.status === "completed" && invoice && typeof invoice === "object"
          ? invoice.amountInCents
          : workOrder?.estimatedCostInCents
      ) as number | undefined;
      if (!amountCents) return "—";
      return centsToDollars(amountCents);
    })(),
    contractor: (() => {
      const vendor = (r.vendorId ?? r.assignedVendor) as
        | Record<string, unknown>
        | undefined;
      if (!vendor || typeof vendor !== "object") return "—";
      const profile = vendor.profile as Record<string, unknown> | undefined;
      const info = profile?.personalInfo as Record<string, unknown> | undefined;
      if (info?.firstName)
        return `${info.firstName} ${info.lastName ?? ""}`.trim();
      return (vendor.businessName as string) ?? "—";
    })(),
  }));

  const handleViewDetails = (id: string) => {
    router.push(`/service_requests/${cuid}/${id}`);
  };

  if (isFetching && records.length === 0) {
    return <Loading size="bar" />;
  }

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

"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";

export interface AssignmentRow {
  mruid: string;
  cuid: string;
  title: string;
  status: string;
  priority: string;
  category: string;
  propertyAddress: string;
  technicianName: string;
  technicianEmail?: string;
  createdAt: string;
}

export function useVendorJobsLogic(cuid: string, uid: string) {
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, { vendorUid: uid }),
    queryFn: () =>
      maintenanceService.listRequests(cuid, { vendorUid: uid, limit: 100 }),
  });

  const allRows = useMemo<AssignmentRow[]>(
    () =>
      (data?.data?.items ?? []).map((r) => ({
        mruid: r.mruid,
        cuid: r.cuid,
        title: r.title,
        status: r.status,
        priority: r.priority,
        category: r.category,
        propertyAddress:
          r.propertyId?.address?.fullAddress ?? r.propertyId?.title ?? "—",
        technicianName: r.assignedTechnician?.name ?? "",
        technicianEmail: r.assignedTechnician?.email,
        createdAt: r.createdAt,
      })),
    [data]
  );

  const rows = useMemo(
    () =>
      statusFilter
        ? allRows.filter((r) => r.status === statusFilter)
        : allRows,
    [allRows, statusFilter]
  );

  return { rows, isLoading, statusFilter, setStatusFilter };
}

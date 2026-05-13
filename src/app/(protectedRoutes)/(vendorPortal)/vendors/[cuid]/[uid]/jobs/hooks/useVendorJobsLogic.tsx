"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { MAINTENANCE_QUERY_KEYS } from "@utils/constants";
import { maintenanceService } from "@services/maintenance";

export interface AssignmentRow {
  mruid: string;
  cuid: string;
  title: string;
  status: string;
  propertyAddress: string;
  technicianName: string;
  technicianEmail?: string;
}

export function useVendorJobsLogic(cuid: string, uid: string) {
  const { data, isLoading } = useQuery({
    enabled: !!cuid && !!uid,
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, { vendorUid: uid }),
    queryFn: () =>
      maintenanceService.listRequests(cuid, { vendorUid: uid, limit: 200 }),
  });

  const rows = useMemo<AssignmentRow[]>(
    () =>
      (data?.data?.items ?? []).map((r) => ({
        mruid: r.mruid,
        cuid: r.cuid,
        title: r.title,
        status: r.status,
        propertyAddress:
          r.propertyId?.address?.fullAddress ?? r.propertyId?.title ?? "—",
        technicianName: r.assignedTechnician?.name ?? "",
        technicianEmail: r.assignedTechnician?.email,
      })),
    [data]
  );

  return { rows, isLoading };
}

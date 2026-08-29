"use client";

import { TourId } from "@src/tours";
import { useTour } from "@hooks/useTour";
import { useState, useMemo } from "react";
import { useAuth } from "@store/auth.store";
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
  technicianUserId?: string; // MongoDB _id of the assigned technician
  createdAt: string;
}

export function useVendorJobsLogic(cuid: string, uid: string) {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState("");

  const isPrimaryVendor = user?.vendorInfo?.isPrimaryVendor ?? true;
  const techSub = user?.sub;

  // Primary vendor: all org jobs; team member: only jobs assigned to them personally
  const queryParams = isPrimaryVendor
    ? { vendorUid: uid }
    : { assignedTechnicianSub: techSub };

  const queryFn = isPrimaryVendor
    ? () =>
        maintenanceService.listRequests(cuid, { vendorUid: uid, limit: 100 })
    : () =>
        maintenanceService.listRequests(cuid, {
          assignedTechnicianSub: techSub,
          limit: 100,
        });

  const { data, isLoading } = useQuery({
    // For team members: delay until the auth store has resolved so techSub is defined
    // and assignedTechnicianSub is actually sent in the request.
    enabled: !!cuid && !!uid && (isPrimaryVendor || !!techSub),
    queryKey: MAINTENANCE_QUERY_KEYS.getRequests(cuid, queryParams),
    queryFn,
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
        technicianUserId: r.assignedTechnician?.userId,
        createdAt: r.createdAt,
      })),
    [data]
  );

  const rows = useMemo(() => {
    // For team members, always guard client-side: only show MRs where they are
    // the assigned technician, regardless of what the backend returned.
    const scopedRows =
      !isPrimaryVendor && techSub
        ? allRows.filter((r) => r.technicianUserId === techSub)
        : allRows;

    return statusFilter
      ? scopedRows.filter((r) => r.status === statusFilter)
      : scopedRows;
  }, [allRows, statusFilter, isPrimaryVendor, techSub]);

  useTour(TourId.VENDOR_JOBS, { waitForSelector: ".page-header" });

  return { rows, isLoading, statusFilter, setStatusFilter, isPrimaryVendor };
}

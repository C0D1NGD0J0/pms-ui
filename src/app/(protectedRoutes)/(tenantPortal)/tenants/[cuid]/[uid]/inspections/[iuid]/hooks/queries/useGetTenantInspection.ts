import { useQuery } from "@tanstack/react-query";
import { buildMockRooms } from "@components/Inspection";
import {
  InspectionStatus,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

// TODO: Remove mock — replace queryFn with inspectionService.getInspection(cuid, iuid)
function buildMockTenantInspection(cuid: string, iuid: string): IInspection {
  return {
    _id: "mock-1",
    iuid,
    cuid,
    type: InspectionType.MOVE_IN,
    status: InspectionStatus.SCHEDULED,
    scheduledDate: "2026-07-20T10:00:00Z",
    overallCondition: undefined,
    overallNotes: { text: "" },
    rooms: buildMockRooms(),
    media: [],
    createdBy: "staff-1",
    createdAt: "2026-07-10T08:00:00Z",
    updatedAt: "2026-07-10T08:00:00Z",
    leaseId: {
      _id: "lease-1",
      propertyUnitId: { _id: "u1", unitNumber: "2B" },
    },
    propertyId: {
      _id: "prop-1",
      pid: "prop-1",
      title: "Oakwood Apartments",
      address: { street: "123 Oak St" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "James",
      lastName: "Carter",
      email: "james@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "John",
      lastName: "Smith",
      email: "john@example.com",
    },
  };
}

export const useGetTenantInspection = (cuid: string, iuid: string) => {
  return useQuery({
    queryKey: ["inspection", cuid, iuid],
    queryFn: async () => {
      // TODO: Replace with inspectionService.getInspection(cuid, iuid)
      return buildMockTenantInspection(cuid, iuid);
    },
    enabled: !!cuid && !!iuid,
  });
};

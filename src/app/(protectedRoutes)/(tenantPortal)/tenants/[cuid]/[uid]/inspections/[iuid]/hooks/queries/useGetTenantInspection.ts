import { useQuery } from "@tanstack/react-query";
import { buildMockRooms } from "@components/Inspection";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

// Toggle this to preview different modes:
// "fill"     → move_in + scheduled (editable form)
// "review"   → move_out + submitted (acknowledge/dispute panel)
// "disputed" → move_out + disputed (read-only with dispute notes)
// "approved" → move_in + approved (read-only)
const MOCK_MODE: "fill" | "review" | "disputed" | "approved" = "fill";

const MOCK_CONFIGS = {
  fill: {
    type: InspectionType.MOVE_IN,
    status: InspectionStatus.SCHEDULED,
    overallCondition: undefined as ConditionRating | undefined,
    overallNotes: { text: "" },
    disputeNotes: undefined,
    refundInfo: undefined as
      | { amount: number; isRefunded: boolean }
      | undefined,
    completedDate: undefined,
    submittedAt: undefined,
    approvedAt: undefined,
  },
  review: {
    type: InspectionType.MOVE_OUT,
    status: InspectionStatus.SUBMITTED,
    overallCondition: ConditionRating.GOOD,
    overallNotes: {
      text: "Property is in good overall condition. Minor wear noted in kitchen countertops and bathroom grout.",
    },
    disputeNotes: undefined,
    refundInfo: { amount: 2400, isRefunded: false },
    completedDate: "2026-07-20T14:00:00Z",
    submittedAt: "2026-07-20T14:30:00Z",
    approvedAt: undefined,
  },
  disputed: {
    type: InspectionType.MOVE_OUT,
    status: InspectionStatus.DISPUTED,
    overallCondition: ConditionRating.FAIR,
    overallNotes: {
      text: "Unit shows significant wear in kitchen and bathroom areas. Countertop damage near sink, grout deterioration around tub.",
    },
    disputeNotes: {
      text: "I disagree with the kitchen condition rating. The countertop damage near the sink was pre-existing when I moved in — this was documented in my move-in inspection photos. The bathroom grout was also already in poor condition at move-in.",
    },
    refundInfo: { amount: 2400, isRefunded: false },
    completedDate: "2026-07-18T15:00:00Z",
    submittedAt: "2026-07-18T15:30:00Z",
    approvedAt: undefined,
  },
  approved: {
    type: InspectionType.MOVE_IN,
    status: InspectionStatus.APPROVED,
    overallCondition: ConditionRating.GOOD,
    overallNotes: {
      text: "Property is in good overall condition. All appliances functional. Minor closet door adjustment needed in Bedroom 1.",
    },
    disputeNotes: undefined,
    refundInfo: undefined,
    completedDate: "2026-07-20T12:00:00Z",
    submittedAt: "2026-07-20T12:30:00Z",
    approvedAt: "2026-07-21T09:00:00Z",
  },
};

function buildMockTenantInspection(cuid: string, iuid: string): IInspection {
  const cfg = MOCK_CONFIGS[MOCK_MODE];
  return {
    _id: "mock-1",
    iuid,
    cuid,
    type: cfg.type,
    status: cfg.status,
    scheduledDate: "2026-07-20T10:00:00Z",
    completedDate: cfg.completedDate,
    submittedAt: cfg.submittedAt,
    approvedAt: cfg.approvedAt,
    overallCondition: cfg.overallCondition,
    overallNotes: cfg.overallNotes,
    disputeNotes: cfg.disputeNotes,
    refundInfo: cfg.refundInfo,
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

import { useQuery } from "@tanstack/react-query";
import {
  InspectionStatus,
  ConditionRating,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";

function buildMockInspection(cuid: string, iuid: string): IInspection {
  return {
    _id: "detail-1",
    iuid,
    cuid,
    type: InspectionType.MOVE_OUT,
    status: InspectionStatus.SUBMITTED,
    scheduledDate: "2026-07-14T10:00:00Z",
    completedDate: "2026-07-14T14:30:00Z",
    submittedAt: "2026-07-14T15:00:00Z",
    overallCondition: ConditionRating.GOOD,
    overallNotes: {
      text: "Property is in good overall condition. Minor wear noted in kitchen and bathroom. All appliances functional.",
      html: "Property is in good overall condition. Minor wear noted in kitchen and bathroom. All appliances functional.",
    },
    refundInfo: {
      amount: 2400,
      isRefunded: false,
    },
    rooms: [
      {
        name: "Living Room",
        condition: ConditionRating.EXCELLENT,
        notes: {
          text: "Walls and flooring in excellent condition. No marks or damage.",
          html: "Walls and flooring in excellent condition. No marks or damage.",
        },
        items: [
          { name: "Walls", condition: ConditionRating.EXCELLENT },
          { name: "Flooring", condition: ConditionRating.EXCELLENT },
          { name: "Windows", condition: ConditionRating.GOOD },
          { name: "Light Fixtures", condition: ConditionRating.EXCELLENT },
          { name: "Outlets", condition: ConditionRating.GOOD },
        ],
        media: [],
      },
      {
        name: "Kitchen",
        condition: ConditionRating.GOOD,
        notes: {
          text: "Minor wear on countertop near sink. All appliances working.",
          html: "Minor wear on countertop near sink. All appliances working.",
        },
        items: [
          { name: "Countertops", condition: ConditionRating.FAIR },
          { name: "Cabinets", condition: ConditionRating.GOOD },
          { name: "Sink", condition: ConditionRating.GOOD },
          { name: "Appliances", condition: ConditionRating.GOOD },
          { name: "Flooring", condition: ConditionRating.GOOD },
          { name: "Backsplash", condition: ConditionRating.EXCELLENT },
        ],
        media: [],
      },
      {
        name: "Bathroom",
        condition: ConditionRating.FAIR,
        notes: {
          text: "Grout needs attention around tub. Faucet has minor drip.",
          html: "Grout needs attention around tub. Faucet has minor drip.",
        },
        items: [
          { name: "Toilet", condition: ConditionRating.GOOD },
          { name: "Sink/Vanity", condition: ConditionRating.GOOD },
          { name: "Tub/Shower", condition: ConditionRating.FAIR },
          { name: "Tile", condition: ConditionRating.FAIR },
          { name: "Mirror", condition: ConditionRating.EXCELLENT },
        ],
        media: [],
      },
      {
        name: "Bedroom",
        condition: ConditionRating.GOOD,
        notes: {
          text: "Closet door slightly off track. Otherwise in good shape.",
          html: "Closet door slightly off track. Otherwise in good shape.",
        },
        items: [
          { name: "Walls", condition: ConditionRating.GOOD },
          { name: "Flooring", condition: ConditionRating.GOOD },
          { name: "Closet", condition: ConditionRating.FAIR },
          { name: "Windows", condition: ConditionRating.EXCELLENT },
          { name: "Light Fixtures", condition: ConditionRating.GOOD },
        ],
        media: [],
      },
    ],
    media: [],
    createdBy: "staff-1",
    createdAt: "2026-07-10T08:00:00Z",
    updatedAt: "2026-07-14T15:00:00Z",
    propertyId: {
      _id: "prop-1",
      pid: "prop-1",
      title: "Oakwood Apartments",
      address: { fullAddress: "123 Oak Street" },
    },
    leaseId: {
      _id: "lease-1",
      propertyUnitId: { _id: "unit-1", unitNumber: "2B" },
    },
    inspectorId: {
      _id: "staff-1",
      firstName: "James",
      lastName: "Carter",
      email: "james.carter@example.com",
    },
    tenantId: {
      _id: "tenant-1",
      firstName: "John",
      lastName: "Smith",
      email: "john.smith@example.com",
    },
  };
}

export const useGetInspection = (cuid: string, iuid: string) => {
  return useQuery({
    queryKey: ["inspection", cuid, iuid],
    queryFn: async () => {
      // TODO: Replace with inspectionService.getInspection(cuid, iuid)
      return buildMockInspection(cuid, iuid);
    },
    enabled: !!cuid && !!iuid,
  });
};

import {
  InspectionStatus,
  InspectionType,
  IInspection,
} from "@interfaces/inspection.interface";
import { getActionForInspection } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/hooks/useTenantInspectionListLogic";

describe("getActionForInspection", () => {
  const baseInspection: Partial<IInspection> = {
    _id: "1",
    iuid: "ins-001",
    cuid: "client-1",
    rooms: [],
    media: [],
    scheduledDate: "2026-07-20T10:00:00Z",
    createdBy: "staff-1",
    createdAt: "2026-07-10T08:00:00Z",
    updatedAt: "2026-07-10T08:00:00Z",
  };

  it("returns 'Start Inspection' for move_in + scheduled", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.SCHEDULED,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("Start Inspection");
    expect(action.variant).toBe("primary");
  });

  it("returns 'Review & Respond' for move_out + submitted", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_OUT,
      status: InspectionStatus.SUBMITTED,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("Review & Respond");
    expect(action.variant).toBe("warning");
  });

  it("returns 'View' for move_in + approved", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.APPROVED,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for routine + any status", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.ROUTINE,
      status: InspectionStatus.SUBMITTED,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for move_out + approved", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_OUT,
      status: InspectionStatus.APPROVED,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for move_in + in_progress", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.IN_PROGRESS,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for move_out + disputed", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_OUT,
      status: InspectionStatus.DISPUTED,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for cancelled inspections", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.CANCELLED,
    } as IInspection;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });
});

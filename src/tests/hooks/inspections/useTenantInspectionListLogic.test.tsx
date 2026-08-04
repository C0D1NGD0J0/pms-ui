import {
  IInspectionListItem,
  InspectionStatus,
  InspectionType,
} from "@interfaces/inspection.interface";
import { getActionForInspection } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/hooks/useTenantInspectionListLogic";

describe("getActionForInspection", () => {
  const baseInspection: Partial<IInspectionListItem> = {
    iuid: "ins-001",
    scheduledDate: "2026-07-20T10:00:00Z",
    propertyName: "Test Property",
    unitNumber: "101",
    tenantName: "John Smith",
    inspectorName: "James Carter",
  };

  it("returns 'Start Inspection' for move_in + scheduled", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.SCHEDULED,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("Start Inspection");
    expect(action.variant).toBe("primary");
  });

  it("returns 'Review & Respond' for move_out + submitted", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_OUT,
      status: InspectionStatus.SUBMITTED,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("Review & Respond");
    expect(action.variant).toBe("warning");
  });

  it("returns 'View' for move_in + approved", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.APPROVED,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for routine + any status", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.ROUTINE,
      status: InspectionStatus.SUBMITTED,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for move_out + approved", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_OUT,
      status: InspectionStatus.APPROVED,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for move_in + in_progress", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.IN_PROGRESS,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for move_out + disputed", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_OUT,
      status: InspectionStatus.DISPUTED,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });

  it("returns 'View' for cancelled inspections", () => {
    const inspection = {
      ...baseInspection,
      type: InspectionType.MOVE_IN,
      status: InspectionStatus.CANCELLED,
    } as IInspectionListItem;

    const action = getActionForInspection(inspection);

    expect(action.label).toBe("View");
    expect(action.variant).toBe("outline");
  });
});

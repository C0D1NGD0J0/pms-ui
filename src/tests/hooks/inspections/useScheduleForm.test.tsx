import { renderHook, act } from "@testing-library/react";
import { useScheduleForm } from "@app/(protectedRoutes)/inspections/[cuid]/hooks/forms/useScheduleForm";

describe("useScheduleForm", () => {
  it("returns form with initial values", () => {
    const { result } = renderHook(() => useScheduleForm());

    expect(result.current.form.values).toEqual({
      type: "",
      leaseId: "",
      scheduledDate: "",
      inspectorId: "",
      notes: "",
      refundDeposit: false,
    });
  });

  it("form validates required fields", () => {
    const { result } = renderHook(() => useScheduleForm());

    act(() => {
      result.current.form.validate();
    });

    expect(result.current.form.errors).toHaveProperty("type");
    expect(result.current.form.errors).toHaveProperty("leaseId");
    expect(result.current.form.errors).toHaveProperty("scheduledDate");
  });

  it("selectedLeaseInfo returns lease info when a lease is selected", () => {
    const { result } = renderHook(() => useScheduleForm());

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-10");
    });

    expect(result.current.selectedLeaseInfo).toBeDefined();
    expect(result.current.selectedLeaseInfo?.property).toBe(
      "Oakwood Apartments"
    );
    expect(result.current.selectedLeaseInfo?.tenant).toBe("John Smith");
    expect(result.current.selectedLeaseInfo?.depositAmount).toBe(2400);
  });

  it("selectedLeaseInfo is undefined when no lease is selected", () => {
    const { result } = renderHook(() => useScheduleForm());

    expect(result.current.selectedLeaseInfo).toBeUndefined();
  });

  it("resetForm clears all values", () => {
    const { result } = renderHook(() => useScheduleForm());

    act(() => {
      result.current.form.setFieldValue("type", "move_in");
      result.current.form.setFieldValue("leaseId", "lease-10");
      result.current.form.setFieldValue("scheduledDate", "2026-08-01");
      result.current.form.setFieldValue("notes", "Some notes");
    });

    expect(result.current.form.values.type).toBe("move_in");

    act(() => {
      result.current.resetForm();
    });

    expect(result.current.form.values.type).toBe("");
    expect(result.current.form.values.leaseId).toBe("");
    expect(result.current.form.values.scheduledDate).toBe("");
    expect(result.current.form.values.notes).toBe("");
  });
});

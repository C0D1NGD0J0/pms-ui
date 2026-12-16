import { renderHook, act } from "@testing-library/react";
import { useTenantDisputeForm } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/inspections/[iuid]/hooks/forms/useTenantDisputeForm";

describe("useTenantDisputeForm", () => {
  it("canSubmitResponse is true when responseType is acknowledge", () => {
    const { result } = renderHook(() => useTenantDisputeForm());

    expect(result.current.canSubmitResponse).toBe(true);
  });

  it("canSubmitResponse is false when dispute with empty notes", () => {
    const { result } = renderHook(() => useTenantDisputeForm());

    act(() => {
      result.current.form.setFieldValue("responseType", "dispute");
    });

    expect(result.current.canSubmitResponse).toBe(false);
  });

  it("canSubmitResponse is false when dispute notes under 10 chars", () => {
    const { result } = renderHook(() => useTenantDisputeForm());

    act(() => {
      result.current.form.setFieldValue("responseType", "dispute");
      result.current.form.setFieldValue("disputeNotes", "short");
    });

    expect(result.current.canSubmitResponse).toBe(false);
  });

  it("canSubmitResponse is true when dispute notes are 10+ chars", () => {
    const { result } = renderHook(() => useTenantDisputeForm());

    act(() => {
      result.current.form.setFieldValue("responseType", "dispute");
      result.current.form.setFieldValue(
        "disputeNotes",
        "I disagree with the kitchen condition rating"
      );
    });

    expect(result.current.canSubmitResponse).toBe(true);
  });

  it("canSubmitResponse is false when dispute notes exceed 2000 chars", () => {
    const { result } = renderHook(() => useTenantDisputeForm());

    act(() => {
      result.current.form.setFieldValue("responseType", "dispute");
      result.current.form.setFieldValue("disputeNotes", "x".repeat(2001));
    });

    expect(result.current.canSubmitResponse).toBe(false);
  });

  it("canSubmitResponse handles whitespace-only notes correctly", () => {
    const { result } = renderHook(() => useTenantDisputeForm());

    act(() => {
      result.current.form.setFieldValue("responseType", "dispute");
      result.current.form.setFieldValue("disputeNotes", "          ");
    });

    expect(result.current.canSubmitResponse).toBe(false);
  });
});

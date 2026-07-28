import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useScheduleForm } from "@app/(protectedRoutes)/inspections/[cuid]/hooks/forms/useScheduleForm";

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    client: { cuid: "client-1" },
  }),
}));

jest.mock("@services/lease", () => ({
  leaseService: {
    getFilteredLeases: jest.fn().mockResolvedValue({
      data: {
        items: [
          {
            _id: "lease-10",
            luid: "lease-10",
            tenantName: "John Smith",
            propertyAddress: "123 Oak St",
            unitNumber: "2B",
            fees: { securityDeposit: 2400 },
          },
        ],
      },
    }),
  },
}));

jest.mock("@services/users", () => ({
  userService: {
    getFilteredUsers: jest.fn().mockResolvedValue({
      items: [
        {
          _id: "staff-1",
          uid: "staff-1",
          firstName: "James",
          lastName: "Carter",
        },
      ],
    }),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = "QueryWrapper";
  return QueryWrapper;
};

describe("useScheduleForm", () => {
  it("returns form with initial values", () => {
    const { result } = renderHook(() => useScheduleForm(), {
      wrapper: createWrapper(),
    });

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
    const { result } = renderHook(() => useScheduleForm(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.form.validate();
    });

    expect(result.current.form.errors).toHaveProperty("type");
    expect(result.current.form.errors).toHaveProperty("leaseId");
    expect(result.current.form.errors).toHaveProperty("scheduledDate");
  });

  it("fetches lease options from API", async () => {
    const { result } = renderHook(() => useScheduleForm(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    expect(result.current.leaseOptions[0]).toHaveProperty("value");
    expect(result.current.leaseOptions[0]).toHaveProperty("label");
  });

  it("fetches inspector options from API", async () => {
    const { result } = renderHook(() => useScheduleForm(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.inspectorOptions.length).toBeGreaterThan(0);
    });

    expect(result.current.inspectorOptions[0]).toHaveProperty("value");
    expect(result.current.inspectorOptions[0]).toHaveProperty("label");
  });

  it("selectedLeaseInfo returns info when a lease is selected", async () => {
    const { result } = renderHook(() => useScheduleForm(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue(
        "leaseId",
        result.current.leaseOptions[0].value
      );
    });

    expect(result.current.selectedLeaseInfo).toBeDefined();
  });

  it("selectedLeaseInfo is undefined when no lease is selected", () => {
    const { result } = renderHook(() => useScheduleForm(), {
      wrapper: createWrapper(),
    });

    expect(result.current.selectedLeaseInfo).toBeUndefined();
  });

  it("resetForm clears all values", () => {
    const { result } = renderHook(() => useScheduleForm(), {
      wrapper: createWrapper(),
    });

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

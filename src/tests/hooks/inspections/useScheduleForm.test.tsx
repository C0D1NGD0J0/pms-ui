import React from "react";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useScheduleForm } from "@app/(protectedRoutes)/inspections/[cuid]/hooks/forms/useScheduleForm";

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    client: { cuid: "client-1" },
  }),
}));

// Ended leases relative to today, so the move-out window checks don't drift with the calendar
const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
};
const RECENTLY_TERMINATED_ON = daysAgo(5);

jest.mock("@services/lease", () => ({
  leaseService: {
    getFilteredLeases: jest.fn((_cuid: string, params: any) => {
      const status = params?.filter?.status;
      if (status === "expired") {
        return Promise.resolve({
          items: [
            {
              luid: "lease-expired-long-ago",
              status: "expired",
              propertyAddress: "9 Old Rd",
              endDate: daysAgo(60),
              startDate: daysAgo(425),
              fees: { securityDeposit: 1000 },
              property: { pid: "prop-3", name: "Old Property" },
            },
          ],
        });
      }
      if (status === "terminated") {
        return Promise.resolve({
          items: [
            {
              luid: "lease-terminated",
              status: "terminated",
              tenant: { fullName: "Sam Lee" },
              propertyAddress: "7 Pine St",
              endDate: daysAgo(-200),
              terminationDate: RECENTLY_TERMINATED_ON,
              startDate: daysAgo(165),
              fees: { securityDeposit: 1500 },
              property: { pid: "prop-4", name: "Pine Property" },
            },
          ],
        });
      }
      return Promise.resolve({
        items: [
          {
            _id: "lease-10",
            luid: "lease-10",
            tenantName: "John Smith",
            propertyAddress: "123 Oak St",
            unitNumber: "2B",
            endDate: "2027-03-31",
            startDate: "2026-04-01",
            gracePeriodDays: 7,
            fees: { securityDeposit: 2400 },
            property: {
              pid: "prop-1",
              name: "Oak Property",
              managedByUid: "staff-1",
            },
          },
          {
            _id: "lease-20",
            luid: "lease-20",
            tenantName: "Jane Doe",
            propertyAddress: "456 Elm St",
            unitNumber: "1A",
            endDate: "2026-08-20",
            startDate: "2025-09-01",
            gracePeriodDays: 5,
            fees: { securityDeposit: 1800 },
            property: {
              pid: "prop-2",
              name: "Elm Property",
              managedByUid: "staff-2",
            },
          },
          {
            // Legacy row without a public id — must never be offered by its _id
            _id: "665f1c2b9a1e4b00aaaaaaaa",
            tenantName: "No Luid",
            propertyAddress: "1 Legacy Ln",
            endDate: "2027-03-31",
            startDate: "2026-04-01",
            fees: { securityDeposit: 0 },
            property: { pid: "prop-1", name: "Oak Property" },
          },
        ],
      });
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
        {
          _id: "staff-2",
          uid: "staff-2",
          firstName: "Maria",
          lastName: "Lopez",
        },
        {
          _id: "665f1c2b9a1e4b00bbbbbbbb",
          firstName: "No",
          lastName: "Uid",
        },
      ],
    }),
  },
}));

jest.mock("@services/property", () => ({
  propertyService: {
    getClientProperties: jest.fn().mockResolvedValue({
      items: [
        {
          pid: "prop-1",
          name: "Oak Property",
          maxAllowedUnits: 4,
        },
        {
          pid: "prop-2",
          name: "Maple House",
          maxAllowedUnits: 1,
        },
      ],
    }),
  },
}));

jest.mock("@services/propertyUnit", () => ({
  propertyUnitService: {
    getPropertyUnits: jest.fn().mockResolvedValue({
      items: [
        { puid: "unit-1A", unitNumber: "1A" },
        { puid: "unit-2B", unitNumber: "2B" },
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
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    expect(result.current.form.values).toEqual({
      type: "",
      leaseId: "",
      propertyId: "",
      propertyUnitId: "",
      scheduledDate: "",
      inspectorId: "",
      notes: "",
      refundDeposit: false,
    });
  });

  it("form validates required fields", () => {
    const { result } = renderHook(() => useScheduleForm(true), {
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
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    expect(result.current.leaseOptions[0]).toHaveProperty("value");
    expect(result.current.leaseOptions[0]).toHaveProperty("label");
    expect(result.current.leaseOptions[0]).toHaveProperty("endDate");
    expect(result.current.leaseOptions[0]).toHaveProperty("gracePeriodDays");
    expect(result.current.leaseOptions[0]).toHaveProperty("managedByUid");
  });

  it("fetches inspector options from API", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.inspectorOptions.length).toBeGreaterThan(0);
    });

    expect(result.current.inspectorOptions[0]).toHaveProperty("value");
    expect(result.current.inspectorOptions[0]).toHaveProperty("label");
  });

  it("offers only leases with a luid and inspectors with a uid (never an _id)", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.inspectorOptions.length).toBeGreaterThan(0);
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    const leaseValues = result.current.leaseOptions.map((o: any) => o.value);
    const inspectorValues = result.current.inspectorOptions.map(
      (o: any) => o.value
    );
    expect(leaseValues).toContain("lease-10");
    expect(leaseValues).not.toContain("665f1c2b9a1e4b00aaaaaaaa");
    expect(leaseValues).not.toContain(undefined);
    expect(inspectorValues).toEqual(["staff-1", "staff-2"]);
  });

  it("selectedLeaseInfo returns info when a lease is selected", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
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
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    expect(result.current.selectedLeaseInfo).toBeUndefined();
  });

  it("auto-defaults inspector to property manager when lease is selected", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
      expect(result.current.inspectorOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-10");
    });

    await waitFor(() => {
      expect(result.current.form.values.inspectorId).toBe("staff-1");
    });
  });

  it("computes maxDate for move-out as endDate + gracePeriodDays", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    // Use lease-20 (endDate 2026-08-20, within 30 days) so move_out is valid
    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-20");
      result.current.form.setFieldValue("type", "move_out");
    });

    // endDate 2026-08-20 + 3 days (expiryGracePeriodDays) = 2026-08-23
    expect(result.current.maxDate).toBe("2026-08-23");
  });

  it("offers recently ended leases for a move-out only", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(
        result.current.leaseOptions.some(
          (o: any) => o.value === "lease-terminated"
        )
      ).toBe(true);
    });

    const terminated = result.current.leaseOptions.find(
      (o: any) => o.value === "lease-terminated"
    );
    expect(terminated!.label).toContain("(terminated)");

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-terminated");
    });

    expect(result.current.availableTypeOptions).toEqual([
      { value: "move_out", label: "Move-Out" },
    ]);
  });

  it("leaves out leases that ended more than 30 days ago", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(
        result.current.leaseOptions.some(
          (o: any) => o.value === "lease-terminated"
        )
      ).toBe(true);
    });

    expect(
      result.current.leaseOptions.some(
        (o: any) => o.value === "lease-expired-long-ago"
      )
    ).toBe(false);
  });

  it("computes maxDate for an ended lease's move-out as 30 days after it ended", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(
        result.current.leaseOptions.some(
          (o: any) => o.value === "lease-terminated"
        )
      ).toBe(true);
    });

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-terminated");
      result.current.form.setFieldValue("type", "move_out");
    });

    const expected = new Date(`${RECENTLY_TERMINATED_ON}T00:00:00`);
    expected.setDate(expected.getDate() + 30);
    const pad = (n: number) => String(n).padStart(2, "0");
    expect(result.current.maxDate).toBe(
      `${expected.getFullYear()}-${pad(expected.getMonth() + 1)}-${pad(expected.getDate())}`
    );
  });

  it("computes maxDate for routine as endDate", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-10");
      result.current.form.setFieldValue("type", "routine");
    });

    expect(result.current.maxDate).toBe("2027-03-31");
  });

  it("returns null maxDate for move-in type", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-10");
      result.current.form.setFieldValue("type", "move_in");
    });

    expect(result.current.maxDate).toBeNull();
  });

  it("clears scheduledDate when it falls outside new maxDate", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-10");
      result.current.form.setFieldValue("scheduledDate", "2027-12-01");
      result.current.form.setFieldValue("type", "routine");
    });

    await waitFor(() => {
      expect(result.current.form.values.scheduledDate).toBe("");
    });
  });

  it("resetForm clears all values", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.leaseOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("leaseId", "lease-10");
    });

    act(() => {
      result.current.form.setFieldValue("type", "move_in");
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

  it("returns propertyOptions when properties are loaded", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.propertyOptions.length).toBeGreaterThan(0);
    });

    expect(result.current.propertyOptions).toEqual([
      { value: "prop-1", label: "Oak Property" },
      { value: "prop-2", label: "Maple House" },
    ]);
  });

  it("returns unitOptions when property is selected", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.propertyOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("propertyId", "prop-1");
    });

    await waitFor(() => {
      expect(result.current.unitOptions.length).toBeGreaterThan(0);
    });

    expect(result.current.unitOptions).toEqual([
      { value: "unit-1A", label: "1A" },
      { value: "unit-2B", label: "2B" },
    ]);
  });

  it("showUnitField is true for multi-unit properties", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.propertyOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("propertyId", "prop-1");
    });

    expect(result.current.showUnitField).toBe(true);
  });

  it("showUnitField is false for single-unit properties", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.propertyOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("propertyId", "prop-2");
    });

    expect(result.current.showUnitField).toBe(false);
  });

  it("clears propertyUnitId when propertyId changes", async () => {
    const { result } = renderHook(() => useScheduleForm(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.propertyOptions.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.form.setFieldValue("propertyId", "prop-1");
    });

    // Wait for the useEffect that clears propertyUnitId to settle
    await waitFor(() => {
      expect(result.current.form.values.propertyId).toBe("prop-1");
    });

    act(() => {
      result.current.form.setFieldValue("propertyUnitId", "unit-1A");
    });

    expect(result.current.form.values.propertyUnitId).toBe("unit-1A");

    act(() => {
      result.current.form.setFieldValue("propertyId", "prop-2");
    });

    await waitFor(() => {
      expect(result.current.form.values.propertyUnitId).toBe("");
    });
  });
});

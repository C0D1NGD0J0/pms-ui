import React from "react";
import { propertyUnitService } from "@services/propertyUnit";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useSSENotifications } from "@store/sseNotification.store";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useUnitForm } from "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/hook/useUnitForm";

const mockOpenNotification = jest.fn();

jest.mock("@store/index", () => ({
  useAuth: () => ({ client: { cuid: "CUID1" } }),
}));
jest.mock("@store/sseNotification.store", () => ({
  useSSENotifications: jest.fn(),
}));
jest.mock("@services/propertyUnit", () => ({
  propertyUnitService: { createUnits: jest.fn() },
}));
jest.mock(
  "@app/(protectedRoutes)/properties/[cuid]/components/tabs/UnitsTab/hook/useBaseUnitForm",
  () => ({
    useBaseUnitForm: () => ({
      currentUnit: null,
      validateUnit: () => ({ isValid: true, errors: [] }),
      openNotification: mockOpenNotification,
      unitForm: {
        values: { units: [] },
        setFieldValue: jest.fn(),
        setFieldError: jest.fn(),
        onSubmit: (handler: any) => handler,
      },
      createDefaultUnit: jest.fn(),
      handleUnitSelect: jest.fn(),
      totalUnitsCreated: 0,
      FORM_MAX_UNITS: 20,
    }),
  })
);

const mockUseSSENotifications = useSSENotifications as jest.Mock;
const mockCreateUnits = propertyUnitService.createUnits as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={
      new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    }
  >
    {children}
  </QueryClientProvider>
);

const units = Array.from({ length: 6 }, (_, i) => ({
  unitNumber: `10${i}`,
  unitType: "residential",
}));

describe("useUnitForm — batches created by a background job", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSSENotifications.mockReturnValue({ notifications: [] });
    mockCreateUnits.mockResolvedValue({
      success: true,
      data: { jobId: "42" },
      message: "Units are being created",
    });
  });

  const submit = async (result: any) => {
    await act(async () => {
      result.current.handleSubmit({ units, cuid: "CUID1", pid: "PID1" });
    });
  };

  it("says the units are being created instead of claiming success", async () => {
    const { result } = renderHook(
      () => useUnitForm({ property: { pid: "PID1" } as any }),
      {
        wrapper,
      }
    );

    await submit(result);

    await waitFor(() =>
      expect(mockOpenNotification).toHaveBeenCalledWith(
        "info",
        "Creating Units",
        expect.stringContaining("Creating 6 units")
      )
    );
    expect(mockOpenNotification).not.toHaveBeenCalledWith(
      "success",
      expect.anything(),
      expect.anything()
    );
  });

  it.each([
    ["completed", 0, "success", "Units Created"],
    ["completed", 2, "warning", "Some Units Were Not Created"],
    ["failed", 0, "error", "Failed to Create Units"],
  ])(
    "reports the job's real outcome (%s, %i errors) when its notification arrives",
    async (stage, errorCount, type, title) => {
      const { result, rerender } = renderHook(
        () => useUnitForm({ property: { pid: "PID1" } as any }),
        { wrapper }
      );
      await submit(result);
      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          "info",
          expect.anything(),
          expect.anything()
        )
      );

      mockUseSSENotifications.mockReturnValue({
        notifications: [
          {
            id: "42",
            message: "Job finished",
            metadata: { stage, errorCount },
          },
        ],
      });
      rerender();

      await waitFor(() =>
        expect(mockOpenNotification).toHaveBeenCalledWith(
          type,
          title,
          "Job finished"
        )
      );
    }
  );
});

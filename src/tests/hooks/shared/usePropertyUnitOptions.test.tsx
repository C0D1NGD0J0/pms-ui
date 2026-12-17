import React from "react";
import { propertyService } from "@services/property";
import { propertyUnitService } from "@services/propertyUnit";
import { renderHook, waitFor } from "@testing-library/react";
import { usePropertyUnitOptions } from "@hooks/usePropertyUnitOptions";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

jest.mock("@services/property", () => ({
  propertyService: { getClientProperties: jest.fn() },
}));
jest.mock("@services/propertyUnit", () => ({
  propertyUnitService: { getPropertyUnits: jest.fn() },
}));

const mockGetProperties = propertyService.getClientProperties as jest.Mock;
const mockGetUnits = propertyUnitService.getPropertyUnits as jest.Mock;

const renderOptions = (
  pid: string,
  config?: Parameters<typeof usePropertyUnitOptions>[2]
) => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePropertyUnitOptions("C1", pid, config), {
    wrapper,
  });
};

describe("usePropertyUnitOptions", () => {
  beforeEach(() => {
    mockGetProperties.mockReset();
    mockGetUnits.mockReset();
  });

  it("builds property and unit options", async () => {
    mockGetProperties.mockResolvedValue({
      items: [{ pid: "P1", name: "Palm Court" }],
    });
    mockGetUnits.mockResolvedValue({
      items: [{ puid: "U1", unitNumber: "A1" }],
    });
    const { result } = renderOptions("P1");

    await waitFor(() =>
      expect(result.current.unitOptions).toEqual([{ value: "U1", label: "A1" }])
    );
    expect(result.current.propertyOptions).toEqual([
      { value: "P1", label: "Palm Court" },
    ]);
  });

  it("loads no units until a property is picked", async () => {
    mockGetProperties.mockResolvedValue({ items: [] });
    const { result } = renderOptions("");

    await waitFor(() => expect(result.current.isLoadingProperties).toBe(false));
    expect(mockGetUnits).not.toHaveBeenCalled();
  });

  it("fetches nothing while disabled, and no units when only units are off", async () => {
    renderOptions("P1", { enabled: false });
    expect(mockGetProperties).not.toHaveBeenCalled();

    mockGetProperties.mockResolvedValue({ items: [] });
    const { result } = renderOptions("P1", { unitsEnabled: false });
    await waitFor(() => expect(result.current.isLoadingProperties).toBe(false));
    expect(mockGetUnits).not.toHaveBeenCalled();
  });
});

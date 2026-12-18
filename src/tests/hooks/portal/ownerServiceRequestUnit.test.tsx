import React from "react";
import { facilityService } from "@services/facility";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useTenantMaintenanceForm } from "@app/(protectedRoutes)/(tenantPortal)/tenants/[cuid]/[uid]/service-requests/hooks/useTenantMaintenanceForm";

// The picked unit lives in the URL (?unit=), so replace() has to update what the hook reads
let mockQuery = "";
const mockQueryListeners = new Set<() => void>();
jest.mock("next/navigation", () => {
  const { useSyncExternalStore } = jest.requireActual("react");
  return {
    useRouter: () => ({
      push: jest.fn(),
      replace: (href: string) => {
        mockQuery = href.split("?")[1] ?? "";
        mockQueryListeners.forEach((listener) => listener());
      },
    }),
    usePathname: () => "/tenants/CUID1/OWNER1/service-requests/new",
    useSearchParams: () =>
      new URLSearchParams(
        useSyncExternalStore(
          (listener: () => void) => {
            mockQueryListeners.add(listener);
            return () => mockQueryListeners.delete(listener);
          },
          () => mockQuery
        )
      ),
  };
});
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
jest.mock("@hooks/event/useEvent", () => ({ useEvent: jest.fn() }));
jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ openNotification: jest.fn() }),
}));
jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({ isUnitOwner: true }),
}));
jest.mock("@services/lease", () => ({
  leaseService: { getFilteredLeases: jest.fn() },
}));
jest.mock("@services/maintenance", () => ({
  maintenanceService: { createRequest: jest.fn() },
}));
jest.mock("@services/facility", () => ({
  facilityService: { getMyOwnedUnits: jest.fn() },
}));

const mockGetMyOwnedUnits = facilityService.getMyOwnedUnits as jest.Mock;

const ownedUnit = (puid: string, pid: string, unitNumber: string) => ({
  puid,
  unitNumber,
  property: { pid, name: `Property ${pid}`, address: `${pid} Main St` },
  facility: { enabled: true },
});

describe("owner new service request — unit picker", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery = "";
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const renderForm = () =>
    renderHook(() => useTenantMaintenanceForm("CUID1", "OWNER1"), { wrapper });

  it("offers every owned unit and files the request for the one picked", async () => {
    mockGetMyOwnedUnits.mockResolvedValue({
      data: [
        ownedUnit("PUID1", "PID1", "1A"),
        ownedUnit("PUID2", "PID2", "4C"),
      ],
    });

    const { result } = renderForm();

    await waitFor(() => expect(result.current.unitOptions).toHaveLength(2));
    expect(result.current.form.values.unitId).toBe("PUID1");

    act(() => result.current.changeUnit("PUID2"));

    await waitFor(() =>
      expect(result.current.form.values.unitId).toBe("PUID2")
    );
    expect(result.current.form.values.propertyId).toBe("PID2");
    expect(result.current.activeLease?.unitNumber).toBe("4C");
    expect(mockQuery).toBe("unit=PUID2");
  });

  it("uses the only unit without asking when the owner has one", async () => {
    mockGetMyOwnedUnits.mockResolvedValue({
      data: [ownedUnit("PUID1", "PID1", "1A")],
    });

    const { result } = renderForm();

    await waitFor(() =>
      expect(result.current.form.values.unitId).toBe("PUID1")
    );
    // The view only shows the picker for more than one unit
    expect(result.current.unitOptions).toHaveLength(1);
  });
});

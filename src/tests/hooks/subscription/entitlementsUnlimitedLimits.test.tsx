import React from "react";
import { renderHook } from "@testing-library/react";
import {
  EntitlementsProvider,
  useEntitlements,
} from "@hooks/contexts/EntitlementsContext";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    user: { subscription: { plan: { status: "active" } } },
    client: { cuid: "CUID1" },
  }),
}));
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => ({ isSuperAdmin: true, isAdmin: false }),
}));
jest.mock("@hooks/useEntitlementsQuery", () => ({
  useEntitlementsQuery: () => ({ data: null, isLoading: false }),
}));
jest.mock("@hooks/useEntitlementsUsage", () => ({
  useEntitlementsUsage: () => ({
    data: {
      limits: { properties: -1, units: 500, seats: 5 },
      usage: { properties: 40, units: 500, seats: 1 },
      verification: { isVerified: true, gracePeriodExpired: false },
    },
    isLoading: false,
    error: null,
  }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <EntitlementsProvider>{children}</EntitlementsProvider>
);

describe("EntitlementsContext — unlimited (-1) plan limits", () => {
  it("never treats an unlimited limit as reached", () => {
    const { result } = renderHook(() => useEntitlements(), { wrapper });

    expect(result.current.canCreate("property")).toBe(true);
    expect(result.current.isLimitReached("property")).toBe(false);
    expect(result.current.getUsageInfo("property")).toEqual(
      expect.objectContaining({
        current: 40,
        limit: -1,
        remaining: null,
        percentage: 0,
        isNearLimit: false,
      })
    );
  });

  it("still enforces finite limits", () => {
    const { result } = renderHook(() => useEntitlements(), { wrapper });

    expect(result.current.canCreate("unit")).toBe(false);
    expect(result.current.isLimitReached("unit")).toBe(true);
    expect(result.current.getUsageInfo("unit").remaining).toBe(0);
  });
});

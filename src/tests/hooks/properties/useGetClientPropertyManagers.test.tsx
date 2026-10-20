import React from "react";
import { userService } from "@src/services";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useGetClientPropertyManagers } from "@app/(protectedRoutes)/properties/[cuid]/hooks/queries/useGetClientPropertyManagers";

jest.mock("@src/services", () => ({
  userService: { getClientPropertyManagers: jest.fn() },
}));

const mockGetClientPropertyManagers =
  userService.getClientPropertyManagers as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe("useGetClientPropertyManagers", () => {
  it("uses user uids (never Mongo _ids) as option values", async () => {
    mockGetClientPropertyManagers.mockResolvedValue({
      items: [
        {
          _id: "6650f0c2a1b2c3d4e5f60718",
          uid: "SUPMGR000001",
          firstName: "Bob",
          lastName: "Manager",
          email: "bob@example.com",
          employeeInfo: { department: "operations" },
        },
      ],
      pagination: { total: 1 },
    });

    const { result } = renderHook(
      () => useGetClientPropertyManagers("CUID1", { role: "manager" }),
      { wrapper }
    );

    await waitFor(() =>
      expect(result.current.propertyManagers).toHaveLength(1)
    );
    expect(result.current.propertyManagers[0].value).toBe("SUPMGR000001");
    expect(mockGetClientPropertyManagers).toHaveBeenCalledWith("CUID1", {
      role: "manager",
    });
  });
});

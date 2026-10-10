import { renderHook } from "@testing-library/react";
import { useCurrentUser } from "@hooks/useCurrentUser";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

jest.mock("@hooks/useCurrentUser");

const mockUseCurrentUser = useCurrentUser as jest.MockedFunction<
  typeof useCurrentUser
>;

const mockUserWithRole = (role: string) => {
  mockUseCurrentUser.mockReturnValue({
    user: {
      sub: "user-1",
      uid: "U1",
      client: { cuid: "C1", role },
    },
  } as unknown as ReturnType<typeof useCurrentUser>);
};

describe("useUnifiedPermissions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("canManagePayment", () => {
    it.each(["manager", "admin", "super-admin"])(
      "returns true for %s",
      (role) => {
        mockUserWithRole(role);
        const { result } = renderHook(() => useUnifiedPermissions());

        expect(result.current.canManagePayment()).toBe(true);
      }
    );

    it.each(["staff", "tenant", "vendor"])("returns false for %s", (role) => {
      mockUserWithRole(role);
      const { result } = renderHook(() => useUnifiedPermissions());

      expect(result.current.canManagePayment()).toBe(false);
    });

    it("returns false when there is no current user", () => {
      mockUseCurrentUser.mockReturnValue({
        user: null,
      } as unknown as ReturnType<typeof useCurrentUser>);
      const { result } = renderHook(() => useUnifiedPermissions());

      expect(result.current.canManagePayment()).toBe(false);
    });
  });
});

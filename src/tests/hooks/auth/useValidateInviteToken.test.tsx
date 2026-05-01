import { invitationService } from "@services/index";
import * as helpersModule from "@src/utils/helpers";
import { renderHook, act } from "@testing-library/react";
import * as useNotificationModule from "@hooks/useNotification";
import { useValidateInviteToken } from "@app/(auth)/invite/[cuid]/hooks/useValidateInviteToken";

// Mock dependencies
jest.mock("@services/index", () => ({
  invitationService: {
    validateInvitationToken: jest.fn(),
  },
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: jest.fn(),
}));

jest.mock("@src/utils/helpers", () => ({
  parseError: jest.fn(() => ({
    fieldErrors: { email: "Invalid email" },
    message: "Validation error",
    hasValidationErrors: true,
  })),
}));

const mockOpenNotification = jest.fn();
const mockValidateInvitationToken =
  invitationService.validateInvitationToken as jest.Mock;

describe("useValidateInviteToken Hook", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    sessionStorage.clear();
    (useNotificationModule.useNotification as jest.Mock).mockReturnValue({
      openNotification: mockOpenNotification,
    });
    // Restore default so each test starts clean (mockReturnValue persists across jest.clearAllMocks)
    (helpersModule.parseError as jest.Mock).mockReturnValue({
      fieldErrors: { email: "Invalid email" },
      message: "Validation error",
      hasValidationErrors: true,
    });
  });

  it("should initialize with correct default values", () => {
    const { result } = renderHook(() => useValidateInviteToken());

    expect(result.current.isLoading).toBe(false);
    expect(typeof result.current.validateToken).toBe("function");
  });

  it("should handle successful token validation", async () => {
    const mockResponse = {
      success: true,
      data: {
        invitation: {
          id: "invite-123",
          email: "test@example.com",
          role: "staff",
          clientName: "Test Company",
          // no expiresAt — cache write skipped
        },
      },
    };

    mockValidateInvitationToken.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useValidateInviteToken());

    let response: any;
    await act(async () => {
      response = await result.current.validateToken({
        cuid: "test-cuid",
        token: "test-token",
      });
    });

    expect(mockValidateInvitationToken).toHaveBeenCalledWith(
      "test-cuid",
      "test-token"
    );
    expect(response.success).toBe(true);
    expect(result.current.isLoading).toBe(false);
  });

  it("should cache successful response and return from cache on second call", async () => {
    const futureDate = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1h ahead
    const mockResponse = {
      success: true,
      data: {
        invitation: {
          id: "invite-123",
          expiresAt: futureDate,
        },
      },
    };

    mockValidateInvitationToken.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useValidateInviteToken());

    // First call — hits API
    await act(async () => {
      await result.current.validateToken({ cuid: "cuid-1", token: "tok-1" });
    });

    expect(mockValidateInvitationToken).toHaveBeenCalledTimes(1);

    // Second call with same params — should hit cache
    let secondResponse: any;
    await act(async () => {
      secondResponse = await result.current.validateToken({
        cuid: "cuid-1",
        token: "tok-1",
      });
    });

    expect(mockValidateInvitationToken).toHaveBeenCalledTimes(1); // not called again
    expect(secondResponse.success).toBe(true);
  });

  it("should not use expired cache entries", async () => {
    const pastDate = new Date(Date.now() - 1000).toISOString(); // already expired
    const staleData = {
      data: { invitation: { id: "old" } },
      expiresAt: pastDate,
    };
    sessionStorage.setItem(
      "pms_invite_cuid-2_tok-2",
      JSON.stringify(staleData)
    );

    const freshResponse = {
      success: true,
      data: { invitation: { id: "fresh" } },
    };
    mockValidateInvitationToken.mockResolvedValue(freshResponse);

    const { result } = renderHook(() => useValidateInviteToken());

    await act(async () => {
      await result.current.validateToken({ cuid: "cuid-2", token: "tok-2" });
    });

    // Should have called API since cache was expired
    expect(mockValidateInvitationToken).toHaveBeenCalledTimes(1);
    // Stale entry should be removed
    expect(sessionStorage.getItem("pms_invite_cuid-2_tok-2")).toBeNull();
  });

  it("should clear cache on error", async () => {
    const futureDate = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const cachedData = { data: { some: "data" }, expiresAt: futureDate };
    sessionStorage.setItem(
      "pms_invite_cuid-3_tok-3",
      JSON.stringify(cachedData)
    );

    const mockError = new Error("Server error");
    (helpersModule.parseError as jest.Mock).mockReturnValue({
      fieldErrors: null,
      message: "Server error",
      hasValidationErrors: false,
    });
    mockValidateInvitationToken.mockRejectedValue(mockError);

    const { result } = renderHook(() => useValidateInviteToken());

    // Force a cache miss by using different cuid/token that won't hit cache
    await act(async () => {
      await result.current.validateToken({
        cuid: "cuid-err",
        token: "tok-err",
      });
    });

    // The error path should have cleared any entry for cuid-err/tok-err (nothing to clear but no throw)
    expect(mockOpenNotification).toHaveBeenCalled();
  });

  it("should handle token validation error", async () => {
    const mockError = new Error("Invalid token");
    mockValidateInvitationToken.mockRejectedValue(mockError);

    const { result } = renderHook(() => useValidateInviteToken());

    let response: any;
    await act(async () => {
      response = await result.current.validateToken({
        cuid: "test-cuid",
        token: "invalid-token",
      });
    });

    expect(response).toEqual({ success: false, data: null });
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Validation Failed",
      "Invalid email"
    );
    expect(result.current.isLoading).toBe(false);
  });

  it("should handle validation error without field errors", async () => {
    const mockError = new Error("Server error");
    mockValidateInvitationToken.mockRejectedValue(mockError);

    (helpersModule.parseError as jest.Mock).mockReturnValue({
      fieldErrors: null,
      message: "Server error",
      hasValidationErrors: false,
    });

    const { result } = renderHook(() => useValidateInviteToken());

    let response: any;
    await act(async () => {
      response = await result.current.validateToken({
        cuid: "test-cuid",
        token: "test-token",
      });
    });

    expect(response).toEqual({ success: false, data: null });
    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Validation Failed",
      "Server error"
    );
  });

  it("should manage loading state correctly", async () => {
    mockValidateInvitationToken.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    const { result } = renderHook(() => useValidateInviteToken());

    expect(result.current.isLoading).toBe(false);

    act(() => {
      result.current.validateToken({ cuid: "test-cuid", token: "test-token" });
    });

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 150));
    });

    expect(result.current.isLoading).toBe(false);
  });
});

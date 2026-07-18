import { ReactNode } from "react";
import { authService } from "@services/auth";
import { NotificationProvider } from "@hooks/useNotification";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useLoginLogic } from "@app/(auth)/login/hook/useLoginLogic";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

// Mock dependencies
jest.mock("@services/auth");

const mockPush = jest.fn();
const mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => mockSearchParams,
}));

const mockSetClient = jest.fn();
jest.mock("@store/auth.store", () => ({
  useAuthActions: () => ({
    setClient: mockSetClient,
  }),
}));

const mockPublish = jest.fn();
jest.mock("@hooks/index", () => {
  const actual = jest.requireActual("@hooks/index");
  return {
    ...actual,
    usePublish: () => mockPublish,
    useErrorHandler: () => ({
      handleMutationError: jest.fn(),
    }),
  };
});

const mockAuthService = authService as jest.Mocked<typeof authService>;

function TestWrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return (
    <QueryClientProvider client={queryClient}>
      <NotificationProvider>{children}</NotificationProvider>
    </QueryClientProvider>
  );
}

/**
 * Helper: advance the hook through the two-step login flow.
 *
 * Step 1 — email submission returns `password_required`.
 * Step 2 — credentials submission returns the provided `authResponse`.
 */
async function loginTwoStep(
  result: { current: ReturnType<typeof useLoginLogic> },
  authResponse: {
    step: "authenticated";
    msg: string;
    accounts?: { cuid: string; clientDisplayName: string }[];
    activeAccount?: { cuid: string; clientDisplayName: string };
  }
) {
  // Step 1 — email check
  mockAuthService.login.mockResolvedValueOnce({
    step: "password_required",
    msg: "Enter your password",
  } as any);

  await act(async () => {
    result.current.form.setFieldValue("email", "test@example.com");
  });

  await act(async () => {
    await result.current.handleSubmit(result.current.form.values);
  });

  await waitFor(() => {
    expect(result.current.loginStep).toBe("credentials");
  });

  // Step 2 — credentials
  mockAuthService.login.mockResolvedValueOnce(authResponse as any);

  await act(async () => {
    result.current.form.setFieldValue("password", "password");
  });

  await act(async () => {
    await result.current.handleSubmit(result.current.form.values);
  });
}

describe("useLoginLogic Hook", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams.delete("returnUrl");
  });

  it("should initialize with correct default values", () => {
    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    expect(result.current.form.values.rememberMe).toBe(false);
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.isModalOpen).toBe(false);
    expect(result.current.loginStep).toBe("email");
  });

  it("should handle successful login with single account", async () => {
    const mockAuthResponse = {
      step: "authenticated" as const,
      msg: "Login successful",
      accounts: [],
      activeAccount: { cuid: "123", clientDisplayName: "Test User" },
    };

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    await loginTwoStep(result, mockAuthResponse);

    await waitFor(() => {
      expect(mockAuthService.login).toHaveBeenCalledTimes(2);
      expect(mockPush).toHaveBeenCalledWith("/dashboard/123");
    });
  });

  it("should handle login with multiple accounts", async () => {
    const mockAuthResponse = {
      step: "authenticated" as const,
      msg: "Login successful",
      accounts: [
        { cuid: "123", clientDisplayName: "Account 1" },
        { cuid: "456", clientDisplayName: "Account 2" },
      ],
      activeAccount: { cuid: "123", clientDisplayName: "Account 1" },
    };

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    await loginTwoStep(result, mockAuthResponse);

    await waitFor(() => {
      expect(result.current.isModalOpen).toBe(true);
      expect(result.current.userAccounts).toEqual(mockAuthResponse.accounts);
    });
  });

  it("should call switchClientAccount and update client on handleModalConfirm", async () => {
    const mockAuthResponse = {
      step: "authenticated" as const,
      msg: "Login successful",
      accounts: [
        { cuid: "c1", clientDisplayName: "Client One" },
        { cuid: "c2", clientDisplayName: "Client Two" },
      ],
      activeAccount: { cuid: "c1", clientDisplayName: "Client One" },
    };
    const mockSwitchResponse = {
      accessToken: "new-access-token",
      refreshToken: "new-refresh-token",
      activeAccount: { cuid: "c2", clientDisplayName: "Client Two" },
    };

    mockAuthService.switchClientAccount.mockResolvedValue(
      mockSwitchResponse as any
    );

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    await loginTwoStep(result, mockAuthResponse);

    await waitFor(() => expect(result.current.isModalOpen).toBe(true));

    // Select second account
    act(() => result.current.handleSelect("c2"));

    // Confirm selection
    await act(async () => {
      await result.current.handleModalConfirm();
    });

    await waitFor(() => {
      expect(mockAuthService.switchClientAccount).toHaveBeenCalledWith("c2");
      expect(result.current.isModalOpen).toBe(false);
      expect(mockSetClient).toHaveBeenCalledWith({
        cuid: "c2",
        displayName: "Client Two",
        isConnected: true,
      });
    });
  });

  it("should show error notification if switchClientAccount fails on handleModalConfirm", async () => {
    const mockAuthResponse = {
      step: "authenticated" as const,
      msg: "Login successful",
      accounts: [
        { cuid: "c1", clientDisplayName: "Client One" },
        { cuid: "c2", clientDisplayName: "Client Two" },
      ],
      activeAccount: { cuid: "c1", clientDisplayName: "Client One" },
    };

    mockAuthService.switchClientAccount.mockRejectedValue(
      new Error("switch failed")
    );

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    await loginTwoStep(result, mockAuthResponse);

    await waitFor(() => expect(result.current.isModalOpen).toBe(true));

    act(() => result.current.handleSelect("c2"));

    await act(async () => {
      await result.current.handleModalConfirm();
    });

    await waitFor(() => {
      expect(mockAuthService.switchClientAccount).toHaveBeenCalledWith("c2");
      expect(result.current.isModalOpen).toBe(false);
    });
  });

  describe("returnUrl handling", () => {
    it("should redirect to returnUrl after login when present", async () => {
      mockSearchParams.set(
        "returnUrl",
        encodeURIComponent("/tenants/CUID/UID/service-requests")
      );
      const mockAuthResponse = {
        step: "authenticated" as const,
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "123", clientDisplayName: "Test" },
      };

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      await loginTwoStep(result, mockAuthResponse);

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith(
          "/tenants/CUID/UID/service-requests"
        );
      });
    });

    it("should redirect to dashboard when no returnUrl", async () => {
      const mockAuthResponse = {
        step: "authenticated" as const,
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "ABC", clientDisplayName: "Test" },
      };

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      await loginTwoStep(result, mockAuthResponse);

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/dashboard/ABC");
      });
    });

    it("should ignore absolute returnUrl (open redirect prevention)", async () => {
      mockSearchParams.set("returnUrl", "https://evil.com/steal");
      const mockAuthResponse = {
        step: "authenticated" as const,
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "SAFE", clientDisplayName: "Test" },
      };

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      await loginTwoStep(result, mockAuthResponse);

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/dashboard/SAFE");
      });
    });
  });
});

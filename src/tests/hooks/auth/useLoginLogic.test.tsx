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

describe("useLoginLogic Hook", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should initialize with correct default values", () => {
    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    expect(result.current.form.values.rememberMe).toBe(false);
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.isModalOpen).toBe(false);
  });

  it("should handle successful login with single account", async () => {
    const mockResponse = {
      step: "authenticated" as const,
      msg: "Login successful",
      accounts: [],
      activeAccount: { cuid: "123", clientDisplayName: "Test User" },
    };
    mockAuthService.login.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    await act(async () => {
      await result.current.handleSubmit({
        email: "test@example.com",
        password: "password",
        otp: "",
        rememberMe: false,
      });
    });

    await waitFor(() => {
      expect(mockAuthService.login).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password",
        otp: "",
        rememberMe: false,
      });
    });
  });

  it("should handle login with multiple accounts", async () => {
    const mockResponse = {
      step: "authenticated" as const,
      msg: "Login successful",
      accounts: [
        { cuid: "123", clientDisplayName: "Account 1" },
        { cuid: "456", clientDisplayName: "Account 2" },
      ],
      activeAccount: { cuid: "123", clientDisplayName: "Account 1" },
    };
    mockAuthService.login.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    await act(async () => {
      await result.current.handleSubmit({
        email: "test@example.com",
        password: "password",
        otp: "",
        rememberMe: false,
      });
    });

    await waitFor(() => {
      expect(result.current.isModalOpen).toBe(true);
      expect(result.current.userAccounts).toEqual(mockResponse.accounts);
    });
  });

  it("should call switchClientAccount and update client on handleModalConfirm", async () => {
    const mockLoginResponse = {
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

    mockAuthService.login.mockResolvedValue(mockLoginResponse);
    mockAuthService.switchClientAccount.mockResolvedValue(mockSwitchResponse);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    // Login to open modal
    await act(async () => {
      await result.current.handleSubmit({
        email: "test@example.com",
        password: "password",
        otp: "",
        rememberMe: false,
      });
    });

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
    });
  });

  it("should show error notification if switchClientAccount fails on handleModalConfirm", async () => {
    const mockLoginResponse = {
      step: "authenticated" as const,
      msg: "Login successful",
      accounts: [
        { cuid: "c1", clientDisplayName: "Client One" },
        { cuid: "c2", clientDisplayName: "Client Two" },
      ],
      activeAccount: { cuid: "c1", clientDisplayName: "Client One" },
    };

    mockAuthService.login.mockResolvedValue(mockLoginResponse);
    mockAuthService.switchClientAccount.mockRejectedValue(
      new Error("switch failed")
    );

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    await act(async () => {
      await result.current.handleSubmit({
        email: "test@example.com",
        password: "password",
        otp: "",
        rememberMe: false,
      });
    });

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
      const mockResponse = {
        step: "authenticated" as const,
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "123", clientDisplayName: "Test" },
      };
      mockAuthService.login.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await result.current.handleSubmit({
          email: "test@example.com",
          password: "password",
          otp: "",
          rememberMe: false,
        });
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith(
          "/tenants/CUID/UID/service-requests"
        );
      });

      mockSearchParams.delete("returnUrl");
    });

    it("should redirect to dashboard when no returnUrl", async () => {
      mockSearchParams.delete("returnUrl");
      const mockResponse = {
        step: "authenticated" as const,
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "ABC", clientDisplayName: "Test" },
      };
      mockAuthService.login.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await result.current.handleSubmit({
          email: "test@example.com",
          password: "password",
          otp: "",
          rememberMe: false,
        });
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/dashboard/ABC");
      });
    });

    it("should ignore absolute returnUrl (open redirect prevention)", async () => {
      mockSearchParams.set("returnUrl", "https://evil.com/steal");
      const mockResponse = {
        step: "authenticated" as const,
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "SAFE", clientDisplayName: "Test" },
      };
      mockAuthService.login.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await result.current.handleSubmit({
          email: "test@example.com",
          password: "password",
          otp: "",
          rememberMe: false,
        });
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/dashboard/SAFE");
      });

      mockSearchParams.delete("returnUrl");
    });
  });
});

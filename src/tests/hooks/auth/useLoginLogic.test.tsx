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

  it.each([true, false])(
    "offers SMS sign-in from the email step's platform flag (%s)",
    async (smsLogin) => {
      mockAuthService.login.mockResolvedValue({
        step: "password_required",
        loginType: "password",
        smsLogin,
        msg: "",
      } as any);

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });
      expect(result.current.isSmsLoginAvailable).toBe(false);

      act(() => {
        result.current.form.setFieldValue("email", "test@example.com");
      });
      await act(async () => {
        await result.current.handleSubmit(result.current.form.values);
      });

      expect(result.current.isSmsLoginAvailable).toBe(smsLogin);
    }
  );

  it("should initialize with correct default values", () => {
    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    expect(result.current.form.values.rememberMe).toBe(false);
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.isModalOpen).toBe(false);
    expect(result.current.loginStep).toBe("email");
  });

  it("should transition to credentials step after submitting email (password flow)", async () => {
    // Step 1 response: server says use password
    mockAuthService.login.mockResolvedValue({
      step: "password",
      msg: "Enter your password",
    } as any);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    // Set email value
    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    // Step 1: submit email only
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => {
      expect(mockAuthService.login).toHaveBeenCalledWith({
        email: "test@example.com",
      });
      expect(result.current.loginStep).toBe("credentials");
      expect(result.current.loginType).toBe("password");
    });
  });

  it("asks for a password after the email step whatever the API's account type", async () => {
    // The API answers the email step identically for every email
    mockAuthService.login.mockResolvedValue({
      step: "password_required",
      loginType: "password",
      msg: "Please enter your password.",
    } as any);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    expect(result.current.loginStep).toBe("credentials");
    expect(result.current.loginType).toBe("password");
    expect(mockAuthService.login).toHaveBeenCalledTimes(1);
  });

  it("requests an SMS code only when the user asks, and can switch back to password", async () => {
    mockAuthService.login
      .mockResolvedValueOnce({ step: "password_required", msg: "" } as any)
      .mockResolvedValueOnce({
        step: "otp_sent",
        loginType: "otp",
        msg: "If SMS sign-in is set up for this account, we've sent a code.",
      } as any);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });
    await act(async () => {
      await result.current.handleRequestOTP();
    });

    expect(mockAuthService.login).toHaveBeenNthCalledWith(2, {
      email: "test@example.com",
      requestOtp: true,
    });
    expect(result.current.loginType).toBe("otp");

    act(() => {
      result.current.handleUsePassword();
    });
    expect(result.current.loginType).toBe("password");
  });

  it("should handle successful login with single account", async () => {
    // Step 1: email check
    mockAuthService.login
      .mockResolvedValueOnce({
        step: "password",
        msg: "Enter your password",
      } as any)
      // Step 2: full credentials
      .mockResolvedValueOnce({
        step: "authenticated",
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "123", clientDisplayName: "Test User" },
      } as any);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    // Set form values
    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    // Step 1: submit email
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

    // Set password
    act(() => {
      result.current.form.setFieldValue("password", "password");
    });

    // Step 2: submit credentials
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => {
      expect(mockAuthService.login).toHaveBeenNthCalledWith(2, {
        email: "test@example.com",
        password: "password",
        rememberMe: false,
      });
    });
  });

  it("should handle login with multiple accounts", async () => {
    const mockLoginResponse = {
      step: "authenticated",
      msg: "Login successful",
      accounts: [
        { cuid: "123", clientDisplayName: "Account 1" },
        { cuid: "456", clientDisplayName: "Account 2" },
      ],
      activeAccount: { cuid: "123", clientDisplayName: "Account 1" },
    };

    mockAuthService.login
      .mockResolvedValueOnce({ step: "password", msg: "Enter password" } as any)
      .mockResolvedValueOnce(mockLoginResponse as any);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    // Step 1
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

    act(() => {
      result.current.form.setFieldValue("password", "password");
    });

    // Step 2
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => {
      expect(result.current.isModalOpen).toBe(true);
      expect(result.current.userAccounts).toEqual(mockLoginResponse.accounts);
    });
  });

  it("should call switchClientAccount and update client on handleModalConfirm", async () => {
    const mockLoginResponse = {
      step: "authenticated",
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

    mockAuthService.login
      .mockResolvedValueOnce({ step: "password", msg: "Enter password" } as any)
      .mockResolvedValueOnce(mockLoginResponse as any);
    mockAuthService.switchClientAccount.mockResolvedValue(
      mockSwitchResponse as any
    );

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    // Step 1: submit email
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

    act(() => {
      result.current.form.setFieldValue("password", "password");
    });

    // Step 2: submit credentials → opens modal
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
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
      step: "authenticated",
      msg: "Login successful",
      accounts: [
        { cuid: "c1", clientDisplayName: "Client One" },
        { cuid: "c2", clientDisplayName: "Client Two" },
      ],
      activeAccount: { cuid: "c1", clientDisplayName: "Client One" },
    };

    mockAuthService.login
      .mockResolvedValueOnce({ step: "password", msg: "Enter password" } as any)
      .mockResolvedValueOnce(mockLoginResponse as any);
    mockAuthService.switchClientAccount.mockRejectedValue(
      new Error("switch failed")
    );

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    // Step 1
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

    act(() => {
      result.current.form.setFieldValue("password", "password");
    });

    // Step 2
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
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

  it("should handle OTP submission in credentials step", async () => {
    mockAuthService.login
      .mockResolvedValueOnce({ step: "password_required", msg: "" } as any)
      .mockResolvedValueOnce({ step: "otp_sent", msg: "Code sent" } as any)
      .mockResolvedValueOnce({
        step: "authenticated",
        msg: "Login successful",
        accounts: [],
        activeAccount: { cuid: "ABC", clientDisplayName: "Test" },
      } as any);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    // Step 1: email, then the user asks for a code
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });
    await act(async () => {
      await result.current.handleRequestOTP();
    });

    await waitFor(() => {
      expect(result.current.loginStep).toBe("credentials");
      expect(result.current.loginType).toBe("otp");
    });

    // Set OTP code
    act(() => {
      result.current.form.setFieldValue("otp", "123456");
    });

    // Step 2: submit OTP
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => {
      expect(mockAuthService.login).toHaveBeenNthCalledWith(3, {
        email: "test@example.com",
        otp: "123456",
        rememberMe: false,
      });
    });
  });

  it("should go back to email step when handleBack is called", async () => {
    mockAuthService.login.mockResolvedValue({
      step: "password",
      msg: "Enter password",
    } as any);

    const { result } = renderHook(() => useLoginLogic(), {
      wrapper: TestWrapper,
    });

    act(() => {
      result.current.form.setFieldValue("email", "test@example.com");
    });

    // Advance to credentials step
    await act(async () => {
      await result.current.handleSubmit(result.current.form.values);
    });

    await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

    // Go back
    act(() => {
      result.current.handleBack();
    });

    expect(result.current.loginStep).toBe("email");
    expect(result.current.loginType).toBe("password");
  });

  describe("returnUrl handling", () => {
    it("should redirect to returnUrl after login when present", async () => {
      mockSearchParams.set(
        "returnUrl",
        encodeURIComponent("/tenants/CUID/UID/service-requests")
      );

      mockAuthService.login
        .mockResolvedValueOnce({
          step: "password",
          msg: "Enter password",
        } as any)
        .mockResolvedValueOnce({
          step: "authenticated",
          msg: "Login successful",
          accounts: [],
          activeAccount: { cuid: "123", clientDisplayName: "Test" },
        } as any);

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      act(() => {
        result.current.form.setFieldValue("email", "test@example.com");
      });

      // Step 1
      await act(async () => {
        await result.current.handleSubmit(result.current.form.values);
      });

      await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

      act(() => {
        result.current.form.setFieldValue("password", "password");
      });

      // Step 2
      await act(async () => {
        await result.current.handleSubmit(result.current.form.values);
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

      mockAuthService.login
        .mockResolvedValueOnce({
          step: "password",
          msg: "Enter password",
        } as any)
        .mockResolvedValueOnce({
          step: "authenticated",
          msg: "Login successful",
          accounts: [],
          activeAccount: { cuid: "ABC", clientDisplayName: "Test" },
        } as any);

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      act(() => {
        result.current.form.setFieldValue("email", "test@example.com");
      });

      // Step 1
      await act(async () => {
        await result.current.handleSubmit(result.current.form.values);
      });

      await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

      act(() => {
        result.current.form.setFieldValue("password", "password");
      });

      // Step 2
      await act(async () => {
        await result.current.handleSubmit(result.current.form.values);
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/dashboard/ABC");
      });
    });

    it("should ignore absolute returnUrl (open redirect prevention)", async () => {
      mockSearchParams.set("returnUrl", "https://evil.com/steal");

      mockAuthService.login
        .mockResolvedValueOnce({
          step: "password",
          msg: "Enter password",
        } as any)
        .mockResolvedValueOnce({
          step: "authenticated",
          msg: "Login successful",
          accounts: [],
          activeAccount: { cuid: "SAFE", clientDisplayName: "Test" },
        } as any);

      const { result } = renderHook(() => useLoginLogic(), {
        wrapper: TestWrapper,
      });

      act(() => {
        result.current.form.setFieldValue("email", "test@example.com");
      });

      // Step 1
      await act(async () => {
        await result.current.handleSubmit(result.current.form.values);
      });

      await waitFor(() => expect(result.current.loginStep).toBe("credentials"));

      act(() => {
        result.current.form.setFieldValue("password", "password");
      });

      // Step 2
      await act(async () => {
        await result.current.handleSubmit(result.current.form.values);
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/dashboard/SAFE");
      });

      mockSearchParams.delete("returnUrl");
    });
  });
});

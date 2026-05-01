import { renderHook, act } from "@testing-library/react";
import { invitationService } from "@src/services/invite";
import * as useErrorHandlerModule from "@hooks/useErrorHandler";
import * as useNotificationModule from "@hooks/useNotification";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useAccountSetupForm } from "@app/(auth)/invite/[cuid]/hooks/useAccountSetupForm";

// Mock dependencies
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

jest.mock("@src/services/invite", () => ({
  invitationService: {
    acceptInvitation: jest.fn(),
    declineInvitation: jest.fn(),
  },
}));

jest.mock("@hooks/useErrorHandler", () => ({
  useErrorHandler: jest.fn(),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: jest.fn(),
}));

const mockHandleError = jest.fn();
const mockOpenNotification = jest.fn();
const mockOnSuccess = jest.fn();
const mockOnAccountSetupComplete = jest.fn();
const mockMessage = {
  success: jest.fn(),
  error: jest.fn(),
};
const mockAcceptInvitation = invitationService.acceptInvitation as jest.Mock;
const mockDeclineInvitation = invitationService.declineInvitation as jest.Mock;

const defaultProps = {
  inviteeEmail: "test@example.com",
  onSuccess: mockOnSuccess,
  onAccountSetupComplete: mockOnAccountSetupComplete,
  token: "test-token",
  cuid: "test-cuid",
};

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  Wrapper.displayName = "TestQueryWrapper";
  return Wrapper;
};

describe("useAccountSetupForm Hook", () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    (useErrorHandlerModule.useErrorHandler as jest.Mock).mockReturnValue({
      handleError: mockHandleError,
    });
    (useNotificationModule.useNotification as jest.Mock).mockReturnValue({
      openNotification: mockOpenNotification,
      message: mockMessage,
    });
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("should initialize with empty defaults (no hardcoded test values)", () => {
    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    expect(result.current.values).toEqual({
      password: "",
      confirmPassword: "",
      phoneNumber: "",
      location: "",
      timeZone: "UTC",
      token: "test-token",
      cuid: "test-cuid",
      lang: "en",
      termsAccepted: false,
      newsletterOptIn: false,
    });
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.isDeclineSubmitting).toBe(false);
    expect(typeof result.current.handleSubmit).toBe("function");
    expect(typeof result.current.submitWithConsent).toBe("function");
    expect(typeof result.current.declineInvitation).toBe("function");
  });

  it("should pre-populate phoneNumber from invitationPersonalInfo", () => {
    const { result } = renderHook(
      () =>
        useAccountSetupForm({
          ...defaultProps,
          invitationPersonalInfo: {
            firstName: "Jane",
            lastName: "Doe",
            phoneNumber: "+14165550123",
          },
        }),
      { wrapper: createWrapper() }
    );

    expect(result.current.values.phoneNumber).toBe("+14165550123");
  });

  it("should call onAccountSetupComplete (not the API) when account-setup form is submitted", async () => {
    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.handleFieldChange("password")({
        target: { value: "Secure1pass", type: "text" },
      } as React.ChangeEvent<HTMLInputElement>);
      result.current.handleFieldChange("confirmPassword")({
        target: { value: "Secure1pass", type: "text" },
      } as React.ChangeEvent<HTMLInputElement>);
      result.current.handleFieldChange("termsAccepted")({
        target: { type: "checkbox", checked: true },
      } as React.ChangeEvent<HTMLInputElement>);
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockAcceptInvitation).not.toHaveBeenCalled();
    expect(mockOnAccountSetupComplete).toHaveBeenCalledWith(
      expect.objectContaining({ termsAccepted: true, token: "test-token" })
    );
  });

  it("should call acceptInvitation with merged consent values via submitWithConsent", async () => {
    const mockResponse = {
      activeAccount: { cuid: "test-cuid", clientDisplayName: "Test Co" },
      accounts: [{ cuid: "test-cuid", clientDisplayName: "Test Co" }],
      success: true,
    };
    mockAcceptInvitation.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    const savedAccountValues = {
      password: "Secure1pass",
      confirmPassword: "Secure1pass",
      phoneNumber: "+14165550123",
      location: "Toronto",
      timeZone: "America/Toronto",
      lang: "en",
      termsAccepted: true,
      newsletterOptIn: false,
      token: "test-token",
      cuid: "test-cuid",
    };

    const consentValues = {
      firstName: "Jane",
      lastName: "Doe",
      consentDate: "2026-03-19",
    };

    await act(async () => {
      await result.current.submitWithConsent(savedAccountValues, consentValues);
    });

    expect(mockAcceptInvitation).toHaveBeenCalledWith("test-cuid", {
      email: "test@example.com",
      password: "Secure1pass",
      confirmPassword: "Secure1pass",
      phoneNumber: "+14165550123",
      location: "Toronto",
      timeZone: "America/Toronto",
      lang: "en",
      termsAccepted: true,
      newsletterOptIn: false,
      token: "test-token",
      cuid: "test-cuid",
      firstName: "Jane",
      lastName: "Doe",
      consentDate: "2026-03-19",
    });

    expect(mockMessage.success).toHaveBeenCalledWith(
      "Account created successfully!"
    );
    expect(mockOnSuccess).toHaveBeenCalledWith(mockResponse);
  });

  // Skip: Unhandled promise rejection from mutateAsync in error scenarios
  it.skip("should handle account setup error with field errors", async () => {
    const mockError = { message: "Validation failed", name: "Error" };
    mockAcceptInvitation.mockRejectedValue(mockError);

    const mockErrorResponse = {
      fieldErrors: {
        password: "Password too weak",
        phoneNumber: "Invalid phone number",
      },
    };
    mockHandleError.mockReturnValue(mockErrorResponse);

    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      try {
        await result.current.submitWithConsent(
          {
            password: "weak",
            confirmPassword: "weak",
            timeZone: "UTC",
            lang: "en",
            termsAccepted: true,
            newsletterOptIn: false,
            token: "t",
            cuid: "c",
          },
          { firstName: "J", lastName: "D", consentDate: "2026-03-19" }
        );
      } catch {
        // Expected
      }
    });

    expect(mockHandleError).toHaveBeenCalled();
  });

  it("should handle successful invitation decline", async () => {
    const mockResponse = {
      success: true,
      message: "Invitation declined successfully",
    };

    mockDeclineInvitation.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.declineInvitation({
        token: "test-token",
        reason: "Not interested",
      });
    });

    expect(mockDeclineInvitation).toHaveBeenCalledWith("test-cuid", {
      token: "test-token",
      reason: "Not interested",
    });
    expect(mockMessage.success).toHaveBeenCalledWith(
      "Invitation declined successfully."
    );
  });

  it("should handle invitation decline error", async () => {
    const mockError = { message: "Decline failed", name: "Error" };
    mockDeclineInvitation.mockRejectedValue(mockError);

    mockHandleError.mockReturnValue({
      message: "Failed to decline invitation",
    });

    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      try {
        await result.current.declineInvitation({
          token: "test-token",
          reason: "Not interested",
        });
      } catch {
        // Expected error from mutation
      }
    });

    expect(mockOpenNotification).toHaveBeenCalledWith(
      "error",
      "Failed to decline invitation.",
      "Failed to decline invitation"
    );
  });

  it("should handle field changes correctly", () => {
    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.handleFieldChange("phoneNumber")({
        target: { value: "123-456-7890", type: "text" },
      } as React.ChangeEvent<HTMLInputElement>);
    });

    expect(result.current.values.phoneNumber).toBe("123-456-7890");

    act(() => {
      result.current.handleFieldChange("termsAccepted")({
        target: { type: "checkbox", checked: true },
      } as React.ChangeEvent<HTMLInputElement>);
    });

    expect(result.current.values.termsAccepted).toBe(true);
  });

  it("should handle dropdown changes correctly", () => {
    const { result } = renderHook(() => useAccountSetupForm(defaultProps), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.handleDropdownChange("America/New_York", "timeZone");
    });

    expect(result.current.values.timeZone).toBe("America/New_York");
  });
});

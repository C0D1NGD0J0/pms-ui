import { ReactNode } from "react";
import { authService } from "@services/auth";
import { useCuidSync } from "@hooks/useCuidSync";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

jest.mock("@services/auth");
jest.mock("@store/auth.store", () => ({
  useAuth: jest.fn(),
  useAuthActions: jest.fn(),
}));

import { useAuthActions, useAuth } from "@store/auth.store";

const mockUseAuth = useAuth as jest.Mock;
const mockUseAuthActions = useAuthActions as jest.Mock;
const mockAuthService = authService as jest.Mocked<typeof authService>;

function TestWrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe("useCuidSync", () => {
  const mockSetClient = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuthActions.mockReturnValue({ setClient: mockSetClient });
  });

  it("does nothing when cuid matches store client", () => {
    mockUseAuth.mockReturnValue({
      client: { cuid: "c1", displayName: "One", isConnected: true },
    });

    const { result } = renderHook(() => useCuidSync("c1"), {
      wrapper: TestWrapper,
    });

    expect(result.current.isSwitching).toBe(false);
    expect(result.current.switchFailed).toBe(false);
    expect(mockAuthService.switchClientAccount).not.toHaveBeenCalled();
  });

  it("does nothing when client is null (not logged in)", () => {
    mockUseAuth.mockReturnValue({ client: null });

    const { result } = renderHook(() => useCuidSync("c1"), {
      wrapper: TestWrapper,
    });

    expect(result.current.isSwitching).toBe(false);
    expect(mockAuthService.switchClientAccount).not.toHaveBeenCalled();
  });

  it("switches context when cuid differs from store client", async () => {
    mockUseAuth.mockReturnValue({
      client: { cuid: "c1", displayName: "One", isConnected: true },
    });
    mockAuthService.switchClientAccount.mockResolvedValue({
      accessToken: "tok",
      refreshToken: "ref",
      activeAccount: { cuid: "c2", clientDisplayName: "Two" },
    });

    const { result } = renderHook(() => useCuidSync("c2"), {
      wrapper: TestWrapper,
    });

    expect(result.current.isSwitching).toBe(true);

    await waitFor(() => expect(result.current.isSwitching).toBe(false));

    expect(mockAuthService.switchClientAccount).toHaveBeenCalledWith("c2");
    expect(mockSetClient).toHaveBeenCalledWith({
      cuid: "c2",
      displayName: "Two", // mapped from clientDisplayName
      isConnected: true,
    });
    expect(result.current.switchFailed).toBe(false);
  });

  it("sets switchFailed when switchClientAccount throws", async () => {
    mockUseAuth.mockReturnValue({
      client: { cuid: "c1", displayName: "One", isConnected: true },
    });
    mockAuthService.switchClientAccount.mockRejectedValue(
      new Error("Not a member")
    );

    const { result } = renderHook(() => useCuidSync("c-unknown"), {
      wrapper: TestWrapper,
    });

    await waitFor(() => expect(result.current.switchFailed).toBe(true));

    expect(result.current.isSwitching).toBe(false);
    expect(mockSetClient).not.toHaveBeenCalled();
  });
});

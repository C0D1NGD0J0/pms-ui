import { LoadingReason } from "@store/auth.store";
import { renderHook, act } from "@testing-library/react";
import { useLoadingManager } from "@hooks/useLoadingManager";

// Mock the auth store
jest.mock("@store/auth.store", () => ({
  useAuth: jest.fn(),
  useAuthActions: jest.fn(),
  LoadingReason: {
    AUTHENTICATING: "AUTHENTICATING",
    REFRESHING_TOKEN: "REFRESHING_TOKEN",
    FETCHING_USER: "FETCHING_USER",
    PROCESSING_INVITE: "PROCESSING_INVITE",
    IDLE_SESSION: "IDLE_SESSION",
    LOGGING_OUT: "LOGGING_OUT",
    INITIALIZING: "INITIALIZING",
  },
}));

import { useAuthActions, useAuth } from "@store/auth.store";

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseAuthActions = useAuthActions as jest.MockedFunction<
  typeof useAuthActions
>;

describe("useLoadingManager", () => {
  const mockSetLoadingState = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockUseAuth.mockReturnValue({
      currentLoadingState: null,
      isLoading: false,
      loadingMessageKey: null,
    } as any);

    mockUseAuthActions.mockReturnValue({
      setLoadingState: mockSetLoadingState,
    } as any);
  });

  it("should clear loading state", () => {
    const { result } = renderHook(() => useLoadingManager());

    act(() => {
      result.current.clearLoadingState();
    });

    expect(mockSetLoadingState).toHaveBeenCalledWith(null);
  });

  it("should maintain stable function references", () => {
    const { result, rerender } = renderHook(() => useLoadingManager());

    const firstFunctions = {
      setAuthenticating: result.current.setAuthenticating,
      setRefreshingToken: result.current.setRefreshingToken,
      clearLoadingState: result.current.clearLoadingState,
    };

    rerender();

    const secondFunctions = {
      setAuthenticating: result.current.setAuthenticating,
      setRefreshingToken: result.current.setRefreshingToken,
      clearLoadingState: result.current.clearLoadingState,
    };

    expect(firstFunctions.setAuthenticating).toBe(
      secondFunctions.setAuthenticating
    );
    expect(firstFunctions.setRefreshingToken).toBe(
      secondFunctions.setRefreshingToken
    );
    expect(firstFunctions.clearLoadingState).toBe(
      secondFunctions.clearLoadingState
    );
  });

  it("should handle boolean toggles for all loading states", () => {
    const { result } = renderHook(() => useLoadingManager());

    const loadingStates = [
      {
        setter: result.current.setAuthenticating,
        reason: LoadingReason.AUTHENTICATING,
      },
      {
        setter: result.current.setRefreshingToken,
        reason: LoadingReason.REFRESHING_TOKEN,
      },
      {
        setter: result.current.setFetchingUser,
        reason: LoadingReason.FETCHING_USER,
      },
      {
        setter: result.current.setProcessingInvite,
        reason: LoadingReason.PROCESSING_INVITE,
      },
      {
        setter: result.current.setIdleSession,
        reason: LoadingReason.IDLE_SESSION,
      },
      {
        setter: result.current.setLoggingOut,
        reason: LoadingReason.LOGGING_OUT,
      },
      {
        setter: result.current.setInitializing,
        reason: LoadingReason.INITIALIZING,
      },
    ];

    loadingStates.forEach(({ setter, reason }) => {
      act(() => {
        setter(true);
      });
      expect(mockSetLoadingState).toHaveBeenCalledWith(reason);

      act(() => {
        setter(false);
      });
      expect(mockSetLoadingState).toHaveBeenCalledWith(null);
    });
  });
});

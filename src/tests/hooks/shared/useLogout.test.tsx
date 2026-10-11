import { useLogout } from "@hooks/useLogout";
import { renderHook, act } from "@testing-library/react";

const mockLogout = jest.fn();
const mockClearQueries = jest.fn();
const mockClearTheme = jest.fn();
const mockClearSWCaches = jest.fn();

jest.mock("@store/auth.store", () => ({
  useAuthActions: () => ({ logout: mockLogout }),
}));
jest.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ clear: mockClearQueries }),
}));
jest.mock("@theme/theme.config", () => ({
  useTheme: () => ({ clearTheme: mockClearTheme }),
}));
jest.mock("@utils/registerSW", () => ({
  clearSWCaches: () => mockClearSWCaches(),
}));

describe("useLogout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLogout.mockResolvedValue(undefined);
  });

  it("logs out, clears cached data and resets the saved theme", async () => {
    sessionStorage.setItem("auth-storage", "x");
    const { result } = renderHook(() => useLogout());

    await act(() => result.current());

    expect(mockLogout).toHaveBeenCalled();
    expect(mockClearQueries).toHaveBeenCalled();
    expect(mockClearSWCaches).toHaveBeenCalled();
    expect(mockClearTheme).toHaveBeenCalled();
    expect(sessionStorage.getItem("auth-storage")).toBeNull();
  });
});

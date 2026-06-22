import { useCuidSync } from "@hooks/useCuidSync";
import { renderHook } from "@testing-library/react";

jest.mock("@store/auth.store", () => ({
  useAuth: jest.fn(),
}));

import { useAuth } from "@store/auth.store";

const mockUseAuth = useAuth as jest.Mock;

describe("useCuidSync", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns isMismatch false when cuid matches store client", () => {
    mockUseAuth.mockReturnValue({
      client: { cuid: "c1", displayName: "One", isConnected: true },
    });

    const { result } = renderHook(() => useCuidSync("c1"));

    expect(result.current.isMismatch).toBe(false);
  });

  it("returns isMismatch false when client is null (not logged in)", () => {
    mockUseAuth.mockReturnValue({ client: null });

    const { result } = renderHook(() => useCuidSync("c1"));

    expect(result.current.isMismatch).toBe(false);
  });

  it("returns isMismatch false when cuid is empty", () => {
    mockUseAuth.mockReturnValue({
      client: { cuid: "c1", displayName: "One", isConnected: true },
    });

    const { result } = renderHook(() => useCuidSync(""));

    expect(result.current.isMismatch).toBe(false);
  });

  it("returns isMismatch true when cuid differs from store client", () => {
    mockUseAuth.mockReturnValue({
      client: { cuid: "c1", displayName: "One", isConnected: true },
    });

    const { result } = renderHook(() => useCuidSync("c2"));

    expect(result.current.isMismatch).toBe(true);
  });
});

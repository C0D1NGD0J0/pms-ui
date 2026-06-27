import { act } from "react";
import { useShellMode } from "@hooks/useShellMode";
import { renderHook } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockStorageGet = jest.fn();
const mockStorageSet = jest.fn();

jest.mock("@utils/storage", () => ({
  __esModule: true,
  default: {
    get: (...args: unknown[]) => mockStorageGet(...args),
    set: (...args: unknown[]) => mockStorageSet(...args),
  },
}));

const mockUseCurrentUser = jest.fn(() => ({
  user: { uid: "user-123" },
}));

jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: () => mockUseCurrentUser(),
}));

const mockUseUnifiedPermissions = jest.fn(() => ({
  isTenant: true,
  isVendor: false,
}));

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockUseUnifiedPermissions(),
}));

// ---------------------------------------------------------------------------
// Device helpers
// ---------------------------------------------------------------------------

function setDesktop() {
  Object.defineProperty(navigator, "maxTouchPoints", {
    value: 0,
    configurable: true,
  });
  Object.defineProperty(window, "innerWidth", {
    value: 1440,
    configurable: true,
  });
}

function setMobile() {
  Object.defineProperty(navigator, "maxTouchPoints", {
    value: 2,
    configurable: true,
  });
  Object.defineProperty(window, "innerWidth", {
    value: 768,
    configurable: true,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("useShellMode", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorageGet.mockReturnValue(null);
    mockUseCurrentUser.mockReturnValue({ user: { uid: "user-123" } });
    mockUseUnifiedPermissions.mockReturnValue({
      isTenant: true,
      isVendor: false,
    });
    setDesktop();
  });

  // -----------------------------------------------------------------------
  // 1. Desktop + tenant -> shellMode "web", isAppShell false
  // -----------------------------------------------------------------------
  it("returns shellMode 'web' and isAppShell false on desktop for a tenant", () => {
    setDesktop();

    const { result } = renderHook(() => useShellMode());

    expect(result.current.shellMode).toBe("web");
    expect(result.current.isAppShell).toBe(false);
    expect(result.current.isMobileDevice).toBe(false);
    expect(result.current.isPortalUser).toBe(true);
  });

  // -----------------------------------------------------------------------
  // 2. Mobile + tenant -> shellMode "app", isAppShell true
  // -----------------------------------------------------------------------
  it("returns shellMode 'app' and isAppShell true on mobile for a tenant", () => {
    setMobile();

    const { result } = renderHook(() => useShellMode());

    expect(result.current.shellMode).toBe("app");
    expect(result.current.isAppShell).toBe(true);
    expect(result.current.isMobileDevice).toBe(true);
    expect(result.current.isPortalUser).toBe(true);
  });

  // -----------------------------------------------------------------------
  // 3. Mobile + staff (not portal user) -> shellMode "app", isAppShell false
  // -----------------------------------------------------------------------
  it("returns isAppShell false on mobile for a staff user", () => {
    setMobile();
    mockUseUnifiedPermissions.mockReturnValue({
      isTenant: false,
      isVendor: false,
    });

    const { result } = renderHook(() => useShellMode());

    expect(result.current.shellMode).toBe("app");
    expect(result.current.isAppShell).toBe(false);
    expect(result.current.isPortalUser).toBe(false);
  });

  // -----------------------------------------------------------------------
  // 4. Stored preference "web" overrides mobile default for tenant
  // -----------------------------------------------------------------------
  it("uses stored 'web' preference on a mobile device", () => {
    setMobile();
    mockStorageGet.mockReturnValue("web");

    const { result } = renderHook(() => useShellMode());

    expect(result.current.shellMode).toBe("web");
    expect(result.current.isAppShell).toBe(false);
    expect(mockStorageGet).toHaveBeenCalledWith(
      "shellMode:user-123",
      "local",
    );
  });

  // -----------------------------------------------------------------------
  // 5. Stored preference "app" overrides desktop default for tenant
  // -----------------------------------------------------------------------
  it("uses stored 'app' preference on a desktop device", () => {
    setDesktop();
    mockStorageGet.mockReturnValue("app");

    const { result } = renderHook(() => useShellMode());

    expect(result.current.shellMode).toBe("app");
    expect(result.current.isAppShell).toBe(true);
  });

  // -----------------------------------------------------------------------
  // 6. setShellMode updates state and saves to localStorage
  // -----------------------------------------------------------------------
  it("setShellMode updates state and persists to storage", () => {
    setDesktop();

    const { result } = renderHook(() => useShellMode());

    expect(result.current.shellMode).toBe("web");

    act(() => {
      result.current.setShellMode("app");
    });

    expect(result.current.shellMode).toBe("app");
    expect(mockStorageSet).toHaveBeenCalledWith(
      "shellMode:user-123",
      "app",
      "local",
    );
  });

  // -----------------------------------------------------------------------
  // 7. toggleShellMode flips between app and web
  // -----------------------------------------------------------------------
  it("toggleShellMode flips from web to app", () => {
    setDesktop();

    const { result } = renderHook(() => useShellMode());

    expect(result.current.shellMode).toBe("web");

    act(() => {
      result.current.toggleShellMode();
    });

    expect(result.current.shellMode).toBe("app");

    act(() => {
      result.current.toggleShellMode();
    });

    expect(result.current.shellMode).toBe("web");
  });

  // -----------------------------------------------------------------------
  // 8. isPortalUser: true for tenant, true for vendor, false for staff
  // -----------------------------------------------------------------------
  describe("isPortalUser", () => {
    it("is true when user is a tenant", () => {
      mockUseUnifiedPermissions.mockReturnValue({
        isTenant: true,
        isVendor: false,
      });

      const { result } = renderHook(() => useShellMode());

      expect(result.current.isPortalUser).toBe(true);
    });

    it("is true when user is a vendor", () => {
      mockUseUnifiedPermissions.mockReturnValue({
        isTenant: false,
        isVendor: true,
      });

      const { result } = renderHook(() => useShellMode());

      expect(result.current.isPortalUser).toBe(true);
    });

    it("is false when user is staff (not tenant or vendor)", () => {
      mockUseUnifiedPermissions.mockReturnValue({
        isTenant: false,
        isVendor: false,
      });

      const { result } = renderHook(() => useShellMode());

      expect(result.current.isPortalUser).toBe(false);
    });
  });

  // -----------------------------------------------------------------------
  // Edge: storage key without uid
  // -----------------------------------------------------------------------
  it("uses plain storage key when uid is undefined", () => {
    mockUseCurrentUser.mockReturnValue({ user: undefined });
    mockStorageGet.mockReturnValue("app");

    const { result } = renderHook(() => useShellMode());

    expect(mockStorageGet).toHaveBeenCalledWith("shellMode", "local");
    expect(result.current.shellMode).toBe("app");
  });
});

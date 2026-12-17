import React from "react";
import { useAuth } from "@store/auth.store";
import { render } from "@testing-library/react";
import { AppBootstrap } from "@bootstrap/AppBootstrap";
import { useEntitlementsQuery } from "@hooks/useEntitlementsQuery";

const mockLoad = jest.fn();
const mockReset = jest.fn();
const mockSetTheme = jest.fn();
const mockClearTheme = jest.fn();

jest.mock("@store/auth.store", () => ({ useAuth: jest.fn() }));
jest.mock("@hooks/useEntitlementsQuery", () => ({
  useEntitlementsQuery: jest.fn(),
}));
jest.mock("@theme/theme.config", () => ({
  useTenantBrand: () => ({ load: mockLoad, reset: mockReset }),
  useTheme: () => ({ setTheme: mockSetTheme, clearTheme: mockClearTheme }),
}));
jest.mock("@utils/registerSW", () => ({ registerServiceWorker: jest.fn() }));
jest.mock("@hooks/useAppVersionCheck", () => ({
  useAppVersionCheck: jest.fn(),
}));
jest.mock("@hooks/useFacilityLiveRefresh", () => ({
  useFacilityLiveRefresh: jest.fn(),
}));
jest.mock("@components/Loading", () => ({ Loading: () => null }));
jest.mock("@tanstack/react-query", () => ({
  useIsFetching: () => 0,
  useIsMutating: () => 0,
}));

const mockUseAuth = useAuth as jest.Mock;
const mockUseEntitlementsQuery = useEntitlementsQuery as jest.Mock;

const setup = ({
  cuid = "CLIENT_CUID" as string | null,
  whiteLabelling = false,
  isLoading = false,
  theme = undefined as "light" | "dark" | undefined,
} = {}) => {
  mockUseAuth.mockReturnValue({
    client: cuid ? { cuid } : null,
    user: cuid ? { preferences: { theme } } : null,
  });
  mockUseEntitlementsQuery.mockReturnValue({
    isLoading,
    data: isLoading ? undefined : { clientEntitlements: { whiteLabelling } },
  });
  return render(
    <AppBootstrap>
      <div />
    </AppBootstrap>
  );
};

describe("AppBootstrap tenant branding", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads the tenant brand for clients with the whiteLabelling entitlement", () => {
    setup({ whiteLabelling: true });

    expect(mockLoad).toHaveBeenCalledWith("CLIENT_CUID");
    expect(mockReset).not.toHaveBeenCalled();
  });

  it("never loads a brand for non-enterprise clients — they get the defaults", () => {
    setup({ whiteLabelling: false });

    expect(mockLoad).not.toHaveBeenCalled();
    expect(mockReset).toHaveBeenCalled();
  });

  it("waits for entitlements before deciding", () => {
    setup({ isLoading: true });

    expect(mockLoad).not.toHaveBeenCalled();
    expect(mockReset).not.toHaveBeenCalled();
  });

  it("resets to the default brand when there is no client (logged out)", () => {
    setup({ cuid: null });

    expect(mockLoad).not.toHaveBeenCalled();
    expect(mockReset).toHaveBeenCalled();
  });
});

describe("AppBootstrap theme sync", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("applies the theme saved on the user's profile", () => {
    setup({ theme: "dark" });

    expect(mockSetTheme).toHaveBeenCalledWith("dark");
  });

  it("keeps the stored theme while a logged-in profile has no theme", () => {
    setup();

    expect(mockSetTheme).not.toHaveBeenCalled();
    expect(mockClearTheme).not.toHaveBeenCalled();
  });

  it("clears a leftover theme when nobody is logged in", () => {
    setup({ cuid: null });

    expect(mockClearTheme).toHaveBeenCalled();
    expect(mockSetTheme).not.toHaveBeenCalled();
  });
});

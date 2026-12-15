import React from "react";
import { redirect } from "next/navigation";
import { useAuth } from "@store/auth.store";
import { render, screen } from "@testing-library/react";
import { withTenantAccess } from "@hooks/permissionHOCs";
import { useUnifiedPermissions } from "@hooks/useUnifiedPermissions";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  redirect: jest.fn(),
}));

jest.mock("@store/auth.store", () => ({
  useAuth: jest.fn(),
  useAuthActions: jest.fn(() => ({})),
}));

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(),
}));

jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: jest.fn(() => ({ isFetchingUser: false })),
}));

// Params arrive already resolved in tests
jest.mock("react", () => {
  const actual = jest.requireActual("react");
  return { ...actual, use: jest.fn((value) => value) };
});

const CUID = "client-123";
const UID = "user-456";

const PortalPage = () => <div data-testid="portal-page">Portal page</div>;

const renderPage = (options?: { allowOwner?: boolean }) => {
  const WrappedPage = withTenantAccess(PortalPage as any, options);
  return render(<WrappedPage params={{ cuid: CUID, uid: UID } as any} />);
};

describe("withTenantAccess — tenants and unit owners", () => {
  const mockRedirect = redirect as unknown as jest.Mock;
  const mockPermissions = useUnifiedPermissions as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRedirect.mockImplementation(() => {
      throw new Error("REDIRECT");
    });
    (useAuth as jest.Mock).mockReturnValue({
      user: { uid: UID, client: { cuid: CUID } },
    });
  });

  it("lets a tenant open a tenant page", () => {
    mockPermissions.mockReturnValue({ isTenant: true, isUnitOwner: false });

    renderPage();

    expect(screen.getByTestId("portal-page")).toBeInTheDocument();
  });

  it("keeps a unit owner out of tenant-only pages (lease, inspections, guest passes)", () => {
    mockPermissions.mockReturnValue({ isTenant: false, isUnitOwner: true });

    expect(() => renderPage()).toThrow("REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith("/not-found");
  });

  it("lets a unit owner open the pages that allow owners", () => {
    mockPermissions.mockReturnValue({ isTenant: false, isUnitOwner: true });

    renderPage({ allowOwner: true });

    expect(screen.getByTestId("portal-page")).toBeInTheDocument();
  });

  it("keeps staff out even on pages that allow owners", () => {
    mockPermissions.mockReturnValue({ isTenant: false, isUnitOwner: false });

    expect(() => renderPage({ allowOwner: true })).toThrow("REDIRECT");
  });
});

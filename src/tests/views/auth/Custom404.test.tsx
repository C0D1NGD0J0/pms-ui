import React from "react";
import Custom404 from "@app/not-found";
import { render, screen } from "@testing-library/react";

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockUseAuth = jest.fn();
jest.mock("@store/auth.store", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUseUnifiedPermissions = jest.fn();
jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: () => mockUseUnifiedPermissions(),
}));

jest.mock("next/link", () => {
  const MockLink = ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  );
  MockLink.displayName = "MockLink";
  return MockLink;
});

jest.mock("@components/AuthLayout", () => ({
  ModernAuthLayout: ({
    children,
    brandContent,
  }: {
    children: React.ReactNode;
    brandContent: React.ReactNode;
  }) => (
    <div>
      <div data-testid="brand-panel">{brandContent}</div>
      <div data-testid="form-panel">{children}</div>
    </div>
  ),
  AuthBrandPanel: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AuthFormPanel: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

// ── Helpers ──────────────────────────────────────────────────────────────────

const CUID = "client-abc";
const UID = "user-xyz";
const VUID = "vendor-vvv";

function setupAuth(
  overrides: Partial<{
    uid: string;
    cuid: string;
    vuid: string | null;
    isTenant: boolean;
    isVendor: boolean;
  }> = {}
) {
  const {
    uid = UID,
    cuid = CUID,
    vuid = null,
    isTenant = false,
    isVendor = false,
  } = overrides;

  mockUseAuth.mockReturnValue({
    user: {
      uid,
      client: { cuid },
      vendorInfo: vuid ? { vuid } : null,
    },
  });
  mockUseUnifiedPermissions.mockReturnValue({ isTenant, isVendor });
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe("Custom404", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ── Page content ───────────────────────────────────────────────────────────

  it("renders 404 page not found heading", () => {
    setupAuth();
    render(<Custom404 />);
    expect(screen.getByText("404 — Page Not Found")).toBeInTheDocument();
  });

  it("renders the brand panel title", () => {
    setupAuth();
    render(<Custom404 />);
    expect(screen.getByText("Took a Wrong Turn?")).toBeInTheDocument();
  });

  it("renders a Back to Dashboard link", () => {
    setupAuth();
    render(<Custom404 />);
    expect(
      screen.getByRole("link", { name: /back to dashboard/i })
    ).toBeInTheDocument();
  });

  // ── Dashboard href: staff/admin ────────────────────────────────────────────

  describe("staff/admin user", () => {
    it("links to /dashboard", () => {
      setupAuth({ isTenant: false, isVendor: false });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", "/dashboard");
    });

    it("links to /dashboard even when cuid and uid are present", () => {
      setupAuth({ cuid: CUID, uid: UID, isTenant: false, isVendor: false });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", "/dashboard");
    });
  });

  // ── Dashboard href: tenant ─────────────────────────────────────────────────

  describe("tenant user", () => {
    it("links to /tenants/[cuid]/[uid]/dashboard", () => {
      setupAuth({ isTenant: true, cuid: CUID, uid: UID });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", `/tenants/${CUID}/${UID}/dashboard`);
    });

    it("falls back to /dashboard when cuid is missing", () => {
      setupAuth({ isTenant: true, cuid: "", uid: UID });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", "/dashboard");
    });

    it("falls back to /dashboard when uid is missing", () => {
      setupAuth({ isTenant: true, cuid: CUID, uid: "" });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", "/dashboard");
    });
  });

  // ── Dashboard href: vendor ─────────────────────────────────────────────────

  describe("vendor user", () => {
    it("links to /vendors/[cuid]/[vuid]/dashboard when vuid is present", () => {
      setupAuth({ isVendor: true, cuid: CUID, uid: UID, vuid: VUID });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", `/vendors/${CUID}/${VUID}/dashboard`);
    });

    it("falls back to uid when vuid is absent", () => {
      setupAuth({ isVendor: true, cuid: CUID, uid: UID, vuid: null });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", `/vendors/${CUID}/${UID}/dashboard`);
    });

    it("falls back to /dashboard when cuid is missing", () => {
      setupAuth({ isVendor: true, cuid: "", uid: UID, vuid: VUID });
      render(<Custom404 />);
      expect(
        screen.getByRole("link", { name: /back to dashboard/i })
      ).toHaveAttribute("href", "/dashboard");
    });
  });

  // ── Tenant takes priority over vendor ─────────────────────────────────────

  it("uses tenant portal href when both isTenant and isVendor are true", () => {
    setupAuth({
      isTenant: true,
      isVendor: true,
      cuid: CUID,
      uid: UID,
      vuid: VUID,
    });
    render(<Custom404 />);
    expect(
      screen.getByRole("link", { name: /back to dashboard/i })
    ).toHaveAttribute("href", `/tenants/${CUID}/${UID}/dashboard`);
  });

  // ── Null user ──────────────────────────────────────────────────────────────

  it("links to /dashboard when user is null", () => {
    mockUseAuth.mockReturnValue({ user: null });
    mockUseUnifiedPermissions.mockReturnValue({
      isTenant: false,
      isVendor: false,
    });
    render(<Custom404 />);
    expect(
      screen.getByRole("link", { name: /back to dashboard/i })
    ).toHaveAttribute("href", "/dashboard");
  });
});

import React from "react";
import { render, screen } from "@testing-library/react";
import { ForbiddenPage } from "@components/ForbiddenPage";

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockUseCurrentUser = jest.fn();
jest.mock("@hooks/useCurrentUser", () => ({
  useCurrentUser: () => mockUseCurrentUser(),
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

// ── Tests ────────────────────────────────────────────────────────────────────

describe("ForbiddenPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the access restricted heading", () => {
    mockUseCurrentUser.mockReturnValue({ user: null });
    render(<ForbiddenPage />);

    expect(screen.getByText("Access Restricted")).toBeInTheDocument();
  });

  it("renders the description message", () => {
    mockUseCurrentUser.mockReturnValue({ user: null });
    render(<ForbiddenPage />);

    expect(
      screen.getByText("You don't have permission to view this page.")
    ).toBeInTheDocument();
  });

  it("renders a lock icon", () => {
    mockUseCurrentUser.mockReturnValue({ user: null });
    const { container } = render(<ForbiddenPage />);

    expect(container.querySelector(".bx-lock-alt")).toBeInTheDocument();
  });

  it("renders a dashboard link", () => {
    mockUseCurrentUser.mockReturnValue({ user: null });
    render(<ForbiddenPage />);

    expect(
      screen.getByRole("link", { name: /go to dashboard/i })
    ).toBeInTheDocument();
  });

  describe("dashboard link href", () => {
    it("points to /dashboard when user has a cuid", () => {
      mockUseCurrentUser.mockReturnValue({
        user: { uid: "user-123", client: { cuid: "client-abc" } },
      });
      render(<ForbiddenPage />);

      const link = screen.getByRole("link", { name: /go to dashboard/i });
      expect(link).toHaveAttribute("href", "/dashboard");
    });

    it("points to / when user has no cuid", () => {
      mockUseCurrentUser.mockReturnValue({
        user: { uid: "user-123", client: {} },
      });
      render(<ForbiddenPage />);

      const link = screen.getByRole("link", { name: /go to dashboard/i });
      expect(link).toHaveAttribute("href", "/");
    });

    it("points to / when user is null", () => {
      mockUseCurrentUser.mockReturnValue({ user: null });
      render(<ForbiddenPage />);

      const link = screen.getByRole("link", { name: /go to dashboard/i });
      expect(link).toHaveAttribute("href", "/");
    });
  });

  it("applies the correct CSS classes", () => {
    mockUseCurrentUser.mockReturnValue({ user: null });
    const { container } = render(<ForbiddenPage />);

    expect(container.querySelector(".page")).toBeInTheDocument();
    expect(container.querySelector(".page-content")).toBeInTheDocument();
    expect(container.querySelector(".empty-state")).toBeInTheDocument();
    expect(
      container.querySelector(".empty-state__content")
    ).toBeInTheDocument();
    expect(container.querySelector(".empty-state__icon")).toBeInTheDocument();
    expect(container.querySelector(".empty-state__title")).toBeInTheDocument();
    expect(
      container.querySelector(".empty-state__description")
    ).toBeInTheDocument();
  });
});

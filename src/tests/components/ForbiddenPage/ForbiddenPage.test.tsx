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
});

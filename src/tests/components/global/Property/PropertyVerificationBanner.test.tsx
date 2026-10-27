import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { PropertyVerificationBanner } from "@components/PropertyVerificationBanner";

jest.mock("@hooks/useUnifiedPermissions", () => ({
  useUnifiedPermissions: jest.fn(() => ({
    isManagerOrAbove: true,
  })),
}));

describe("PropertyVerificationBanner", () => {
  const mockVerify = jest.fn();
  const mockReject = jest.fn();
  const mockGracePeriod = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders nothing when status is verified", () => {
    const { container } = render(
      <PropertyVerificationBanner verificationStatus="verified" />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when status is undefined", () => {
    const { container } = render(<PropertyVerificationBanner />);

    expect(container.firstChild).toBeNull();
  });

  describe("unverified status", () => {
    it("shows pending verification warning", () => {
      render(<PropertyVerificationBanner verificationStatus="unverified" />);

      expect(
        screen.getByText("Pending Ownership Verification")
      ).toBeInTheDocument();
      expect(
        screen.getByText(/leases and payments cannot be created/i)
      ).toBeInTheDocument();
    });

    it("shows admin action buttons when handlers are provided", () => {
      render(
        <PropertyVerificationBanner
          verificationStatus="unverified"
          onVerify={mockVerify}
          onReject={mockReject}
          onGrantGracePeriod={mockGracePeriod}
        />
      );

      expect(screen.getByText("Verify Property")).toBeInTheDocument();
      expect(screen.getByText("Reject")).toBeInTheDocument();
      expect(screen.getByText("Grant Grace Period")).toBeInTheDocument();
    });

    it("calls onVerify when Verify Property is clicked", () => {
      render(
        <PropertyVerificationBanner
          verificationStatus="unverified"
          onVerify={mockVerify}
          onReject={mockReject}
          onGrantGracePeriod={mockGracePeriod}
        />
      );

      fireEvent.click(screen.getByText("Verify Property"));
      expect(mockVerify).toHaveBeenCalled();
    });

    it("shows only the actions whose handlers are provided", () => {
      render(
        <PropertyVerificationBanner
          verificationStatus="unverified"
          onVerify={mockVerify}
        />
      );

      expect(screen.getByText("Verify Property")).toBeInTheDocument();
      expect(screen.queryByText("Reject")).not.toBeInTheDocument();
      expect(screen.queryByText("Grant Grace Period")).not.toBeInTheDocument();
    });
  });

  describe("rejected status", () => {
    it("shows rejection message with reason", () => {
      render(
        <PropertyVerificationBanner
          verificationStatus="rejected"
          rejectionReason="Missing deed documentation"
        />
      );

      expect(
        screen.getByText("Ownership Verification Rejected")
      ).toBeInTheDocument();
      expect(
        screen.getByText(/missing deed documentation/i)
      ).toBeInTheDocument();
    });

    it("offers Verify, not a grace period, which the API refuses once rejected", () => {
      render(
        <PropertyVerificationBanner
          verificationStatus="rejected"
          onVerify={mockVerify}
          onGrantGracePeriod={mockGracePeriod}
        />
      );

      fireEvent.click(screen.getByText("Verify Property"));
      expect(mockVerify).toHaveBeenCalled();
      expect(screen.queryByText("Grant Grace Period")).not.toBeInTheDocument();
    });
  });

  describe("grace period active", () => {
    it("shows grace period countdown", () => {
      // Exactly 14 × 24h — calendar days (setDate) gain or lose an hour across a DST change
      const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

      render(
        <PropertyVerificationBanner
          verificationStatus="unverified"
          gracePeriodExpiresAt={futureDate.toISOString()}
        />
      );

      expect(
        screen.getByText("Verification Grace Period Active")
      ).toBeInTheDocument();
      expect(screen.getByText(/14 days remaining/)).toBeInTheDocument();
    });

    it("uses the singular form with one day left", () => {
      const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000); // rounds up to 1 day

      render(
        <PropertyVerificationBanner
          verificationStatus="unverified"
          gracePeriodExpiresAt={futureDate.toISOString()}
        />
      );

      expect(screen.getByText("1 day remaining")).toBeInTheDocument();
    });

    it("shows verify now button for admin during grace period", () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      render(
        <PropertyVerificationBanner
          verificationStatus="unverified"
          gracePeriodExpiresAt={futureDate.toISOString()}
          onVerify={mockVerify}
        />
      );

      expect(screen.getByText("Verify Now")).toBeInTheDocument();
    });
  });
});

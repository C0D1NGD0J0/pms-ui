import { fireEvent, render, screen } from "@testing-library/react";
import { AuthorizationBanner } from "@components/AuthorizationBanner";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe("AuthorizationBanner", () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  describe("when no authorization status is provided", () => {
    it("renders nothing", () => {
      const { container } = render(
        <AuthorizationBanner authorizationStatus={null} />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("when fully authorized with no expiry", () => {
    it("renders nothing", () => {
      const { container } = render(
        <AuthorizationBanner authorizationStatus={{ isAuthorized: true }} />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("when authorized but expiring within 30 days", () => {
    it("shows a warning banner with days remaining", () => {
      render(
        <AuthorizationBanner
          authorizationStatus={{ isAuthorized: true, daysUntilExpiry: 15 }}
        />
      );

      expect(
        screen.getByText("Management Authorization Expiring")
      ).toBeInTheDocument();
      expect(screen.getByText("15 days")).toBeInTheDocument();
    });

    it("shows singular day text for 1 day", () => {
      render(
        <AuthorizationBanner
          authorizationStatus={{ isAuthorized: true, daysUntilExpiry: 1 }}
        />
      );

      expect(screen.getByText("1 day")).toBeInTheDocument();
    });

    it("shows renew action button when editUrl is provided", () => {
      render(
        <AuthorizationBanner
          authorizationStatus={{ isAuthorized: true, daysUntilExpiry: 10 }}
          editUrl="/properties/cuid/pid/edit"
        />
      );

      expect(screen.getByText("Renew Authorization")).toBeInTheDocument();
    });

    it("navigates client-side to the edit page on renew", () => {
      render(
        <AuthorizationBanner
          authorizationStatus={{ isAuthorized: true, daysUntilExpiry: 10 }}
          editUrl="/properties/cuid/pid/edit"
        />
      );

      fireEvent.click(screen.getByText("Renew Authorization"));

      expect(mockPush).toHaveBeenCalledWith("/properties/cuid/pid/edit");
    });
  });

  describe("when not authorized", () => {
    it("shows an error banner with default message", () => {
      render(
        <AuthorizationBanner authorizationStatus={{ isAuthorized: false }} />
      );

      expect(
        screen.getByText("Management Authorization Required")
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Management authorization is inactive or expired. Lease creation and rent collection are blocked."
        )
      ).toBeInTheDocument();
    });

    it("shows custom reason when provided", () => {
      render(
        <AuthorizationBanner
          authorizationStatus={{
            isAuthorized: false,
            reason: "Management authorization expired on 9/1/2026.",
          }}
        />
      );

      expect(
        screen.getByText("Management authorization expired on 9/1/2026.")
      ).toBeInTheDocument();
    });

    it("shows update action button when editUrl is provided", () => {
      render(
        <AuthorizationBanner
          authorizationStatus={{ isAuthorized: false }}
          editUrl="/properties/cuid/pid/edit"
        />
      );

      expect(screen.getByText("Update Authorization")).toBeInTheDocument();
    });

    it("navigates client-side to the edit page on update", () => {
      render(
        <AuthorizationBanner
          authorizationStatus={{ isAuthorized: false }}
          editUrl="/properties/cuid/pid/edit"
        />
      );

      fireEvent.click(screen.getByText("Update Authorization"));

      expect(mockPush).toHaveBeenCalledWith("/properties/cuid/pid/edit");
    });
  });

  describe("when authorized with expiry beyond 30 days", () => {
    it("renders nothing", () => {
      const { container } = render(
        <AuthorizationBanner
          authorizationStatus={{ isAuthorized: true, daysUntilExpiry: 60 }}
        />
      );
      expect(container.firstChild).toBeNull();
    });
  });
});

import { authService } from "@services/auth";
import { waitFor, render, screen } from "@tests/utils/test-utils";
import { PasskeyManager } from "@app/(protectedRoutes)/profile/[uid]/components/PasskeyManager";

jest.mock("@services/auth");
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      "security.passkeys": "Passkeys",
      "security.passkeyName": "Passkey Name",
      "security.passkeyNamePlaceholder": 'e.g. "MacBook Touch ID"',
      "security.addPasskey": "Add Passkey",
      "security.registering": "Registering...",
      "security.loadingPasskeys": "Loading passkeys...",
      "security.noPasskeys": "No passkeys registered yet. Add one to sign in.",
      "security.unnamedPasskey": "Unnamed Passkey",
      "security.synced": "synced",
      "security.syncedAcrossDevices": "Synced across devices",
      "security.unknownDate": "Unknown",
      "security.neverUsed": "Never used",
      "security.enterPasswordToConfirm": "Enter password to confirm",
      "security.confirm": "Confirm",
      "security.cancel": "Cancel",
      "security.removePasskey": "Remove passkey",
      "security.passkeyRemoved": "Passkey removed.",
      "security.passkeyRegistered": "Passkey registered.",
      "security.passkeyNameRequired": "Please enter a name.",
      "security.passkeyCancelled": "Registration cancelled.",
      "security.passkeyRemoveFailed": "Failed to remove passkey",
      "security.passkeyRegisterFailed": "Failed to register passkey",
      "security.browserNoPasskey": "Your browser does not support passkeys.",
      "security.lastUsed": "Used {date}",
    };
    return map[key] ?? key;
  },
}));

const mockAuthService = authService as jest.Mocked<typeof authService>;

describe("PasskeyManager", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("when WebAuthn is not supported", () => {
    beforeEach(() => {
      Object.defineProperty(window, "PublicKeyCredential", {
        value: undefined,
        writable: true,
        configurable: true,
      });
    });

    it("shows unsupported message", () => {
      render(<PasskeyManager cuid="client-123" />);
      expect(
        screen.getByText("Your browser does not support passkeys.")
      ).toBeInTheDocument();
    });

    it("does not render add passkey form", () => {
      render(<PasskeyManager cuid="client-123" />);
      expect(screen.queryByText("Passkey Name")).not.toBeInTheDocument();
    });
  });

  describe("when WebAuthn is supported", () => {
    beforeEach(() => {
      Object.defineProperty(window, "PublicKeyCredential", {
        value: class {},
        writable: true,
        configurable: true,
      });
    });

    it("shows empty state when no passkeys", async () => {
      mockAuthService.listPasskeys = jest.fn().mockResolvedValue([]);

      render(<PasskeyManager cuid="client-123" />);

      await waitFor(() => {
        expect(
          screen.getByText(/No passkeys registered yet/i)
        ).toBeInTheDocument();
      });
    });

    it("renders add passkey form", async () => {
      mockAuthService.listPasskeys = jest.fn().mockResolvedValue([]);

      render(<PasskeyManager cuid="client-123" />);

      await waitFor(() => {
        expect(screen.getByText("Passkey Name")).toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: /add passkey/i })
        ).toBeInTheDocument();
      });
    });

    it("disables Add Passkey button when name is empty", async () => {
      mockAuthService.listPasskeys = jest.fn().mockResolvedValue([]);

      render(<PasskeyManager cuid="client-123" />);

      await waitFor(() => {
        const btn = screen.getByRole("button", { name: /add passkey/i });
        expect(btn).toBeDisabled();
      });
    });

    it("renders passkey list with names and dates", async () => {
      mockAuthService.listPasskeys = jest.fn().mockResolvedValue([
        {
          credentialId: "cred-1",
          friendlyName: "MacBook Touch ID",
          deviceType: "platform",
          backedUp: true,
          createdAt: "2026-09-01T00:00:00Z",
          lastUsedAt: null,
        },
        {
          credentialId: "cred-2",
          friendlyName: "YubiKey",
          deviceType: "cross-platform",
          backedUp: false,
          createdAt: "2026-08-15T00:00:00Z",
          lastUsedAt: "2026-09-10T00:00:00Z",
        },
      ]);

      render(<PasskeyManager cuid="client-123" />);

      await waitFor(() => {
        expect(screen.getByText("MacBook Touch ID")).toBeInTheDocument();
        expect(screen.getByText("YubiKey")).toBeInTheDocument();
        expect(screen.getByText("synced")).toBeInTheDocument();
      });
    });
  });
});

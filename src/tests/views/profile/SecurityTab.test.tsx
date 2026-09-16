import { authService } from "@services/auth";
import { fireEvent, waitFor, render, screen } from "@tests/utils/test-utils";
import { SecurityTab } from "@app/(protectedRoutes)/profile/[uid]/components/SecurityTab";

jest.mock("@services/auth");
jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      "security.changePassword": "Change Password",
      "security.changePasswordDescription": "Enter your current password...",
      "security.currentPassword": "Current Password",
      "security.currentPasswordPlaceholder": "Enter your current password",
      "security.newPassword": "New Password",
      "security.newPasswordPlaceholder": "Enter new password",
      "security.confirmPassword": "Confirm New Password",
      "security.confirmPasswordPlaceholder": "Confirm new password",
      "security.updatePassword": "Update Password",
      "security.passwordUpdated": "Password Updated",
      "security.passwordUpdatedMessage": "Your password has been changed.",
      "security.passwordUpdateFailed": "Failed to Update Password",
      "security.passkeys": "Passkeys",
      "security.passkeysDescription": "Sign in with your fingerprint...",
      "security.dangerZone": "Danger Zone",
      "security.dangerZoneDescription": "Irreversible account actions",
      "security.requestAccountDeletion": "Request Account Deletion",
      "security.browserNoPasskey": "Browser does not support passkeys.",
    };
    return map[key] ?? key;
  },
}));

jest.mock("@store/auth.store", () => ({
  useAuth: () => ({
    user: {
      uid: "user-123",
      client: { cuid: "client-123" },
    },
  }),
  useAuthActions: () => ({
    setUser: jest.fn(),
    setClient: jest.fn(),
    logout: jest.fn(),
  }),
}));

const mockAuthService = authService as jest.Mocked<typeof authService>;

describe("SecurityTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // PasskeyManager uses WebAuthn check — default to unsupported
    Object.defineProperty(window, "PublicKeyCredential", {
      value: undefined,
      writable: true,
      configurable: true,
    });
  });

  it("renders the change password form", () => {
    render(<SecurityTab />);
    expect(screen.getByText("Change Password")).toBeInTheDocument();
    expect(screen.getByText("Current Password")).toBeInTheDocument();
    expect(screen.getByText("New Password")).toBeInTheDocument();
    expect(screen.getByText("Confirm New Password")).toBeInTheDocument();
  });

  it("renders Update Password button", () => {
    render(<SecurityTab />);
    expect(
      screen.getByRole("button", { name: /update password/i })
    ).toBeInTheDocument();
  });

  it("renders Passkeys section", () => {
    render(<SecurityTab />);
    expect(screen.getByText("Passkeys")).toBeInTheDocument();
  });

  it("renders Danger Zone section", () => {
    render(<SecurityTab />);
    expect(screen.getByText("Danger Zone")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /request account deletion/i })
    ).toBeInTheDocument();
  });

  it("calls changePassword on valid form submit", async () => {
    mockAuthService.changePassword = jest.fn().mockResolvedValue({
      success: true,
      msg: "Password updated",
    });

    render(<SecurityTab />);

    const currentPw = screen.getByPlaceholderText(
      "Enter your current password"
    );
    const newPw = screen.getByPlaceholderText("Enter new password");
    const confirmPw = screen.getByPlaceholderText("Confirm new password");

    fireEvent.change(currentPw, { target: { value: "OldPass1" } });
    fireEvent.change(newPw, { target: { value: "NewPass1" } });
    fireEvent.change(confirmPw, { target: { value: "NewPass1" } });

    const submitBtn = screen.getByRole("button", { name: /update password/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockAuthService.changePassword).toHaveBeenCalledWith({
        currentPassword: "OldPass1",
        newPassword: "NewPass1",
      });
    });
  });
});

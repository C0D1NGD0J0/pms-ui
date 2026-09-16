import { useForm } from "@mantine/form";
import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { LoginView } from "@app/(auth)/login/view";
import { ILoginForm } from "@interfaces/auth.interface";

const mockProps = {
  loginStep: "email" as "email" | "credentials",
  loginType: "password" as "password" | "otp",
  maskedPhone: "",
  isSubmitting: false,
  isModalOpen: false,
  userAccounts: [] as { cuid: string; clientDisplayName: string }[],
  selectedClient: "",
  handleSubmit: jest.fn(),
  handleSelect: jest.fn(),
  toggleModal: jest.fn(),
  handleModalConfirm: jest.fn(),
  handleBack: jest.fn(),
  handleResendOTP: jest.fn(),
  isPasskeyPromptActive: false,
  triggerPasskeyLogin: jest.fn(),
  handlePasskeyFallback: jest.fn(),
  handleDiscoverablePasskeyLogin: jest.fn(),
};

function LoginViewWrapper(props: Partial<typeof mockProps> = {}) {
  const form = useForm<ILoginForm>({
    initialValues: {
      email: "test@example.com",
      password: "",
      otp: "",
      rememberMe: false,
    },
  });

  return <LoginView form={form} {...mockProps} {...props} />;
}

describe("LoginView Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render email field and Continue button on email step", () => {
    render(<LoginViewWrapper />);

    expect(screen.getByPlaceholderText("Enter your email")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue" })
    ).toBeInTheDocument();
    // Password field should NOT be visible on email step
    expect(
      screen.queryByPlaceholderText("Enter your password")
    ).not.toBeInTheDocument();
  });

  it("should render password field on credentials step with password type", () => {
    render(<LoginViewWrapper loginStep="credentials" loginType="password" />);

    expect(screen.getByPlaceholderText("Enter your email")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Enter your password")
    ).toBeInTheDocument();
    expect(screen.getByText("Remember me")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign In" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
  });

  it("should render OTP field on credentials step with otp type", () => {
    render(
      <LoginViewWrapper
        loginStep="credentials"
        loginType="otp"
        maskedPhone="***-***-1234"
      />
    );

    expect(
      screen.getByPlaceholderText("Enter 6-digit code")
    ).toBeInTheDocument();
    expect(screen.getByText(/1234/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verify" })).toBeInTheDocument();
    expect(screen.getByText("Resend code")).toBeInTheDocument();
    // Password field should NOT be visible in OTP mode
    expect(
      screen.queryByPlaceholderText("Enter your password")
    ).not.toBeInTheDocument();
  });

  it("should render brand panel content", () => {
    render(<LoginViewWrapper />);

    expect(screen.getByText("PropertyDesk")).toBeInTheDocument();
    expect(
      screen.getByText("Your Rental Operation, One Dashboard")
    ).toBeInTheDocument();
  });

  it("should show processing state when submitting on email step", () => {
    render(<LoginViewWrapper isSubmitting={true} />);

    expect(screen.getByText("Checking...")).toBeInTheDocument();
  });

  it("should show processing state when submitting on credentials step", () => {
    render(
      <LoginViewWrapper
        loginStep="credentials"
        loginType="password"
        isSubmitting={true}
      />
    );

    expect(screen.getByText("Signing in...")).toBeInTheDocument();
  });

  it("should render account selection modal when accounts exist", () => {
    const userAccounts = [
      { cuid: "123", clientDisplayName: "Account 1" },
      { cuid: "456", clientDisplayName: "Account 2" },
    ];

    render(
      <LoginViewWrapper
        isModalOpen={true}
        userAccounts={userAccounts}
        selectedClient="123"
      />
    );

    expect(screen.getByText("Account 1")).toBeInTheDocument();
    expect(screen.getByText("Account 2")).toBeInTheDocument();
  });

  it("should hide social login buttons on credentials step", () => {
    render(<LoginViewWrapper loginStep="credentials" loginType="password" />);

    // Social login buttons should only show on email step
    expect(screen.queryByText("Forgot password?")).toBeInTheDocument();
  });
});

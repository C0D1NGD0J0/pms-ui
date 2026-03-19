import { useForm } from "@mantine/form";
import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { IResetPasswordForm } from "@interfaces/auth.interface";
import { ResetPasswordView } from "@app/(auth)/reset_password/[token]/view";

const mockProps = {
  isPending: false,
  handleSubmit: jest.fn(),
  token: "test-token",
};

function ResetPasswordViewWrapper(props: Partial<typeof mockProps> = {}) {
  const form = useForm<IResetPasswordForm>({
    initialValues: {
      password: "",
      cpassword: "",
      token: "test-token",
    },
  });

  return <ResetPasswordView form={form} {...mockProps} {...props} />;
}

describe("ResetPasswordView Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render reset password form with correct elements", () => {
    render(<ResetPasswordViewWrapper />);

    expect(screen.getByText("Reset Your Password")).toBeInTheDocument();
    expect(
      screen.getByText("Secure your account with a strong password")
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Create new password")
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Confirm new password")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset Password" })
    ).toBeInTheDocument();
  });

  it("should show loading when no token is provided", () => {
    render(<ResetPasswordViewWrapper token="" />);

    expect(screen.getByText("Broken url...")).toBeInTheDocument();
  });

  it("should show processing state when submitting", () => {
    render(<ResetPasswordViewWrapper isPending={true} />);

    expect(screen.getByText("Resetting...")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /resetting/i })
    ).toBeInTheDocument();
  });

  it("should render footer link to login", () => {
    render(<ResetPasswordViewWrapper />);

    expect(
      screen.getByText(/Remember your password\?/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Sign in" })
    ).toHaveAttribute("href", "/login");
  });
});

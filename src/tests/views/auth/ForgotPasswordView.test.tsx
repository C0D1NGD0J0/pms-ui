import { useForm } from "@mantine/form";
import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { ForgotPasswordView } from "@app/(auth)/forgot_password/view";
import { ForgotPasswordForm } from "@app/(auth)/forgot_password/hook/useForgotPasswordLogic";

const mockProps = {
  isPending: false,
  handleSubmit: jest.fn(),
};

function ForgotPasswordViewWrapper(props: Partial<typeof mockProps> = {}) {
  const form = useForm<ForgotPasswordForm>({
    initialValues: {
      email: "",
    },
  });

  return <ForgotPasswordView form={form} {...mockProps} {...props} />;
}

describe("ForgotPasswordView Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render forgot password form with correct elements", () => {
    render(<ForgotPasswordViewWrapper />);

    expect(screen.getAllByText("Forgot Password?").length).toBeGreaterThan(0);
    expect(
      screen.getByText("Don't worry, it happens to everyone")
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Enter your registered email")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Send Reset Link" })
    ).toBeInTheDocument();
  });

  it("should show processing state when submitting", () => {
    render(<ForgotPasswordViewWrapper isPending={true} />);

    expect(screen.getByText("Sending...")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sending/i })
    ).toBeInTheDocument();
  });

  it("should render footer link to login", () => {
    render(<ForgotPasswordViewWrapper />);

    expect(screen.getByText(/Remember your password\?/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
  });
});

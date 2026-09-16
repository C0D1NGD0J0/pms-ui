import { useForm } from "@mantine/form";
import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { IAccountActivationForm } from "@interfaces/auth.interface";
import { AccountActivationView } from "@app/(auth)/account_activation/[cuid]/view";

const today = new Date().toISOString().split("T")[0];

const mockProps = {
  isPending: false,
  handleSubmit: jest.fn(),
  token: "test-token",
  today,
  email: "",
  setEmail: jest.fn(),
  emailError: "",
  isSuccess: false,
  isPopoverOpen: false,
  setIsPopoverOpen: jest.fn(),
  showResendActivation: false,
  handleResendActivation: jest.fn(),
  setEmailError: jest.fn(),
};

function AccountActivationViewWrapper(props: Partial<typeof mockProps> = {}) {
  const form = useForm<IAccountActivationForm>({
    initialValues: {
      token: "test-token",
      cuid: "test-cuid",
      firstName: "",
      lastName: "",
      consentDate: today,
    },
  });

  return <AccountActivationView form={form} {...mockProps} {...props} />;
}

describe("AccountActivationView Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render the consent form", () => {
    render(<AccountActivationViewWrapper />);

    expect(screen.getByText("Account Consent")).toBeInTheDocument();
    // AuthIconInput renders a <label> without htmlFor, so query by text content
    expect(screen.getByText("First Name")).toBeInTheDocument();
    expect(screen.getByText("Last Name")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /I Consent & Activate Account/i })
    ).toBeInTheDocument();
  });

  it("should show loading when no token is provided", () => {
    render(<AccountActivationViewWrapper token={null as any} />);

    expect(screen.getByText("Broken url...")).toBeInTheDocument();
  });

  it("should show success message when activation is successful", () => {
    render(<AccountActivationViewWrapper isSuccess={true} />);

    const matches = screen.getAllByText(/Your account is now active/i);
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("link", { name: "Sign in to your account" })
    ).toBeInTheDocument();
  });

  it("should show resend activation option when needed", () => {
    render(<AccountActivationViewWrapper showResendActivation={true} />);

    expect(screen.getByText("Request new link")).toBeInTheDocument();
  });

  it("should show processing state when submitting", () => {
    render(<AccountActivationViewWrapper isPending={true} />);

    // Button component uses loadingText="Processing..." when loading=true
    expect(
      screen.getByRole("button", { name: /Processing.../i })
    ).toBeInTheDocument();
  });

  it("should render consent notice text", () => {
    render(<AccountActivationViewWrapper />);

    expect(
      screen.getAllByText(/Terms of Service/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/Privacy Policy/i).length
    ).toBeGreaterThanOrEqual(1);
  });
});

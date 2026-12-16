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

  it("should show processing state when submitting", () => {
    render(<ForgotPasswordViewWrapper isPending={true} />);

    expect(screen.getByText("Sending...")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sending/i })
    ).toBeInTheDocument();
  });
});

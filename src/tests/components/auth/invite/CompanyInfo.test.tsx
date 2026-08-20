import { useForm } from "@mantine/form";
import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { ISignupForm } from "@interfaces/auth.interface";
import CompanyInfo from "@app/(auth)/register/view/CompanyInfo";

function CompanyInfoWrapper() {
  const form = useForm<ISignupForm>({
    initialValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      cpassword: "",
      location: "",
      accountType: {
        planId: "corporate",
        isEnterpriseAccount: true,
        billingInterval: "monthly" as const,
        category: "business" as const,
        planName: "essential" as const,
      },
      phoneNumber: "",
      displayName: "",
      termsAccepted: true as const,
      dataProcessingConsent: true as const,
      companyProfile: {
        tradingName: "",
        legalEntityName: "",
        website: "",
        companyEmail: "",
        companyPhone: "",
      },
    },
  });

  const handleOnChange = jest.fn();

  return <CompanyInfo formContext={form} onChange={handleOnChange} />;
}

describe("CompanyInfo Component", () => {
  it("should render all required company info fields", () => {
    render(<CompanyInfoWrapper />);

    // Labels use title case in the actual component
    expect(screen.getByText("Registered Name")).toBeInTheDocument();
    expect(screen.getByText("Trading Name")).toBeInTheDocument();
    expect(screen.getByText("Business Email")).toBeInTheDocument();
    expect(screen.getByText("Business Phone Number")).toBeInTheDocument();
    expect(screen.getByText("Business Website (Optional)")).toBeInTheDocument();
  });

  it("should render multiple input fields for company info", () => {
    render(<CompanyInfoWrapper />);

    // Check that multiple input fields are rendered
    const inputs = screen.getAllByRole("textbox");
    expect(inputs.length).toBeGreaterThan(3); // Should have multiple input fields
  });
});

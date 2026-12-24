import { useForm } from "@mantine/form";
import { render } from "@tests/utils/test-utils";
import { ISignupForm } from "@interfaces/auth.interface";
import { zod4Resolver } from "mantine-form-zod-resolver";
import { RegisterView } from "@app/(auth)/register/view";
import { fireEvent, screen } from "@testing-library/react";
import { SignupSchema } from "@validations/auth.validations";

jest.mock("@hooks/useGeolocation", () => ({
  useGeolocation: () => ({
    detectLocation: jest
      .fn()
      .mockResolvedValue({ location: "", countryCode: "" }),
    isDetecting: false,
    error: null,
  }),
}));

const mockPlansData = [
  {
    planName: "essential",
    name: "Basic",
    description: "For individual landlords",
    trialDays: 14,
    ctaText: "Get Started",
    isFeatured: false,
    displayOrder: 1,
    priceInCents: 0,
    transactionFeePercent: 0,
    isCustomPricing: false,
    seatPricing: {
      includedSeats: 1,
      additionalSeatPriceCents: 0,
      maxAdditionalSeats: 0,
    },
    limits: { maxProperties: 3, maxUnits: 10, maxVendors: 5 },
    entitlements: {},
    featureList: ["Up to 3 properties"],
    pricing: {
      monthly: {
        priceId: null,
        priceInCents: 0,
        displayPrice: "Free",
        lookUpKey: null,
      },
      annual: {
        priceId: null,
        priceInCents: 0,
        displayPrice: "Free",
        savingsPercent: 0,
        savingsDisplay: "$0",
        lookUpKey: null,
      },
    },
  },
  {
    planName: "starter",
    name: "Starter",
    description: "For growing portfolios",
    trialDays: 14,
    ctaText: "Start Free Trial",
    isFeatured: false,
    displayOrder: 2,
    priceInCents: 2900,
    transactionFeePercent: 2,
    isCustomPricing: false,
    seatPricing: {
      includedSeats: 2,
      additionalSeatPriceCents: 500,
      maxAdditionalSeats: 3,
    },
    limits: { maxProperties: 10, maxUnits: 50, maxVendors: 10 },
    entitlements: {},
    featureList: ["Up to 10 properties"],
    pricing: {
      monthly: {
        priceId: "price_starter_m",
        priceInCents: 2900,
        displayPrice: "$29",
        lookUpKey: "starter_monthly",
      },
      annual: {
        priceId: "price_starter_a",
        priceInCents: 27840,
        displayPrice: "$278",
        savingsPercent: 20,
        savingsDisplay: "$70",
        lookUpKey: "starter_annual",
      },
    },
  },
  {
    planName: "growth",
    name: "Professional",
    description: "For professional managers",
    trialDays: 14,
    ctaText: "Start Free Trial",
    isFeatured: true,
    featuredBadge: "Most Popular",
    displayOrder: 3,
    priceInCents: 7900,
    transactionFeePercent: 1.5,
    isCustomPricing: false,
    seatPricing: {
      includedSeats: 5,
      additionalSeatPriceCents: 800,
      maxAdditionalSeats: 10,
    },
    limits: { maxProperties: 50, maxUnits: 200, maxVendors: 25 },
    entitlements: {},
    featureList: ["Up to 50 properties"],
    pricing: {
      monthly: {
        priceId: "price_growth_m",
        priceInCents: 7900,
        displayPrice: "$79",
        lookUpKey: "growth_monthly",
      },
      annual: {
        priceId: "price_growth_a",
        priceInCents: 75840,
        displayPrice: "$758",
        savingsPercent: 20,
        savingsDisplay: "$190",
        lookUpKey: "growth_annual",
      },
    },
  },
];

const mockProps = {
  isPending: false,
  currentStep: 0,
  nextStep: jest.fn(),
  prevStep: jest.fn(),
  accountType: null as "business" | "individual" | null,
  goToPlanSelection: jest.fn(),
  goToAccountTypeSelection: jest.fn(),
  handleSelectAccountType: jest.fn(),
  handleOnChange: jest.fn(),
  handleSubmit: jest.fn(),
  selectedPlan: null as string | null,
  handleSelectPlan: jest.fn(),
  plansData: mockPlansData,
  isLoadingPlans: false,
  isPlansError: false,
  registrationSuccess: false,
};

const defaultFormValues: ISignupForm = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  cpassword: "",
  location: "",
  accountType: {
    isEnterpriseAccount: false,
    billingInterval: "monthly",
    category: "individual",
    planName: "essential",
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
    companyAddress: "",
  },
};

function RegisterViewWrapper(props: Partial<typeof mockProps> = {}) {
  const form = useForm<ISignupForm>({
    initialValues: defaultFormValues,
  });

  return <RegisterView form={form} {...mockProps} {...props} />;
}

describe("RegisterView Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render plan selection step (Step 1)", () => {
    render(<RegisterViewWrapper currentStep={1} />);

    expect(screen.getByText("Choose Your Perfect Plan")).toBeInTheDocument();
    expect(screen.getByText("Basic")).toBeInTheDocument();
    expect(screen.getByText("Starter")).toBeInTheDocument();
    expect(screen.getByText("Professional")).toBeInTheDocument();
  });

  it("should call handleSelectPlan when a plan is clicked", () => {
    const handleSelectPlanMock = jest.fn();
    const { container } = render(
      <RegisterViewWrapper
        currentStep={1}
        handleSelectPlan={handleSelectPlanMock}
      />
    );

    const starterCard = container.querySelector('[data-plan="starter"]');
    const starterButton = starterCard?.querySelector("button");

    if (starterButton) {
      fireEvent.click(starterButton);
    }

    expect(handleSelectPlanMock).toHaveBeenCalledTimes(1);
    expect(handleSelectPlanMock.mock.calls[0][0]).toBe("starter");
    expect(handleSelectPlanMock.mock.calls[0][1]).toBe("price_starter_m"); // pricingId
    expect(handleSelectPlanMock.mock.calls[0][2]).toBe("starter_monthly"); // lookUpKey
  });

  it("hides the honeypot field from people, screen readers and the tab order", () => {
    const { container } = render(<RegisterViewWrapper currentStep={2} />);

    const honeypot = container.querySelector(
      'input[name="website"]'
    ) as HTMLInputElement;
    expect(honeypot).toBeInTheDocument();
    expect(honeypot.tabIndex).toBe(-1);
    expect(honeypot.closest("[aria-hidden='true']")).toHaveClass("sr-only");
  });

  it("should show selected plan in subtitle when plan is selected", () => {
    render(<RegisterViewWrapper currentStep={2} selectedPlan="starter" />);

    expect(screen.getByText("Selected Plan: Starter")).toBeInTheDocument();
  });

  it("should show processing state when submitting", () => {
    render(<RegisterViewWrapper isPending={true} currentStep={2} />);

    expect(screen.getByText("Creating account...")).toBeInTheDocument();
  });

  it("should render company info step (Step 3) for corporate accounts", () => {
    function CorporateRegisterWrapper() {
      const form = useForm<ISignupForm>({
        initialValues: {
          ...defaultFormValues,
          accountType: {
            planId: "growth",
            isEnterpriseAccount: true,
            billingInterval: "monthly",
            category: "business",
            planName: "growth",
          },
        },
      });

      return (
        <RegisterView
          form={form}
          {...mockProps}
          currentStep={3}
          selectedPlan="growth"
        />
      );
    }

    render(<CorporateRegisterWrapper />);

    expect(
      screen.getByRole("heading", { name: "Company Information" })
    ).toBeInTheDocument();
    expect(screen.getByText("Registered Name")).toBeInTheDocument();
    expect(screen.getByText("Trading Name")).toBeInTheDocument();
    expect(screen.getByText("Business Email")).toBeInTheDocument();
  });

  it("should show Next button on Step 2 for corporate accounts", () => {
    function CorporateRegisterWrapper() {
      const form = useForm<ISignupForm>({
        initialValues: {
          ...defaultFormValues,
          accountType: {
            planId: "growth",
            isEnterpriseAccount: true,
            billingInterval: "monthly",
            category: "business",
            planName: "growth",
          },
        },
      });

      return (
        <RegisterView
          form={form}
          {...mockProps}
          currentStep={2}
          selectedPlan="growth"
        />
      );
    }

    render(<CorporateRegisterWrapper />);

    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  describe("opening the password modal", () => {
    const completedFormValues: ISignupForm = {
      ...defaultFormValues,
      firstName: "Ada",
      lastName: "Obi",
      email: "ada@example.com",
      displayName: "Ada Obi",
      location: "Lagos, Nigeria",
      phoneNumber: "+2348031234567",
    };

    function ValidatedRegisterWrapper({
      initialValues,
    }: {
      initialValues: ISignupForm;
    }) {
      const form = useForm<ISignupForm>({
        initialValues,
        validate: zod4Resolver(SignupSchema),
      });

      return <RegisterView form={form} {...mockProps} currentStep={2} />;
    }

    it("stays closed when the phone number is invalid", () => {
      render(
        <ValidatedRegisterWrapper
          initialValues={{ ...completedFormValues, phoneNumber: "12345" }}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

      expect(screen.queryByText("Set Your Password")).not.toBeInTheDocument();
      expect(
        screen.getByText(/specify a valid phone number/i)
      ).toBeInTheDocument();
    });

    it("opens when the optional phone number was left blank", () => {
      render(
        <ValidatedRegisterWrapper
          initialValues={{ ...completedFormValues, phoneNumber: "" }}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

      expect(screen.getByText("Set Your Password")).toBeInTheDocument();
    });

    it("opens when the phone number is written with spaces and brackets", () => {
      render(
        <ValidatedRegisterWrapper
          initialValues={{
            ...completedFormValues,
            phoneNumber: "+1 (416) 555-1234",
          }}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

      expect(screen.getByText("Set Your Password")).toBeInTheDocument();
    });

    it("opens once every required field is filled", () => {
      render(<ValidatedRegisterWrapper initialValues={completedFormValues} />);

      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

      expect(screen.getByText("Set Your Password")).toBeInTheDocument();
    });
  });
});

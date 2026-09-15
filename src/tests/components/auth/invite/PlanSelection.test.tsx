import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import PlanSelection from "@app/(auth)/register/view/SubscriptionPlans";
import { IServerSubscriptionPlan } from "@interfaces/subscription.interface";

const mockPlans: IServerSubscriptionPlan[] = [
  {
    planName: "essential",
    name: "Essential",
    description: "Get started for free",
    displayOrder: 1,
    isFeatured: false,
    isCustomPricing: false,
    trialDays: 0,
    ctaText: "Get Started Free",
    featureList: ["Tenant management"],
    disabledFeatures: [],
    transactionFeePercent: 5,
    pricing: {
      monthly: {
        priceId: "",
        priceInCents: 0,
        displayPrice: "Free",
        lookUpKey: null,
      },
      annual: {
        priceId: "",
        priceInCents: 0,
        displayPrice: "Free",
        savingsPercent: 0,
        savingsDisplay: "",
        lookUpKey: null,
      },
    },
    seatPricing: {
      includedSeats: 2,
      additionalSeatPriceCents: 0,
      maxAdditionalSeats: 0,
      lookUpKey: "",
    },
  },
  {
    planName: "growth",
    name: "Growth",
    description: "For growing portfolios",
    displayOrder: 2,
    isFeatured: true,
    featuredBadge: "Most Popular",
    isCustomPricing: false,
    trialDays: 14,
    ctaText: "Start Free Trial",
    featureList: ["Everything in Essential", "Online payments"],
    disabledFeatures: [],
    transactionFeePercent: 3,
    pricing: {
      monthly: {
        priceId: "price_growth_m",
        priceInCents: 7999,
        displayPrice: "$79.99",
        lookUpKey: "growth_monthly",
      },
      annual: {
        priceId: "price_growth_a",
        priceInCents: 76790,
        displayPrice: "$63.99",
        savingsPercent: 20,
        savingsDisplay: "Save 20%",
        lookUpKey: "growth_annual",
      },
    },
    seatPricing: {
      includedSeats: 5,
      additionalSeatPriceCents: 999,
      maxAdditionalSeats: 10,
      lookUpKey: "growth_seat",
    },
  },
];

describe("PlanSelection Component", () => {
  const mockOnSelectPlan = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders error state when no plans provided", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} isPlansError />);

    expect(screen.getByText("Unable to Load Plans")).toBeInTheDocument();
  });

  it("renders loading state", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} isLoadingPlans />);

    expect(
      screen.getByText("Loading subscription plans...")
    ).toBeInTheDocument();
  });

  it("renders plan cards when data is provided", () => {
    render(
      <PlanSelection onSelectPlan={mockOnSelectPlan} plansData={mockPlans} />
    );

    expect(screen.getByText("Essential")).toBeInTheDocument();
    expect(screen.getByText("Growth")).toBeInTheDocument();
  });

  it("renders featured badge on Growth plan", () => {
    render(
      <PlanSelection onSelectPlan={mockOnSelectPlan} plansData={mockPlans} />
    );

    expect(screen.getByText("Most Popular")).toBeInTheDocument();
  });

  it("renders plan descriptions", () => {
    render(
      <PlanSelection onSelectPlan={mockOnSelectPlan} plansData={mockPlans} />
    );

    expect(screen.getByText("Get started for free")).toBeInTheDocument();
    expect(screen.getByText("For growing portfolios")).toBeInTheDocument();
  });

  it("renders CTA buttons", () => {
    render(
      <PlanSelection onSelectPlan={mockOnSelectPlan} plansData={mockPlans} />
    );

    expect(screen.getByText("Get Started Free")).toBeInTheDocument();
    expect(screen.getByText("Start Free Trial")).toBeInTheDocument();
  });

  it("calls onSelectPlan when CTA is clicked", () => {
    render(
      <PlanSelection onSelectPlan={mockOnSelectPlan} plansData={mockPlans} />
    );

    fireEvent.click(screen.getByText("Get Started Free"));

    expect(mockOnSelectPlan).toHaveBeenCalledTimes(1);
    expect(mockOnSelectPlan).toHaveBeenCalledWith(
      "essential",
      "",
      null,
      "monthly"
    );
  });

  it("renders feature lists", () => {
    render(
      <PlanSelection onSelectPlan={mockOnSelectPlan} plansData={mockPlans} />
    );

    expect(screen.getByText("Tenant management")).toBeInTheDocument();
    expect(screen.getByText("Everything in Essential")).toBeInTheDocument();
  });

  it("renders billing toggle", () => {
    render(
      <PlanSelection onSelectPlan={mockOnSelectPlan} plansData={mockPlans} />
    );

    expect(screen.getByText("Monthly")).toBeInTheDocument();
    expect(screen.getByText("Annual")).toBeInTheDocument();
  });
});

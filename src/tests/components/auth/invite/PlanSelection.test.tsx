import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";
import PlanSelection from "@app/(auth)/register/view/SubscriptionPlans";

describe("PlanSelection Component", () => {
  const mockOnSelectPlan = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render login link", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    expect(screen.getByText("Already have an account?")).toBeInTheDocument();
    const loginLink = screen.getByRole("link", { name: "Sign in" });
    expect(loginLink).toBeInTheDocument();
    expect(loginLink).toHaveAttribute("href", "/login");
  });

  it("should render all plan cards", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    expect(screen.getByText("Choose Your Perfect Plan")).toBeInTheDocument();
    // Default plan names are "Basic", "Starter", "Professional"
    expect(screen.getByText("Basic")).toBeInTheDocument();
    expect(screen.getByText("Starter")).toBeInTheDocument();
    expect(screen.getByText("Professional")).toBeInTheDocument();
  });

  it("should render billing toggle with monthly selected by default", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    const monthlyLabel = screen.getByText("Monthly");
    const annualLabel = screen.getByText("Annual");

    expect(monthlyLabel).toHaveClass("active");
    expect(annualLabel).not.toHaveClass("active");
  });

  it("should toggle between monthly and annual billing", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    // Check initial monthly pricing — Professional plan shows "79"
    const priceElements = screen.getAllByText("79");
    expect(priceElements.length).toBeGreaterThan(0);

    // Click the toggle switch
    const toggleSwitch = document.querySelector(".billing-toggle__switch");
    fireEvent.click(toggleSwitch as Element);

    // Check annual pricing — Starter shows "39", Professional shows "63.20"
    expect(screen.getByText("39")).toBeInTheDocument();
    expect(screen.getByText("63.20")).toBeInTheDocument();

    // Verify annual label is active
    const annualLabel = screen.getByText("Annual");
    expect(annualLabel).toHaveClass("active");
  });

  it("should call onSelectPlan with 'basic' when basic plan CTA is clicked", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    // Basic plan CTA text is "Get Started Free"
    const basicButton = screen.getByText("Get Started Free");
    fireEvent.click(basicButton);

    // Called with planName, priceId (null), lookUpKey (null), billingInterval
    expect(mockOnSelectPlan).toHaveBeenCalledWith(
      "basic",
      null,
      null,
      "monthly"
    );
    expect(mockOnSelectPlan).toHaveBeenCalledTimes(1);
  });

  it("should call onSelectPlan with 'starter' when starter plan CTA is clicked", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    // Starter and Professional both use "Start Free Trial"
    const trialButtons = screen.getAllByText("Start Free Trial");
    fireEvent.click(trialButtons[0]); // Starter plan is first

    expect(mockOnSelectPlan).toHaveBeenCalledWith(
      "starter",
      null,
      null,
      "monthly"
    );
    expect(mockOnSelectPlan).toHaveBeenCalledTimes(1);
  });

  it("should call onSelectPlan with 'professional' when professional plan CTA is clicked", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    // Professional is the second "Start Free Trial" button
    const trialButtons = screen.getAllByText("Start Free Trial");
    fireEvent.click(trialButtons[1]);

    expect(mockOnSelectPlan).toHaveBeenCalledWith(
      "professional",
      null,
      null,
      "monthly"
    );
    expect(mockOnSelectPlan).toHaveBeenCalledTimes(1);
  });

  it("should display 'Most Popular' badge on Starter plan", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    expect(screen.getByText("Most Popular")).toBeInTheDocument();
  });

  it("should not render feature list items when featureList is empty", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    // Default plans have empty featureList arrays — no feature text is rendered
    // Only the transaction fee line is rendered per plan
    const transactionFeeItems = screen.getAllByText(/% transaction fee/);
    expect(transactionFeeItems.length).toBe(3); // One per plan
  });

  it("should display enterprise CTA section", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    expect(
      screen.getByText("Need an Enterprise Solution?")
    ).toBeInTheDocument();
    expect(screen.getByText("Custom integrations")).toBeInTheDocument();
    expect(screen.getByText("Dedicated account manager")).toBeInTheDocument();
  });

  it("should display Save 20% badge on billing toggle", () => {
    render(<PlanSelection onSelectPlan={mockOnSelectPlan} />);

    expect(screen.getByText("Save 20%")).toBeInTheDocument();
  });
});

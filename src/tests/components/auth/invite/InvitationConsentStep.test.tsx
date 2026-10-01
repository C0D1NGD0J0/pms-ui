import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { InvitationConsentStep } from "@app/(auth)/invite/[cuid]/components/InvitationConsentStep";

// Mock next/link
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// Mock form components using the same pattern as AccountSetup.test.tsx
jest.mock("@components/FormElements", () => ({
  AuthIconInput: ({ label, value, onChange, name, error }: any) => (
    <div data-testid="form-field">
      {label && <label>{label}</label>}
      <input
        type="text"
        value={value}
        onChange={onChange}
        name={name}
        data-testid={`input-${name}`}
      />
      {error && <div className="error-message">{error}</div>}
    </div>
  ),
  Button: ({ label, onClick, disabled, type, loading }: any) => (
    <button
      type={type || "button"}
      onClick={onClick}
      disabled={disabled || loading}
      data-testid={`button-${label?.replace(/\s+/g, "-").toLowerCase()}`}
    >
      {loading ? "Loading..." : label}
    </button>
  ),
  Form: ({ children, onSubmit, id }: any) => (
    <form data-testid={id} onSubmit={onSubmit}>
      {children}
    </form>
  ),
}));

const defaultProps = {
  invitationPersonalInfo: { firstName: "Jane", lastName: "Doe" },
  isPending: false,
  onConfirm: jest.fn(),
  onBack: jest.fn(),
};

describe("InvitationConsentStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the consent notice", () => {
    render(<InvitationConsentStep {...defaultProps} />);

    expect(screen.getByText(/Terms of Use/i)).toBeInTheDocument();
    expect(screen.getByText(/Data Collection/i)).toBeInTheDocument();
    expect(screen.getByText(/Communication/i)).toBeInTheDocument();
    expect(screen.getByText(/Data Retention/i)).toBeInTheDocument();
    expect(screen.getByText(/Third-Party Services/i)).toBeInTheDocument();
  });

  it("links to the terms and privacy pages", () => {
    render(<InvitationConsentStep {...defaultProps} />);

    expect(
      screen.getByRole("link", { name: "Terms of Service" })
    ).toHaveAttribute("href", "/terms");
    expect(
      screen.getByRole("link", { name: "Privacy Policy" })
    ).toHaveAttribute("href", "/privacy");
  });

  it("pre-populates firstName and lastName from invitationPersonalInfo", () => {
    render(<InvitationConsentStep {...defaultProps} />);

    expect(
      (screen.getByTestId("input-firstName") as HTMLInputElement).value
    ).toBe("Jane");
    expect(
      (screen.getByTestId("input-lastName") as HTMLInputElement).value
    ).toBe("Doe");
  });

  it("pre-populates consentDate with today's date", () => {
    const today = new Date().toISOString().slice(0, 10);
    render(<InvitationConsentStep {...defaultProps} />);

    expect(
      (screen.getByTestId("input-consentDate") as HTMLInputElement).value
    ).toBe(today);
  });

  it("leaves firstName/lastName empty when not provided in invitationPersonalInfo", () => {
    render(
      <InvitationConsentStep {...defaultProps} invitationPersonalInfo={{}} />
    );

    expect(
      (screen.getByTestId("input-firstName") as HTMLInputElement).value
    ).toBe("");
    expect(
      (screen.getByTestId("input-lastName") as HTMLInputElement).value
    ).toBe("");
  });

  it("calls onBack when Back button is clicked", () => {
    render(<InvitationConsentStep {...defaultProps} />);

    fireEvent.click(screen.getByTestId("button-back"));

    expect(defaultProps.onBack).toHaveBeenCalledTimes(1);
  });

  it("renders submit button with correct label", () => {
    render(<InvitationConsentStep {...defaultProps} />);

    expect(
      screen.getByTestId("button-i-consent-&-create-account")
    ).toBeInTheDocument();
  });

  it("shows loading state when isPending is true", () => {
    render(<InvitationConsentStep {...defaultProps} isPending={true} />);

    const backButton = screen.getByTestId("button-back");
    expect(backButton).toBeDisabled();
  });

  it("allows updating firstName field", () => {
    render(<InvitationConsentStep {...defaultProps} />);

    const firstNameInput = screen.getByTestId("input-firstName");
    fireEvent.change(firstNameInput, { target: { value: "John" } });

    expect((firstNameInput as HTMLInputElement).value).toBe("John");
  });

  it("allows updating lastName field", () => {
    render(<InvitationConsentStep {...defaultProps} />);

    const lastNameInput = screen.getByTestId("input-lastName");
    fireEvent.change(lastNameInput, { target: { value: "Smith" } });

    expect((lastNameInput as HTMLInputElement).value).toBe("Smith");
  });
});

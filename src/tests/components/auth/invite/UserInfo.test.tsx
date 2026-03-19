import React from "react";
import { useForm } from "@mantine/form";
import { screen } from "@testing-library/react";
import { render } from "@tests/utils/test-utils";
import { ISignupForm } from "@interfaces/auth.interface";
import UserInfo from "@app/(auth)/register/view/UserInfo";

jest.mock("@hooks/useGeolocation", () => ({
  useGeolocation: jest.fn(() => ({
    detectLocation: jest.fn(),
    isDetecting: false,
  })),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: jest.fn(() => ({
    message: { error: jest.fn() },
    openNotification: jest.fn(),
  })),
  NotificationProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("@components/FormElements", () => ({
  AuthIconInput: ({ label, value, onChange, name, error, type, disabled }: any) => (
    <div>
      {label && <label>{label}</label>}
      <input
        type={type || "text"}
        value={value}
        onChange={onChange}
        name={name}
        disabled={disabled}
      />
      {error && <div>{error}</div>}
    </div>
  ),
  PasswordStrengthIndicator: ({ password }: any) => (
    <div data-testid="password-strength">{password ? "has-password" : ""}</div>
  ),
  FieldActionButton: ({ onClick, label, disabled }: any) => (
    <button onClick={onClick} disabled={disabled}>{label}</button>
  ),
}));

function UserInfoWrapper() {
  const form = useForm<ISignupForm>({
    initialValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      cpassword: "",
      location: "",
      accountType: {
        planId: "",
        isEnterpriseAccount: false,
        billingInterval: "monthly" as const,
      },
      phoneNumber: "",
      displayName: "",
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

  return <UserInfo formContext={form} onChange={handleOnChange} />;
}

describe("UserInfo Component", () => {
  it("should render all required user info fields", () => {
    render(<UserInfoWrapper />);

    // Labels use title case in the actual component; no "Display name" field
    expect(screen.getByText("First Name")).toBeInTheDocument();
    expect(screen.getByText("Last Name")).toBeInTheDocument();
    expect(screen.getByText("Email Address")).toBeInTheDocument();
    expect(screen.getByText("Location")).toBeInTheDocument();
    expect(screen.getByText("Phone Number")).toBeInTheDocument();
    expect(screen.getByText("Password")).toBeInTheDocument();
    expect(screen.getByText("Confirm Password")).toBeInTheDocument();
  });

  it("should render account type field", () => {
    render(<UserInfoWrapper />);

    // "Account Type" is the actual label (not "Acount type")
    expect(screen.getByText("Account Type")).toBeInTheDocument();
  });
});

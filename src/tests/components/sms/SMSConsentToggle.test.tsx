import "@testing-library/jest-dom";
import React from "react";
import { UseFormReturnType } from "@mantine/form";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProfileFormValues } from "@validations/profile.validations";
import { SettingsTab } from "@app/(protectedRoutes)/profile/[uid]/components/SettingsTab";

// ── Mock dependencies ──────────────────────────────────────────────────────
jest.mock("@theme/theme.config", () => ({
  useTheme: () => ({ setTheme: jest.fn() }),
}));

// ── Helper: create a minimal profile form mock ─────────────────────────────
const createMockProfileForm = (): UseFormReturnType<ProfileFormValues> =>
  ({
    values: {
      settings: {
        theme: "light",
        loginType: "password",
        lang: "en",
        timeZone: "UTC",
        notifications: {
          messages: true,
          comments: true,
          announcements: false,
        },
        gdprSettings: {
          dataRetentionPolicy: "standard",
          dataProcessingConsent: false,
        },
      },
      policies: {
        tos: { accepted: true },
        marketing: { accepted: false },
      },
    },
    getInputProps: jest.fn(),
    setFieldValue: jest.fn(),
  }) as unknown as UseFormReturnType<ProfileFormValues>;

describe("SettingsTab — SMS Consent Toggle", () => {
  const mockHandleNestedChange = jest.fn();
  const mockOnSMSConsentChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render the SMS Notifications toggle", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={true}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    expect(screen.getByText("SMS Notifications")).toBeInTheDocument();
  });

  it("should render disabled toggle when phone is not verified", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={false}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    // Find the SMS consent toggle by data-name attribute
    const smsToggle = document.querySelector('[data-name="smsConsent"]');
    expect(smsToggle).toBeInTheDocument();
    expect(smsToggle).toHaveAttribute("aria-disabled", "true");
  });

  it("should render enabled toggle when phone is verified", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={true}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    const smsToggle = document.querySelector('[data-name="smsConsent"]');
    expect(smsToggle).toBeInTheDocument();
    expect(smsToggle).toHaveAttribute("aria-disabled", "false");
  });

  it("should show 'Verify your phone number...' description when phone is not verified", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={false}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    expect(
      screen.getByText(
        "Verify your phone number to enable SMS notifications"
      )
    ).toBeInTheDocument();
  });

  it("should show 'Receive important notifications...' description when phone is verified", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={true}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    expect(
      screen.getByText("Receive important notifications via SMS")
    ).toBeInTheDocument();
  });

  it("should call onSMSConsentChange when toggle is clicked and phone is verified", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={true}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    const smsToggle = document.querySelector(
      '[data-name="smsConsent"]'
    ) as HTMLElement;
    fireEvent.click(smsToggle);

    expect(mockOnSMSConsentChange).toHaveBeenCalledWith(true);
  });

  it("should NOT call onSMSConsentChange when toggle is clicked and phone is not verified", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={false}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    const smsToggle = document.querySelector(
      '[data-name="smsConsent"]'
    ) as HTMLElement;
    fireEvent.click(smsToggle);

    expect(mockOnSMSConsentChange).not.toHaveBeenCalled();
  });

  it("should render toggled state when smsConsented is true", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={true}
        smsConsented={true}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    const smsToggle = document.querySelector('[data-name="smsConsent"]');
    expect(smsToggle).toHaveAttribute("aria-checked", "true");
  });

  it("should render untoggled state when smsConsented is false", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={true}
        smsConsented={false}
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    const smsToggle = document.querySelector('[data-name="smsConsent"]');
    expect(smsToggle).toHaveAttribute("aria-checked", "false");
  });

  it("should default smsConsented to false when prop is undefined", () => {
    render(
      <SettingsTab
        profileForm={createMockProfileForm()}
        handleNestedChange={mockHandleNestedChange}
        isPhoneVerified={true}
        // smsConsented not provided — defaults to false via `smsConsented || false`
        onSMSConsentChange={mockOnSMSConsentChange}
      />
    );

    const smsToggle = document.querySelector('[data-name="smsConsent"]');
    expect(smsToggle).toHaveAttribute("aria-checked", "false");
  });
});
